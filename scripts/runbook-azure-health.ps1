<#
.SYNOPSIS
  Idempotent health runbook for the comic-reader Azure stack.

.DESCRIPTION
  Detects and (optionally) repairs the small set of Azure settings that have
  historically taken the site down without warning:

    1. Storage account `publicNetworkAccess` flipped to `Disabled`
       (most common cause; observed in production 2026-05-21 — Defender /
       Azure Policy auto-remediation is the prime suspect).
       NOTE: once the Front Door origin is wired up over a *shared private
       link*, `Disabled` becomes the expected steady state — MCAPS
       `Azure_Security_Baseline` rewrites the property to `Disabled` on every
       write, so "repairing" it is futile. The script detects the private link
       topology and treats it as healthy instead of failing forever.
    2. Storage account `networkRuleSet.defaultAction` flipped from `Allow`
       to `Deny` (similar cause; also kills AFD origin pulls).
    3. Static website serving disabled or pointed at the wrong index/404 doc.
    4. Front Door endpoint stopped/disabled.
    5. Live HTTP probes failing (origin or AFD).

  In `-Repair` mode the script applies safe in-place fixes. In default
  (`-Check`) mode it just reports and exits non-zero on first failure.

  The script is meant to be:
    a) called from `scripts/sync-azure.ps1` as a precheck (with `-Repair`),
    b) callable on its own as a manual recovery runbook
       (`./scripts/runbook-azure-health.ps1 -Repair -Verbose`).

.PARAMETER ResourceGroup
.PARAMETER StorageAccountName
.PARAMETER FrontDoorProfileName
.PARAMETER FrontDoorEndpointName
.PARAMETER FrontDoorUrl
.PARAMETER OriginWebsiteUrl
.PARAMETER Repair
  When set, the script will mutate Azure resources to bring them back to
  the expected baseline (re-enable public network access, re-enable the
  static website, etc.). Without `-Repair` the script only inspects.

.PARAMETER SkipHttpProbe
  Skip the live HTTP probes. Useful when running before a fresh deploy
  has happened (e.g. as a precheck in sync-azure.ps1).

.PARAMETER PurgeFrontDoorOnRepair
  When a repair is applied, also purge the Front Door cache so the next
  origin pull reflects the fix.
#>

[CmdletBinding()]
param(
  [string]$ResourceGroup       = "comic",
  [string]$StorageAccountName  = "comicreader199280",
  [string]$FrontDoorProfileName  = "comicreader-afd",
  [string]$FrontDoorEndpointName = "comicreader199280-cn",
  [string]$FrontDoorUrl        = "https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/",
  [string]$OriginWebsiteUrl    = "https://comicreader199280.z7.web.core.windows.net/",
  [switch]$Repair,
  [switch]$SkipHttpProbe,
  [switch]$PurgeFrontDoorOnRepair
)

$ErrorActionPreference = "Stop"
$ProgressPreference    = "SilentlyContinue"

# ---------------------------------------------------------------------------
# Output helpers — single source of pass/warn/fail formatting.
# ---------------------------------------------------------------------------

$script:RunbookFindings = New-Object System.Collections.Generic.List[object]
$script:RunbookFailed   = $false

function Add-Finding {
  param(
    [Parameter(Mandatory)][ValidateSet('ok','warn','fixed','fail')] [string]$Severity,
    [Parameter(Mandatory)][string]$Check,
    [Parameter(Mandatory)][string]$Message
  )
  $script:RunbookFindings.Add([pscustomobject]@{
    Severity = $Severity
    Check    = $Check
    Message  = $Message
  }) | Out-Null
  switch ($Severity) {
    'ok'    { Write-Host "[ok]    $Check — $Message" -ForegroundColor Green }
    'warn'  { Write-Host "[warn]  $Check — $Message" -ForegroundColor Yellow }
    'fixed' { Write-Host "[fixed] $Check — $Message" -ForegroundColor Cyan }
    'fail'  { Write-Host "[fail]  $Check — $Message" -ForegroundColor Red; $script:RunbookFailed = $true }
  }
}

function Invoke-JsonAz {
  param([string[]]$Arguments)
  $raw = & az @Arguments -o json
  if ($LASTEXITCODE -ne 0) {
    throw "az command failed: az $($Arguments -join ' ')"
  }
  if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
  return $raw | ConvertFrom-Json
}

# ---------------------------------------------------------------------------
# Front Door origin topology: does AFD reach the storage origin over a
# shared private link? If so, `publicNetworkAccess=Disabled` is the *expected*
# state, not drift, and trying to "repair" it is futile (see Test-StorageNetwork).
# ---------------------------------------------------------------------------

