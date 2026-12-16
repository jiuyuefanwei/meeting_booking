"""教室清单。人数和类型筛选留在小程序，这里返回全部房间。"""

from __future__ import annotations

import sqlite3
from typing import Optional

from app.seed import ROOMS


def list_rooms(connection: sqlite3.Connection) -> list[dict[str, object]]:
    rows = connection.execute(
        "SELECT name, room_type, capacity, capacity_label, bookable FROM rooms"
    ).fetchall()
    return [_public_room(row) for row in sorted(rows, key=lambda item: _order(str(item["name"])))]


def list_admin_rooms(connection: sqlite3.Connection) -> list[dict[str, object]]:
    rows = connection.execute("SELECT * FROM rooms").fetchall()
    rooms = []
    for row in sorted(rows, key=lambda item: _order(str(item["name"]))):
        body = _public_room(row)
        body["password"] = str(row["door_password"] or "")
        body["cover"] = str(row["cover"] or "")
        rooms.append(body)
    return rooms


def save_room(connection: sqlite3.Connection, fields: dict[str, object]) -> tuple[int, dict[str, object]]:
    original = _text(fields.get("original_name"))
    name = _text(fields.get("name"))
    room_type = _text(fields.get("room_type"))
    label = _text(fields.get("capacity_label"))
    if room_type not in ("待确认", "会议室", "面试厅"):
        return 400, {"message": "请选择有效的空间类型"}
    if name == "" or label == "":
        return 400, {"message": "请填写空间名称和人数说明"}
    fixed = original == "7117"
    if fixed and (name != "7117" or room_type != "面试厅" or fields.get("bookable") is True):
        return 400, {"message": "7117 是唯一的面试厅，且不可预约"}
    if not fixed and (room_type == "面试厅" or name in ("面试厅", "7117")):
        return 400, {"message": "7117 是唯一的面试厅，且不可预约"}
    capacity = fields.get("capacity")
    if fixed:
        capacity_value: Optional[int] = None
    elif capacity in ("", None):
        capacity_value = None
    elif isinstance(capacity, int) and capacity > 0:
        capacity_value = capacity
    elif isinstance(capacity, str) and capacity.isdigit() and int(capacity) > 0:
        capacity_value = int(capacity)
    else:
        return 400, {"message": "人数请填写正整数，未知时留空"}
    taken = connection.execute(
        "SELECT name FROM rooms WHERE name = ? AND name != ?",
        (name, original),
    ).fetchone()
    if taken is not None:
        return 400, {"message": "空间名称已存在"}
    bookable = False if fixed else fields.get("bookable") is True
    password = _text(fields.get("password"))
    cover = fields.get("cover") if isinstance(fields.get("cover"), str) else ""
    if original:
        current = connection.execute("SELECT cover, door_password FROM rooms WHERE name = ?", (original,)).fetchone()
        if current is None:
            return 400, {"message": "空间不存在，请重新打开"}
        if cover == "":
            cover = str(current["cover"] or "")
        if password == "":
            password = str(current["door_password"] or "")
        connection.execute(
            """
            UPDATE rooms
            SET name = ?, room_type = ?, capacity = ?, capacity_label = ?, bookable = ?,
                qr_code = ?, door_password = ?, cover = ?
            WHERE name = ?
            """,
            (name, room_type, capacity_value, label, 1 if bookable else 0, name, password, cover, original),
        )
        if name != original:
            connection.execute("UPDATE reservations SET room = ? WHERE room = ?", (name, original))
    else:
        connection.execute(
            """
            INSERT INTO rooms (name, room_type, capacity, capacity_label, bookable, qr_code, door_password, cover)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (name, room_type, capacity_value, label, 1 if bookable else 0, name, password, cover),
        )
    connection.commit()
    return 200, {"ok": True}


def _public_room(row: sqlite3.Row) -> dict[str, object]:
    capacity: Optional[int] = None if row["capacity"] is None else int(row["capacity"])
    return {
        "name": str(row["name"]),
        "room_type": str(row["room_type"]),
        "capacity": capacity,
        "capacity_label": str(row["capacity_label"]),
        "bookable": bool(row["bookable"]),
    }


def _order(name: str) -> tuple[int, str]:
    known = [item[0] for item in ROOMS]
    return (known.index(name) if name in known else len(known), name)


def _text(value: object) -> str:
    if not isinstance(value, str):
        return ""
    return value.strip()
