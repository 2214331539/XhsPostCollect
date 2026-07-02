import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { findPostByCampaignAndCreator, listCampaignsForCreator } from "@/lib/store";
import { postSummary } from "@/lib/serialize";

/** 我参与的任务列表（含我在该任务下的投稿状态） */
export async function GET() {
  const { user, error } = await requireRole("creator");
  if (error) return error;

  const campaigns = listCampaignsForCreator(user.id).map((c) => {
    const myPost = findPostByCampaignAndCreator(c.id, user.id);
    return { ...c, myPost: myPost ? postSummary(myPost) : null };
  });

  return NextResponse.json({ campaigns });
}
