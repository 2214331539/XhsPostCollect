from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from .. import repo
from ..db import hash_password
from ..security import ApiError, clear_session_cookie, get_current_user, set_session_cookie
from ..serialize import safe_user

router = APIRouter(prefix="/auth", tags=["auth"])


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
    if user["role"] not in {"admin", "creator"}:
        raise ApiError(403, "账号已停用，请联系管理员")

    response = JSONResponse({"user": safe_user(user)})
    set_session_cookie(response, user)
    return response


@router.post("/register")
async def register():
    raise ApiError(410, "请在小红书图文 Agent 登录页完成博主注册")


@router.post("/logout")
async def logout():
    response = JSONResponse({"ok": True})
    clear_session_cookie(response)
    return response


@router.get("/me")
async def me(request: Request):
    user = get_current_user(request)
    return {"user": safe_user(user) if user else None}
