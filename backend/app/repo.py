"""数据访问层：所有函数返回 camelCase 字典，与前端 DTO 对齐。"""

import json
from typing import Any, Dict, List, Optional

from .config import UPLOAD_DIR
from .db import db, new_id, now_iso

Row = Dict[str, Any]

# ---------------- 行映射 ----------------


def _user(r) -> Row:
    return {
        "id": r["id"],
        "email": r["email"],
        "passwordHash": r["password_hash"],
        "role": r["role"],
        "nickname": r["nickname"],
        "xhsNickname": r["xhs_nickname"],
        "xhsHomepageUrl": r["xhs_homepage_url"],
        "fansCount": r["fans_count"],
        "contentCategory": r["content_category"],
        "contactWechat": r["contact_wechat"],
        "createdAt": r["created_at"],
    }


def _campaign(r) -> Row:
    return {
        "id": r["id"],
        "name": r["name"],
        "productName": r["product_name"],
        "brief": r["brief"],
        "contentRequirements": r["content_requirements"],
        "materialRequirements": r["material_requirements"],
        "forbiddenWords": json.loads(r["forbidden_words"]),
        "competitorWords": json.loads(r["competitor_words"]),
        "requiredKeywords": json.loads(r["required_keywords"]),
        "requiredHashtags": json.loads(r["required_hashtags"]),
        "minImages": r["min_images"],
        "maxImages": r["max_images"],
        "referenceNotes": r["reference_notes"],
        "startTime": r["start_time"],
        "deadline": r["deadline"],
        "status": r["status"],
        "createdBy": r["created_by"],
        "createdAt": r["created_at"],
    }


def _asset(r) -> Row:
    return {
        "id": r["id"],
        "fileType": r["file_type"],
        "fileName": r["file_name"],
        "mimeType": r["mime_type"],
        "fileSize": r["file_size"],
        "url": r["url"],
        "sortOrder": r["sort_order"],
    }


# ---------------- 用户 ----------------


def find_user_by_email(email: str) -> Optional[Row]:
    r = db().execute("SELECT * FROM users WHERE email = ?", (email.lower().strip(),)).fetchone()
    return _user(r) if r else None


def find_user_by_id(user_id: str) -> Optional[Row]:
    r = db().execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return _user(r) if r else None


def create_user(u: Row) -> None:
    db().execute(
        "INSERT INTO users (id, email, password_hash, role, nickname, xhs_nickname, xhs_homepage_url,"
        " fans_count, content_category, contact_wechat, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            u["id"], u["email"], u["passwordHash"], u["role"], u["nickname"],
            u.get("xhsNickname"), u.get("xhsHomepageUrl"), u.get("fansCount"),
            u.get("contentCategory"), u.get("contactWechat"), u["createdAt"],
        ),
    )


def list_creators() -> List[Row]:
    rows = db().execute("SELECT * FROM users WHERE role = 'creator' ORDER BY created_at DESC").fetchall()
    return [_user(r) for r in rows]


# ---------------- 任务 ----------------


def create_campaign(c: Row) -> None:
    db().execute(
        "INSERT INTO campaigns (id, name, product_name, brief, content_requirements, material_requirements,"
        " forbidden_words, competitor_words, required_keywords, required_hashtags,"
        " min_images, max_images, reference_notes, start_time, deadline, status, created_by, created_at)"
        " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            c["id"], c["name"], c["productName"], c["brief"], c["contentRequirements"],
            c["materialRequirements"], json.dumps(c["forbiddenWords"], ensure_ascii=False),
            json.dumps(c["competitorWords"], ensure_ascii=False),
            json.dumps(c["requiredKeywords"], ensure_ascii=False),
            json.dumps(c["requiredHashtags"], ensure_ascii=False),
            c["minImages"], c["maxImages"], c["referenceNotes"], c["startTime"],
            c["deadline"], c["status"], c["createdBy"], c["createdAt"],
        ),
    )


def get_campaign(campaign_id: str) -> Optional[Row]:
    r = db().execute("SELECT * FROM campaigns WHERE id = ?", (campaign_id,)).fetchone()
    return _campaign(r) if r else None


