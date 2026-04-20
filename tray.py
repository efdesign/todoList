from __future__ import annotations

import os
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

import pystray
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parent
FRONTEND_DIR = ROOT / "frontend"
BACKEND_DIR = ROOT / "backend"
APP_URL = "http://localhost:4200"


def npm_command() -> list[str]:
    if os.name == "nt":
        return ["cmd", "/c", "npm.cmd"]
    return ["npm"]


def create_icon() -> Image.Image:
    image = Image.new("RGB", (64, 64), "#111111")
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((10, 10, 54, 54), radius=12, fill="#f5f5f5")
    draw.rectangle((20, 20, 44, 44), fill="#111111")
    return image


def start_process(command: list[str], cwd: Path) -> subprocess.Popen[str]:
    creationflags = 0
    if os.name == "nt":
        creationflags = subprocess.CREATE_NEW_PROCESS_GROUP  # type: ignore[attr-defined]
    return subprocess.Popen(command, cwd=cwd, creationflags=creationflags)


def terminate_process_tree(process: subprocess.Popen[str]) -> None:
    if process.poll() is not None:
        return

    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/F", "/T", "/PID", str(process.pid)],
            check=False,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    else:
        process.terminate()


def main() -> None:
    backend = start_process([sys.executable, "run_backend.py"], BACKEND_DIR)
    frontend = start_process(npm_command() + ["run", "start", "--", "--host", "127.0.0.1", "--port", "4200"], FRONTEND_DIR)

    def open_app(_: pystray.Icon) -> None:
        webbrowser.open(APP_URL)

    def stop_app(_: pystray.Icon) -> None:
        for process in (frontend, backend):
            terminate_process_tree(process)
        icon.stop()

    icon = pystray.Icon(
        "daily-todo",
        create_icon(),
        "Daily Todo",
        menu=pystray.Menu(
            pystray.MenuItem("Open app", open_app, default=True),
            pystray.MenuItem("Exit", stop_app),
        ),
    )

    def monitor() -> None:
        while icon.visible:
            if backend.poll() is not None:
                icon.stop()
                break
            time.sleep(1)

    threading.Thread(target=monitor, daemon=True).start()
    icon.run()


if __name__ == "__main__":
    main()