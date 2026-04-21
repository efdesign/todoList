from __future__ import annotations

import os
import sqlite3
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data"
DB_PATH = Path(os.environ.get("TODO_DB_PATH", DATA_DIR / "todos.sqlite3"))
DEFAULT_ORIGINS = {
    "http://localhost:4200",
    "http://127.0.0.1:4200",
}

_BACKEND_PORT = os.environ.get("TODO_BACKEND_PORT", os.environ.get("BACKEND_PORT", "8000"))
_FRONTEND_PORT = os.environ.get("TODO_FRONTEND_PORT", os.environ.get("FRONTEND_PORT", "4200"))
_FRONTEND_URL = os.environ.get("TODO_FRONTEND_URL", f"http://127.0.0.1:{_FRONTEND_PORT}")
_BACKEND_URL = f"http://127.0.0.1:{_BACKEND_PORT}"


class TodoCreate(BaseModel):
    day: date
    title: str = Field(min_length=1, max_length=200)
    notes: str = Field(default="", max_length=1000)


class TodoUpdate(BaseModel):
    day: date | None = None
    title: str | None = Field(default=None, min_length=1, max_length=200)
    notes: str | None = Field(default=None, max_length=1000)
    done: bool | None = None


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database() -> None:
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS todos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                day TEXT NOT NULL,
                title TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                done INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )


def row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "day": row["day"],
        "title": row["title"],
        "notes": row["notes"],
        "done": bool(row["done"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def allowed_origins() -> list[str]:
    origins = set(DEFAULT_ORIGINS)
    frontend_origin = os.environ.get("TODO_FRONTEND_ORIGIN")
    if frontend_origin:
        origins.add(frontend_origin)

    extra_origins = os.environ.get("TODO_ALLOWED_ORIGINS", "")
    for origin in extra_origins.split(","):
        origin = origin.strip()
        if origin:
            origins.add(origin)

    return sorted(origins)


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_database()
    yield


app = FastAPI(title="Daily Todo API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/runtime")
def runtime() -> dict[str, str]:
    return {
        "backend_port": _BACKEND_PORT,
        "backend_url": _BACKEND_URL,
        "frontend_port": _FRONTEND_PORT,
        "frontend_url": _FRONTEND_URL,
    }


@app.get("/api/days")
def get_days() -> list[dict[str, Any]]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT day, COUNT(*) AS total, SUM(done) AS completed
            FROM todos
            GROUP BY day
            ORDER BY day DESC
            """
        ).fetchall()
    return [
        {"day": row["day"], "total": row["total"], "completed": row["completed"] or 0}
        for row in rows
    ]


@app.get("/api/todos")
def get_todos(day: date | None = None) -> list[dict[str, Any]]:
    query = "SELECT * FROM todos"
    params: tuple[Any, ...] = ()
    if day is not None:
        query += " WHERE day = ?"
        params = (day.isoformat(),)
    query += " ORDER BY day DESC, id DESC"
    with get_connection() as connection:
        rows = connection.execute(query, params).fetchall()
    return [row_to_dict(row) for row in rows]


@app.post("/api/todos", status_code=201)
def create_todo(payload: TodoCreate) -> dict[str, Any]:
    with get_connection() as connection:
        cursor = connection.execute(
            "INSERT INTO todos (day, title, notes) VALUES (?, ?, ?)",
            (payload.day.isoformat(), payload.title.strip(), payload.notes.strip()),
        )
        row = connection.execute("SELECT * FROM todos WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return row_to_dict(row)


@app.patch("/api/todos/{todo_id}")
async def update_todo(todo_id: int, request: Request) -> dict[str, Any]:
    payload = TodoUpdate.model_validate(await request.json())
    updates: list[str] = []
    values: list[Any] = []
    if payload.title is not None:
        updates.append("title = ?")
        values.append(payload.title.strip())
    if payload.day is not None:
        updates.append("day = ?")
        values.append(payload.day.isoformat())
    if payload.notes is not None:
        updates.append("notes = ?")
        values.append(payload.notes.strip())
    if payload.done is not None:
        updates.append("done = ?")
        values.append(1 if payload.done else 0)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided")
    updates.append("updated_at = CURRENT_TIMESTAMP")
    values.append(todo_id)
    with get_connection() as connection:
        result = connection.execute(
            f"UPDATE todos SET {', '.join(updates)} WHERE id = ?",
            values,
        )
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Todo not found")
        row = connection.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)).fetchone()
    return row_to_dict(row)


@app.delete("/api/todos/{todo_id}", status_code=204)
def delete_todo(todo_id: int) -> None:
    with get_connection() as connection:
        result = connection.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Todo not found")
