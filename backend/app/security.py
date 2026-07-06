import time
from typing import Optional

import jwt
from fastapi import Depends, Request
from fastapi.responses import Response

from . import repo
from .config import COOKIE_NAME, COOKIE_SECURE, SESSION_SECRET, SESSION_TTL

ACTIVE_ROLES = {"admin", "creator"}


class ApiError(Exception):
    """业务错误：统一转成 {"error": message} 响应"""

    def __init__(self, status_code: int, message: str, extra: Optional[dict] = None):
        self.status_code = status_code
        self.message = message
        self.extra = extra or {}


def create_token(user: dict) -> str:
    payload = {
        "userId": user["id"],
        "role": user["role"],
        "nickname": user["nickname"],
        "exp": int(time.time()) + SESSION_TTL,
    }
    return jwt.encode(payload, SESSION_SECRET, algorithm="HS256")


def set_session_cookie(response: Response, user: dict) -> None:
    response.set_cookie(
        COOKIE_NAME,
        create_token(user),
        max_age=SESSION_TTL,
        httponly=True,
        samesite="lax",
        secure=COOKIE_SECURE,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, path="/")


def get_current_user(request: Request) -> Optional[dict]:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    try:
        payload = jwt.decode(token, SESSION_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    user_id = payload.get("userId")
    user = repo.find_user_by_id(user_id) if user_id else None
    if not user or user["role"] not in ACTIVE_ROLES:
        return None
    return user


def require_user(request: Request) -> dict:
    user = get_current_user(request)
    if not user:
        raise ApiError(401, "未登录或登录已过期")
    return user


def require_admin(user: dict = Depends(require_user)) -> dict:
    if user["role"] != "admin":
        raise ApiError(403, "没有权限执行此操作")
    return user


def require_creator(user: dict = Depends(require_user)) -> dict:
    if user["role"] != "creator":
        raise ApiError(403, "没有权限执行此操作")
    return user
