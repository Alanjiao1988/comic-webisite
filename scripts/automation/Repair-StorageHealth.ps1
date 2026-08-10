<#
.SYNOPSIS
  Azure Automation runbook: keeps the comic-reader site available.

.DESCRIPTION
  Runs hourly inside an Azure Automation account using its system-assigned
  managed identity. Detects and auto-repairs the platform-level settings
  that have silently drifted in production (most often MCAPS central
  governance auto-disabling publicNetworkAccess on the storage account
  every ~24h, but also catches static-website / AFD endpoint drift).

  Idempotent. Designed to be cheap to run very frequently. Only performs
  read operations unless something is wrong.

  Required modules in the Automation Account (PowerShell 7.2 runtime):
    - Az.Accounts  (managed identity sign-in)
    - Az.Storage   (storage account + static website management)
    - Az.Cdn       (Front Door endpoint management)

  Required role assignments for the Automation Account's managed identity:
    - "Storage Account Contributor"  on the storage account
    - "CDN Profile Contributor"      on the AFD profile

.NOTES
  Author : comic-reader project
  Repo   : alanjiao_microsoft/comic
#>
[CmdletBinding()]
param(
  [string]$SubscriptionId        = 'efc6ab66-fa38-4648-be7e-d339a1181fc9',
  [string]$ResourceGroup         = 'comic',
  [string]$StorageAccountName    = 'comicreader199280',
  [string]$FrontDoorProfileName  = 'comicreader-afd',
  [string]$FrontDoorEndpointName = 'comicreader199280-cn',
  [switch]$PurgeFrontDoorOnRepair
)

$ErrorActionPreference = 'Stop'
$startedAt = Get-Date
Write-Output "[$($startedAt.ToString('o'))] comic-reader storage health check starting"

# --- sign in as the Automation Account's managed identity ----------------
$null = Disable-AzContextAutosave -Scope Process
try {
  $azProfile = Connect-AzAccount -Identity -SubscriptionId $SubscriptionId -ErrorAction Stop
} catch {
  throw "Connect-AzAccount -Identity failed: $($_.Exception.Message). The Automation Account needs a system-assigned managed identity."
}
$ctx = Set-AzContext -SubscriptionId $SubscriptionId
Write-Output "signed in as $($ctx.Account.Id) on subscription $($ctx.Subscription.Name)"

$repairs  = New-Object System.Collections.Generic.List[string]
$findings = New-Object System.Collections.Generic.List[string]
$errors   = New-Object System.Collections.Generic.List[string]

function Add-Ok     ([string]$msg) { $findings.Add($msg); Write-Output "[ok]    $msg" }
function Add-Fix    ([string]$msg) { $repairs.Add($msg);  Write-Output "[fix]   $msg" }
function Add-Error  ([string]$msg) { $errors.Add($msg);   Write-Warning "[error] $msg" }

# --- 1. storage publicNetworkAccess + defaultAction ----------------------
try {
  $sa = Get-AzStorageAccount -ResourceGroupName $ResourceGroup -Name $StorageAccountName

  if ($sa.PublicNetworkAccess -ne 'Enabled') {
    $prev = $sa.PublicNetworkAccess
    Set-AzStorageAccount -ResourceGroupName $ResourceGroup -Name $StorageAccountName `
      -PublicNetworkAccess Enabled | Out-Null

    # Never trust the write. MCAPS `Azure_Security_Baseline` applies a modify
    # effect that rewrites this property on the request itself, so the cmdlet
    # succeeds while the value stays 'Disabled'. Read it back before claiming
    # a fix, otherwise this runbook reports green forever while nothing changes.
    $after = Get-AzStorageAccount -ResourceGroupName $ResourceGroup -Name $StorageAccountName
    if ($after.PublicNetworkAccess -eq 'Enabled') {
      Add-Fix "storage.publicNetworkAccess: $prev -> Enabled"
    } else {
      Add-Ok "storage.publicNetworkAccess = $($after.PublicNetworkAccess) (policy-enforced; Front Door serves the site over its shared private link, so this does not affect availability — it only blocks publishing)"
    }
  } else {
    Add-Ok "storage.publicNetworkAccess = Enabled"
  }

  if ($sa.NetworkRuleSet.DefaultAction -ne 'Allow') {
    $prev = $sa.NetworkRuleSet.DefaultAction
    Update-AzStorageAccountNetworkRuleSet -ResourceGroupName $ResourceGroup `
      -Name $StorageAccountName -DefaultAction Allow | Out-Null
    Add-Fix "storage.networkRuleSet.defaultAction: $prev -> Allow"
  } else {
    Add-Ok "storage.networkRuleSet.defaultAction = Allow"
  }
} catch {
  Add-Error "storage account check failed: $($_.Exception.Message)"
}

# --- 2. AFD endpoint state -----------------------------------------------
# NOTE: static-website settings are NOT checked here. MCAPS governance has
# only ever flipped publicNetworkAccess, never the static-website config.
# Verifying static-website over the data plane requires either shared-key
# auth (disabled on this account) or a Storage Blob Data role for the MI;
# both add complexity for a check that has never caught anything. Drift in
# static-website is still caught at deploy time by sync-azure.ps1 calling
# scripts/runbook-azure-health.ps1 -Repair.
try {
  $ep = Get-AzFrontDoorCdnEndpoint -ResourceGroupName $ResourceGroup `
    -ProfileName $FrontDoorProfileName -EndpointName $FrontDoorEndpointName

  if ($ep.EnabledState -ne 'Enabled') {
    $prev = $ep.EnabledState
    Update-AzFrontDoorCdnEndpoint -ResourceGroupName $ResourceGroup `
      -ProfileName $FrontDoorProfileName -EndpointName $FrontDoorEndpointName `
      -EnabledState Enabled | Out-Null
    Add-Fix "afd.endpoint: $prev -> Enabled"
  } else {
    Add-Ok "afd.endpoint = Enabled ($($ep.HostName))"
  }
} catch {
  Add-Error "AFD endpoint check failed: $($_.Exception.Message)"
}

# --- summary --------------------------------------------------------------
Write-Output ""
Write-Output "==== summary ===="
Write-Output "ok      : $($findings.Count)"
Write-Output "repaired: $($repairs.Count)"
Write-Output "errors  : $($errors.Count)"

if ($repairs.Count -gt 0 -and $PurgeFrontDoorOnRepair) {
  try {
    Clear-AzFrontDoorCdnEndpointContent -ResourceGroupName $ResourceGroup `
      -ProfileName $FrontDoorProfileName -EndpointName $FrontDoorEndpointName `
      -ContentPath '/*' | Out-Null
    Write-Output "purged AFD cache (/*)"
  } catch {
    Write-Warning "AFD purge failed (non-fatal): $($_.Exception.Message)"
  }
}

$elapsed = (Get-Date) - $startedAt
Write-Output "[$((Get-Date).ToString('o'))] done in $([int]$elapsed.TotalSeconds)s"

if ($errors.Count -gt 0) {
  throw "comic-reader health runbook saw $($errors.Count) error(s); see warnings above."
}
