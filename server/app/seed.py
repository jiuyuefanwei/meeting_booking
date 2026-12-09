"""写入演示账号、六间教室，以及几天里的演示预约。"""

from __future__ import annotations

import sqlite3
from typing import Optional

from app.db import hash_password

# 账号, 明文密码, 姓名, QQ, 角色, 是否学生管理员
ACCOUNTS: tuple[tuple[str, str, str, str, str, int], ...] = (
    ("T1001", "teacher-pass", "张老师", "10086001", "teacher", 0),
    ("S2001", "student-pass", "李同学", "10086002", "student", 0),
    ("S2002", "student-pass", "王同学", "10086003", "student", 1),
)

# 名称, 类型, 人数整数或空, 展示文字, 是否开放
ROOMS: tuple[tuple[str, str, Optional[int], str, int], ...] = (
    ("7060", "待确认", 8, "8人以内", 1),
    ("7081", "待确认", 10, "10人以内", 1),
    ("7091", "待确认", 10, "10人以内", 1),
    ("7119", "待确认", 70, "70人以内", 1),
    ("7052", "作业教室", 40, "40人以内", 1),
    ("7117", "面试厅", None, "面试厅", 0),
)

RESERVATION = (
    "r1",
    "T1001",
    "张老师",
    "10086001",
    "7091",
    "计科 2 班班会",
    "2026-12-03T14:00+08:00",
    "2026-12-03T16:00+08:00",
    "未签到",
)

# 同一天错开时段，并散布到之后的日期。相邻时段可以相接，不能重叠。
RESERVATIONS: tuple[tuple[str, str, str, str, str, str, str, str, str], ...] = (
    ("r2", "S2002", "王同学", "10086003", "7091", "考研答疑", "2026-12-03T08:30+08:00", "2026-12-03T10:30+08:00", "未签到"),
    RESERVATION,
    ("r3", "T1001", "张老师", "10086001", "7091", "年级组会", "2026-12-03T18:00+08:00", "2026-12-03T19:30+08:00", "未签到"),
    ("r4", "T1001", "张老师", "10086001", "7060", "论文讨论", "2026-12-03T10:00+08:00", "2026-12-03T12:00+08:00", "未签到"),
    ("r5", "S2002", "王同学", "10086003", "7081", "课程答疑", "2026-12-03T08:00+08:00", "2026-12-03T09:30+08:00", "未签到"),
    ("r6", "T1001", "张老师", "10086001", "7119", "讲座试讲", "2026-12-03T09:00+08:00", "2026-12-03T11:00+08:00", "未签到"),
    ("r7", "S2002", "王同学", "10086003", "7052", "作业辅导", "2026-12-03T19:00+08:00", "2026-12-03T21:00+08:00", "未签到"),
    ("r8", "T1001", "张老师", "10086001", "7091", "补课", "2026-12-04T09:00+08:00", "2026-12-04T11:00+08:00", "未签到"),
    ("r9", "T1001", "张老师", "10086001", "7060", "晨会", "2026-12-07T09:00+08:00", "2026-12-07T11:00+08:00", "未签到"),
    ("r10", "S2002", "王同学", "10086003", "7091", "项目例会", "2026-12-07T14:00+08:00", "2026-12-07T16:00+08:00", "未签到"),
    ("r11", "S2002", "王同学", "10086003", "7119", "班导师见面", "2026-12-07T10:30+08:00", "2026-12-07T12:00+08:00", "未签到"),
    ("r12", "T1001", "张老师", "10086001", "7052", "晚自习", "2026-12-07T18:00+08:00", "2026-12-07T20:00+08:00", "未签到"),
    ("r13", "T1001", "张老师", "10086001", "7119", "学术报告", "2026-12-08T15:00+08:00", "2026-12-08T17:00+08:00", "未签到"),
    ("r14", "S2002", "王同学", "10086003", "7052", "课程设计", "2026-12-10T15:00+08:00", "2026-12-10T17:00+08:00", "未签到"),
    ("r15", "T1001", "张老师", "10086001", "7060", "答辩预演", "2026-12-14T08:30+08:00", "2026-12-14T10:00+08:00", "未签到"),
)


def seed(connection: sqlite3.Connection) -> None:
    for account, password, name, qq, role, is_admin in ACCOUNTS:
        password_hash, salt = hash_password(password)
        connection.execute(
            """
            INSERT INTO accounts (
                account, name, qq, role, is_student_admin, disabled,
                password_hash, password_salt
            ) VALUES (?, ?, ?, ?, ?, 0, ?, ?)
            ON CONFLICT(account) DO NOTHING
            """,
            (account, name, qq, role, is_admin, password_hash, salt),
        )
    connection.executemany(
        """
        INSERT INTO rooms (name, room_type, capacity, capacity_label, bookable, qr_code)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(name) DO UPDATE SET
            room_type = excluded.room_type,
            capacity = excluded.capacity,
            capacity_label = excluded.capacity_label,
            bookable = excluded.bookable
        """,
        [(name, room_type, capacity, label, bookable, name) for name, room_type, capacity, label, bookable in ROOMS],
    )
    connection.execute(
        """
        DELETE FROM rooms
        WHERE name = '面试厅'
          AND NOT EXISTS (SELECT 1 FROM reservations WHERE room = '面试厅')
        """
    )
    connection.executemany(
        """
        INSERT INTO reservations (
            id, account, booker_name, qq, room, reason, start_at, end_at, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO NOTHING
        """,
        RESERVATIONS,
    )
    connection.commit()
