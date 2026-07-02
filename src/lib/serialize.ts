import { getDb } from "./store";
import type { Post } from "./types";

export function safeUser(u: { id: string; email: string; role: string; nickname: string; xhsNickname?: string; xhsHomepageUrl?: string; fansCount?: number; contentCategory?: string; contactWechat?: string; createdAt: string }) {
  const { id, email, role, nickname, xhsNickname, xhsHomepageUrl, fansCount, contentCategory, contactWechat, createdAt } = u;
  return { id, email, role, nickname, xhsNickname, xhsHomepageUrl, fansCount, contentCategory, contactWechat, createdAt };
}

export function currentVersion(post: Post) {
  return post.versions.find((v) => v.id === post.currentVersionId) ?? post.versions[post.versions.length - 1];
}

/** 投稿列表行（管理端 / 用户端通用） */
export function postSummary(post: Post) {
  const db = getDb();
  const version = currentVersion(post);
  const creator = db.users.find((u) => u.id === post.creatorId);
  const campaign = db.campaigns.find((c) => c.id === post.campaignId);
  return {
    id: post.id,
    status: post.status,
    reviewCount: post.reviewCount,
    versionCount: post.versions.length,
    versionNo: version?.versionNo ?? 1,
    title: version?.title || "（未填写标题）",
    coverUrl: version?.assets.find((a) => a.fileType === "image")?.url ?? null,
    creatorId: post.creatorId,
    creatorNickname: creator?.nickname ?? "未知博主",
    creatorXhsNickname: creator?.xhsNickname ?? creator?.nickname ?? "",
    campaignId: post.campaignId,
    campaignName: campaign?.name ?? "未知任务",
    campaignDeadline: campaign?.deadline ?? null,
    submittedAt: version?.submittedAt ?? null,
    updatedAt: post.updatedAt,
    createdAt: post.createdAt,
  };
}

export function postDetail(post: Post) {
  const db = getDb();
  const creator = db.users.find((u) => u.id === post.creatorId);
  const campaign = db.campaigns.find((c) => c.id === post.campaignId);
  const reviews = post.reviews.map((r) => ({
    ...r,
    reviewerNickname: db.users.find((u) => u.id === r.reviewerId)?.nickname ?? "管理员",
  }));
  return {
    ...postSummary(post),
    versions: post.versions,
    currentVersionId: post.currentVersionId,
    reviews,
    publishRecord: post.publishRecord ?? null,
    approvedAt: post.approvedAt ?? null,
    creator: creator ? safeUser(creator) : null,
    campaign: campaign ?? null,
  };
}

export type PostSummaryDto = ReturnType<typeof postSummary>;
export type PostDetailDto = ReturnType<typeof postDetail>;
