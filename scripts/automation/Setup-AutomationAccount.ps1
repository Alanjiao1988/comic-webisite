<#
.SYNOPSIS
  Idempotently provisions the Azure Automation Account that hosts the
  comic-reader health-runbook (Repair-StorageHealth.ps1).

.DESCRIPTION
  Creates (or updates) an Automation Account with a system-assigned
  managed identity, grants the MI the RBAC roles it needs, imports the
  Az PowerShell modules the runbook depends on, uploads + publishes the
  runbook, creates an hourly schedule, links them, and triggers one
  immediate verification run.

  Safe to re-run after edits to Repair-StorageHealth.ps1 — it will
  re-upload + re-publish the runbook content.

.NOTES
  Requires the caller to be Owner (or User Access Administrator + Contributor)
  on the subscription so role assignments can be created.

  PowerShell module imports run async in Azure; on a fresh account they can
  take 10-15 min each before the runbook can use them. The setup script
  starts the imports and continues; the first scheduled run will succeed
  once they're "Succeeded".
#>
[CmdletBinding()]
param(
  [string]$ResourceGroup         = 'comic',
  [string]$AutomationAccountName = 'comic-auto',
  [string]$RunbookName           = 'Repair-StorageHealth',
  [string]$ScheduleName          = 'hourly',
  [string]$StorageAccountName    = 'comicreader199280',
  [string]$FrontDoorProfileName  = 'comicreader-afd',
  [string]$FrontDoorEndpointName = 'comicreader199280-cn',
  [switch]$SkipImmediateRun,
  [switch]$SkipModuleImport
)

$ErrorActionPreference = 'Stop'

$location = az group show -n $ResourceGroup --query location -o tsv
$subId    = az account show --query id -o tsv
$apiVer   = '2023-11-01'
$runbookPath = Join-Path $PSScriptRoot 'Repair-StorageHealth.ps1'
if (-not (Test-Path -LiteralPath $runbookPath)) {
  throw "Runbook source not found: $runbookPath"
}

Write-Host "subscription : $subId"
Write-Host "resource grp : $ResourceGroup  ($location)"
Write-Host "account name : $AutomationAccountName"
Write-Host "runbook name : $RunbookName"
Write-Host ""

