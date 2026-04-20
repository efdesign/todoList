@echo off
setlocal
set ROOT=%~dp0
if not exist "%ROOT%.venv" (
  py -m venv "%ROOT%.venv"
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -State Listen -LocalPort 8000,4200 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 0 } | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }; Get-CimInstance Win32_Process | Where-Object { ($_.CommandLine -like '*tray.py*' -or $_.CommandLine -like '*run_backend.py*' -or $_.CommandLine -like '*npm*run start*' -or $_.CommandLine -like '*angular*' -or ($_.Name -eq 'node.exe' -and $_.CommandLine -like '*frontend*')) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
"%ROOT%.venv\Scripts\python.exe" -m pip install -r "%ROOT%backend\requirements.txt"
start "Daily Todo Tray" "%ROOT%.venv\Scripts\python.exe" "%ROOT%tray.py"