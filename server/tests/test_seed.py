import sqlite3
from pathlib import Path

from app.db import connect, init_db, verify_password
from app.seed import ACCOUNTS, PLAN, ROOMS, seed


def test_seed_writes_accounts_rooms_and_one_reservation(tmp_path: Path) -> None:
    connection = connect(str(tmp_path / "app.db"))
    init_db(connection)
    seed(connection)

    assert _count(connection, "accounts") == len(ACCOUNTS)
    assert _count(connection, "rooms") == len(ROOMS)
    assert _count(connection, "reservations") >= len(PLAN)

    teacher = connection.execute("SELECT * FROM accounts WHERE account = 'T1001'").fetchone()
    assert teacher["name"] == "张老师"
    assert teacher["qq"] == "10086001"
    assert teacher["role"] == "teacher"
    assert teacher["is_student_admin"] == 0
    assert teacher["disabled"] == 0
    assert teacher["wechat_id"] is None
    assert verify_password("teacher-pass", teacher["password_hash"], teacher["password_salt"])
    assert not verify_password("wrong", teacher["password_hash"], teacher["password_salt"])
    assert "teacher-pass" not in teacher["password_hash"]

    student = connection.execute("SELECT * FROM accounts WHERE account = 'S2001'").fetchone()
    admin = connection.execute("SELECT * FROM accounts WHERE account = 'S2002'").fetchone()
    assert student["is_student_admin"] == 0
    assert admin["is_student_admin"] == 1
    assert verify_password("student-pass", student["password_hash"], student["password_salt"])

    room = connection.execute("SELECT * FROM rooms WHERE name = '7091'").fetchone()
    assert room["room_type"] == "待确认"
    assert room["capacity"] == 10
    assert room["capacity_label"] == "10人以内"
    assert room["bookable"] == 1
    assert room["qr_code"] == "7091"
    assert room["door_password"] == "70911234#"

    small = connection.execute("SELECT capacity, capacity_label FROM rooms WHERE name = '7060'").fetchone()
    assert small["capacity"] == 8
    assert small["capacity_label"] == "8人以内"
    interview = connection.execute("SELECT room_type, capacity_label, bookable FROM rooms WHERE name = '7117'").fetchone()
    assert interview["room_type"] == "面试厅"
    assert interview["capacity_label"] == "面试厅"
    assert interview["bookable"] == 0

    closed = {row["name"] for row in connection.execute("SELECT name FROM rooms WHERE bookable = 0")}
    assert closed == {"7117"}

    booking = connection.execute("SELECT booker_account, reason, status FROM reservations WHERE id = 'd01'").fetchone()
    assert booking["booker_account"] == "S2001"
    assert booking["reason"] == "答疑"
    assert booking["status"] == "未签到"


def test_seed_does_not_duplicate(tmp_path: Path) -> None:
    connection = connect(str(tmp_path / "app.db"))
    init_db(connection)
    seed(connection)
    seed(connection)
    assert _count(connection, "accounts") == len(ACCOUNTS)
    assert _count(connection, "rooms") == len(ROOMS)
    assert _count(connection, "reservations") >= len(PLAN)


def test_reservation_requires_a_known_room(tmp_path: Path) -> None:
    connection = connect(str(tmp_path / "app.db"))
    init_db(connection)
    seed(connection)
    try:
        connection.execute(
            """
            INSERT INTO reservations (
                id, account, booker_name, qq, room, reason, start_at, end_at, status
            ) VALUES ('r2', 'T1001', '张老师', '10086001', '不存在', '事由',
                      '2026-12-04T09:00+08:00', '2026-12-04T10:00+08:00', '未签到')
            """
        )
    except sqlite3.IntegrityError:
        return
    raise AssertionError("未知教室不应写入预约")


def _count(connection: sqlite3.Connection, table: str) -> int:
    row = connection.execute(f"SELECT COUNT(*) AS n FROM {table}").fetchone()
    return int(row["n"])
