import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb, newId, addLog } from "@/lib/store";
import type { Campaign } from "@/lib/types";

export async function GET() {
  const { error } = await requireRole("admin");
  if (error) return error;

  const db = getDb();
  const campaigns = db.campaigns
    .map((c) => {
      const posts = db.posts.filter((p) => p.campaignId === c.id);
      return {
        ...c,
        creatorCount: db.campaignCreators.filter((cc) => cc.campaignId === c.id).length,
        postCount: posts.length,
        pendingCount: posts.filter((p) => p.status === "SUBMITTED").length,
        publishedCount: posts.filter((p) => p.status === "PUBLISHED_CONFIRMED" || p.status === "PUBLISHED_SUBMITTED").length,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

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
  const db = getDb();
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
  db.campaigns.push(campaign);

  // 邀请指定博主（demo：直接加入）
  const inviteIds: string[] = Array.isArray(body.creatorIds) ? body.creatorIds : [];
  for (const creatorId of inviteIds) {
    if (db.users.some((u) => u.id === creatorId && u.role === "creator")) {
      db.campaignCreators.push({ campaignId: campaign.id, creatorId, joinedAt: new Date().toISOString() });
    }
  }
  addLog(user.id, "创建任务", "campaign", campaign.id, `创建任务「${name}」，邀请 ${inviteIds.length} 位博主`);

  return NextResponse.json({ campaign });
}
