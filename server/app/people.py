"""账号资料、借用者名单、反馈，以及管理端对同一批账号的修改。"""

from __future__ import annotations

import secrets
import sqlite3
from datetime import datetime
from typing import Optional, Union

from app.conduct import blacklist_active, blacklist_label, settle
from app.db import hash_password
from app.rules import BEIJING, format_beijing

LOGIN_FAILED = "登录失败"
NEED_TITLE = "请填写标题"
NEED_CONTENT = "请填写反馈内容"


def profile(connection: sqlite3.Connection, account: str, now: Optional[datetime] = None) -> Optional[dict[str, object]]:
    moment = now or datetime.now(BEIJING)
    settle(connection, moment)
    row = connection.execute("SELECT * FROM accounts WHERE account = ?", (account,)).fetchone()
    if row is None or int(row["disabled"]) == 1:
        return None
    return _public_account(row, moment)


def update_qq(connection: sqlite3.Connection, account: str, qq: str) -> Optional[dict[str, object]]:
    cleaned = qq.strip()
    if cleaned == "" or not cleaned.isdigit() or len(cleaned) > 11:
        return None
    connection.execute("UPDATE accounts SET qq = ? WHERE account = ?", (cleaned, account))
    connection.commit()
    return profile(connection, account)


def borrowers(connection: sqlite3.Connection, now: Optional[datetime] = None) -> list[dict[str, object]]:
    moment = now or datetime.now(BEIJING)
    settle(connection, moment)
    rows = connection.execute(
        """
        SELECT account, name, qq, blacklist_until, violation_count, disabled
        FROM accounts
        WHERE disabled = 0
        ORDER BY role DESC, account
        """
    ).fetchall()
    people = []
    for row in rows:
        people.append(
            {
                "account": str(row["account"]),
                "name": str(row["name"]),
                "qq": str(row["qq"] or ""),
                "blacklist": blacklist_active(row, moment),
            }
        )
    return people


def list_feedback(connection: sqlite3.Connection, account: Optional[str]) -> list[dict[str, object]]:
    if account is None:
        rows = connection.execute(
            """
            SELECT feedback.*, accounts.name AS owner_name
            FROM feedback
            LEFT JOIN accounts ON accounts.account = feedback.account
            ORDER BY created_at DESC
            """
        ).fetchall()
    else:
        rows = connection.execute(
            """
            SELECT feedback.*, accounts.name AS owner_name
            FROM feedback
            LEFT JOIN accounts ON accounts.account = feedback.account
            WHERE feedback.account = ?
            ORDER BY created_at DESC
            """,
            (account,),
        ).fetchall()
    return [_feedback_row(row) for row in rows]


def add_feedback(connection: sqlite3.Connection, account: str, fields: dict[str, object], now: datetime) -> tuple[int, dict[str, object]]:
    title = _text(fields.get("title"))
    content = _text(fields.get("content"))
    if title == "":
        return 400, {"message": NEED_TITLE}
    if content == "":
        return 400, {"message": NEED_CONTENT}
    phone = _text(fields.get("phone"))
    images = fields.get("image_count")
    count = images if isinstance(images, int) and 0 <= images <= 4 else 0
    new_id = "f" + secrets.token_hex(8)
    connection.execute(
        """
        INSERT INTO feedback (id, account, title, content, phone, image_count, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, '待处理', ?)
        """,
        (new_id, account, title, content, phone, count, format_beijing(now)),
    )
    connection.commit()
    return 201, {"id": new_id, "title": title, "content": content, "phone": phone, "image_count": count, "status": "待处理"}


def decide_feedback(connection: sqlite3.Connection, feedback_id: str, status: str) -> tuple[int, dict[str, object]]:
    if status not in ("已通过", "已驳回"):
        return 400, {"message": "请选择已通过或已驳回"}
    row = connection.execute("SELECT status FROM feedback WHERE id = ?", (feedback_id,)).fetchone()
    if row is None:
        return 400, {"message": "反馈不存在"}
    if str(row["status"]) != "待处理":
        return 400, {"message": "这条反馈已经处理过"}
    connection.execute("UPDATE feedback SET status = ? WHERE id = ?", (status, feedback_id))
    connection.commit()
    return 200, {"ok": True}


def list_accounts(connection: sqlite3.Connection, now: Optional[datetime] = None) -> list[dict[str, object]]:
    moment = now or datetime.now(BEIJING)
    settle(connection, moment)
    rows = connection.execute(
        "SELECT * FROM accounts ORDER BY role DESC, account"
    ).fetchall()
    return [_admin_account(row, moment) for row in rows]


