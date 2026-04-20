@echo off
setlocal
set ROOT=%~dp0
if not exist "%ROOT%.venv" (
  py -m venv "%ROOT%.venv"
)
"%ROOT%.venv\Scripts\python.exe" -m pip install -r "%ROOT%backend\requirements.txt"
start "Daily Todo Tray" "%ROOT%.venv\Scripts\python.exe" "%ROOT%tray.py"