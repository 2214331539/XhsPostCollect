import re
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Request

from .. import repo
from ..db import new_id, now_iso
from ..precheck import precheck
from ..security import ApiError, require_admin
from ..serialize import post_detail, post_summary, safe_user

router = APIRouter(prefix="/admin", tags=["admin"])

ISSUE_TARGETS = {"title", "content", "image", "video", "general"}


async def _body(request: Request) -> dict:
    try:
        data = await request.json()
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _parse_iso(value: str) -> Optional[datetime]:
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def _split_words(value) -> list:
    return [w.strip() for w in re.split(r"[,，、\n]", str(value or "")) if w.strip()]


def _current_version(post: dict) -> dict:
    for v in post["versions"]:
        if v["id"] == post["currentVersionId"]:
            return v
    return post["versions"][-1]


@router.get("/dashboard")
async def dashboard(_: dict = Depends(require_admin)):
    posts = repo.list_posts()
    campaigns = repo.list_campaigns()

    def count(status: str) -> int:
        return sum(1 for p in posts if p["status"] == status)

    # 逾期未提交：任务已过截止且博主没有已提交/已通过的投稿
    overdue = 0
    now = datetime.now(timezone.utc)
    for c in campaigns:
        deadline = _parse_iso(c["deadline"])
        if deadline and deadline > now:
            continue
        for part in repo.list_participants(c["id"]):
            post = repo.find_post_by_campaign_and_creator(c["id"], part["creatorId"])
            if not post or post["status"] in ("DRAFT", "REJECTED"):
                overdue += 1

    stats = {
        "creators": len(repo.list_creators()),
        "activeCampaigns": sum(1 for c in campaigns if c["status"] == "active"),
        "pendingReview": count("SUBMITTED"),
        "rejected": count("REJECTED"),
        "approvedToPublish": count("APPROVED"),
        "publishConfirm": count("PUBLISHED_SUBMITTED"),
        "published": count("PUBLISHED_SUBMITTED") + count("PUBLISHED_CONFIRMED"),
        "archived": count("PUBLISHED_CONFIRMED"),
        "overdue": overdue,
    }

    pending = [post_summary(p) for p in posts if p["status"] in ("SUBMITTED", "PUBLISHED_SUBMITTED")]
    pending.sort(key=lambda p: p["submittedAt"] or "")

    logs = []
    for log in repo.list_recent_logs(8):
        operator = repo.find_user_by_id(log["operatorId"])
        logs.append({**log, "operatorNickname": operator["nickname"] if operator else "系统"})

    return {"stats": stats, "pendingList": pending, "recentLogs": logs}


@router.get("/creators")
async def creators(_: dict = Depends(require_admin)):
    result = []
    for u in repo.list_creators():
        posts = repo.list_posts(creator_id=u["id"])
        result.append(
            {
                **safe_user(u),
                "campaignCount": repo.count_campaigns_for_creator(u["id"]),
                "postCount": len(posts),
                "publishedCount": sum(1 for p in posts if p["status"] in ("PUBLISHED_CONFIRMED", "PUBLISHED_SUBMITTED")),
                "pendingCount": sum(1 for p in posts if p["status"] == "SUBMITTED"),
            }
        )
    return {"creators": result}


@router.get("/campaigns")
async def campaigns(_: dict = Depends(require_admin)):
    result = []
    for c in repo.list_campaigns():
        posts = repo.list_posts(campaign_id=c["id"])
        result.append(
            {
                **c,
                "creatorCount": len(repo.list_participants(c["id"])),
                "postCount": len(posts),
                "pendingCount": sum(1 for p in posts if p["status"] == "SUBMITTED"),
                "publishedCount": sum(1 for p in posts if p["status"] in ("PUBLISHED_CONFIRMED", "PUBLISHED_SUBMITTED")),
            }
        )
    return {"campaigns": result}


