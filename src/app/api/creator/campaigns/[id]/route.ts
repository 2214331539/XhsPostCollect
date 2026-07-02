import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { findPostByCampaignAndCreator, getCampaign, isCreatorInCampaign } from "@/lib/store";
import { postSummary } from "@/lib/serialize";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("creator");
  if (error) return error;

  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) return NextResponse.json({ error: "任务不存在" }, { status: 404 });
  if (!isCreatorInCampaign(id, user.id)) {
    return NextResponse.json({ error: "你未参与该任务" }, { status: 403 });
  }

  const myPost = findPostByCampaignAndCreator(id, user.id);
  return NextResponse.json({ campaign, myPost: myPost ? postSummary(myPost) : null });
}
