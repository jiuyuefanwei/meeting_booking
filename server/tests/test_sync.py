from datetime import datetime, timedelta
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app
from app.rules import BEIJING


def _day(offset: int) -> str:
    return (datetime.now(BEIJING) + timedelta(days=offset)).date().isoformat()


def test_borrower_feedback_release_and_permission_share_one_record(tmp_path: Path) -> None:
    with TestClient(create_app(str(tmp_path / "app.db"))) as client:
        student = client.post("/api/auth/login", json={"account": "S2001", "password": "student-pass"}).json()
        assert student["is_student_admin"] is False
        student_headers = {"Authorization": f"Bearer {student['token']}"}
        mine = client.get("/api/reservations/mine", headers=student_headers).json()
        assert any(item["reason"] == "答疑" for item in mine)
        blocked = client.post(
            "/api/reservations",
            json={
                "room": "7060",
                "booker_name": "李同学",
                "booker_account": "S2001",
                "qq": "10086002",
                "reason": "讨论",
                "start": f"{_day(2)}T14:00+08:00",
                "end": f"{_day(2)}T15:00+08:00",
            },
            headers=student_headers,
        )
        assert blocked.json() == {"message": "还没有预约权限"}

        profile = client.get("/api/me", headers=student_headers).json()
        assert profile["account"] == "S2001"
        feedback = client.get("/api/feedback", headers=student_headers).json()
        assert feedback[0]["title"] == "门锁打不开"
        assert feedback[0]["status"] == "待处理"

        admin = client.post("/api/admin/login", json={"account": "A1001", "password": "admin-pass"}).json()
        admin_headers = {"Authorization": f"Bearer {admin['token']}"}
        listed = client.get("/api/admin/feedback", headers=admin_headers).json()
        assert any(item["id"] == "f1" and item["account"] == "S2001" for item in listed)
        decided = client.post("/api/admin/feedback", json={"id": "f1", "status": "已通过"}, headers=admin_headers)
        assert decided.status_code == 200
        assert client.get("/api/feedback", headers=student_headers).json()[0]["status"] == "已通过"

        promoted = client.post("/api/admin/accounts/promote", json={"account": "S2001"}, headers=admin_headers)
        assert promoted.status_code == 200
        refreshed = client.get("/api/me", headers=student_headers).json()
        assert refreshed["is_student_admin"] is True
        day = _day(4)
        created = client.post(
            "/api/reservations",
            json={
                "room": "7081",
                "booker_name": "周同学",
                "booker_account": "S2006",
                "qq": "10086006",
                "reason": "讨论",
                "start": f"{day}T18:30+08:00",
                "end": f"{day}T20:00+08:00",
            },
            headers=student_headers,
        )
        assert created.status_code == 201
        borrower = client.post("/api/auth/login", json={"account": "S2006", "password": "student-pass"}).json()["token"]
        borrower_headers = {"Authorization": f"Bearer {borrower}"}
        owned = client.get("/api/reservations/mine", headers=borrower_headers).json()
        assert any(item["id"] == created.json()["id"] for item in owned)
        absent = client.get("/api/reservations/mine", headers=student_headers).json()
        assert all(item["id"] != created.json()["id"] for item in absent)

        wrong = client.post(
            "/api/reservations/checkin",
            json={"id": created.json()["id"], "room": "7060"},
            headers=borrower_headers,
        )
        assert wrong.json() == {"message": "空间不符"}

        released = client.post(
            "/api/admin/release",
            json={"id": created.json()["id"], "reason": "临时调整", "violation": True},
            headers=admin_headers,
        )
        assert released.status_code == 200
        after = client.get("/api/me", headers=borrower_headers).json()
        assert after["violations"] == 1
        freed = client.get(
            "/api/reservations",
            params={"room": "7081", "from": f"{day}T08:00+08:00", "to": f"{day}T22:00+08:00"},
            headers=student_headers,
        ).json()
        assert all(item["id"] != created.json()["id"] for item in freed)
