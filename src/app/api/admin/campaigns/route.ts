import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  addCreatorsToCampaign,
  addLog,
  createCampaign,
  listCampaigns,
  listParticipants,
  listPosts,
  newId,
} from "@/lib/store";
import type { Campaign } from "@/lib/types";

export async function GET() {
  const { error } = await requireRole("admin");
  if (error) return error;

  const campaigns = listCampaigns().map((c) => {
    const posts = listPosts({ campaignId: c.id });
    return {
      ...c,
      creatorCount: listParticipants(c.id).length,
      postCount: posts.length,
      pendingCount: posts.filter((p) => p.status === "SUBMITTED").length,
      publishedCount: posts.filter((p) => p.status === "PUBLISHED_CONFIRMED" || p.status === "PUBLISHED_SUBMITTED").length,
    };
  });

  return NextResponse.json({ campaigns });
}

const splitWords = (v: unknown) =>
  String(v ?? "")
    .split(/[,，、\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

export async function POST(req: NextRequest) {
  const { user, error } = await requireRole("admin");
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const productName = String(body.productName ?? "").trim();
  const deadline = String(body.deadline ?? "");
  if (!name || !productName) {
    return NextResponse.json({ error: "请填写任务名称和产品名称" }, { status: 400 });
  }
  if (!deadline || Number.isNaN(new Date(deadline).getTime())) {
    return NextResponse.json({ error: "请选择发布截止时间" }, { status: 400 });
  }

  const hashtags = splitWords(body.requiredHashtags).map((t) => (t.startsWith("#") ? t : `#${t}`));
  const campaign: Campaign = {
    id: newId("c"),
    name,
    productName,
    brief: String(body.brief ?? ""),
    contentRequirements: String(body.contentRequirements ?? ""),
    materialRequirements: String(body.materialRequirements ?? ""),
    forbiddenWords: splitWords(body.forbiddenWords),
    competitorWords: splitWords(body.competitorWords),
    requiredKeywords: splitWords(body.requiredKeywords),
    requiredHashtags: hashtags,
    minImages: Math.max(1, Number(body.minImages ?? 3) || 3),
    maxImages: Math.max(1, Number(body.maxImages ?? 6) || 6),
    referenceNotes: String(body.referenceNotes ?? ""),
    startTime: new Date().toISOString(),
    deadline: new Date(deadline).toISOString(),
    status: "active",
    createdBy: user.id,
    createdAt: new Date().toISOString(),
  };
  createCampaign(campaign);

  const inviteIds: string[] = Array.isArray(body.creatorIds) ? body.creatorIds.map(String) : [];
  const added = addCreatorsToCampaign(campaign.id, inviteIds);
  addLog(user.id, "创建任务", "campaign", campaign.id, `创建任务「${name}」，邀请 ${added} 位博主`);

  return NextResponse.json({ campaign });
}
