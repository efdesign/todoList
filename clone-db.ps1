param(
    [string]$Source = (Join-Path $PSScriptRoot 'backend\data\todos.sqlite3')
)

$root = $PSScriptRoot
$sha1 = [System.Security.Cryptography.SHA1]::Create()
$bytes = [System.Text.Encoding]::UTF8.GetBytes($root)
$id = ($sha1.ComputeHash($bytes) | ForEach-Object { $_.ToString('x2') }) -join ''
$instanceId = $id.Substring(0, 12)
$destination = Join-Path $root (Join-Path '.todo-runtime' (Join-Path $instanceId 'todos.sqlite3'))

$sourcePath = Resolve-Path -LiteralPath $Source -ErrorAction SilentlyContinue
if (-not $sourcePath) {
    throw "Source database not found: $Source"
}

$destinationPath = Split-Path -Parent $destination
if (-not (Test-Path $destinationPath)) {
    New-Item -ItemType Directory -Path $destinationPath -Force | Out-Null
}

Copy-Item -LiteralPath $sourcePath.Path -Destination $destination -Force
Write-Output "Cloned $($sourcePath.Path) -> $destination"
