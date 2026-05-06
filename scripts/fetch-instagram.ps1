$ErrorActionPreference = "Stop"

function Get-EnvValue([string]$Name) {
  $value = [Environment]::GetEnvironmentVariable($Name)
  if ($null -eq $value -or $value.Trim().Length -eq 0) { return $null }
  return $value.Trim()
}

function Import-DotEnv([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { return }
  Get-Content -LiteralPath $Path | ForEach-Object {
    $line = $_.Trim()
    if ($line.Length -eq 0 -or $line.StartsWith("#")) { return }
    $parts = $line.Split("=", 2)
    if ($parts.Length -ne 2) { return }
    $key = $parts[0].Trim()
    $value = $parts[1].Trim()
    if ($key.Length -eq 0) { return }
    [Environment]::SetEnvironmentVariable($key, $value)
  }
}

Import-DotEnv (Join-Path $PSScriptRoot "..\.env")

$accessToken = Get-EnvValue "INSTAGRAM_ACCESS_TOKEN"
if (-not $accessToken) {
  throw "Missing INSTAGRAM_ACCESS_TOKEN. Create an Instagram Basic Display token and set it in .env."
}

$limit = 25
$fields = "id,caption,media_type,media_url,permalink,thumbnail_url,timestamp"
$url = "https://graph.instagram.com/me/media?fields=$fields&limit=$limit&access_token=$accessToken"

$all = @()
while ($url -and $all.Count -lt 50) {
  $response = Invoke-RestMethod -Uri $url -Method Get
  if ($response.data) {
    $all += $response.data
  }
  $url = $response.paging.next
}

$posts = $all |
  Where-Object { $_.permalink -and ($_.media_url -or $_.thumbnail_url) } |
  Sort-Object { [datetime]$_.timestamp } -Descending |
  Select-Object -First 4

$outDir = Join-Path $PSScriptRoot "..\assets\data"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$payload = [ordered]@{
  generated_at = (Get-Date).ToString("o")
  profile_url = "https://www.instagram.com/tavolonatureandtourism/?__pwa=1"
  posts = @($posts)
}

$outPath = Join-Path $outDir "instagram.json"
$payload | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $outPath -Encoding UTF8

Write-Host "Wrote $outPath"
