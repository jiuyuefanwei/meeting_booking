"""账号、教室、预约三张表，以及密码散列。"""

from __future__ import annotations

import hashlib
import hmac
import secrets
import sqlite3
from typing import Optional

SCHEMA = """
CREATE TABLE IF NOT EXISTS accounts (
    account TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    qq TEXT,
    role TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
    is_student_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_student_admin IN (0, 1)),
    disabled INTEGER NOT NULL DEFAULT 0 CHECK (disabled IN (0, 1)),
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    wechat_id TEXT
);

CREATE TABLE IF NOT EXISTS rooms (
    name TEXT PRIMARY KEY,
    room_type TEXT NOT NULL,
    capacity INTEGER,
    capacity_label TEXT NOT NULL,
    bookable INTEGER NOT NULL CHECK (bookable IN (0, 1)),
    qr_code TEXT NOT NULL,
    door_password TEXT
);

CREATE TABLE IF NOT EXISTS reservations (
    id TEXT PRIMARY KEY,
    account TEXT NOT NULL REFERENCES accounts(account),
    booker_name TEXT NOT NULL,
    qq TEXT NOT NULL,
    room TEXT NOT NULL REFERENCES rooms(name),
    reason TEXT NOT NULL,
    start_at TEXT NOT NULL,
    end_at TEXT NOT NULL,
    status TEXT NOT NULL CHECK (
        status IN ('未签到', '使用中', '已取消', '已释放', '已结束')
    )
);

CREATE INDEX IF NOT EXISTS idx_reservations_room_time
    ON reservations (room, start_at, end_at);
"""


def connect(path: str) -> sqlite3.Connection:
    connection = sqlite3.connect(path)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db(connection: sqlite3.Connection) -> None:
    connection.execute("PRAGMA foreign_keys = ON")
    connection.executescript(SCHEMA)
    connection.commit()


def hash_password(password: str, salt: Optional[bytes] = None) -> tuple[str, str]:
    raw_salt = secrets.token_bytes(16) if salt is None else salt
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), raw_salt, 100_000)
    return digest.hex(), raw_salt.hex()


def verify_password(password: str, password_hash: str, salt_hex: str) -> bool:
    digest, _salt = hash_password(password, salt=bytes.fromhex(salt_hex))
    return hmac.compare_digest(digest, password_hash)