function Get-AfdUsesPrivateLinkOrigin {
  if ([string]::IsNullOrWhiteSpace($FrontDoorProfileName)) { return $false }
  try {
    $groups = Invoke-JsonAz @(
      "afd", "origin-group", "list",
      "--resource-group", $ResourceGroup,
      "--profile-name", $FrontDoorProfileName,
      "--query", "[].name"
    )
    foreach ($group in @($groups)) {
      $origins = Invoke-JsonAz @(
        "afd", "origin", "list",
        "--resource-group", $ResourceGroup,
        "--profile-name", $FrontDoorProfileName,
        "--origin-group-name", $group,
        "--query", "[].{host:hostName, spl:sharedPrivateLinkResource}"
      )
      foreach ($origin in @($origins)) {
        if ($origin.spl -and $origin.host -like "$StorageAccountName.*") { return $true }
      }
    }
  }
  catch {
    Write-Verbose "Could not determine AFD origin topology: $_"
  }
  return $false
}

# ---------------------------------------------------------------------------
# Storage account: publicNetworkAccess + networkRuleSet.defaultAction
# ---------------------------------------------------------------------------

function Test-StorageNetwork {
  param([bool]$Repair)

  $account = Invoke-JsonAz @(
    "storage", "account", "show",
    "--name", $StorageAccountName,
    "--resource-group", $ResourceGroup,
    "--query", "{publicNetworkAccess:publicNetworkAccess, defaultAction:networkRuleSet.defaultAction, web:primaryEndpoints.web}"
  )

  $needsRepair = $false
  if ($account.publicNetworkAccess -ne "Enabled") {
    if ($script:AfdPrivateLinkOrigin) {
      # Front Door pulls from the origin over a shared private link, so public
      # network access is not required to serve the site. Governance policy
      # (MCAPS Azure_Security_Baseline) force-writes this to 'Disabled' anyway.
      Add-Finding -Severity 'ok' -Check "storage.publicNetworkAccess" `
        -Message "'$($account.publicNetworkAccess)' — expected: AFD reaches the origin over a shared private link. Public data-plane access (deploys) is blocked; see README 'Deploy path'."
    }
    else {
      Add-Finding -Severity ($Repair ? 'warn' : 'fail') -Check "storage.publicNetworkAccess" `
        -Message "is '$($account.publicNetworkAccess)', expected 'Enabled'."
      $needsRepair = $true
    }
  } else {
    Add-Finding -Severity 'ok' -Check "storage.publicNetworkAccess" -Message "Enabled."
  }

  if ($account.defaultAction -ne "Allow") {
    Add-Finding -Severity ($Repair ? 'warn' : 'fail') -Check "storage.networkRuleSet.defaultAction" `
      -Message "is '$($account.defaultAction)', expected 'Allow'."
    $needsRepair = $true
  } else {
    Add-Finding -Severity 'ok' -Check "storage.networkRuleSet.defaultAction" -Message "Allow."
  }

  if ([string]::IsNullOrWhiteSpace($account.web)) {
    Add-Finding -Severity 'fail' -Check "storage.staticEndpoint" -Message "primaryEndpoints.web is empty."
  }

  if ($Repair -and $needsRepair) {
    az storage account update `
      --name $StorageAccountName `
      --resource-group $ResourceGroup `
      --public-network-access Enabled `
      --default-action Allow `
      -o none
    if ($LASTEXITCODE -ne 0) {
      Add-Finding -Severity 'fail' -Check "storage.repair" -Message "az storage account update failed."
      return
    }

    # Never trust the write: Azure Policy can silently mutate the payload, so a
    # successful `az` exit code does NOT mean the value landed. Read it back.
    $after = Invoke-JsonAz @(
      "storage", "account", "show",
      "--name", $StorageAccountName,
      "--resource-group", $ResourceGroup,
      "--query", "{publicNetworkAccess:publicNetworkAccess, defaultAction:networkRuleSet.defaultAction}"
    )
    $stuck = ($after.publicNetworkAccess -eq "Enabled") -and ($after.defaultAction -eq "Allow")
    if ($stuck) {
      Add-Finding -Severity 'fixed' -Check "storage.network" `
        -Message "publicNetworkAccess=Enabled, defaultAction=Allow re-applied."
      $script:NeedsAfdPurge = $true
    }
    else {
      Add-Finding -Severity 'fail' -Check "storage.network" `
        -Message "repair did not stick — still publicNetworkAccess='$($after.publicNetworkAccess)', defaultAction='$($after.defaultAction)'. A governance policy is rewriting the value on write; a policy exemption is required."
    }
  }
}

