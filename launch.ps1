$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

if (-not (Test-Path "$root\.venv")) {
    python -m venv .venv
}

Get-NetTCPConnection -State Listen -LocalPort 8000,4200 -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    Where-Object { $_ -gt 0 } |
    ForEach-Object {
        Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
    }

Get-CimInstance Win32_Process |
    Where-Object {
        $_.CommandLine -like '*tray.py*' -or
        $_.CommandLine -like '*run_backend.py*' -or
        $_.CommandLine -like '*npm*run start*' -or
        $_.CommandLine -like '*angular*' -or
        ($_.Name -eq 'node.exe' -and $_.CommandLine -like '*frontend*')
    } |
    ForEach-Object {
        Stop-Process -Id $_.ProcessId -Force
    }

& "$root\.venv\Scripts\python.exe" -m pip install -r "$root\backend\requirements.txt"
Start-Process -FilePath "$root\.venv\Scripts\python.exe" -ArgumentList @("tray.py") -WorkingDirectory $root