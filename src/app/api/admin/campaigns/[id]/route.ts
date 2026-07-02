import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { findPostByCampaignAndCreator, findUserById, getCampaign, listParticipants } from "@/lib/store";
import { postSummary, safeUser } from "@/lib/serialize";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("admin");
  if (error) return error;

  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) return NextResponse.json({ error: "任务不存在" }, { status: 404 });

  const participants = listParticipants(id)
    .map(({ creatorId, joinedAt }) => {
      const u = findUserById(creatorId);
      const post = findPostByCampaignAndCreator(id, creatorId);
      return {
        creator: u ? safeUser(u) : null,
        joinedAt,
        post: post ? postSummary(post) : null,
      };
    })
    .filter((x) => x.creator);

  return NextResponse.json({ campaign, participants });
}