# --- 1. Automation Account (with system-assigned MI) ---------------------
Write-Host "==> Automation Account"
$existing = az automation account list -g $ResourceGroup --query "[?name=='$AutomationAccountName'] | [0]" -o json | ConvertFrom-Json
if ($existing) {
  Write-Host "    exists; ensuring SystemAssigned identity is on"
  az resource update --resource-type 'Microsoft.Automation/automationAccounts' `
    --name $AutomationAccountName --resource-group $ResourceGroup `
    --set identity.type=SystemAssigned -o none
} else {
  Write-Host "    creating Basic account"
  az automation account create -n $AutomationAccountName -g $ResourceGroup `
    --location $location --sku Basic -o none
  Write-Host "    enabling SystemAssigned identity"
  az resource update --resource-type 'Microsoft.Automation/automationAccounts' `
    --name $AutomationAccountName --resource-group $ResourceGroup `
    --set identity.type=SystemAssigned -o none
}

$miPrincipalId = az resource show --resource-type 'Microsoft.Automation/automationAccounts' `
  --name $AutomationAccountName --resource-group $ResourceGroup `
  --query identity.principalId -o tsv
if (-not $miPrincipalId) { throw 'Failed to read managed-identity principalId.' }
Write-Host "    MI principalId: $miPrincipalId"

# --- 2. RBAC role assignments for the MI ---------------------------------
Write-Host "==> RBAC role assignments"
$storageScope = az storage account show -n $StorageAccountName -g $ResourceGroup --query id -o tsv
$afdScope     = az afd profile show -n $FrontDoorProfileName -g $ResourceGroup --query id -o tsv

function Ensure-RoleAssignment {
  param([string]$Role,[string]$Scope)
  # NOTE: 'az role assignment list' does not accept --assignee-principal-type.
  $existing = az role assignment list --assignee $miPrincipalId --scope $Scope `
    --query "[?roleDefinitionName=='$Role'] | [0].id" -o tsv 2>$null
  if ($existing) {
    Write-Host "    [ok ] '$Role' already assigned at $($Scope.Split('/')[-1])"
    return
  }
  Write-Host "    [add] '$Role' on $($Scope.Split('/')[-1])"
  az role assignment create --role $Role --assignee-object-id $miPrincipalId `
    --assignee-principal-type ServicePrincipal --scope $Scope -o none
}

Ensure-RoleAssignment -Role 'Storage Account Contributor' -Scope $storageScope
Ensure-RoleAssignment -Role 'CDN Profile Contributor'     -Scope $afdScope

# --- 3. Import required PowerShell 7.2 modules ---------------------------
if (-not $SkipModuleImport) {
  Write-Host "==> PowerShell 7.2 modules"

  function Ensure-Ps7Module {
    param([string]$Name)
    $url = "https://management.azure.com/subscriptions/$subId/resourceGroups/$ResourceGroup/providers/Microsoft.Automation/automationAccounts/$AutomationAccountName/powerShell7Modules/$Name" + "?api-version=$apiVer"
    $existing = az rest --method get --url $url --only-show-errors 2>$null | ConvertFrom-Json -ErrorAction SilentlyContinue
    if ($existing -and $existing.properties.provisioningState -eq 'Succeeded') {
      Write-Host "    [ok ] $Name (already imported, version $($existing.properties.version))"
      return
    }
    if ($existing -and ($existing.properties.provisioningState -in @('Creating','ContentValidated','RunningImportModuleRunbook','ContentDownloaded','ContentRetrieved','ContentStored','ConnectionTypeImported','ModuleDataStored','ActivitiesStored','ModuleImportRunbookComplete'))) {
      Write-Host "    [wait] $Name (still importing — state=$($existing.properties.provisioningState))"
      return
    }
    Write-Host "    [add ] $Name (importing from PSGallery; takes 5-15 min)"
    $body = @{
      properties = @{ contentLink = @{ uri = "https://www.powershellgallery.com/api/v2/package/$Name" } }
    } | ConvertTo-Json -Depth 5 -Compress
    az rest --method put --url $url --body $body --headers 'Content-Type=application/json' --only-show-errors -o none
  }

  Ensure-Ps7Module -Name 'Az.Accounts'
  Ensure-Ps7Module -Name 'Az.Storage'
  Ensure-Ps7Module -Name 'Az.Cdn'
} else {
  Write-Host "==> Skipping module import (SkipModuleImport)"
}

# --- 4. Runbook (create/replace + publish) -------------------------------
# az automation runbook CLI does not support type=PowerShell72, so we go via REST.
Write-Host "==> Runbook"
$tokenJson = az account get-access-token --resource https://management.azure.com/ -o json | ConvertFrom-Json
$mgmtToken = $tokenJson.accessToken
$authHeaders = @{ Authorization = "Bearer $mgmtToken" }

$rbBase = "https://management.azure.com/subscriptions/$subId/resourceGroups/$ResourceGroup/providers/Microsoft.Automation/automationAccounts/$AutomationAccountName/runbooks/$RunbookName"

try {
  $existingRb = Invoke-RestMethod -Method Get -Uri "$rbBase`?api-version=$apiVer" -Headers $authHeaders -ErrorAction Stop
  Write-Host "    exists (state=$($existingRb.properties.state), type=$($existingRb.properties.runbookType))"
} catch {
  $existingRb = $null
}

if (-not $existingRb) {
  Write-Host "    creating (type=PowerShell72)"
  $createBody = @{
    location   = $location
    properties = @{
      runbookType = 'PowerShell72'
      logVerbose  = $false
      logProgress = $false
      description = 'Hourly self-repair for comic-reader storage + AFD.'
      draft       = @{}
    }
  } | ConvertTo-Json -Depth 5
  Invoke-RestMethod -Method Put -Uri "$rbBase`?api-version=$apiVer" `
    -Headers ($authHeaders + @{ 'Content-Type' = 'application/json' }) `
    -Body $createBody | Out-Null
}

Write-Host "    uploading draft content from $runbookPath"
$runbookContent = Get-Content -Raw -LiteralPath $runbookPath
Invoke-RestMethod -Method Put -Uri "$rbBase/draft/content`?api-version=$apiVer" `
  -Headers ($authHeaders + @{ 'Content-Type' = 'text/powershell' }) `
  -Body $runbookContent | Out-Null

