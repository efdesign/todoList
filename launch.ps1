$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

uv sync --directory "$root\backend"
corepack pnpm --dir "$root\frontend" install

Start-Process -FilePath "uv" -ArgumentList @(
    "run",
    "--directory",
    "$root\backend",
    "python",
    "$root\tray.py"
) -WorkingDirectory $root
