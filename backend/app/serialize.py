"""DTO 组装：与前端 src/lib/serialize.ts 中的类型定义一一对应"""

from typing import Dict, Optional

from . import repo


def safe_user(u: Dict) -> Dict:
    return {
        "id": u["id"],
        "email": u["email"],
        "role": u["role"],
        "nickname": u["nickname"],
        "xhsNickname": u.get("xhsNickname"),
        "xhsHomepageUrl": u.get("xhsHomepageUrl"),
        "fansCount": u.get("fansCount"),
        "contentCategory": u.get("contentCategory"),
        "contactWechat": u.get("contactWechat"),
        "createdAt": u["createdAt"],
    }


def current_version(post: Dict) -> Optional[Dict]:
    for v in post["versions"]:
        if v["id"] == post["currentVersionId"]:
            return v
    return post["versions"][-1] if post["versions"] else None


def post_summary(post: Dict) -> Dict:
    version = current_version(post)
    creator = repo.find_user_by_id(post["creatorId"])
    campaign = repo.get_campaign(post["campaignId"])
    cover = None
    if version:
        for a in version["assets"]:
            if a["fileType"] == "image":
                cover = a["url"]
                break
    return {
        "id": post["id"],
        "status": post["status"],
        "reviewCount": post["reviewCount"],
        "versionCount": len(post["versions"]),
        "versionNo": version["versionNo"] if version else 1,
        "title": (version and version["title"]) or "（未填写标题）",
        "coverUrl": cover,
        "creatorId": post["creatorId"],
        "creatorNickname": creator["nickname"] if creator else "未知博主",
        "creatorXhsNickname": (creator or {}).get("xhsNickname") or (creator or {}).get("nickname") or "",
        "campaignId": post["campaignId"],
        "campaignName": campaign["name"] if campaign else "未知任务",
        "campaignDeadline": campaign["deadline"] if campaign else None,
        "submittedAt": version.get("submittedAt") if version else None,
        "updatedAt": post["updatedAt"],
        "createdAt": post["createdAt"],
    }


def post_detail(post: Dict) -> Dict:
    creator = repo.find_user_by_id(post["creatorId"])
    campaign = repo.get_campaign(post["campaignId"])
    reviews = []
    for r in post["reviews"]:
        reviewer = repo.find_user_by_id(r["reviewerId"])
        reviews.append({**r, "reviewerNickname": reviewer["nickname"] if reviewer else "管理员"})
    detail = post_summary(post)
    detail.update(
        {
            "versions": post["versions"],
            "currentVersionId": post["currentVersionId"],
            "reviews": reviews,
            "publishRecord": post.get("publishRecord"),
            "approvedAt": post.get("approvedAt"),
            "creator": safe_user(creator) if creator else None,
            "campaign": campaign,
        }
    )
    return detail
