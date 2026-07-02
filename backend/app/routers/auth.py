import re

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from .. import repo
from ..db import hash_password, new_id, now_iso
from ..security import ApiError, clear_session_cookie, get_current_user, set_session_cookie
from ..serialize import safe_user

router = APIRouter(prefix="/auth", tags=["auth"])

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


async def _body(request: Request) -> dict:
    try:
        data = await request.json()
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


@router.post("/login")
async def login(request: Request):
    body = await _body(request)
    email = str(body.get("email") or "")
    password = str(body.get("password") or "")
    if not email or not password:
        raise ApiError(400, "请输入邮箱和密码")

    user = repo.find_user_by_email(email)
    if not user or user["passwordHash"] != hash_password(password):
        raise ApiError(401, "邮箱或密码不正确")

    response = JSONResponse({"user": safe_user(user)})
    set_session_cookie(response, user)
    return response


@router.post("/register")
async def register(request: Request):
    body = await _body(request)
    email = str(body.get("email") or "").strip().lower()
    password = str(body.get("password") or "")
    nickname = str(body.get("nickname") or "").strip()
    xhs_nickname = str(body.get("xhsNickname") or "").strip()

    if not EMAIL_RE.match(email):
        raise ApiError(400, "邮箱格式不正确")
    if len(password) < 6:
        raise ApiError(400, "密码至少需要 6 位")
    if not nickname:
        raise ApiError(400, "请填写昵称")
    if repo.find_user_by_email(email):
        raise ApiError(409, "该邮箱已注册，请直接登录")

    user = {
        "id": new_id("u"),
        "email": email,
        "passwordHash": hash_password(password),
        "role": "creator",
        "nickname": nickname,
        "xhsNickname": xhs_nickname or nickname,
        "createdAt": now_iso(),
    }
    repo.create_user(user)
    repo.add_log(user["id"], "注册", "user", user["id"], f"博主 {nickname} 注册加入平台")

    response = JSONResponse({"user": safe_user(user)})
    set_session_cookie(response, user)
    return response


@router.post("/logout")
async def logout():
    response = JSONResponse({"ok": True})
    clear_session_cookie(response)
    return response


@router.get("/me")
async def me(request: Request):
    user = get_current_user(request)
    return {"user": safe_user(user) if user else None}