def list_campaigns() -> List[Row]:
    rows = db().execute("SELECT * FROM campaigns ORDER BY created_at DESC").fetchall()
    return [_campaign(r) for r in rows]


def list_campaigns_for_creator(creator_id: str) -> List[Row]:
    rows = db().execute(
        "SELECT c.* FROM campaigns c JOIN campaign_creators cc ON cc.campaign_id = c.id"
        " WHERE cc.creator_id = ?"
        " ORDER BY CASE c.status WHEN 'active' THEN 0 ELSE 1 END, c.created_at DESC",
        (creator_id,),
    ).fetchall()
    return [_campaign(r) for r in rows]


def is_creator_in_campaign(campaign_id: str, creator_id: str) -> bool:
    r = db().execute(
        "SELECT 1 FROM campaign_creators WHERE campaign_id = ? AND creator_id = ?",
        (campaign_id, creator_id),
    ).fetchone()
    return r is not None


def add_creators_to_campaign(campaign_id: str, creator_ids: List[str]) -> int:
    added = 0
    for creator_id in creator_ids:
        user = find_user_by_id(creator_id)
        if not user or user["role"] != "creator":
            continue
        cur = db().execute(
            "INSERT OR IGNORE INTO campaign_creators (campaign_id, creator_id, joined_at) VALUES (?, ?, ?)",
            (campaign_id, creator_id, now_iso()),
        )
        added += cur.rowcount
    return added


def list_participants(campaign_id: str) -> List[Row]:
    rows = db().execute(
        "SELECT creator_id, joined_at FROM campaign_creators WHERE campaign_id = ? ORDER BY joined_at",
        (campaign_id,),
    ).fetchall()
    return [{"creatorId": r["creator_id"], "joinedAt": r["joined_at"]} for r in rows]


def count_campaigns_for_creator(creator_id: str) -> int:
    r = db().execute(
        "SELECT COUNT(*) AS n FROM campaign_creators WHERE creator_id = ?", (creator_id,)
    ).fetchone()
    return r["n"]


# ---------------- 投稿（聚合读写） ----------------


def _load_versions(post_id: str) -> List[Row]:
    versions = []
    for r in db().execute(
        "SELECT * FROM post_versions WHERE post_id = ? ORDER BY version_no", (post_id,)
    ).fetchall():
        assets = [
            _asset(a)
            for a in db().execute(
                "SELECT * FROM assets WHERE post_version_id = ? ORDER BY sort_order", (r["id"],)
            ).fetchall()
        ]
        versions.append(
            {
                "id": r["id"],
                "postId": r["post_id"],
                "versionNo": r["version_no"],
                "title": r["title"],
                "content": r["content"],
                "hashtags": json.loads(r["hashtags"]),
                "assets": assets,
                "submitNote": r["submit_note"],
                "submittedAt": r["submitted_at"],
                "createdAt": r["created_at"],
            }
        )
    return versions


def _load_reviews(post_id: str) -> List[Row]:
    reviews = []
    for r in db().execute(
        "SELECT * FROM review_records WHERE post_id = ? ORDER BY created_at", (post_id,)
    ).fetchall():
        issues = [
            {
                "id": i["id"],
                "issueType": i["issue_type"],
                "severity": i["severity"],
                "targetType": i["target_type"],
                "problem": i["problem"],
                "suggestion": i["suggestion"],
            }
            for i in db().execute(
                "SELECT * FROM review_issues WHERE review_record_id = ?", (r["id"],)
            ).fetchall()
        ]
        reviews.append(
            {
                "id": r["id"],
                "postId": r["post_id"],
                "postVersionId": r["post_version_id"],
                "versionNo": r["version_no"],
                "reviewerId": r["reviewer_id"],
                "decision": r["decision"],
                "summary": r["summary"],
                "issues": issues,
                "createdAt": r["created_at"],
            }
        )
    return reviews


