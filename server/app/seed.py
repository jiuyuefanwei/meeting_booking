"""写入演示账号、六间教室，以及从今天起散布的演示预约。"""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta
from typing import Optional

from app.db import hash_password
from app.rules import BEIJING, format_beijing

# 账号, 明文密码, 姓名, QQ, 角色, 是否学生管理员, 是否停用
ACCOUNTS: tuple[tuple[str, str, str, str, str, int, int], ...] = (
    ("T1001", "teacher-pass", "张老师", "10086001", "teacher", 0, 0),
    ("T1002", "teacher-pass", "李老师", "10086011", "teacher", 0, 0),
    ("T1003", "teacher-pass", "陈老师", "10086012", "teacher", 0, 0),
    ("S2001", "student-pass", "李同学", "10086002", "student", 0, 0),
    ("S2002", "student-pass", "王同学", "10086003", "student", 1, 0),
    ("S2003", "student-pass", "陈同学", "10086013", "student", 0, 0),
    ("S2005", "student-pass", "赵同学", "10086005", "student", 1, 0),
    ("S2006", "student-pass", "周同学", "10086006", "student", 0, 0),
    ("S2007", "student-pass", "吴同学", "10086007", "student", 0, 0),
    ("S2008", "student-pass", "孙同学", "10086008", "student", 0, 1),
)

ADMINS: tuple[tuple[str, str, str], ...] = (
    ("A1001", "admin-pass", "学院管理员"),
)

# 名称, 类型, 人数整数或空, 展示文字, 是否开放, 门锁密码
ROOMS: tuple[tuple[str, str, Optional[int], str, int, str], ...] = (
    ("7060", "待确认", 8, "8人以内", 1, "70601234#"),
    ("7081", "待确认", 10, "10人以内", 1, "70811234#"),
    ("7091", "待确认", 10, "10人以内", 1, "70911234#"),
    ("7119", "待确认", 70, "70人以内", 1, "71191234#"),
    ("7052", "会议室", 40, "40人以内", 1, "70521234#"),
    ("7117", "面试厅", None, "面试厅", 0, "71171234#"),
)

# 距今天的天数, 空间, 提交人, 借用者, 开始, 结束, 事由
PLAN: tuple[tuple[int, str, str, str, str, str, str], ...] = (
    (0, "7060", "T1002", "S2001", "14:00", "16:00", "答疑"),
    (0, "7081", "S2002", "S2002", "16:30", "18:00", "讨论"),
    (0, "7119", "T1003", "T1003", "19:00", "21:00", "讲座"),
    (1, "7091", "T1001", "S2006", "09:00", "11:00", "组会"),
    (1, "7052", "S2005", "S2005", "14:00", "16:30", "辅导"),
    (1, "7081", "T1002", "T1002", "18:00", "20:00", "例会"),
    (2, "7060", "T1003", "S2007", "10:00", "12:00", "见面"),
    (2, "7119", "T1001", "T1001", "15:00", "17:00", "报告"),
    (3, "7091", "S2002", "S2001", "08:30", "10:30", "补课"),
    (3, "7052", "T1002", "S2002", "13:00", "15:00", "答辩"),
    (4, "7081", "T1003", "T1003", "09:30", "11:30", "答疑"),
    (5, "7060", "S2005", "S2006", "16:00", "18:00", "讨论"),
    (6, "7119", "T1001", "S2007", "10:00", "12:00", "班会"),
    (7, "7091", "T1002", "T1002", "14:00", "17:00", "组会"),
    (8, "7052", "S2002", "S2005", "19:00", "21:00", "辅导"),
    (10, "7081", "T1003", "S2001", "08:00", "10:00", "见面"),
    (12, "7060", "T1001", "T1003", "13:30", "15:30", "讨论"),
    (13, "7119", "S2005", "S2005", "18:00", "20:00", "讲座"),
)

OLD_IDS = tuple(f"r{index}" for index in range(1, 16))


def _today(now: datetime) -> datetime:
    current = now.astimezone(BEIJING)
    return datetime(current.year, current.month, current.day, tzinfo=BEIJING)


def _stamp(day: datetime, clock: str) -> str:
    hour, minute = clock.split(":")
    moment = day.replace(hour=int(hour), minute=int(minute))
    return format_beijing(moment)


def _names(connection: sqlite3.Connection) -> dict[str, str]:
    rows = connection.execute("SELECT account, name FROM accounts").fetchall()
    return {str(row["account"]): str(row["name"]) for row in rows}


