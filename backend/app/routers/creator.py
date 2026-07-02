import re

from fastapi import APIRouter, Depends, Request

from .. import repo
from ..db import new_id, now_iso
from ..precheck import precheck, precheck_has_error
from ..security import ApiError, require_creator
from ..serialize import post_detail, post_summary

router = APIRouter(prefix="/creator", tags=["creator"])

URL_RE = re.compile(r"^https?://.+")


async def _body(request: Request) -> dict:
    try:
        data = await request.json()
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _own_post(post_id: str, user: dict) -> dict:
    post = repo.get_post(post_id)
    if not post or post["creatorId"] != user["id"]:
        raise ApiError(404, "投稿不存在")
    return post


def _latest_version(post: dict) -> dict:
    return post["versions"][-1]


def _current_version(post: dict) -> dict:
    for v in post["versions"]:
        if v["id"] == post["currentVersionId"]:
            return v
    return _latest_version(post)


@router.get("/campaigns")
async def my_campaigns(user: dict = Depends(require_creator)):
    campaigns = []
    for c in repo.list_campaigns_for_creator(user["id"]):
        my_post = repo.find_post_by_campaign_and_creator(c["id"], user["id"])
        campaigns.append({**c, "myPost": post_summary(my_post) if my_post else None})
    return {"campaigns": campaigns}


@router.get("/campaigns/{campaign_id}")
async def campaign_detail(campaign_id: str, user: dict = Depends(require_creator)):
    campaign = repo.get_campaign(campaign_id)
    if not campaign:
        raise ApiError(404, "任务不存在")
    if not repo.is_creator_in_campaign(campaign_id, user["id"]):
        raise ApiError(403, "你未参与该任务")
    my_post = repo.find_post_by_campaign_and_creator(campaign_id, user["id"])
    return {"campaign": campaign, "myPost": post_summary(my_post) if my_post else None}


@router.post("/posts")
async def create_post(request: Request, user: dict = Depends(require_creator)):
    body = await _body(request)
    campaign = repo.get_campaign(str(body.get("campaignId") or ""))
    if not campaign:
        raise ApiError(404, "任务不存在")
    if campaign["status"] != "active":
        raise ApiError(400, "该任务已结束，无法投稿")
    if not repo.is_creator_in_campaign(campaign["id"], user["id"]):
        raise ApiError(403, "你未参与该任务")

    existing = repo.find_post_by_campaign_and_creator(campaign["id"], user["id"])
    if existing:
        return {"post": {"id": existing["id"]}}

    now = now_iso()
    post_id = new_id("p")
    version = {
        "id": new_id("pv"),
        "postId": post_id,
        "versionNo": 1,
        "title": "",
        "content": "",
        "hashtags": list(campaign["requiredHashtags"]),
        "assets": [],
        "createdAt": now,
    }
    repo.create_post_with_version(
        {
            "id": post_id,
            "campaignId": campaign["id"],
            "creatorId": user["id"],
            "status": "DRAFT",
            "reviewCount": 0,
            "currentVersionId": version["id"],
            "versions": [version],
            "createdAt": now,
            "updatedAt": now,
        }
    )
    repo.add_log(user["id"], "创建草稿", "post", post_id, f"{user['nickname']} 在任务「{campaign['name']}」下创建投稿草稿")
    return {"post": {"id": post_id}}


@router.get("/posts/{post_id}")
async def get_my_post(post_id: str, user: dict = Depends(require_creator)):
    post = _own_post(post_id, user)
    campaign = repo.get_campaign(post["campaignId"])
    version = _current_version(post)
    return {
        "post": post_detail(post),
        "precheck": precheck(campaign, version) if campaign and version else [],
    }


