import re

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import FileResponse

from .. import repo
from ..config import MAX_UPLOAD_SIZE
from ..db import new_id
from ..security import ApiError, require_user

router = APIRouter(prefix="/files", tags=["files"])

FILE_ID_RE = re.compile(r"^file_[a-f0-9]+$")


@router.post("")
async def upload(file: UploadFile = File(...), user: dict = Depends(require_user)):
    data = await file.read()
    if len(data) > MAX_UPLOAD_SIZE:
        raise ApiError(413, "文件超过 25MB 限制")
    mime = file.content_type or ""
    is_image = mime.startswith("image/")
    is_video = mime.startswith("video/")
    if not is_image and not is_video:
        raise ApiError(415, "仅支持图片或视频文件")

    file_id = new_id("file")
    repo.save_file(file_id, file.filename or "素材", mime, user["id"], data)

    return {
        "id": file_id,
        "url": f"/api/files/{file_id}",
        "fileName": file.filename or "素材",
        "mimeType": mime,
        "fileSize": len(data),
        "fileType": "image" if is_image else "video",
        "uploadedBy": user["id"],
    }


@router.get("/{file_id}")
async def download(file_id: str, user: dict = Depends(require_user)):
    if not FILE_ID_RE.match(file_id):
        raise ApiError(404, "文件不存在")
    meta = repo.get_file_meta(file_id)
    if not meta or not meta["path"].exists():
        raise ApiError(404, "文件不存在")
    return FileResponse(
        str(meta["path"]),
        media_type=meta["mimeType"],
        headers={"Cache-Control": "private, max-age=3600"},
    )