@router.post("/campaigns")
async def create_campaign(request: Request, user: dict = Depends(require_admin)):
    body = await _body(request)
    name = str(body.get("name") or "").strip()
    product_name = str(body.get("productName") or "").strip()
    deadline_raw = str(body.get("deadline") or "")
    if not name or not product_name:
        raise ApiError(400, "请填写任务名称和产品名称")
    deadline = _parse_iso(deadline_raw) if deadline_raw else None
    if not deadline:
        raise ApiError(400, "请选择发布截止时间")

    hashtags = [t if t.startswith("#") else f"#{t}" for t in _split_words(body.get("requiredHashtags"))]

    def _int(value, default):
        try:
            return max(1, int(value))
        except (TypeError, ValueError):
            return default

    campaign = {
        "id": new_id("c"),
        "name": name,
        "productName": product_name,
        "brief": str(body.get("brief") or ""),
        "contentRequirements": str(body.get("contentRequirements") or ""),
        "materialRequirements": str(body.get("materialRequirements") or ""),
        "forbiddenWords": _split_words(body.get("forbiddenWords")),
        "competitorWords": _split_words(body.get("competitorWords")),
        "requiredKeywords": _split_words(body.get("requiredKeywords")),
        "requiredHashtags": hashtags,
        "minImages": _int(body.get("minImages"), 3),
        "maxImages": _int(body.get("maxImages"), 6),
        "referenceNotes": str(body.get("referenceNotes") or ""),
        "startTime": now_iso(),
        "deadline": deadline.isoformat().replace("+00:00", "Z"),
        "status": "active",
        "createdBy": user["id"],
        "createdAt": now_iso(),
    }
    repo.create_campaign(campaign)

    invite_ids = body.get("creatorIds") if isinstance(body.get("creatorIds"), list) else []
    added = repo.add_creators_to_campaign(campaign["id"], [str(i) for i in invite_ids])
    repo.add_log(user["id"], "创建任务", "campaign", campaign["id"], f"创建任务「{name}」，邀请 {added} 位博主")

    return {"campaign": campaign}


@router.get("/campaigns/{campaign_id}")
async def campaign_detail(campaign_id: str, _: dict = Depends(require_admin)):
    campaign = repo.get_campaign(campaign_id)
    if not campaign:
        raise ApiError(404, "任务不存在")

    participants = []
    for part in repo.list_participants(campaign_id):
        u = repo.find_user_by_id(part["creatorId"])
        if not u:
            continue
        post = repo.find_post_by_campaign_and_creator(campaign_id, part["creatorId"])
        participants.append(
            {
                "creator": safe_user(u),
                "joinedAt": part["joinedAt"],
                "post": post_summary(post) if post else None,
            }
        )
    return {"campaign": campaign, "participants": participants}


@router.post("/campaigns/{campaign_id}/creators")
async def invite_creators(campaign_id: str, request: Request, user: dict = Depends(require_admin)):
    """向已有任务追加邀请博主"""
    campaign = repo.get_campaign(campaign_id)
    if not campaign:
        raise ApiError(404, "任务不存在")

    body = await _body(request)
    creator_ids = body.get("creatorIds") if isinstance(body.get("creatorIds"), list) else []
    if not creator_ids:
        raise ApiError(400, "请选择要邀请的博主")

    added = repo.add_creators_to_campaign(campaign_id, [str(i) for i in creator_ids])
    if added > 0:
        repo.add_log(user["id"], "邀请博主", "campaign", campaign_id, f"向任务「{campaign['name']}」追加邀请 {added} 位博主")
    return {"added": added}


@router.get("/posts")
async def posts(status: Optional[str] = None, campaignId: Optional[str] = None,
                _: dict = Depends(require_admin)):
    result = repo.list_posts(status=status, campaign_id=campaignId)
    return {"posts": [post_summary(p) for p in result]}


