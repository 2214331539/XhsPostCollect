import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { addCreatorsToCampaign, addLog, getCampaign } from "@/lib/store";

/** 向已有任务追加邀请博主 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("admin");
  if (error) return error;

  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) return NextResponse.json({ error: "任务不存在" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const creatorIds: string[] = Array.isArray(body.creatorIds) ? body.creatorIds.map(String) : [];
  if (creatorIds.length === 0) {
    return NextResponse.json({ error: "请选择要邀请的博主" }, { status: 400 });
  }

  const added = addCreatorsToCampaign(id, creatorIds);
  if (added > 0) {
    addLog(user.id, "邀请博主", "campaign", id, `向任务「${campaign.name}」追加邀请 ${added} 位博主`);
  }
  return NextResponse.json({ added });
}
