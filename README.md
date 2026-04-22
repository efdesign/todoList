

https://github.com/user-attachments/assets/b0e5b299-1f19-4bd0-8595-f12f13418641

# Daily Todo App

A compact daily task manager with:
- Angular frontend (signals-based UI)
- FastAPI backend
- SQLite storage
- Day-based grouping and filtering
- Windows launcher with tray integration

## Requirements (Windows)
- Windows 10/11
- Python 3.11+ (or bundled `.venv`)
- Node.js 20+
- Corepack enabled (`corepack enable`)

## Quick Start on Windows
1. Open PowerShell in the repository root.
2. Allow script execution for this shell session:
   `Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned`
3. Launch the app:
   `./launch.ps1`

The launcher starts backend and frontend, then opens tray controls. Use the tray menu to open the app URL and stop services.

## Optional Launch Mode
- Skip first-run database cloning:
  `./launch.ps1 --prod`

## Manual Run (without tray)
Backend:
1. `cd backend`
2. `python -m pip install -r requirements.txt`
3. `python run_backend.py`

Frontend:
1. `cd frontend`
2. `corepack pnpm install`
3. `corepack pnpm start`

## Demo Video
A demo export location is reserved in the `demo` folder.
- Placeholder: `demo/demo.mp4.placeholder.txt`
- Expected final file name: `demo/demo.mp4`
