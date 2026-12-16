"""违约、停约和到点结算。签到窗口与黑名单都从这里读同一份账号记录。"""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta
from typing import Optional

from app.rules import BEIJING, format_beijing

NOT_SELECTABLE = "该借用者当前不可选"
CANNOT_CHECKIN = "当前不能签到"
WRONG_ROOM = "空间不符"
TOO_EARLY = "未到签到时间"
TOO_LATE = "已超过签到时间"
CANNOT_CANCEL = "当前不能取消"


def blacklist_end(now: datetime) -> datetime:
    current = now.astimezone(BEIJING)
    target = current.date() + timedelta(days=7)
    return datetime(target.year, target.month, target.day, 0, 0, tzinfo=BEIJING)


def _until(value: object) -> Optional[datetime]:
    if not isinstance(value, str) or value == "":
        return None
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return None
    return parsed.astimezone(BEIJING)


def blacklist_active(row: sqlite3.Row, now: datetime) -> bool:
    until = _until(row["blacklist_until"])
    return until is not None and until > now.astimezone(BEIJING)


def blacklist_label(row: sqlite3.Row, now: datetime) -> str:
    until = _until(row["blacklist_until"])
    if until is None or until <= now.astimezone(BEIJING):
        return "未停约"
    return f"停约至{until.month}月{until.day}日"


def expire_blacklist(connection: sqlite3.Connection, now: datetime) -> None:
    current = now.astimezone(BEIJING)
    rows = connection.execute(
        "SELECT account, violation_count, blacklist_until FROM accounts WHERE blacklist_until IS NOT NULL"
    ).fetchall()
    for row in rows:
        until = _until(row["blacklist_until"])
        if until is None or until > current:
            continue
        count = int(row["violation_count"])
        if count >= 7:
            connection.execute(
                "UPDATE accounts SET violation_count = 0, blacklist_until = ? WHERE account = ?",
                (format_beijing(blacklist_end(current)), str(row["account"])),
            )
        else:
            connection.execute(
                "UPDATE accounts SET blacklist_until = NULL WHERE account = ?",
                (str(row["account"]),),
            )


def add_violation(connection: sqlite3.Connection, account: str, now: datetime) -> None:
    expire_blacklist(connection, now)
    row = connection.execute(
        "SELECT violation_count, blacklist_until FROM accounts WHERE account = ?",
        (account,),
    ).fetchone()
    if row is None:
        return
    count = int(row["violation_count"]) + 1
    if blacklist_active(row, now):
        connection.execute(
            "UPDATE accounts SET violation_count = ? WHERE account = ?",
            (count, account),
        )
        return
    if count >= 7:
        connection.execute(
            "UPDATE accounts SET violation_count = 0, blacklist_until = ? WHERE account = ?",
            (format_beijing(blacklist_end(now)), account),
        )
        return
    connection.execute(
        "UPDATE accounts SET violation_count = ? WHERE account = ?",
        (count, account),
    )


def settle(connection: sqlite3.Connection, now: datetime) -> None:
    current = now.astimezone(BEIJING)
    expire_blacklist(connection, current)
    pending = connection.execute(
        """
        SELECT id, booker_account, account, start_at
        FROM reservations
        WHERE status = '未签到'
        """
    ).fetchall()
    for row in pending:
        start = datetime.fromisoformat(str(row["start_at"])).astimezone(BEIJING)
        if current < start + timedelta(minutes=15):
            continue
        borrower = str(row["booker_account"] or row["account"])
        connection.execute(
            """
            UPDATE reservations
            SET status = '已释放', violation_marked = 1,
                release_reason = '超时未扫码', release_by = '系统', release_at = ?
            WHERE id = ? AND status = '未签到'
            """,
            (format_beijing(current), str(row["id"])),
        )
        add_violation(connection, borrower, current)
    connection.execute(
        """
        UPDATE reservations
        SET status = '已结束'
        WHERE status = '使用中' AND end_at <= ?
        """,
        (format_beijing(current),),
    )
    connection.commit()