# ---------------------------------------------------------------------------
# Static website: index/404 doc
# ---------------------------------------------------------------------------

function Test-StaticWebsite {
  param([bool]$Repair)

  $sw = Invoke-JsonAz @(
    "storage", "blob", "service-properties", "show",
    "--account-name", $StorageAccountName,
    "--auth-mode", "login",
    "--query", "staticWebsite"
  )

  $needsRepair = $false
  if (-not $sw.enabled) {
    Add-Finding -Severity ($Repair ? 'warn' : 'fail') -Check "staticWebsite.enabled" `
      -Message "Static Website is disabled."
    $needsRepair = $true
  } else {
    Add-Finding -Severity 'ok' -Check "staticWebsite.enabled" -Message "enabled."
  }
  if ($sw.indexDocument -ne "index.html") {
    Add-Finding -Severity ($Repair ? 'warn' : 'fail') -Check "staticWebsite.indexDocument" `
      -Message "is '$($sw.indexDocument)', expected 'index.html'."
    $needsRepair = $true
  } else {
    Add-Finding -Severity 'ok' -Check "staticWebsite.indexDocument" -Message "index.html."
  }
  if ($sw.errorDocument_404Path -ne "404.html") {
    Add-Finding -Severity ($Repair ? 'warn' : 'fail') -Check "staticWebsite.errorDocument_404Path" `
      -Message "is '$($sw.errorDocument_404Path)', expected '404.html'."
    $needsRepair = $true
  } else {
    Add-Finding -Severity 'ok' -Check "staticWebsite.errorDocument_404Path" -Message "404.html."
  }

  if ($Repair -and $needsRepair) {
    az storage blob service-properties update `
      --account-name $StorageAccountName `
      --auth-mode login `
      --static-website `
      --index-document index.html `
      --404-document 404.html `
      -o none
    if ($LASTEXITCODE -ne 0) {
      Add-Finding -Severity 'fail' -Check "staticWebsite.repair" -Message "service-properties update failed."
      return
    }
    Add-Finding -Severity 'fixed' -Check "staticWebsite" -Message "re-enabled with index/404 docs."
  }
}

# ---------------------------------------------------------------------------
# Front Door endpoint state
# ---------------------------------------------------------------------------

function Test-FrontDoorEndpoint {
  param([bool]$Repair)

  if ([string]::IsNullOrWhiteSpace($FrontDoorProfileName) -or [string]::IsNullOrWhiteSpace($FrontDoorEndpointName)) {
    Add-Finding -Severity 'warn' -Check "afd.endpoint" -Message "skipped (no profile/endpoint configured)."
    return
  }

  $ep = Invoke-JsonAz @(
    "afd", "endpoint", "show",
    "--resource-group", $ResourceGroup,
    "--profile-name", $FrontDoorProfileName,
    "--endpoint-name", $FrontDoorEndpointName,
    "--query", "{state:enabledState, prov:provisioningState, host:hostName}"
  )
  if ($null -eq $ep) {
    Add-Finding -Severity 'fail' -Check "afd.endpoint" -Message "endpoint not found."
    return
  }
  if ($ep.prov -ne "Succeeded") {
    Add-Finding -Severity 'warn' -Check "afd.endpoint.provisioningState" -Message "is '$($ep.prov)'."
  }
  if ($ep.state -ne "Enabled") {
    Add-Finding -Severity ($Repair ? 'warn' : 'fail') -Check "afd.endpoint.enabledState" `
      -Message "is '$($ep.state)', expected 'Enabled'."
    if ($Repair) {
      az afd endpoint update `
        --resource-group $ResourceGroup `
        --profile-name $FrontDoorProfileName `
        --endpoint-name $FrontDoorEndpointName `
        --enabled-state Enabled -o none | Out-Null
      Add-Finding -Severity 'fixed' -Check "afd.endpoint" -Message "re-enabled."
      $script:NeedsAfdPurge = $true
    }
  } else {
    Add-Finding -Severity 'ok' -Check "afd.endpoint" -Message "$($ep.state) ($($ep.host))."
  }
}

# ---------------------------------------------------------------------------
# Live HTTP probes
# ---------------------------------------------------------------------------

