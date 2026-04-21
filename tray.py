from __future__ import annotations

import hashlib
import json
import os
import signal
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path
from shutil import which

import pystray
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parent
FRONTEND_DIR = ROOT / "frontend"
BACKEND_DIR = ROOT / "backend"
INSTANCE_ID = hashlib.sha1(str(ROOT).encode("utf-8")).hexdigest()[:12]
STATE_DIR = ROOT / ".todo-runtime" / INSTANCE_ID
STATE_FILE = STATE_DIR / "instance.json"
LEGACY_DB_PATH = BACKEND_DIR / "data" / "todos.sqlite3"


def pnpm_command() -> list[str]:
    for candidate in ("corepack.cmd", "corepack", "pnpm.cmd", "pnpm"):
        resolved = which(candidate)
        if resolved:
            if resolved.lower().endswith("corepack.cmd") or resolved.lower().endswith("corepack.exe"):
                return [resolved, "pnpm"]
            return [resolved]
    return ["corepack", "pnpm"]


def port_for(label: str, base: int, span: int) -> int:
    digest = hashlib.sha1(f"{ROOT}:{label}".encode("utf-8")).digest()
    return base + (int.from_bytes(digest[:4], "big") % span)


def workspace_ports() -> tuple[int, int]:
    return port_for("backend", 8000, 1000), port_for("frontend", 4200, 1000)


def is_running(pid: int) -> bool:
    try:
        os.kill(pid, 0)
    except OSError:
        return False
    return True


def kill_pid(pid: int) -> None:
    if not is_running(pid):
        return

    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/F", "/T", "/PID", str(pid)],
            check=False,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    else:
        os.kill(pid, signal.SIGTERM)


def load_instance_state() -> dict[str, object] | None:
    if not STATE_FILE.exists():
        return None
    return json.loads(STATE_FILE.read_text(encoding="utf-8"))


def write_instance_state(data: dict[str, object]) -> None:
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(data, indent=2, sort_keys=True), encoding="utf-8")


def remove_instance_state() -> None:
    if STATE_FILE.exists():
        STATE_FILE.unlink()


def cleanup_previous_instance() -> None:
    state = load_instance_state()
    if not state:
        return

    for key in ("tray_pid", "frontend_pid", "backend_pid"):
        pid = state.get(key)
        if isinstance(pid, int):
            kill_pid(pid)

    remove_instance_state()


def seed_runtime_database(db_path: Path) -> None:
    if db_path.exists() or not LEGACY_DB_PATH.exists():
        return

    db_path.parent.mkdir(parents=True, exist_ok=True)
    db_path.write_bytes(LEGACY_DB_PATH.read_bytes())


def create_icon() -> Image.Image:
    image = Image.new("RGB", (64, 64), "#111111")
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((10, 10, 54, 54), radius=12, fill="#f5f5f5")
    draw.rectangle((20, 20, 44, 44), fill="#111111")
    return image


def start_process(command: list[str], cwd: Path, env: dict[str, str]) -> subprocess.Popen[str]:
    creationflags = 0
    if os.name == "nt":
        creationflags = subprocess.CREATE_NEW_PROCESS_GROUP  # type: ignore[attr-defined]
    return subprocess.Popen(command, cwd=cwd, env={**os.environ, **env}, creationflags=creationflags)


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
    cleanup_previous_instance()
    backend_port, frontend_port = workspace_ports()
    app_url = f"http://127.0.0.1:{frontend_port}"
    db_path = STATE_DIR / "todos.sqlite3"
    env = {
        "TODO_BACKEND_PORT": str(backend_port),
        "TODO_DB_PATH": str(db_path),
        "TODO_FRONTEND_ORIGIN": app_url,
        "TODO_FRONTEND_PORT": str(frontend_port),
        "TODO_FRONTEND_URL": app_url,
    }
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    seed_runtime_database(db_path)

    backend = start_process([sys.executable, "run_backend.py"], BACKEND_DIR, env)
    frontend = start_process(
        pnpm_command() + ["exec", "ng", "serve", "--proxy-config", "proxy.conf.cjs", "--host", "127.0.0.1", "--port", str(frontend_port)],
        FRONTEND_DIR,
        env,
    )
    write_instance_state(
        {
            "backend_pid": backend.pid,
            "backend_port": backend_port,
            "db_path": str(db_path),
            "frontend_pid": frontend.pid,
            "frontend_port": frontend_port,
            "frontend_url": app_url,
            "tray_pid": os.getpid(),
        }
    )

    backend_url = f"http://127.0.0.1:{backend_port}"
    tooltip = (
        f"Daily Todo\n"
        f"Backend:   {backend_url}\n"
        f"Frontend:  {app_url}\n"
        f"Workspace: {ROOT}"
    )

    def open_app(_: pystray.Icon) -> None:
        webbrowser.open(app_url)

    def open_backend(_: pystray.Icon) -> None:
        webbrowser.open(backend_url)

    def stop_app(_: pystray.Icon) -> None:
        for process in (frontend, backend):
            terminate_process_tree(process)
        remove_instance_state()
        icon.stop()

    icon = pystray.Icon(
        "daily-todo",
        create_icon(),
        tooltip,
        menu=pystray.Menu(
            pystray.MenuItem("Open app", open_app, default=True),
            pystray.Menu.SEPARATOR,
            pystray.MenuItem(f"Frontend: {app_url}", open_app),
            pystray.MenuItem(f"Backend:  {backend_url}", open_backend),
            pystray.MenuItem(f"Workspace: {ROOT}", None, enabled=False),
            pystray.Menu.SEPARATOR,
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
    try:
        icon.run()
    finally:
        for process in (frontend, backend):
            terminate_process_tree(process)
        remove_instance_state()


if __name__ == "__main__":
    main()