@router.get("/posts/{post_id}")
async def post_detail_view(post_id: str, _: dict = Depends(require_admin)):
    post = repo.get_post(post_id)
    if not post:
        raise ApiError(404, "投稿不存在")
    campaign = repo.get_campaign(post["campaignId"])
    version = _current_version(post)
    return {
        "post": post_detail(post),
        "precheck": precheck(campaign, version) if campaign and version else [],
    }


@router.post("/posts/{post_id}/review")
async def review(post_id: str, request: Request, user: dict = Depends(require_admin)):
    """审核：通过 / 打回（打回必须附结构化意见）"""
    post = repo.get_post(post_id)
    if not post:
        raise ApiError(404, "投稿不存在")
    if post["status"] != "SUBMITTED":
        raise ApiError(400, "该投稿当前不在待审核状态")

    body = await _body(request)
    decision = body.get("decision")
    if decision not in ("approve", "reject"):
        raise ApiError(400, "审核结论无效")

    summary = str(body.get("summary") or "").strip()
    raw_issues = body.get("issues") if isinstance(body.get("issues"), list) else []
    issues = []
    for i in raw_issues:
        if not isinstance(i, dict):
            continue
        problem = str(i.get("problem") or "").strip()
        if not problem:
            continue
        target = str(i.get("targetType") or "general")
        issues.append(
            {
                "id": new_id("ri"),
                "issueType": str(i.get("issueType") or "其他问题"),
                "severity": str(i.get("severity") or "一般修改"),
                "targetType": target if target in ISSUE_TARGETS else "general",
                "problem": problem,
                "suggestion": str(i.get("suggestion") or "").strip(),
            }
        )

    if decision == "reject":
        if not summary:
            raise ApiError(400, "打回时必须填写总体审核意见")
        if not issues:
            raise ApiError(400, "打回时至少要写一条具体问题，让博主知道怎么改")

    version = _current_version(post)
    now = now_iso()
    repo.add_review(
        {
            "id": new_id("rr"),
            "postId": post["id"],
            "postVersionId": version["id"],
            "versionNo": version["versionNo"],
            "reviewerId": user["id"],
            "decision": decision,
            "summary": summary,
            "issues": issues,
            "createdAt": now,
        }
    )

    creator = repo.find_user_by_id(post["creatorId"])
    nickname = creator["nickname"] if creator else ""
    if decision == "approve":
        repo.update_post(post["id"], status="APPROVED", approvedAt=now,
                         reviewCount=post["reviewCount"] + 1, updatedAt=now)
        repo.add_log(user["id"], "审核通过", "post", post["id"], f"通过 {nickname} 的投稿（第 {version['versionNo']} 版）")
    else:
        repo.update_post(post["id"], status="REJECTED", reviewCount=post["reviewCount"] + 1, updatedAt=now)
        repo.add_log(user["id"], "审核打回", "post", post["id"],
                     f"打回 {nickname} 的投稿（第 {version['versionNo']} 版），提出 {len(issues)} 条修改意见")

    return {"post": post_detail(repo.get_post(post["id"]))}


@router.post("/posts/{post_id}/confirm-publish")
async def confirm_publish(post_id: str, user: dict = Depends(require_admin)):
    """管理员确认博主提交的发布证明 → 归档"""
    post = repo.get_post(post_id)
    if not post:
        raise ApiError(404, "投稿不存在")
    if post["status"] != "PUBLISHED_SUBMITTED" or not post.get("publishRecord"):
        raise ApiError(400, "该投稿还没有待确认的发布证明")

    now = now_iso()
    repo.upsert_publish_record(post["id"], {**post["publishRecord"], "confirmedBy": user["id"], "confirmedAt": now})
    repo.update_post(post["id"], status="PUBLISHED_CONFIRMED", updatedAt=now)

    creator = repo.find_user_by_id(post["creatorId"])
    nickname = creator["nickname"] if creator else ""
    repo.add_log(user["id"], "确认归档", "post", post["id"], f"确认 {nickname} 的发布证明，投稿归档")

    return {"post": post_detail(repo.get_post(post["id"]))}