def _load_publish_record(post_id: str) -> Optional[Row]:
    r = db().execute("SELECT * FROM publish_records WHERE post_id = ?", (post_id,)).fetchone()
    if not r:
        return None
    return {
        "xhsNoteUrl": r["xhs_note_url"],
        "screenshotUrl": r["screenshot_url"],
        "publishedAt": r["published_at"],
        "note": r["note"],
        "confirmedBy": r["confirmed_by"],
        "confirmedAt": r["confirmed_at"],
    }


def get_post(post_id: str) -> Optional[Row]:
    r = db().execute("SELECT * FROM posts WHERE id = ?", (post_id,)).fetchone()
    if not r:
        return None
    return {
        "id": r["id"],
        "campaignId": r["campaign_id"],
        "creatorId": r["creator_id"],
        "status": r["status"],
        "reviewCount": r["review_count"],
        "currentVersionId": r["current_version_id"],
        "versions": _load_versions(r["id"]),
        "reviews": _load_reviews(r["id"]),
        "publishRecord": _load_publish_record(r["id"]),
        "approvedAt": r["approved_at"],
        "createdAt": r["created_at"],
        "updatedAt": r["updated_at"],
    }


def find_post_by_campaign_and_creator(campaign_id: str, creator_id: str) -> Optional[Row]:
    r = db().execute(
        "SELECT id FROM posts WHERE campaign_id = ? AND creator_id = ?", (campaign_id, creator_id)
    ).fetchone()
    return get_post(r["id"]) if r else None


def list_posts(status: Optional[str] = None, campaign_id: Optional[str] = None,
               creator_id: Optional[str] = None) -> List[Row]:
    where, params = [], []
    if status:
        where.append("status = ?")
        params.append(status)
    if campaign_id:
        where.append("campaign_id = ?")
        params.append(campaign_id)
    if creator_id:
        where.append("creator_id = ?")
        params.append(creator_id)
    sql = "SELECT id FROM posts"
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY updated_at DESC"
    rows = db().execute(sql, params).fetchall()
    return [p for p in (get_post(r["id"]) for r in rows) if p]


def _insert_assets(version_id: str, assets: List[Row]) -> None:
    for i, a in enumerate(assets):
        db().execute(
            "INSERT INTO assets (id, post_version_id, file_type, file_name, mime_type, file_size, url, sort_order)"
            " VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (a["id"], version_id, a["fileType"], a["fileName"], a["mimeType"], a["fileSize"], a["url"], i),
        )


def insert_version(v: Row) -> None:
    conn = db()
    conn.execute("BEGIN")
    try:
        conn.execute(
            "INSERT INTO post_versions (id, post_id, version_no, title, content, hashtags, submit_note,"
            " submitted_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                v["id"], v["postId"], v["versionNo"], v["title"], v["content"],
                json.dumps(v["hashtags"], ensure_ascii=False), v.get("submitNote"),
                v.get("submittedAt"), v["createdAt"],
            ),
        )
        _insert_assets(v["id"], v["assets"])
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise


def create_post_with_version(post: Row) -> None:
    conn = db()
    conn.execute("BEGIN")
    try:
        conn.execute(
            "INSERT INTO posts (id, campaign_id, creator_id, status, review_count, current_version_id,"
            " created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                post["id"], post["campaignId"], post["creatorId"], post["status"],
                post["reviewCount"], post["currentVersionId"], post["createdAt"], post["updatedAt"],
            ),
        )
        for v in post["versions"]:
            conn.execute(
                "INSERT INTO post_versions (id, post_id, version_no, title, content, hashtags, submit_note,"
                " submitted_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    v["id"], v["postId"], v["versionNo"], v["title"], v["content"],
                    json.dumps(v["hashtags"], ensure_ascii=False), v.get("submitNote"),
                    v.get("submittedAt"), v["createdAt"],
                ),
            )
            _insert_assets(v["id"], v["assets"])
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise


def update_version_content(v: Row) -> None:
    """覆盖未提交版本的内容（已提交版本不可变）"""
    conn = db()
    conn.execute("BEGIN")
    try:
        conn.execute(
            "UPDATE post_versions SET title = ?, content = ?, hashtags = ?, submit_note = ? WHERE id = ?",
            (v["title"], v["content"], json.dumps(v["hashtags"], ensure_ascii=False), v.get("submitNote"), v["id"]),
        )
        conn.execute("DELETE FROM assets WHERE post_version_id = ?", (v["id"],))
        _insert_assets(v["id"], v["assets"])
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise


