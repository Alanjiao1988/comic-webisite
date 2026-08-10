param(
  [string]$ResourceGroup = "comic",
  [string]$StorageAccountName = "comicreader199280",
  [string]$SourcePath = "$PSScriptRoot\..\site",
  [string]$OriginWebsiteUrl = "https://comicreader199280.z7.web.core.windows.net/",
  [string]$FrontDoorProfileName = "comicreader-afd",
  [string]$FrontDoorEndpointName = "comicreader199280-cn",
  [string]$FrontDoorUrl = "https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/",
  [switch]$SkipFrontDoorPurge,
  [string[]]$IncludePaths = @(),
  [string]$IncludePathsFile = "",
  [string[]]$PurgePaths = @()
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $SourcePath)) {
  throw "Site folder not found: $SourcePath"
}

$container = '$web'
$sourceRoot = (Resolve-Path -LiteralPath $SourcePath).Path

if (-not [string]::IsNullOrWhiteSpace($IncludePathsFile)) {
  if (-not (Test-Path -LiteralPath $IncludePathsFile)) {
    throw "Include paths file not found: $IncludePathsFile"
  }
  $IncludePaths += Get-Content -LiteralPath $IncludePathsFile |
    Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
}

function Normalize-RelativeSitePath {
  param([string]$PathValue)

  if ([string]::IsNullOrWhiteSpace($PathValue)) {
    throw "Path entries cannot be empty."
  }

  $normalized = $PathValue.Trim() -replace '/', '\'
  return $normalized.TrimStart('\')
}

function Get-IncrementalUploadFiles {
  param([string[]]$RelativePaths)

  $files = New-Object System.Collections.Generic.List[string]
  foreach ($relativePath in $RelativePaths) {
    $normalized = Normalize-RelativeSitePath -PathValue $relativePath
    $candidate = Join-Path $sourceRoot $normalized
    if (-not (Test-Path -LiteralPath $candidate)) {
      throw "Included path not found under site/: $normalized"
    }

    $item = Get-Item -LiteralPath $candidate
    if ($item.PSIsContainer) {
      Get-ChildItem -LiteralPath $item.FullName -File -Recurse | ForEach-Object {
        $files.Add($_.FullName)
      }
    }
    else {
      $files.Add($item.FullName)
    }
  }

  return @($files | Sort-Object -Unique)
}

function Get-BlobNameFromFullPath {
  param([string]$FullPath)

  $relative = $FullPath.Substring($sourceRoot.Length).TrimStart('\')
  return ($relative -replace '\\', '/')
}

function Get-FrontDoorPurgeTargets {
  param(
    [string[]]$ExplicitPaths,
    [string[]]$UploadedFiles,
    [bool]$UseIncrementalSync
  )

  if ($ExplicitPaths -and $ExplicitPaths.Count -gt 0) {
    $normalized = foreach ($purgePath in $ExplicitPaths) {
      if ([string]::IsNullOrWhiteSpace($purgePath)) {
        continue
      }
      $candidate = $purgePath.Trim() -replace '\\', '/'
      if (-not $candidate.StartsWith('/')) {
        $candidate = "/$candidate"
      }
      $candidate
    }
    return @($normalized | Sort-Object -Unique)
  }

  if ($UseIncrementalSync) {
    $targets = foreach ($uploadedFile in $UploadedFiles) {
      "/$(Get-BlobNameFromFullPath -FullPath $uploadedFile)"
    }
    return @($targets | Sort-Object -Unique)
  }

  return @("/*")
}

# --- precheck + autorepair -------------------------------------------------
# Runs the health runbook in -Repair mode against the platform-level settings
# that have historically drifted on us (publicNetworkAccess flipped by
# Defender / Policy auto-remediation, static website disabled, AFD endpoint
# stopped). SkipHttpProbe because we haven't deployed yet — HTTP probes
# happen at the end via check-azure.ps1.
& "$PSScriptRoot\runbook-azure-health.ps1" `
  -ResourceGroup $ResourceGroup `
  -StorageAccountName $StorageAccountName `
  -FrontDoorProfileName $FrontDoorProfileName `
  -FrontDoorEndpointName $FrontDoorEndpointName `
  -FrontDoorUrl $FrontDoorUrl `
  -OriginWebsiteUrl $OriginWebsiteUrl `
  -Repair `
  -SkipHttpProbe
if ($LASTEXITCODE -ne 0) {
  throw "Pre-deploy runbook (runbook-azure-health.ps1 -Repair) reported failures it could not fix. Aborting deploy."
}

# --- data plane preflight ---------------------------------------------------
# The health runbook only validates the *control* plane and the public AFD
# entry point. Uploading blobs needs the storage *data* plane, which is a
# separate failure domain: MCAPS governance force-writes
# `publicNetworkAccess=Disabled`, and once that is in effect every
# `az storage blob ...` call from a normal network is rejected. Fail fast with
# an actionable message instead of dying halfway through an upload-batch.
Write-Host "Preflight: checking storage data-plane reachability..." -ForegroundColor Cyan
az storage blob list `
  --account-name $StorageAccountName `
  --auth-mode login `
  --container-name $container `
  --num-results 1 `
  -o none 2>$null
if ($LASTEXITCODE -ne 0) {
  $pna = az storage account show --name $StorageAccountName --resource-group $ResourceGroup --query publicNetworkAccess -o tsv 2>$null
  throw @"
Storage data plane is unreachable (publicNetworkAccess='$pna') — cannot deploy.

Front Door keeps serving the live site over its shared private link, so the
site is NOT down; only publishing is blocked.

To restore publishing, one of these is required:
  1. An Azure Policy exemption for storage account '$StorageAccountName' so
     'publicNetworkAccess=Enabled' survives (MCAPS Azure_Security_Baseline
     currently rewrites it to 'Disabled' on every write).
  2. Run this deploy from a host inside a VNet that has a private endpoint to
     the storage account.
See README.md -> 'Deploy path' for details.
"@
}
Write-Host "Preflight OK: data plane reachable." -ForegroundColor Green

az storage account update `
  --name $StorageAccountName `
  --resource-group $ResourceGroup `
  --public-network-access Enabled `
  -o none

az storage blob service-properties update `
  --account-name $StorageAccountName `
  --auth-mode login `
  --static-website `
  --index-document index.html `
  --404-document 404.html `
  -o none

$useIncrementalSync = $IncludePaths -and $IncludePaths.Count -gt 0
$uploadedFiles = @()

if ($useIncrementalSync) {
  $uploadedFiles = Get-IncrementalUploadFiles -RelativePaths $IncludePaths
  if ($uploadedFiles.Count -eq 0) {
    throw "Incremental sync requested but no files were found under site/."
  }

  Write-Host ("Incremental deploy: uploading {0} changed file(s)." -f $uploadedFiles.Count) -ForegroundColor Cyan
  foreach ($uploadedFile in $uploadedFiles) {
    $blobName = Get-BlobNameFromFullPath -FullPath $uploadedFile
    az storage blob upload `
      --account-name $StorageAccountName `
      --auth-mode login `
      --container-name $container `
      --name $blobName `
      --file $uploadedFile `
      --overwrite true `
      --no-progress `
      -o none
    if ($LASTEXITCODE -ne 0) {
      throw "Blob upload failed for: $blobName"
    }
  }
}
else {
  Write-Host "Full deploy: syncing the entire site/ tree." -ForegroundColor Cyan
  az storage blob upload-batch `
    --account-name $StorageAccountName `
    --auth-mode login `
    --destination $container `
    --source $SourcePath `
    --overwrite true `
    --no-progress `
    -o none
  if ($LASTEXITCODE -ne 0) {
    throw "Blob upload-batch failed."
  }
}

if (-not $SkipFrontDoorPurge -and
    -not [string]::IsNullOrWhiteSpace($FrontDoorProfileName) -and
    -not [string]::IsNullOrWhiteSpace($FrontDoorEndpointName)) {
  $purgeTargets = Get-FrontDoorPurgeTargets `
    -ExplicitPaths $PurgePaths `
    -UploadedFiles $uploadedFiles `
    -UseIncrementalSync $useIncrementalSync
  Write-Host ("Front Door purge (async): {0}" -f ($purgeTargets -join ", ")) -ForegroundColor Cyan

  $purgeArgs = @(
    "afd", "endpoint", "purge",
    "--resource-group", $ResourceGroup,
    "--profile-name", $FrontDoorProfileName,
    "--endpoint-name", $FrontDoorEndpointName,
    "--content-paths"
  ) + $purgeTargets + @("--no-wait", "-o", "none")

  & az @purgeArgs
  if ($LASTEXITCODE -ne 0) {
    throw "Front Door purge failed for endpoint: $FrontDoorEndpointName"
  }
}

$primaryWebsiteUrl = $OriginWebsiteUrl
$optionalWebsiteUrls = @()
if (-not [string]::IsNullOrWhiteSpace($FrontDoorUrl)) {
  $primaryWebsiteUrl = $FrontDoorUrl
  if (-not [string]::IsNullOrWhiteSpace($OriginWebsiteUrl) -and $OriginWebsiteUrl -ne $FrontDoorUrl) {
    $optionalWebsiteUrls += $OriginWebsiteUrl
  }
}

& "$PSScriptRoot\check-azure.ps1" `
  -ResourceGroup $ResourceGroup `
  -StorageAccountName $StorageAccountName `
  -WebsiteUrl $primaryWebsiteUrl `
  -OptionalWebsiteUrls $optionalWebsiteUrls
