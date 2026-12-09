from pathlib import Path

from fastapi.testclient import TestClient

from app.db import connect
from app.main import create_app


def test_login_success_and_student_without_admin_can_login(tmp_path: Path) -> None:
    with TestClient(create_app(str(tmp_path / "app.db"))) as client:
        teacher = client.post("/api/auth/login", json={"account": "T1001", "password": "teacher-pass"})
        assert teacher.status_code == 200
        body = teacher.json()
        assert body["account"] == "T1001"
        assert body["name"] == "张老师"
        assert body["role"] == "teacher"
        assert body["is_student_admin"] is False
        assert isinstance(body["token"], str) and body["token"] != ""

        student = client.post("/api/auth/login", json={"account": "S2001", "password": "student-pass"})
        assert student.status_code == 200
        assert student.json()["role"] == "student"
        assert student.json()["is_student_admin"] is False

        admin = client.post("/api/auth/login", json={"account": "S2002", "password": "student-pass"})
        assert admin.json()["is_student_admin"] is True


def test_login_failure_uses_one_message(tmp_path: Path) -> None:
    with TestClient(create_app(str(tmp_path / "app.db"))) as client:
        database = connect(str(tmp_path / "app.db"))
        database.execute("UPDATE accounts SET disabled = 1 WHERE account = 'T1001'")
        database.commit()
        database.close()

        for payload in (
            {"account": "T1001", "password": "teacher-pass"},
            {"account": "T1001", "password": "wrong"},
            {"account": "NOBODY", "password": "teacher-pass"},
            {"account": "", "password": "teacher-pass"},
            {},
        ):
            response = client.post("/api/auth/login", json=payload)
            assert response.status_code == 401
            assert response.json() == {"message": "登录失败"}

        broken = client.post(
            "/api/auth/login",
            content="not-json",
            headers={"content-type": "application/json"},
        )
        assert broken.status_code == 401
        assert broken.json() == {"message": "登录失败"}


def test_rooms_require_login_and_hide_door_password(tmp_path: Path) -> None:
    with TestClient(create_app(str(tmp_path / "app.db"))) as client:
        denied = client.get("/api/rooms")
        assert denied.status_code == 401
        assert denied.json() == {"message": "登录失败"}

        token = client.post(
            "/api/auth/login",
            json={"account": "S2001", "password": "student-pass"},
        ).json()["token"]
        response = client.get("/api/rooms", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 200
        rooms = response.json()
        assert [room["name"] for room in rooms] == ["7060", "7081", "7091", "7119", "7052", "7117"]
        room_7091 = next(room for room in rooms if room["name"] == "7091")
        assert room_7091 == {
            "name": "7091",
            "room_type": "待确认",
            "capacity": 10,
            "capacity_label": "10人以内",
            "bookable": True,
        }
        small = next(room for room in rooms if room["name"] == "7060")
        assert small["capacity"] == 8
        assert small["capacity_label"] == "8人以内"
        closed = next(room for room in rooms if room["name"] == "7117")
        assert closed["bookable"] is False
        assert closed["room_type"] == "面试厅"
        assert all("door_password" not in room for room in rooms)

        logout = client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
        assert logout.status_code == 200
        assert logout.json() == {"ok": True}
        again = client.get("/api/rooms", headers={"Authorization": f"Bearer {token}"})
        assert again.status_code == 401
        assert again.json() == {"message": "登录失败"}
