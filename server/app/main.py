"""登录、空间清单和预约。"""

from __future__ import annotations

import sqlite3
from contextlib import asynccontextmanager
from datetime import datetime
from typing import AsyncIterator, Optional

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.auth import LOGIN_FAILED, account_for_token, init_sessions, login, logout
from app.db import connect, init_db
from app.reservations import create_reservation, list_mine, list_occupancy
from app.rooms import list_rooms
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
        allow_origins=["http://127.0.0.1:8770", "http://localhost:8770"],
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type"],
    )
    app.state.db_path = db_path

    def connection_for(request: Request) -> sqlite3.Connection:
        return connect(str(request.app.state.db_path))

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
