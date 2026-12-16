"""占用查询、提交预约、我的预约。"""

from __future__ import annotations

import secrets
import sqlite3
from datetime import datetime, timedelta
from typing import Optional, Union

from app.conduct import (
    CANNOT_CANCEL,
    CANNOT_CHECKIN,
    NOT_SELECTABLE,
    TOO_EARLY,
    TOO_LATE,
    WRONG_ROOM,
    add_violation,
    blacklist_active,
    settle,
)
from app.rules import BEIJING, format_beijing, parse_beijing, time_error

OCCUPIED = "该时段已被占用"
NO_PERMISSION = "还没有预约权限"
BAD_TIME = "时间不合法"
NEED_REASON = "请填写借用原因"
CLOSED = "暂不开放"
NEED_QQ = "请填写QQ"
NEED_BOOKER = "请填写借用者"
LOGIN_FAILED = "登录失败"
NEED_CAUSE = "请填写原因"


def list_occupancy(
    connection: sqlite3.Connection, room: str, start: str, end: str, now: Optional[datetime] = None
) -> Union[list[dict[str, object]], str]:
    settle(connection, now or datetime.now(BEIJING))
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
    settle(connection, now)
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
        booker = _borrower(connection, fields, now)
        if isinstance(booker, str):
            connection.rollback()
            return 400, {"message": booker}
        booker_name = str(booker["name"])
        qq = _text(fields.get("qq")) or str(booker["qq"] or "")
        reason = _text(fields.get("reason"))
        connection.execute(
            """
            INSERT INTO reservations (
                id, account, booker_account, booker_name, qq, room, reason, start_at, end_at, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '未签到')
            """,
            (new_id, account, str(booker["account"]), booker_name, qq, room, reason, start_text, end_text),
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


def list_mine(connection: sqlite3.Connection, account: str, now: Optional[datetime] = None) -> list[dict[str, object]]:
    moment = now or datetime.now(BEIJING)
    settle(connection, moment)
    rows = connection.execute(
        """
        SELECT reservations.id, reservations.room, reservations.reason, reservations.start_at,
               reservations.end_at, reservations.status, rooms.door_password
        FROM reservations
        LEFT JOIN rooms ON rooms.name = reservations.room
        WHERE reservations.booker_account = ?
           OR (reservations.booker_account IS NULL AND reservations.account = ?)
        ORDER BY reservations.start_at
        """,
        (account, account),
    ).fetchall()
    return [_mine_row(row, moment) for row in rows]


def cancel_reservation(
    connection: sqlite3.Connection, account: str, reservation_id: str, now: datetime
) -> tuple[int, dict[str, object]]:
    settle(connection, now)
    row = _owned(connection, reservation_id)
    if row is None or str(row["booker_account"] or row["account"]) != account:
        return 400, {"message": CANNOT_CANCEL}
    start = parse_beijing(str(row["start_at"]))
    if start is None or str(row["status"]) != "未签到" or now.astimezone(BEIJING) >= start + timedelta(minutes=15):
        return 400, {"message": CANNOT_CANCEL}
    connection.execute("UPDATE reservations SET status = '已取消' WHERE id = ?", (reservation_id,))
    connection.commit()
    return 200, {"ok": True}


def check_in(
    connection: sqlite3.Connection, account: str, reservation_id: str, room: str, now: datetime
) -> tuple[int, dict[str, object]]:
    settle(connection, now)
    row = _owned(connection, reservation_id)
    if row is None or str(row["booker_account"] or row["account"]) != account:
        return 400, {"message": CANNOT_CHECKIN}
    if room != str(row["room"]):
        return 400, {"message": WRONG_ROOM}
    start = parse_beijing(str(row["start_at"]))
    if start is None:
        return 400, {"message": CANNOT_CHECKIN}
    current = now.astimezone(BEIJING)
    if current < start:
        return 400, {"message": TOO_EARLY}
    if current >= start + timedelta(minutes=15):
        return 400, {"message": TOO_LATE}
    if str(row["status"]) != "未签到":
        return 400, {"message": CANNOT_CHECKIN}
    connection.execute("UPDATE reservations SET status = '使用中' WHERE id = ?", (reservation_id,))
    connection.commit()
    return 200, {"ok": True}


def force_release(
    connection: sqlite3.Connection,
    reservation_id: str,
    reason: str,
    mark: bool,
    operator: str,
    now: datetime,
) -> tuple[int, dict[str, object]]:
    settle(connection, now)
    if reason.strip() == "":
        return 400, {"message": NEED_CAUSE}
    row = _owned(connection, reservation_id)
    if row is None or str(row["status"]) not in ("未签到", "使用中"):
        return 400, {"message": "该预约已结束或已释放，不能强制释放"}
    end = parse_beijing(str(row["end_at"]))
    if end is None or end <= now.astimezone(BEIJING):
        return 400, {"message": "该预约已结束或已释放，不能强制释放"}
    borrower = str(row["booker_account"] or row["account"])
    connection.execute(
        """
        UPDATE reservations
        SET status = '已释放', release_reason = ?, release_by = ?, release_at = ?,
            violation_marked = ?
        WHERE id = ?
        """,
        (reason.strip(), operator, format_beijing(now), 1 if mark else 0, reservation_id),
    )
    if mark:
        add_violation(connection, borrower, now)
    connection.commit()
    return 200, {"ok": True}


def _reject_reason(
    connection: sqlite3.Connection,
    account: str,
    fields: dict[str, object],
    now: datetime,
) -> Optional[str]:
    owner = connection.execute(
        "SELECT role, is_student_admin, disabled, blacklist_until, violation_count FROM accounts WHERE account = ?",
        (account,),
    ).fetchone()
    if owner is None or int(owner["disabled"]) == 1:
        return LOGIN_FAILED
    if str(owner["role"]) == "student" and int(owner["is_student_admin"]) == 0:
        return NO_PERMISSION
    if blacklist_active(owner, now):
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


def _borrower(connection: sqlite3.Connection, fields: dict[str, object], now: datetime) -> Union[sqlite3.Row, str]:
    account = _text(fields.get("booker_account"))
    name = _text(fields.get("booker_name"))
    if account != "":
        row = connection.execute("SELECT * FROM accounts WHERE account = ?", (account,)).fetchone()
    elif name != "":
        found = connection.execute("SELECT * FROM accounts WHERE name = ?", (name,)).fetchall()
        row = found[0] if len(found) == 1 else None
    else:
        row = None
    if row is None or int(row["disabled"]) == 1 or (name != "" and str(row["name"]) != name):
        return NEED_BOOKER
    if blacklist_active(row, now):
        return NOT_SELECTABLE
    return row


def _owned(connection: sqlite3.Connection, reservation_id: str) -> Optional[sqlite3.Row]:
    return connection.execute("SELECT * FROM reservations WHERE id = ?", (reservation_id,)).fetchone()


def _mine_row(row: sqlite3.Row, now: datetime) -> dict[str, object]:
    status = str(row["status"])
    end = parse_beijing(str(row["end_at"]))
    visible = status in ("未签到", "使用中") and end is not None and end > now.astimezone(BEIJING)
    password = str(row["door_password"] or "") if visible else ""
    return {
        "id": str(row["id"]),
        "room": str(row["room"]),
        "reason": str(row["reason"]),
        "start": str(row["start_at"]),
        "end": str(row["end_at"]),
        "status": status,
        "door_password": password,
    }


def _text(value: object) -> str:
    if not isinstance(value, str):
        return ""
    return value.strip()
