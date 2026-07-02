import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { postSummary } from "@/lib/serialize";

/** 我参与的任务列表（含我在该任务下的投稿状态） */
export async function GET() {
  const { user, error } = await requireRole("creator");
  if (error) return error;

  const db = getDb();
  const joined = db.campaignCreators.filter((cc) => cc.creatorId === user.id);
  const campaigns = joined
    .map((cc) => db.campaigns.find((c) => c.id === cc.campaignId))
    .filter((c) => c !== undefined)
    .map((c) => {
      const myPost = db.posts.find((p) => p.campaignId === c.id && p.creatorId === user.id);
      return {
        ...c,
        myPost: myPost ? postSummary(myPost) : null,
      };
    })
    .sort((a, b) => (a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === "active" ? -1 : 1));

  return NextResponse.json({ campaigns });
}
