import threading
from datetime import datetime, timedelta
from pathlib import Path

from fastapi.testclient import TestClient

from app.db import connect, init_db
from app.main import create_app
from app.reservations import create_reservation
from app.rules import BEIJING
from app.seed import seed

NOW = datetime(2026, 12, 3, 9, 0, tzinfo=BEIJING)


def _ready(tmp_path: Path) -> str:
    path = str(tmp_path / "app.db")
    connection = connect(path)
    init_db(connection)
    seed(connection)
    connection.close()
    return path


def _book(room: str, start: str, end: str, reason: str = "讨论") -> dict[str, object]:
    return {
        "room": room,
        "booker_name": "张老师",
        "qq": "10086001",
        "reason": reason,
        "start": start,
        "end": end,
    }


def test_occupancy_mine_and_permission(tmp_path: Path) -> None:
    with TestClient(create_app(str(tmp_path / "app.db"))) as client:
        denied = client.get("/api/reservations", params={"room": "7091", "from": "2026-12-03T08:00+08:00", "to": "2026-12-03T22:00+08:00"})
        assert denied.status_code == 401
        assert denied.json() == {"message": "登录失败"}

        teacher = client.post("/api/auth/login", json={"account": "T1001", "password": "teacher-pass"}).json()["token"]
        student = client.post("/api/auth/login", json={"account": "S2001", "password": "student-pass"}).json()["token"]
        headers = {"Authorization": f"Bearer {teacher}"}

        day = (datetime.now(BEIJING) + timedelta(days=1)).date().isoformat()
        created = client.post(
            "/api/reservations",
            json=_book("7091", f"{day}T14:00+08:00", f"{day}T16:00+08:00", "班会"),
            headers=headers,
        )
        assert created.status_code == 201
        occupied = client.get(
            "/api/reservations",
            params={"room": "7091", "from": f"{day}T08:00+08:00", "to": f"{day}T22:00+08:00"},
            headers=headers,
        )
        assert occupied.status_code == 200
        visible = next(item for item in occupied.json() if item["id"] == created.json()["id"])
        assert visible["booker_name"] == "张老师"
        assert visible["reason"] == "班会"
        assert "door_password" not in visible

        mine = client.get("/api/reservations/mine", headers=headers)
        assert mine.status_code == 200
        saved = next(item for item in mine.json() if item["id"] == created.json()["id"])
        assert saved["status"] == "未签到"
        assert saved["door_password"] == "70911234#"
        assert "qq" not in mine.json()[0]

        student_mine = client.get("/api/reservations/mine", headers={"Authorization": f"Bearer {student}"})
        assert student_mine.status_code == 200
        assert any(item["room"] == "7060" and item["reason"] == "答疑" for item in student_mine.json())

        no_right = client.post("/api/reservations", json=_book("7060", "2026-12-10T10:00+08:00", "2026-12-10T11:00+08:00"), headers={"Authorization": f"Bearer {student}"})
        assert no_right.status_code == 400
        assert no_right.json() == {"message": "还没有预约权限"}

        closed = client.post("/api/reservations", json=_book("7117", "2026-12-10T10:00+08:00", "2026-12-10T11:00+08:00"), headers=headers)
        assert closed.json() == {"message": "暂不开放"}

        empty = client.post("/api/reservations", json={**_book("7060", "2026-12-10T10:00+08:00", "2026-12-10T11:00+08:00"), "reason": "  "}, headers=headers)
        assert empty.json() == {"message": "请填写借用原因"}


def test_overlap_adjacent_and_illegal_time(tmp_path: Path) -> None:
    path = _ready(tmp_path)
    connection = connect(path)

    holding = create_reservation(connection, "T1001", _book("7091", "2026-12-03T14:00+08:00", "2026-12-03T16:00+08:00"), NOW)
    assert holding[0] == 201
    before = connection.execute("SELECT COUNT(*) AS n FROM reservations").fetchone()["n"]

    adjacent = create_reservation(connection, "T1001", _book("7091", "2026-12-03T16:00+08:00", "2026-12-03T17:00+08:00"), NOW)
    assert adjacent[0] == 201

    overlap = create_reservation(connection, "S2002", _book("7091", "2026-12-03T15:00+08:00", "2026-12-03T16:30+08:00", "面试"), NOW)
    assert overlap == (400, {"message": "该时段已被占用"})
    assert connection.execute("SELECT COUNT(*) AS n FROM reservations").fetchone()["n"] == before + 1

    past = create_reservation(connection, "T1001", _book("7060", "2026-12-03T08:00+08:00", "2026-12-03T09:00+08:00"), NOW)
    assert past[1] == {"message": "时间不合法"}
    too_long = create_reservation(connection, "T1001", _book("7060", "2026-12-10T08:00+08:00", "2026-12-10T16:01+08:00"), NOW)
    assert too_long[1] == {"message": "时间不合法"}
    too_late = create_reservation(connection, "T1001", _book("7060", "2026-12-18T10:00+08:00", "2026-12-18T11:00+08:00"), NOW)
    assert too_late[1] == {"message": "时间不合法"}
    connection.close()


def test_same_room_concurrent_submit_keeps_one(tmp_path: Path) -> None:
    path = _ready(tmp_path)
    barrier = threading.Barrier(2)
    statuses: list[int] = []

    def submit() -> None:
        connection = connect(path)
        barrier.wait()
        status, _body = create_reservation(
            connection,
            "T1001",
            _book("7081", "2026-12-10T12:00+08:00", "2026-12-10T13:00+08:00"),
            NOW,
        )
        statuses.append(status)
        connection.close()

    first = threading.Thread(target=submit)
    second = threading.Thread(target=submit)
    first.start()
    second.start()
    first.join()
    second.join()
    assert sorted(statuses) == [201, 400]
    connection = connect(path)
    count = connection.execute(
        "SELECT COUNT(*) AS n FROM reservations WHERE room = '7081' AND start_at = '2026-12-10T12:00+08:00'"
    ).fetchone()["n"]
    connection.close()
    assert count == 1
