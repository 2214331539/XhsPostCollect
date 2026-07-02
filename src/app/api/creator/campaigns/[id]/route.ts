import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { postSummary } from "@/lib/serialize";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("creator");
  if (error) return error;

  const { id } = await params;
  const db = getDb();
  const campaign = db.campaigns.find((c) => c.id === id);
  if (!campaign) return NextResponse.json({ error: "任务不存在" }, { status: 404 });

  const joined = db.campaignCreators.some((cc) => cc.campaignId === id && cc.creatorId === user.id);
  if (!joined) return NextResponse.json({ error: "你未参与该任务" }, { status: 403 });

  const myPost = db.posts.find((p) => p.campaignId === id && p.creatorId === user.id);
  return NextResponse.json({ campaign, myPost: myPost ? postSummary(myPost) : null });
}