function Test-LiveHttp {
  param([string]$BaseUrl, [string]$Label, [bool]$Optional)

  if ([string]::IsNullOrWhiteSpace($BaseUrl)) { return }
  $base = $BaseUrl.TrimEnd('/')
  $stamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

  # Smart probe set: not the huge per-asset list of check-azure.ps1 — just the
  # things whose 200 status reliably implies the whole site is reachable.
  $probes = @(
    @{ Path = "/index.html"; Contains = "<!doctype html>" },
    @{ Path = "/app.js";     Contains = $null }
  )

  foreach ($p in $probes) {
    $url = "$base$($p.Path)?health=$stamp"
    try {
      $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -Method Get -TimeoutSec 30
    } catch {
      $msg = "$Label $($p.Path) unreachable: $($_.Exception.Message)"
      if ($Optional) {
        Add-Finding -Severity 'warn' -Check "http.$Label$($p.Path)" -Message $msg
        continue
      }
      Add-Finding -Severity 'fail' -Check "http.$Label$($p.Path)" -Message $msg
      continue
    }
    if ([int]$resp.StatusCode -ne 200) {
      Add-Finding -Severity ($Optional ? 'warn' : 'fail') -Check "http.$Label$($p.Path)" `
        -Message "status $($resp.StatusCode)."
      continue
    }
    if ($p.Contains -and -not $resp.Content.Contains($p.Contains)) {
      Add-Finding -Severity ($Optional ? 'warn' : 'fail') -Check "http.$Label$($p.Path)" `
        -Message "missing marker '$($p.Contains)'."
      continue
    }
    Add-Finding -Severity 'ok' -Check "http.$Label$($p.Path)" -Message "200 ($([int]$resp.RawContentLength) bytes)."
  }
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

Write-Host ""
Write-Host "==== runbook-azure-health.ps1 ====" -ForegroundColor Magenta
Write-Host "  resource group : $ResourceGroup"
Write-Host "  storage account: $StorageAccountName"
Write-Host "  AFD endpoint   : $FrontDoorProfileName / $FrontDoorEndpointName"
Write-Host "  mode           : $(if($Repair){'REPAIR (will mutate)'}else{'CHECK (read-only)'})"
Write-Host ""

$script:NeedsAfdPurge = $false

# Detect the origin topology first — it decides whether a disabled public
# endpoint counts as drift or as the intended (private link) steady state.
$script:AfdPrivateLinkOrigin = Get-AfdUsesPrivateLinkOrigin
if ($script:AfdPrivateLinkOrigin) {
  Write-Host "  origin access  : shared private link (public endpoint not required)" -ForegroundColor DarkGray
  Write-Host ""
}

Test-StorageNetwork  -Repair:$Repair.IsPresent
Test-StaticWebsite   -Repair:$Repair.IsPresent
Test-FrontDoorEndpoint -Repair:$Repair.IsPresent

if ($Repair -and $script:NeedsAfdPurge -and $PurgeFrontDoorOnRepair) {
  Write-Host ""
  Write-Host "Purging Front Door cache (post-repair)..." -ForegroundColor Cyan
  az afd endpoint purge `
    --resource-group $ResourceGroup `
    --profile-name $FrontDoorProfileName `
    --endpoint-name $FrontDoorEndpointName `
    --content-paths "/*" -o none | Out-Null
  if ($LASTEXITCODE -eq 0) {
    Add-Finding -Severity 'fixed' -Check "afd.purge" -Message "queued purge of /*."
  } else {
    Add-Finding -Severity 'warn' -Check "afd.purge" -Message "purge command failed."
  }
}

if (-not $SkipHttpProbe) {
  if ($script:NeedsAfdPurge) {
    # Give AFD a moment after repair before probing
    Start-Sleep -Seconds 15
  }
  Test-LiveHttp -BaseUrl $FrontDoorUrl     -Label "afd"    -Optional:$false
  if ($script:AfdPrivateLinkOrigin) {
    # The origin is private-link only; probing it from the internet will always
    # 404/reset. Skip it instead of emitting permanent, meaningless warnings.
    Add-Finding -Severity 'ok' -Check "http.origin" `
      -Message "skipped — origin is reachable only over the AFD shared private link, not from the internet."
  }
  else {
    Test-LiveHttp -BaseUrl $OriginWebsiteUrl -Label "origin" -Optional:$true
  }
}

# Summary
$counts = $script:RunbookFindings | Group-Object Severity |
  Select-Object @{N='Severity';E={$_.Name}}, @{N='Count';E={$_.Count}}
Write-Host ""
Write-Host "==== summary ====" -ForegroundColor Magenta
$counts | Format-Table -AutoSize | Out-String | Write-Host

if ($script:RunbookFailed) {
  Write-Host "Runbook FAILED — at least one check could not be repaired or remains failing." -ForegroundColor Red
  exit 1
}
Write-Host "Runbook OK." -ForegroundColor Green
exit 0
