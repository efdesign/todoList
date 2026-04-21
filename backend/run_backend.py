from __future__ import annotations

import os
import subprocess
import sys


def main() -> int:
    port = os.environ.get("TODO_BACKEND_PORT", os.environ.get("BACKEND_PORT", "8000"))
    command = [
        sys.executable,
        "-m",
        "uvicorn",
        "app.main:app",
        "--host",
        "127.0.0.1",
        "--port",
        port,
        "--reload",
    ]
    return subprocess.call(command)


if __name__ == "__main__":
    raise SystemExit(main())