_POST_FIELD_COLS = {
    "status": "status",
    "currentVersionId": "current_version_id",
    "reviewCount": "review_count",
    "approvedAt": "approved_at",
    "updatedAt": "updated_at",
}


def update_post(post_id: str, **fields) -> None:
    sets, params = [], []
    for key, col in _POST_FIELD_COLS.items():
        if key in fields:
            sets.append(f"{col} = ?")
            params.append(fields[key])
    if not sets:
        return
    params.append(post_id)
    db().execute(f"UPDATE posts SET {', '.join(sets)} WHERE id = ?", params)


def mark_version_submitted(version_id: str, at: str) -> None:
    db().execute("UPDATE post_versions SET submitted_at = ? WHERE id = ?", (at, version_id))


def add_review(record: Row) -> None:
    conn = db()
    conn.execute("BEGIN")
    try:
        conn.execute(
            "INSERT INTO review_records (id, post_id, post_version_id, version_no, reviewer_id, decision,"
            " summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                record["id"], record["postId"], record["postVersionId"], record["versionNo"],
                record["reviewerId"], record["decision"], record["summary"], record["createdAt"],
            ),
        )
        for i in record["issues"]:
            conn.execute(
                "INSERT INTO review_issues (id, review_record_id, issue_type, severity, target_type,"
                " problem, suggestion) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (i["id"], record["id"], i["issueType"], i["severity"], i["targetType"], i["problem"], i["suggestion"]),
            )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise


def upsert_publish_record(post_id: str, r: Row) -> None:
    db().execute(
        "INSERT INTO publish_records (post_id, xhs_note_url, screenshot_url, published_at, note,"
        " confirmed_by, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
        " ON CONFLICT (post_id) DO UPDATE SET xhs_note_url = excluded.xhs_note_url,"
        " screenshot_url = excluded.screenshot_url, published_at = excluded.published_at,"
        " note = excluded.note, confirmed_by = excluded.confirmed_by, confirmed_at = excluded.confirmed_at",
        (
            post_id, r["xhsNoteUrl"], r.get("screenshotUrl"), r["publishedAt"],
            r.get("note"), r.get("confirmedBy"), r.get("confirmedAt"),
        ),
    )


# ---------------- 操作日志 ----------------


def add_log(operator_id: str, action: str, target_type: str, target_id: str, detail: str) -> None:
    db().execute(
        "INSERT INTO audit_logs (id, operator_id, action, target_type, target_id, detail, created_at)"
        " VALUES (?, ?, ?, ?, ?, ?, ?)",
        (new_id("log"), operator_id, action, target_type, target_id, detail, now_iso()),
    )


def list_recent_logs(limit: int) -> List[Row]:
    rows = db().execute("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?", (limit,)).fetchall()
    return [
        {
            "id": r["id"],
            "operatorId": r["operator_id"],
            "action": r["action"],
            "targetType": r["target_type"],
            "targetId": r["target_id"],
            "detail": r["detail"],
            "createdAt": r["created_at"],
        }
        for r in rows
    ]


# ---------------- 文件（磁盘存储） ----------------


def save_file(file_id: str, file_name: str, mime_type: str, owner_id: str, data: bytes) -> None:
    (UPLOAD_DIR / file_id).write_bytes(data)
    db().execute(
        "INSERT INTO files (id, file_name, mime_type, file_size, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        (file_id, file_name, mime_type, len(data), owner_id, now_iso()),
    )


def get_file_meta(file_id: str) -> Optional[Row]:
    r = db().execute("SELECT * FROM files WHERE id = ?", (file_id,)).fetchone()
    if not r:
        return None
    return {
        "id": r["id"],
        "fileName": r["file_name"],
        "mimeType": r["mime_type"],
        "fileSize": r["file_size"],
        "ownerId": r["owner_id"],
        "path": UPLOAD_DIR / r["id"],
    }
