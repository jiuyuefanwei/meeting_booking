"""占用查询、提交预约、我的预约。"""

from __future__ import annotations

import secrets
import sqlite3
from datetime import datetime
from typing import Optional, Union

from app.rules import format_beijing, parse_beijing, time_error

OCCUPIED = "该时段已被占用"
NO_PERMISSION = "还没有预约权限"
BAD_TIME = "时间不合法"
NEED_REASON = "请填写借用原因"
CLOSED = "暂不开放"
NEED_QQ = "请填写QQ"
NEED_BOOKER = "请填写借用者"
LOGIN_FAILED = "登录失败"


def list_occupancy(
    connection: sqlite3.Connection, room: str, start: str, end: str
) -> Union[list[dict[str, object]], str]:
    parsed_start = parse_beijing(start)
    parsed_end = parse_beijing(end)
    if parsed_start is None or parsed_end is None or parsed_end <= parsed_start:
        return BAD_TIME
    rows = connection.execute(
        """
        SELECT id, room, start_at, end_at, booker_name, qq, reason
        FROM reservations
        WHERE room = ?
          AND status NOT IN ('已取消', '已释放', '已结束')
          AND start_at < ?
          AND end_at > ?
        ORDER BY start_at
        """,
        (room, format_beijing(parsed_end), format_beijing(parsed_start)),
    ).fetchall()
    return [_public_row(row) for row in rows]


def create_reservation(
    connection: sqlite3.Connection,
    account: str,
    fields: dict[str, object],
    now: datetime,
) -> tuple[int, dict[str, object]]:
    connection.execute("BEGIN IMMEDIATE")
    try:
        message = _reject_reason(connection, account, fields, now)
        if message is not None:
            connection.rollback()
            return 400, {"message": message}
        start = parse_beijing(fields.get("start"))
        end = parse_beijing(fields.get("end"))
        if start is None or end is None:
            connection.rollback()
            return 400, {"message": BAD_TIME}
        start_text = format_beijing(start)
        end_text = format_beijing(end)
        room = str(fields.get("room"))
        overlap = connection.execute(
            """
            SELECT 1 FROM reservations
            WHERE room = ?
              AND status NOT IN ('已取消', '已释放', '已结束')
              AND start_at < ?
              AND end_at > ?
            """,
            (room, end_text, start_text),
        ).fetchone()
        if overlap is not None:
            connection.rollback()
            return 400, {"message": OCCUPIED}
        new_id = "r" + secrets.token_hex(8)
        booker_name = _text(fields.get("booker_name"))
        qq = _text(fields.get("qq"))
        reason = _text(fields.get("reason"))
        connection.execute(
            """
            INSERT INTO reservations (
                id, account, booker_name, qq, room, reason, start_at, end_at, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '未签到')
            """,
            (new_id, account, booker_name, qq, room, reason, start_text, end_text),
        )
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    return 201, {
        "id": new_id,
        "room": room,
        "start": start_text,
        "end": end_text,
        "booker_name": booker_name,
        "qq": qq,
        "reason": reason,
    }


def list_mine(connection: sqlite3.Connection, account: str) -> list[dict[str, object]]:
    rows = connection.execute(
        """
        SELECT id, room, reason, start_at, end_at, status
        FROM reservations
        WHERE account = ?
        ORDER BY start_at
        """,
        (account,),
    ).fetchall()
    return [
        {
            "id": str(row["id"]),
            "room": str(row["room"]),
            "reason": str(row["reason"]),
            "start": str(row["start_at"]),
            "end": str(row["end_at"]),
            "status": str(row["status"]),
        }
        for row in rows
    ]


def _reject_reason(
    connection: sqlite3.Connection,
    account: str,
    fields: dict[str, object],
    now: datetime,
) -> Optional[str]:
    owner = connection.execute(
        "SELECT role, is_student_admin, disabled FROM accounts WHERE account = ?",
        (account,),
    ).fetchone()
    if owner is None or int(owner["disabled"]) == 1:
        return LOGIN_FAILED
    if str(owner["role"]) == "student" and int(owner["is_student_admin"]) == 0:
        return NO_PERMISSION
    if _text(fields.get("booker_name")) == "":
        return NEED_BOOKER
    if _text(fields.get("qq")) == "":
        return NEED_QQ
    if _text(fields.get("reason")) == "":
        return NEED_REASON
    room_name = fields.get("room")
    if not isinstance(room_name, str) or room_name == "":
        return CLOSED
    room = connection.execute(
        "SELECT bookable FROM rooms WHERE name = ?",
        (room_name,),
    ).fetchone()
    if room is None or int(room["bookable"]) == 0:
        return CLOSED
    start = parse_beijing(fields.get("start"))
    end = parse_beijing(fields.get("end"))
    if start is None or end is None:
        return BAD_TIME
    return time_error(start, end, now)


def _public_row(row: sqlite3.Row) -> dict[str, object]:
    return {
        "id": str(row["id"]),
        "room": str(row["room"]),
        "start": str(row["start_at"]),
        "end": str(row["end_at"]),
        "booker_name": str(row["booker_name"]),
        "qq": str(row["qq"]),
        "reason": str(row["reason"]),
    }


def _text(value: object) -> str:
    if not isinstance(value, str):
        return ""
    return value.strip()
