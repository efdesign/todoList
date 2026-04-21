$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root
$python = Join-Path $root '.venv\Scripts\python.exe'
$uv = Join-Path $root '.venv\Scripts\uv.exe'
if (-not (Test-Path $python)) {
    $python = 'python'
}

$mode = if ($args.Count -gt 0) { $args[0] } else { '' }
if ($mode -ne '--prod') {
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'clone-db.ps1')
}

corepack pnpm --dir (Join-Path $root 'frontend') install

if (Test-Path $uv) {
    Start-Process -FilePath $uv -ArgumentList @(
        'run',
        '--directory',
        (Join-Path $root 'backend'),
        'python',
        (Join-Path $root 'tray.py')
    ) -WorkingDirectory $root
}
elseif (Get-Command uv -ErrorAction SilentlyContinue) {
    Start-Process -FilePath 'uv' -ArgumentList @(
        'run',
        '--directory',
        (Join-Path $root 'backend'),
        'python',
        (Join-Path $root 'tray.py')
    ) -WorkingDirectory $root
}
else {
    & "$python" -m pip install -r (Join-Path $root 'backend\requirements.txt')
    Start-Process -FilePath $python -ArgumentList @(
        (Join-Path $root 'tray.py')
    ) -WorkingDirectory $root
}
