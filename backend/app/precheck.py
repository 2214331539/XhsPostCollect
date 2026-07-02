"""提交前的系统自动初步检查（与前端 src/lib/precheck.ts 保持同一套规则与文案）"""

from typing import Dict, List


def precheck(campaign: Dict, version: Dict) -> List[Dict]:
    items: List[Dict] = []
    text = f"{version['title']}\n{version['content']}"
    images = [a for a in version["assets"] if a["fileType"] == "image"]
    title = version["title"]
    content = version["content"]

    if not title.strip():
        items.append({"level": "error", "message": "标题不能为空"})
    elif len(title) > 20:
        items.append({"level": "warning", "message": f"标题 {len(title)} 字，小红书标题建议 20 字以内"})
    else:
        items.append({"level": "pass", "message": "标题已填写"})

    if not content.strip():
        items.append({"level": "error", "message": "正文不能为空"})
    elif len(content) < 100:
        items.append({"level": "warning", "message": f"正文仅 {len(content)} 字，建议充实到 300 字以上"})
    else:
        items.append({"level": "pass", "message": f"正文 {len(content)} 字"})

    if len(images) == 0:
        items.append({"level": "error", "message": "至少需要上传一张图片"})
    elif len(images) < campaign["minImages"]:
        items.append({"level": "error", "message": f"图片 {len(images)} 张，任务要求至少 {campaign['minImages']} 张"})
    elif len(images) > campaign["maxImages"]:
        items.append({"level": "error", "message": f"图片 {len(images)} 张，超出任务上限 {campaign['maxImages']} 张"})
    else:
        items.append({"level": "pass", "message": f"已上传 {len(images)} 张图片，数量符合要求"})

    hit_forbidden = [w for w in campaign["forbiddenWords"] if w in text]
    if hit_forbidden:
        items.append({"level": "error", "message": "出现禁用词：" + "、".join(hit_forbidden)})
    else:
        items.append({"level": "pass", "message": "未检出禁用词"})

    hit_competitor = [w for w in campaign["competitorWords"] if w in text]
    if hit_competitor:
        items.append({"level": "error", "message": "出现竞品词：" + "、".join(hit_competitor)})
    elif campaign["competitorWords"]:
        items.append({"level": "pass", "message": "未检出竞品词"})

    missing_keywords = [w for w in campaign["requiredKeywords"] if w not in text]
    if missing_keywords:
        items.append({"level": "warning", "message": "缺少产品关键词：" + "、".join(missing_keywords)})
    elif campaign["requiredKeywords"]:
        items.append({"level": "pass", "message": "产品关键词已覆盖"})

    missing_tags = [t for t in campaign["requiredHashtags"] if t not in version["hashtags"]]
    if missing_tags:
        items.append({"level": "error", "message": "缺少必带话题：" + " ".join(missing_tags)})
    elif campaign["requiredHashtags"]:
        items.append({"level": "pass", "message": "必带话题已包含"})

    return items


def precheck_has_error(items: List[Dict]) -> bool:
    return any(i["level"] == "error" for i in items)