@router.put("/posts/{post_id}")
async def save_my_post(post_id: str, request: Request, user: dict = Depends(require_creator)):
    """保存草稿：已提交过的版本不可变，打回后保存会自动生成新版本"""
    post = _own_post(post_id, user)
    if post["status"] not in ("DRAFT", "REJECTED"):
        raise ApiError(400, "当前状态不可编辑（仅草稿或被打回的投稿可修改）")

    body = await _body(request)
    title = str(body.get("title") or "")
    content = str(body.get("content") or "")
    raw_tags = body.get("hashtags") if isinstance(body.get("hashtags"), list) else []
    hashtags = [str(t).strip() for t in raw_tags if str(t).strip()]
    raw_assets = body.get("assets") if isinstance(body.get("assets"), list) else []
    assets = []
    for i, a in enumerate(raw_assets):
        if not isinstance(a, dict):
            continue
        assets.append(
            {
                # 素材行 id 由服务端生成（每个版本独立成行，避免主键冲突）
                "id": new_id("asset"),
                "fileType": "video" if a.get("fileType") == "video" else "image",
                "fileName": str(a.get("fileName") or "素材"),
                "mimeType": str(a.get("mimeType") or "image/jpeg"),
                "fileSize": int(a.get("fileSize") or 0),
                "url": str(a.get("url") or ""),
                "sortOrder": i,
            }
        )
    submit_note = str(body.get("submitNote") or "")

    latest = _latest_version(post)
    now = now_iso()
    if latest.get("submittedAt"):
        # 被打回后的修改 → 生成新版本，保留历史
        version = {
            "id": new_id("pv"),
            "postId": post["id"],
            "versionNo": latest["versionNo"] + 1,
            "title": title,
            "content": content,
            "hashtags": hashtags,
            "assets": assets,
            "submitNote": submit_note,
            "createdAt": now,
        }
        repo.insert_version(version)
        repo.update_post(post["id"], currentVersionId=version["id"], updatedAt=now)
    else:
        version = {**latest, "title": title, "content": content, "hashtags": hashtags,
                   "assets": assets, "submitNote": submit_note}
        repo.update_version_content(version)
        repo.update_post(post["id"], updatedAt=now)

    fresh = repo.get_post(post["id"])
    campaign = repo.get_campaign(post["campaignId"])
    return {
        "post": post_detail(fresh),
        "precheck": precheck(campaign, version) if campaign else [],
    }


@router.post("/posts/{post_id}/submit")
async def submit_my_post(post_id: str, user: dict = Depends(require_creator)):
    post = _own_post(post_id, user)
    if post["status"] not in ("DRAFT", "REJECTED"):
        raise ApiError(400, "当前状态无法提交")

    version = _latest_version(post)
    if version.get("submittedAt"):
        raise ApiError(400, "该版本已提交过，请先修改内容生成新版本")

    campaign = repo.get_campaign(post["campaignId"])
    if not campaign:
        raise ApiError(404, "任务不存在")

    checks = precheck(campaign, version)
    if precheck_has_error(checks):
        raise ApiError(422, "自动预检未通过，请根据提示修改后再提交", {"precheck": checks})

    now = now_iso()
    repo.mark_version_submitted(version["id"], now)
    repo.update_post(post["id"], status="SUBMITTED", currentVersionId=version["id"], updatedAt=now)
    action = "提交投稿" if version["versionNo"] == 1 else "重新提交"
    repo.add_log(user["id"], action, "post", post["id"],
                 f"{user['nickname']} 提交「{campaign['name']}」投稿（第 {version['versionNo']} 版）")

    return {"post": post_detail(repo.get_post(post["id"])), "precheck": checks}


@router.post("/posts/{post_id}/publish-proof")
async def publish_proof(post_id: str, request: Request, user: dict = Depends(require_creator)):
    """审核通过后，博主回填小红书笔记链接与发布截图"""
    post = _own_post(post_id, user)
    if post["status"] not in ("APPROVED", "PUBLISHED_SUBMITTED"):
        raise ApiError(400, "投稿尚未通过审核，无法提交发布证明")

    body = await _body(request)
    xhs_note_url = str(body.get("xhsNoteUrl") or "").strip()
    if not URL_RE.match(xhs_note_url):
        raise ApiError(400, "请填写有效的小红书笔记链接（以 http 开头）")

    now = now_iso()
    repo.upsert_publish_record(
        post["id"],
        {
            "xhsNoteUrl": xhs_note_url,
            "screenshotUrl": str(body["screenshotUrl"]) if body.get("screenshotUrl") else None,
            "publishedAt": str(body["publishedAt"]) if body.get("publishedAt") else now,
            "note": str(body["note"]) if body.get("note") else None,
        },
    )
    repo.update_post(post["id"], status="PUBLISHED_SUBMITTED", updatedAt=now)
    repo.add_log(user["id"], "提交发布证明", "post", post["id"], f"{user['nickname']} 提交了发布链接，等待管理员确认")

    return {"post": post_detail(repo.get_post(post["id"]))}
