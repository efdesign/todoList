$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

if (-not (Test-Path "$root\.venv")) {
    python -m venv .venv
}

& "$root\.venv\Scripts\python.exe" -m pip install -r "$root\backend\requirements.txt"
Start-Process -FilePath "$root\.venv\Scripts\python.exe" -ArgumentList @("tray.py") -WorkingDirectory $root