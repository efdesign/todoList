@echo off
setlocal
set ROOT=%~dp0

uv sync --directory "%ROOT%backend"
corepack pnpm --dir "%ROOT%frontend" install

start "Daily Todo Tray" uv run --directory "%ROOT%backend" python "%ROOT%tray.py"
