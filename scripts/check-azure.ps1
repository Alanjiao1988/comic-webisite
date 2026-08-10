param(
  [string]$ResourceGroup = "comic",
  [string]$StorageAccountName = "comicreader199280",
  [string]$WebsiteUrl = "https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/",
  [string[]]$AdditionalWebsiteUrls = @(),
  [string[]]$OptionalWebsiteUrls = @("https://comicreader199280.z7.web.core.windows.net/")
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

function Assert-Ok {
  param(
    [bool]$Condition,
    [string]$Message
  )

  if (-not $Condition) {
    throw $Message
  }
}

function Invoke-JsonAz {
  param([string[]]$Arguments)

  $raw = & az @Arguments -o json
  if ($LASTEXITCODE -ne 0) {
    throw "az command failed: az $($Arguments -join ' ')"
  }
  return $raw | ConvertFrom-Json
}

$account = Invoke-JsonAz @(
  "storage", "account", "show",
  "--name", $StorageAccountName,
  "--resource-group", $ResourceGroup,
  "--query", "{publicNetworkAccess:publicNetworkAccess, defaultAction:networkRuleSet.defaultAction, web:primaryEndpoints.web}"
)

# When Front Door pulls from the origin over a shared private link, the storage
# account does not need a public endpoint to serve the site — and MCAPS
# governance force-writes publicNetworkAccess='Disabled' anyway. Treat that as
# the expected steady state instead of failing the whole health check.
$dataPlaneReachable = $account.publicNetworkAccess -eq "Enabled"
if (-not $dataPlaneReachable) {
  Write-Warning "Storage publicNetworkAccess is '$($account.publicNetworkAccess)'. The site is served through Front Door over a private link, so this is expected; control-plane blob checks will be skipped and publishing is blocked. See README.md -> 'Deploy path'."
}
Assert-Ok ($account.defaultAction -eq "Allow") "Storage network defaultAction is $($account.defaultAction), expected Allow."
Assert-Ok (-not [string]::IsNullOrWhiteSpace($account.web)) "Storage static website endpoint is missing."

if ($dataPlaneReachable) {
  $staticWebsite = Invoke-JsonAz @(
    "storage", "blob", "service-properties", "show",
    "--account-name", $StorageAccountName,
    "--auth-mode", "login",
    "--query", "staticWebsite"
  )

  Assert-Ok ($staticWebsite.enabled -eq $true) "Static Website is not enabled."
  Assert-Ok ($staticWebsite.indexDocument -eq "index.html") "Static Website indexDocument is $($staticWebsite.indexDocument), expected index.html."
  Assert-Ok ($staticWebsite.errorDocument_404Path -eq "404.html") "Static Website 404 document is $($staticWebsite.errorDocument_404Path), expected 404.html."
}

$requiredBlobs = @(
  "index.html",
  "app.js",
  "styles.css",
  "sw.js",
  "assets/seven-wonders/pdf/sky-garden.pdf",
  "assets/seven-wonders/pdf/olympia.pdf",
  "assets/seven-wonders/pdf/artemis-temple.pdf",
  "assets/seven-wonders/pdf/mausoleum.pdf",
  "assets/seven-wonders/pdf/rhodes.pdf",
  "assets/seven-wonders/pdf/alexandria.pdf",
  "assets/seven-wonders/pdf/new-journey.pdf",
  "assets/seven-wonders/sky-garden/page-16.jpg",
  "assets/seven-wonders/sky-garden/page-17.jpg",
  "assets/seven-wonders/olympia/cover.jpg",
  "assets/seven-wonders/olympia/page-12.jpg",
  "assets/seven-wonders/olympia/page-14.jpg",
  "assets/seven-wonders/artemis-temple/page-02.jpg",
  "assets/seven-wonders/artemis-temple/page-06.jpg",
  "assets/seven-wonders/artemis-temple/page-12.jpg",
  "assets/seven-wonders/artemis-temple/page-15.jpg",
  "assets/seven-wonders/artemis-temple/page-16.jpg",
  "assets/seven-wonders/mausoleum/page-16.jpg",
  "assets/seven-wonders/rhodes/cover.jpg",
  "assets/seven-wonders/rhodes/page-17.jpg",
  "assets/seven-wonders/rhodes/page-24.jpg",
  "assets/seven-wonders/alexandria/cover.jpg",
  "assets/seven-wonders/alexandria/page-22.jpg",
  "assets/seven-wonders/alexandria/page-24.jpg",
  "assets/seven-wonders/new-journey/cover.jpg",
  "assets/seven-wonders/new-journey/page-16.jpg"
)

if ($dataPlaneReachable) {
  foreach ($blobName in $requiredBlobs) {
    $exists = & az storage blob exists `
      --account-name $StorageAccountName `
      --auth-mode login `
      --container-name '$web' `
      --name $blobName `
      --query "exists" `
      -o tsv
    if ($LASTEXITCODE -ne 0) {
      throw "Failed to check blob existence: $blobName"
    }
    Assert-Ok ($exists -eq "true") "Required blob is missing from `$web: $blobName"
  }
}
else {
  Write-Warning "Skipped $($requiredBlobs.Count) blob existence checks (storage data plane unreachable). The HTTP probes below still verify the same content through Front Door."
}

$relativeHttpChecks = @(
  @{ Path = ""; Contains = "<!doctype html>" },
  @{ Path = "/"; Contains = "<!doctype html>" },
  @{ Path = "/index.html"; Contains = "<!doctype html>" },
  @{ Path = "/app.js"; Contains = "星空指引新的旅程" },
  @{ Path = "/sw.js"; Contains = "comic-reader-20260624-scrolltop-v7" },
  @{ Path = "/assets/seven-wonders/pdf/sky-garden.pdf"; Contains = $null },
  @{ Path = "/assets/seven-wonders/pdf/olympia.pdf"; Contains = $null },
  @{ Path = "/assets/seven-wonders/pdf/artemis-temple.pdf"; Contains = $null },
  @{ Path = "/assets/seven-wonders/pdf/mausoleum.pdf"; Contains = $null },
  @{ Path = "/assets/seven-wonders/pdf/rhodes.pdf"; Contains = $null },
  @{ Path = "/assets/seven-wonders/pdf/alexandria.pdf"; Contains = $null },
  @{ Path = "/assets/seven-wonders/pdf/new-journey.pdf"; Contains = $null },
  @{ Path = "/assets/seven-wonders/sky-garden/page-16.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/sky-garden/page-17.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/olympia/cover.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/olympia/page-12.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/olympia/page-14.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/artemis-temple/page-02.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/artemis-temple/page-06.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/artemis-temple/page-12.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/artemis-temple/page-15.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/artemis-temple/page-16.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/mausoleum/page-16.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/rhodes/cover.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/rhodes/page-17.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/rhodes/page-24.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/alexandria/cover.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/alexandria/page-22.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/alexandria/page-24.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/new-journey/cover.jpg"; Contains = $null },
  @{ Path = "/assets/seven-wonders/new-journey/page-16.jpg"; Contains = $null }
)

function Test-WebsiteHttpChecks {
  param(
    [string]$BaseWebsiteUrl,
    [string]$Label,
    [switch]$Optional
  )

  $baseUrl = $BaseWebsiteUrl.TrimEnd("/")
  $stamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

  foreach ($check in $relativeHttpChecks) {
    $url = "$baseUrl$($check.Path)"
    $probeUrl = "{0}?health={1}" -f $url, $stamp
    $method = if ($check.Contains) { "Get" } else { "Head" }
    try {
      $response = Invoke-WebRequest -Uri $probeUrl -UseBasicParsing -Method $method -TimeoutSec 30
    } catch {
      $message = "$Label HTTP check failed: $url could not be reached. $($_.Exception.Message)"
      if ($Optional) {
        Write-Warning $message
        return $false
      }
      throw $message
    }
    Assert-Ok ([int]$response.StatusCode -eq 200) "$Label HTTP check failed: $url returned $($response.StatusCode)."
    if ($check.Contains) {
      Assert-Ok ($response.Content.Contains($check.Contains)) "$Label HTTP content check failed: $url did not contain expected marker."
    }
  }

  Write-Host "$Label health check passed: $baseUrl"
  return $true
}

$requiredWebsiteUrls = @($WebsiteUrl)
foreach ($additionalUrl in $AdditionalWebsiteUrls) {
  if (-not [string]::IsNullOrWhiteSpace($additionalUrl)) {
    $requiredWebsiteUrls += $additionalUrl
  }
}

$requiredWebsiteUrls = @($requiredWebsiteUrls |
  Where-Object { -not [string]::IsNullOrWhiteSpace($_) } |
  Select-Object -Unique)

for ($i = 0; $i -lt $requiredWebsiteUrls.Count; $i++) {
  $label = if ($i -eq 0) { "Primary website" } else { "Additional website" }
  [void](Test-WebsiteHttpChecks -BaseWebsiteUrl $requiredWebsiteUrls[$i] -Label $label)
}

foreach ($optionalUrl in $OptionalWebsiteUrls) {
  if (-not [string]::IsNullOrWhiteSpace($optionalUrl) -and $requiredWebsiteUrls -notcontains $optionalUrl) {
    if (-not $dataPlaneReachable) {
      # The origin is private-link only. Probing it from here always returns
      # 404 WebContentNotFound (the static website endpoint masks the network
      # rejection as "missing content"), which is expected — not a signal.
      # Emitting a warning every run just trains people to ignore warnings.
      Write-Host "Skipped optional direct Azure Static Website probe ($optionalUrl): origin is reachable only over the Front Door shared private link. A 404 there means 'blocked at the network gate', not 'content missing' — see README.md."
      continue
    }
    [void](Test-WebsiteHttpChecks -BaseWebsiteUrl $optionalUrl -Label "Optional direct Azure Static Website" -Optional)
  }
}

