import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  addLog,
  createPostWithVersion,
  findPostByCampaignAndCreator,
  getCampaign,
  isCreatorInCampaign,
  newId,
} from "@/lib/store";
import type { Post, PostVersion } from "@/lib/types";

/** 在任务下创建投稿草稿 */
export async function POST(req: NextRequest) {
  const { user, error } = await requireRole("creator");
  if (error) return error;

  const { campaignId } = await req.json().catch(() => ({}));
  const campaign = getCampaign(String(campaignId ?? ""));
  if (!campaign) return NextResponse.json({ error: "任务不存在" }, { status: 404 });
  if (campaign.status !== "active") {
    return NextResponse.json({ error: "该任务已结束，无法投稿" }, { status: 400 });
  }
  if (!isCreatorInCampaign(campaign.id, user.id)) {
    return NextResponse.json({ error: "你未参与该任务" }, { status: 403 });
  }

  const existing = findPostByCampaignAndCreator(campaign.id, user.id);
  if (existing) return NextResponse.json({ post: { id: existing.id } });

  const now = new Date().toISOString();
  const postId = newId("p");
  const version: PostVersion = {
    id: newId("pv"),
    postId,
    versionNo: 1,
    title: "",
    content: "",
    hashtags: [...campaign.requiredHashtags],
    assets: [],
    createdAt: now,
  };
  const post: Post = {
    id: postId,
    campaignId: campaign.id,
    creatorId: user.id,
    status: "DRAFT",
    reviewCount: 0,
    currentVersionId: version.id,
    versions: [version],
    reviews: [],
    createdAt: now,
    updatedAt: now,
  };
  createPostWithVersion(post);
  addLog(user.id, "创建草稿", "post", postId, `${user.nickname} 在任务「${campaign.name}」下创建投稿草稿`);
  return NextResponse.json({ post: { id: postId } });
}
