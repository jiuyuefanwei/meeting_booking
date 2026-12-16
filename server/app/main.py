"""登录、空间清单和预约。"""

from __future__ import annotations

import sqlite3
from contextlib import asynccontextmanager
from datetime import datetime
from typing import AsyncIterator, Optional

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.auth import LOGIN_FAILED, account_for_token, admin_for_token, admin_login, init_sessions, login, logout
from app.db import connect, init_db
from app.people import (
    add_feedback,
    clear_term,
    decide_feedback,
    list_accounts,
    list_feedback,
    profile,
    reservations_on,
    set_disabled,
    set_student_admin,
    borrowers,
    reset_password,
    update_qq,
)
from app.reservations import check_in, cancel_reservation, create_reservation, force_release, list_mine, list_occupancy
from app.rooms import list_admin_rooms, list_rooms, save_room
from app.rules import BEIJING
from app.seed import seed


def create_app(db_path: str) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        connection = connect(db_path)
        init_db(connection)
        seed(connection)
        init_sessions(connection)
        connection.close()
        yield

    app = FastAPI(lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://127.0.0.1:8770",
            "http://localhost:8770",
            "http://127.0.0.1:8772",
            "http://localhost:8772",
        ],
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type"],
    )
    app.state.db_path = db_path

    def connection_for(request: Request) -> sqlite3.Connection:
        return connect(str(request.app.state.db_path))

    def bearer_admin(request: Request, connection: sqlite3.Connection) -> Optional[str]:
        header = request.headers.get("authorization", "")
        prefix = "Bearer "
        if not header.startswith(prefix) or header[len(prefix) :] == "":
            return None
        return admin_for_token(connection, header[len(prefix) :])

    def bearer_account(request: Request, connection: sqlite3.Connection) -> Optional[str]:
        header = request.headers.get("authorization", "")
        prefix = "Bearer "
        if not header.startswith(prefix) or header[len(prefix) :] == "":
            return None
        return account_for_token(connection, header[len(prefix) :])

    @app.post("/api/auth/login")
    async def login_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        account = body.get("account") if body is not None else None
        password = body.get("password") if body is not None else None
        if not isinstance(account, str) or not isinstance(password, str) or account == "" or password == "":
            return _message(401, LOGIN_FAILED)
        connection = connection_for(request)
        try:
            result = login(connection, account, password)
        finally:
            connection.close()
        if result is None:
            return _message(401, LOGIN_FAILED)
        return JSONResponse(status_code=200, content=result)

    @app.post("/api/auth/logout")
    def logout_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            token = request.headers.get("authorization", "")[len("Bearer ") :]
            if account is None or not logout(connection, token):
                return _message(401, LOGIN_FAILED)
        finally:
            connection.close()
        return JSONResponse(status_code=200, content={"ok": True})

    @app.get("/api/rooms")
    def rooms_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            if bearer_account(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=list_rooms(connection))
        finally:
            connection.close()

    @app.get("/api/reservations")
    def occupancy_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            if bearer_account(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            found = list_occupancy(
                connection,
                request.query_params.get("room", ""),
                request.query_params.get("from", ""),
                request.query_params.get("to", ""),
            )
            if isinstance(found, str):
                return _message(400, found)
            return JSONResponse(status_code=200, content=found)
        finally:
            connection.close()

    @app.get("/api/reservations/mine")
    def mine_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            if account is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=list_mine(connection, account))
        finally:
            connection.close()

    @app.post("/api/reservations")
    async def create_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            if account is None:
                return _message(401, LOGIN_FAILED)
            status, payload = create_reservation(
                connection,
                account,
                {} if body is None else body,
                datetime.now(BEIJING),
            )
            return JSONResponse(status_code=status, content=payload)
        finally:
            connection.close()

    @app.get("/api/me")
    def me_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            if account is None:
                return _message(401, LOGIN_FAILED)
            body = profile(connection, account)
            if body is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=body)
        finally:
            connection.close()

    @app.post("/api/me/qq")
    async def qq_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            if account is None:
                return _message(401, LOGIN_FAILED)
            qq = body.get("qq") if body is not None else ""
            saved = update_qq(connection, account, qq if isinstance(qq, str) else "")
            if saved is None:
                return _message(400, "请填写QQ")
            return JSONResponse(status_code=200, content=saved)
        finally:
            connection.close()

    @app.get("/api/borrowers")
    def borrowers_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            if bearer_account(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=borrowers(connection))
        finally:
            connection.close()

    @app.get("/api/feedback")
    def feedback_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            if account is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=list_feedback(connection, account))
        finally:
            connection.close()

    @app.post("/api/feedback")
    async def add_feedback_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            if account is None:
                return _message(401, LOGIN_FAILED)
            status, payload = add_feedback(connection, account, {} if body is None else body, datetime.now(BEIJING))
            return JSONResponse(status_code=status, content=payload)
        finally:
            connection.close()

    @app.post("/api/reservations/cancel")
    async def cancel_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            if account is None:
                return _message(401, LOGIN_FAILED)
            reservation_id = body.get("id") if body is not None else ""
            if not isinstance(reservation_id, str) or reservation_id == "":
                return _message(400, "当前不能取消")
            status, payload = cancel_reservation(connection, account, reservation_id, datetime.now(BEIJING))
            return JSONResponse(status_code=status, content=payload)
        finally:
            connection.close()

    @app.post("/api/reservations/checkin")
    async def checkin_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            account = bearer_account(request, connection)
            if account is None:
                return _message(401, LOGIN_FAILED)
            reservation_id = body.get("id") if body is not None else ""
            room = body.get("room") if body is not None else ""
            if not isinstance(reservation_id, str) or not isinstance(room, str):
                return _message(400, "当前不能签到")
            status, payload = check_in(connection, account, reservation_id, room, datetime.now(BEIJING))
            return JSONResponse(status_code=status, content=payload)
        finally:
            connection.close()

    @app.post("/api/admin/login")
    async def admin_login_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        account = body.get("account") if body is not None else None
        password = body.get("password") if body is not None else None
        if not isinstance(account, str) or not isinstance(password, str) or account == "" or password == "":
            return _message(401, LOGIN_FAILED)
        connection = connection_for(request)
        try:
            result = admin_login(connection, account, password)
        finally:
            connection.close()
        if result is None:
            return _message(401, LOGIN_FAILED)
        return JSONResponse(status_code=200, content=result)

    @app.get("/api/admin/reservations")
    def admin_reservations_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            if bearer_admin(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            found = reservations_on(connection, request.query_params.get("date", ""), datetime.now(BEIJING))
            if isinstance(found, str):
                return _message(400, found)
            return JSONResponse(status_code=200, content=found)
        finally:
            connection.close()

    @app.post("/api/admin/release")
    async def admin_release_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            operator = bearer_admin(request, connection)
            if operator is None:
                return _message(401, LOGIN_FAILED)
            reservation_id = body.get("id") if body is not None else ""
            reason = body.get("reason") if body is not None else ""
            mark = body.get("violation") is True if body is not None else False
            if not isinstance(reservation_id, str) or not isinstance(reason, str):
                return _message(400, "请填写原因")
            status, payload = force_release(connection, reservation_id, reason, mark, operator, datetime.now(BEIJING))
            return JSONResponse(status_code=status, content=payload)
        finally:
            connection.close()

    @app.get("/api/admin/accounts")
    def admin_accounts_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            if bearer_admin(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=list_accounts(connection))
        finally:
            connection.close()

    @app.post("/api/admin/accounts/disable")
    async def admin_disable_route(request: Request) -> JSONResponse:
        return await _admin_account_action(request, lambda connection, account: set_disabled(connection, account, True))

    @app.post("/api/admin/accounts/restore")
    async def admin_restore_route(request: Request) -> JSONResponse:
        return await _admin_account_action(request, lambda connection, account: set_disabled(connection, account, False))

    @app.post("/api/admin/accounts/reset-password")
    async def admin_reset_route(request: Request) -> JSONResponse:
        return await _admin_account_action(request, reset_password)

    @app.post("/api/admin/accounts/promote")
    async def admin_promote_route(request: Request) -> JSONResponse:
        return await _admin_account_action(request, lambda connection, account: set_student_admin(connection, account, True))

    @app.post("/api/admin/accounts/demote")
    async def admin_demote_route(request: Request) -> JSONResponse:
        return await _admin_account_action(request, lambda connection, account: set_student_admin(connection, account, False))

    @app.post("/api/admin/term-reset")
    def admin_term_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            if bearer_admin(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=clear_term(connection))
        finally:
            connection.close()

    @app.get("/api/admin/feedback")
    def admin_feedback_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            if bearer_admin(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=list_feedback(connection, None))
        finally:
            connection.close()

    @app.post("/api/admin/feedback")
    async def admin_feedback_decide_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            if bearer_admin(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            feedback_id = body.get("id") if body is not None else ""
            status = body.get("status") if body is not None else ""
            if not isinstance(feedback_id, str) or not isinstance(status, str):
                return _message(400, "请选择已通过或已驳回")
            code, payload = decide_feedback(connection, feedback_id, status)
            return JSONResponse(status_code=code, content=payload)
        finally:
            connection.close()

    @app.get("/api/admin/rooms")
    def admin_rooms_route(request: Request) -> JSONResponse:
        connection = connection_for(request)
        try:
            if bearer_admin(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            return JSONResponse(status_code=200, content=list_admin_rooms(connection))
        finally:
            connection.close()

    @app.post("/api/admin/rooms")
    async def admin_save_room_route(request: Request) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            if bearer_admin(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            code, payload = save_room(connection, {} if body is None else body)
            return JSONResponse(status_code=code, content=payload)
        finally:
            connection.close()

    async def _admin_account_action(request: Request, action: object) -> JSONResponse:
        body = await _object_body(request)
        connection = connection_for(request)
        try:
            if bearer_admin(request, connection) is None:
                return _message(401, LOGIN_FAILED)
            account = body.get("account") if body is not None else ""
            if not isinstance(account, str) or account == "":
                return _message(400, "账号不存在")
            code, payload = action(connection, account)  # type: ignore[operator]
            return JSONResponse(status_code=code, content=payload)
        finally:
            connection.close()

    return app


async def _object_body(request: Request) -> Optional[dict[str, object]]:
    try:
        body: object = await request.json()
    except Exception:
        return None
    if not isinstance(body, dict):
        return None
    return {str(key): value for key, value in body.items()}


def _message(status: int, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"message": message})