def build_reservations(connection: sqlite3.Connection, now: datetime) -> list[tuple[str, str, str, str, str, str, str, str, str, str]]:
    day = _today(now)
    names = _names(connection)
    rows: list[tuple[str, str, str, str, str, str, str, str, str, str]] = []
    released_end = _stamp(day, "10:00")
    rows.append(
        (
            "d00",
            "T1001",
            "T1001",
            names["T1001"],
            "10086001",
            "7091",
            "班会",
            _stamp(day, "08:30"),
            released_end,
            "已释放",
        )
    )
    current = now.astimezone(BEIJING)
    using_start = current - timedelta(minutes=40)
    using_end = current + timedelta(minutes=80)
    if using_start.hour >= 8 and using_end.date() == current.date() and using_end.hour < 22:
        rows.append(
            (
                "d-using",
                "T1002",
                "S2006",
                names["S2006"],
                "10086006",
                "7052",
                "讨论",
                format_beijing(using_start.replace(second=0, microsecond=0)),
                format_beijing(using_end.replace(second=0, microsecond=0)),
                "使用中",
            )
        )
    live_start = (current - timedelta(minutes=5)).replace(second=0, microsecond=0)
    live_end = live_start + timedelta(hours=2)
    if live_start.hour >= 8 and live_end.date() == live_start.date() and (live_end.hour < 22 or (live_end.hour == 22 and live_end.minute == 0)):
        rows.append(
            (
                "d-live",
                "S2002",
                "S2002",
                names["S2002"],
                "10086003",
                "7091",
                "例会",
                format_beijing(live_start),
                format_beijing(live_end),
                "未签到",
            )
        )
    for index, (offset, room, submitter, booker, start, end, reason) in enumerate(PLAN, start=1):
        target = day + timedelta(days=offset)
        rows.append(
            (
                f"d{index:02d}",
                submitter,
                booker,
                names[booker],
                _qq(booker),
                room,
                reason,
                _stamp(target, start),
                _stamp(target, end),
                "未签到",
            )
        )
    return rows


def _qq(account: str) -> str:
    for item in ACCOUNTS:
        if item[0] == account:
            return item[3]
    return ""


def seed(connection: sqlite3.Connection, now: Optional[datetime] = None) -> None:
    moment = datetime.now(BEIJING) if now is None else now.astimezone(BEIJING)
    for account, password, name, qq, role, is_admin, disabled in ACCOUNTS:
        password_hash, salt = hash_password(password)
        connection.execute(
            """
            INSERT INTO accounts (
                account, name, qq, role, is_student_admin, disabled,
                password_hash, password_salt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(account) DO UPDATE SET
                name = excluded.name,
                role = excluded.role,
                qq = CASE
                    WHEN accounts.qq IS NULL OR accounts.qq = '' THEN excluded.qq
                    ELSE accounts.qq
                END
            """,
            (account, name, qq, role, is_admin, disabled, password_hash, salt),
        )
    connection.execute(
        """
        UPDATE accounts
        SET blacklist_until = ?, violation_count = 2
        WHERE account = 'S2003' AND blacklist_until IS NULL AND violation_count = 0
        """,
        (format_beijing(_today(moment) + timedelta(days=4)),),
    )
    for account, password, name in ADMINS:
        password_hash, salt = hash_password(password)
        connection.execute(
            """
            INSERT INTO admins (account, name, password_hash, password_salt)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(account) DO NOTHING
            """,
            (account, name, password_hash, salt),
        )
    for name, room_type, capacity, label, bookable, door in ROOMS:
        connection.execute(
            """
            INSERT INTO rooms (name, room_type, capacity, capacity_label, bookable, qr_code, door_password, cover)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(name) DO UPDATE SET
                room_type = excluded.room_type,
                capacity = excluded.capacity,
                capacity_label = excluded.capacity_label,
                bookable = excluded.bookable,
                qr_code = excluded.qr_code,
                door_password = CASE
                    WHEN rooms.door_password IS NULL OR rooms.door_password = '' THEN excluded.door_password
                    ELSE rooms.door_password
                END,
                cover = CASE
                    WHEN rooms.cover IS NULL OR rooms.cover = '' THEN excluded.cover
                    ELSE rooms.cover
                END
            """,
            (name, room_type, capacity, label, bookable, name, door, f"images/rooms/{name}.jpg"),
        )
    connection.execute(
        """
        DELETE FROM rooms
        WHERE name = '面试厅'
          AND NOT EXISTS (SELECT 1 FROM reservations WHERE room = '面试厅')
        """
    )
    placeholders = ",".join("?" for _ in OLD_IDS)
    connection.execute(
        f"DELETE FROM reservations WHERE id LIKE 'd%' OR id IN ({placeholders})",
        OLD_IDS,
    )
    fresh = build_reservations(connection, moment)
    connection.executemany(
        """
        INSERT INTO reservations (
            id, account, booker_account, booker_name, qq, room, reason, start_at, end_at, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        fresh,
    )
    connection.execute(
        """
        UPDATE reservations
        SET status = '已释放', violation_marked = 1, release_reason = '超时未扫码', release_by = '系统', release_at = start_at
        WHERE id = 'd00'
        """
    )
    inserted = connection.execute(
        "INSERT INTO demo_flags (key) VALUES ('d00-violation') ON CONFLICT(key) DO NOTHING"
    )
    if inserted.rowcount == 1:
        connection.execute(
            "UPDATE accounts SET violation_count = violation_count + 1 WHERE account = 'T1001'"
        )
    connection.execute(
        """
        INSERT INTO feedback (id, account, title, content, phone, image_count, status, created_at)
        VALUES
            ('f1', 'S2001', '门锁打不开', '下午用 7060，锁转不开。', '13800001111', 0, '待处理', ?),
            ('f2', 'T1002', '空调不凉', '7052 空调开着，风是热的。', '13800002222', 0, '已通过', ?)
        ON CONFLICT(id) DO NOTHING
        """,
        (format_beijing(moment), format_beijing(moment)),
    )
    connection.commit()