def set_disabled(connection: sqlite3.Connection, account: str, disabled: bool) -> tuple[int, dict[str, object]]:
    if account_row(connection, account) is None:
        return 400, {"message": "账号不存在"}
    connection.execute("UPDATE accounts SET disabled = ? WHERE account = ?", (1 if disabled else 0, account))
    if disabled:
        connection.execute("DELETE FROM sessions WHERE account = ?", (account,))
    connection.commit()
    return 200, {"ok": True}


def reset_password(connection: sqlite3.Connection, account: str) -> tuple[int, dict[str, object]]:
    if account_row(connection, account) is None:
        return 400, {"message": "账号不存在"}
    password_hash, salt = hash_password("reset-pass")
    connection.execute(
        """
        UPDATE accounts
        SET password_hash = ?, password_salt = ?, password_reset = 1
        WHERE account = ?
        """,
        (password_hash, salt, account),
    )
    connection.execute("DELETE FROM sessions WHERE account = ?", (account,))
    connection.commit()
    return 200, {"ok": True, "password": "reset-pass"}


def set_student_admin(connection: sqlite3.Connection, account: str, appointed: bool) -> tuple[int, dict[str, object]]:
    row = account_row(connection, account)
    if row is None or str(row["role"]) != "student":
        return 400, {"message": "只能指定学生"}
    connection.execute(
        "UPDATE accounts SET is_student_admin = ? WHERE account = ?",
        (1 if appointed else 0, account),
    )
    connection.commit()
    return 200, {"ok": True}


def clear_term(connection: sqlite3.Connection) -> dict[str, object]:
    connection.execute("UPDATE accounts SET violation_count = 0")
    connection.commit()
    total = connection.execute("SELECT COALESCE(SUM(violation_count), 0) AS n FROM accounts").fetchone()
    return {"ok": True, "notice": "已清零", "total": int(total["n"])}


def account_row(connection: sqlite3.Connection, account: str) -> Optional[sqlite3.Row]:
    return connection.execute("SELECT * FROM accounts WHERE account = ?", (account,)).fetchone()


def _public_account(row: sqlite3.Row, now: datetime) -> dict[str, object]:
    return {
        "account": str(row["account"]),
        "name": str(row["name"]),
        "qq": str(row["qq"] or ""),
        "role": str(row["role"]),
        "is_student_admin": bool(row["is_student_admin"]),
        "violations": int(row["violation_count"]),
        "blacklist": blacklist_label(row, now),
    }


def _admin_account(row: sqlite3.Row, now: datetime) -> dict[str, object]:
    body = _public_account(row, now)
    body.update(
        {
            "disabled": bool(row["disabled"]),
            "can_book": str(row["role"]) == "teacher" or bool(row["is_student_admin"]),
            "reset": bool(row["password_reset"]),
            "role_label": "教师" if str(row["role"]) == "teacher" else "学生",
            "suspended": blacklist_active(row, now),
        }
    )
    return body


def _feedback_row(row: sqlite3.Row) -> dict[str, object]:
    return {
        "id": str(row["id"]),
        "account": str(row["account"]),
        "name": str(row["owner_name"] or ""),
        "title": str(row["title"]),
        "content": str(row["content"]),
        "phone": str(row["phone"] or ""),
        "image_count": int(row["image_count"]),
        "status": str(row["status"]),
    }


def _text(value: object) -> str:
    if not isinstance(value, str):
        return ""
    return value.strip()


def reservations_on(connection: sqlite3.Connection, day: str, now: datetime) -> Union[list[dict[str, object]], str]:
    if len(day) != 10:
        return "时间不合法"
    settle(connection, now)
    start = day + "T00:00+08:00"
    end = day + "T23:59+08:00"
    rows = connection.execute(
        """
        SELECT * FROM reservations
        WHERE start_at >= ? AND start_at <= ?
        ORDER BY start_at
        """,
        (start, end),
    ).fetchall()
    items = []
    for row in rows:
        items.append(
            {
                "id": str(row["id"]),
                "room": str(row["room"]),
                "start": str(row["start_at"]),
                "end": str(row["end_at"]),
                "booker_name": str(row["booker_name"]),
                "booker_account": str(row["booker_account"] or ""),
                "qq": str(row["qq"]),
                "reason": str(row["reason"]),
                "status": str(row["status"]),
                "violation": bool(row["violation_marked"]),
                "release_reason": str(row["release_reason"] or ""),
                "release_by": str(row["release_by"] or ""),
                "release_at": str(row["release_at"] or ""),
            }
        )
    return items
