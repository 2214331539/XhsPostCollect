import type { Campaign, PostVersion } from "./types";

export interface PrecheckItem {
  level: "error" | "warning" | "pass";
  message: string;
}

/** 提交前的系统自动初步检查（非最终审核，减少低级错误） */
export function precheck(campaign: Campaign, version: Pick<PostVersion, "title" | "content" | "hashtags" | "assets">): PrecheckItem[] {
  const items: PrecheckItem[] = [];
  const text = `${version.title}\n${version.content}`;
  const images = version.assets.filter((a) => a.fileType === "image");

  if (!version.title.trim()) items.push({ level: "error", message: "标题不能为空" });
  else if (version.title.length > 20)
    items.push({ level: "warning", message: `标题 ${version.title.length} 字，小红书标题建议 20 字以内` });
  else items.push({ level: "pass", message: "标题已填写" });

  if (!version.content.trim()) items.push({ level: "error", message: "正文不能为空" });
  else if (version.content.length < 100)
    items.push({ level: "warning", message: `正文仅 ${version.content.length} 字，建议充实到 300 字以上` });
  else items.push({ level: "pass", message: `正文 ${version.content.length} 字` });

  if (images.length === 0) items.push({ level: "error", message: "至少需要上传一张图片" });
  else if (images.length < campaign.minImages)
    items.push({ level: "error", message: `图片 ${images.length} 张，任务要求至少 ${campaign.minImages} 张` });
  else if (images.length > campaign.maxImages)
    items.push({ level: "error", message: `图片 ${images.length} 张，超出任务上限 ${campaign.maxImages} 张` });
  else items.push({ level: "pass", message: `已上传 ${images.length} 张图片，数量符合要求` });

  const hitForbidden = campaign.forbiddenWords.filter((w) => text.includes(w));
  if (hitForbidden.length > 0)
    items.push({ level: "error", message: `出现禁用词：${hitForbidden.join("、")}` });
  else items.push({ level: "pass", message: "未检出禁用词" });

  const hitCompetitor = campaign.competitorWords.filter((w) => text.includes(w));
  if (hitCompetitor.length > 0)
    items.push({ level: "error", message: `出现竞品词：${hitCompetitor.join("、")}` });
  else if (campaign.competitorWords.length > 0)
    items.push({ level: "pass", message: "未检出竞品词" });

  const missingKeywords = campaign.requiredKeywords.filter((w) => !text.includes(w));
  if (missingKeywords.length > 0)
    items.push({ level: "warning", message: `缺少产品关键词：${missingKeywords.join("、")}` });
  else if (campaign.requiredKeywords.length > 0)
    items.push({ level: "pass", message: "产品关键词已覆盖" });

  const missingTags = campaign.requiredHashtags.filter((t) => !version.hashtags.includes(t));
  if (missingTags.length > 0)
    items.push({ level: "error", message: `缺少必带话题：${missingTags.join(" ")}` });
  else if (campaign.requiredHashtags.length > 0)
    items.push({ level: "pass", message: "必带话题已包含" });

  return items;
}

export function precheckHasError(items: PrecheckItem[]) {
  return items.some((i) => i.level === "error");
}
