import logging
import traceback

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .db import init_db
from .routers import admin, auth, creator, files
from .security import ApiError

logger = logging.getLogger("postcollect")
logging.basicConfig(level=logging.INFO)

app = FastAPI(title="拾章 PostCollect API", docs_url="/api/docs", openapi_url="/api/openapi.json")


@app.on_event("startup")
def startup() -> None:
    init_db()


# 统一错误格式：{"error": "...", ...}，与前端 api() 封装约定一致


@app.exception_handler(ApiError)
async def handle_api_error(_: Request, exc: ApiError):
    return JSONResponse(status_code=exc.status_code, content={"error": exc.message, **exc.extra})


@app.exception_handler(StarletteHTTPException)
async def handle_http_error(_: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)})


@app.exception_handler(RequestValidationError)
async def handle_validation_error(_: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"error": "请求参数无效"})


@app.exception_handler(Exception)
async def handle_unexpected(_: Request, exc: Exception):
    logger.error("未处理异常: %s\n%s", exc, traceback.format_exc())
    return JSONResponse(status_code=500, content={"error": "服务器内部错误，请稍后重试"})


@app.get("/api/health")
async def health():
    return {"status": "ok"}


app.include_router(auth.router, prefix="/api")
app.include_router(creator.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(files.router, prefix="/api")
