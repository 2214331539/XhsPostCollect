import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { postSummary, safeUser } from "@/lib/serialize";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("admin");
  if (error) return error;

  const { id } = await params;
  const db = getDb();
  const campaign = db.campaigns.find((c) => c.id === id);
  if (!campaign) return NextResponse.json({ error: "任务不存在" }, { status: 404 });

  const participants = db.campaignCreators
    .filter((cc) => cc.campaignId === id)
    .map((cc) => {
      const u = db.users.find((x) => x.id === cc.creatorId);
      const post = db.posts.find((p) => p.campaignId === id && p.creatorId === cc.creatorId);
      return {
        creator: u ? safeUser(u) : null,
        joinedAt: cc.joinedAt,
        post: post ? postSummary(post) : null,
      };
    })
    .filter((x) => x.creator);

  return NextResponse.json({ campaign, participants });
}