Write-Host "    publishing draft"
$publishResp = Invoke-WebRequest -Method Post -Uri "$rbBase/publish`?api-version=$apiVer" `
  -Headers $authHeaders -UseBasicParsing
if ($publishResp.StatusCode -eq 202 -and $publishResp.Headers['Location']) {
  Write-Host "    publish accepted; polling..."
  $pollUrl = ($publishResp.Headers['Location'] | Select-Object -First 1)
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 2
    $pollResp = Invoke-WebRequest -Method Get -Uri $pollUrl -Headers $authHeaders -UseBasicParsing
    if ($pollResp.StatusCode -eq 200) { Write-Host "    publish complete"; break }
  }
}

# --- 5. Hourly schedule + link -------------------------------------------
Write-Host "==> Schedule"
$existingSched = az automation schedule show -g $ResourceGroup `
  --automation-account-name $AutomationAccountName -n $ScheduleName -o json 2>$null | ConvertFrom-Json
if (-not $existingSched) {
  $startTime = (Get-Date).ToUniversalTime().AddMinutes(15).ToString('yyyy-MM-ddTHH:mm:ss+00:00')
  Write-Host "    creating hourly schedule (first run ~$startTime UTC)"
  az automation schedule create -g $ResourceGroup `
    --automation-account-name $AutomationAccountName -n $ScheduleName `
    --frequency Hour --interval 1 --start-time $startTime --time-zone 'UTC' `
    --description 'Hourly comic-reader storage health check' -o none
} else {
  Write-Host "    schedule '$ScheduleName' already exists"
}

# Link schedule to runbook (idempotent — use REST since CLI lacks a clean check)
$jobScheduleListUrl = "https://management.azure.com/subscriptions/$subId/resourceGroups/$ResourceGroup/providers/Microsoft.Automation/automationAccounts/$AutomationAccountName/jobSchedules`?api-version=$apiVer"
$jobSchedules = $null
try {
  $jobSchedules = Invoke-RestMethod -Method Get -Uri $jobScheduleListUrl -Headers $authHeaders
} catch {
  Write-Warning "could not list jobSchedules: $($_.Exception.Message)"
}
$alreadyLinked = $false
if ($jobSchedules -and $jobSchedules.value) {
  foreach ($js in $jobSchedules.value) {
    if ($js.properties.runbook.name -eq $RunbookName -and $js.properties.schedule.name -eq $ScheduleName) {
      $alreadyLinked = $true; break
    }
  }
}
if ($alreadyLinked) {
  Write-Host "    schedule already linked to runbook"
} else {
  $jobScheduleId = [guid]::NewGuid().ToString()
  $linkUrl = "https://management.azure.com/subscriptions/$subId/resourceGroups/$ResourceGroup/providers/Microsoft.Automation/automationAccounts/$AutomationAccountName/jobSchedules/$jobScheduleId`?api-version=$apiVer"
  $linkBody = @{
    properties = @{
      schedule = @{ name = $ScheduleName }
      runbook  = @{ name = $RunbookName  }
    }
  } | ConvertTo-Json -Depth 5
  Write-Host "    linking schedule to runbook"
  Invoke-RestMethod -Method Put -Uri $linkUrl `
    -Headers ($authHeaders + @{ 'Content-Type' = 'application/json' }) `
    -Body $linkBody | Out-Null
}

# --- 6. Verification (optional immediate run) ----------------------------
if ($SkipImmediateRun) {
  Write-Host "==> Skipping immediate verification run (SkipImmediateRun)"
} else {
  Write-Host "==> Triggering immediate verification run"
  $jobId = az automation runbook start -g $ResourceGroup `
    --automation-account-name $AutomationAccountName -n $RunbookName `
    --query 'jobId' -o tsv
  Write-Host "    jobId: $jobId"
  Write-Host "    watch with:"
  Write-Host "      az automation job show -g $ResourceGroup --automation-account-name $AutomationAccountName --job-id $jobId --query status -o tsv"
  Write-Host "      az automation job get-output -g $ResourceGroup --automation-account-name $AutomationAccountName --job-id $jobId --stream Output"
  Write-Host "      az automation job get-output -g $ResourceGroup --automation-account-name $AutomationAccountName --job-id $jobId --stream Warning"
}

Write-Host ""
Write-Host "==> Setup complete."
Write-Host "    Automation Account: $AutomationAccountName"
Write-Host "    Runbook           : $RunbookName"
Write-Host "    Schedule          : $ScheduleName (1h, UTC)"
Write-Host ""
Write-Host "If modules were just imported, the very first run may fail with"
Write-Host "'module not found'; subsequent runs (5-15 min later) will succeed."
