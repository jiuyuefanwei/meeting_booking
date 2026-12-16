"""登录适配器。本期核对本地账号，以后可整段换成学校统一身份认证。"""

from __future__ import annotations

import secrets
import sqlite3
from typing import Optional

from app.db import verify_password

LOGIN_FAILED = "登录失败"


def init_sessions(connection: sqlite3.Connection) -> None:
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            account TEXT NOT NULL REFERENCES accounts(account)
        )
        """
    )
    connection.commit()


def login(connection: sqlite3.Connection, account: str, password: str) -> Optional[dict[str, object]]:
    row = connection.execute(
        """
        SELECT account, name, qq, role, is_student_admin, disabled, password_hash, password_salt
        FROM accounts WHERE account = ?
        """,
        (account,),
    ).fetchone()
    if row is None or int(row["disabled"]) == 1:
        return None
    if not verify_password(password, str(row["password_hash"]), str(row["password_salt"])):
        return None
    token = secrets.token_urlsafe(32)
    connection.execute(
        "INSERT INTO sessions (token, account) VALUES (?, ?)",
        (token, account),
    )
    connection.commit()
    return {
        "token": token,
        "account": str(row["account"]),
        "name": str(row["name"]),
        "role": str(row["role"]),
        "is_student_admin": bool(row["is_student_admin"]),
        "qq": str(row["qq"] or ""),
    }


def logout(connection: sqlite3.Connection, token: str) -> bool:
    cursor = connection.execute("DELETE FROM sessions WHERE token = ?", (token,))
    connection.commit()
    return cursor.rowcount == 1


def admin_login(connection: sqlite3.Connection, account: str, password: str) -> Optional[dict[str, object]]:
    row = connection.execute(
        "SELECT account, name, password_hash, password_salt FROM admins WHERE account = ?",
        (account,),
    ).fetchone()
    if row is None or not verify_password(password, str(row["password_hash"]), str(row["password_salt"])):
        return None
    token = secrets.token_urlsafe(32)
    connection.execute(
        "INSERT INTO admin_sessions (token, account) VALUES (?, ?)",
        (token, account),
    )
    connection.commit()
    return {"token": token, "account": str(row["account"]), "name": str(row["name"])}


def admin_for_token(connection: sqlite3.Connection, token: str) -> Optional[str]:
    row = connection.execute(
        "SELECT account FROM admin_sessions WHERE token = ?",
        (token,),
    ).fetchone()
    if row is None:
        return None
    return str(row["account"])


def account_for_token(connection: sqlite3.Connection, token: str) -> Optional[str]:
    row = connection.execute(
        "SELECT account FROM sessions WHERE token = ?",
        (token,),
    ).fetchone()
    if row is None:
        return None
    return str(row["account"])
