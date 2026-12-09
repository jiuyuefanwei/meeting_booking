"""教室清单。人数和类型筛选留在小程序，这里返回全部房间。"""

from __future__ import annotations

import sqlite3
from typing import Optional

from app.seed import ROOMS


def list_rooms(connection: sqlite3.Connection) -> list[dict[str, object]]:
    rows = connection.execute(
        "SELECT name, room_type, capacity, capacity_label, bookable FROM rooms"
    ).fetchall()
    by_name = {str(row["name"]): row for row in rows}
    rooms: list[dict[str, object]] = []
    for name, _room_type, _capacity, _label, _bookable in ROOMS:
        row = by_name[name]
        capacity: Optional[int] = None if row["capacity"] is None else int(row["capacity"])
        rooms.append(
            {
                "name": name,
                "room_type": str(row["room_type"]),
                "capacity": capacity,
                "capacity_label": str(row["capacity_label"]),
                "bookable": bool(row["bookable"]),
            }
        )
    return rooms
