import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  findPostByCampaignAndCreator,
  findUserById,
  listCampaigns,
  listCreators,
  listParticipants,
  listPosts,
  listRecentLogs,
} from "@/lib/store";
import { postSummary } from "@/lib/serialize";

export async function GET() {
  const { error } = await requireRole("admin");
  if (error) return error;

  const posts = listPosts();
  const campaigns = listCampaigns();
  const count = (s: string) => posts.filter((p) => p.status === s).length;

  // 逾期未提交：任务已过截止且博主没有已提交/已通过的投稿
  let overdue = 0;
  for (const c of campaigns) {
    if (new Date(c.deadline).getTime() > Date.now()) continue;
    for (const { creatorId } of listParticipants(c.id)) {
      const post = findPostByCampaignAndCreator(c.id, creatorId);
      if (!post || post.status === "DRAFT" || post.status === "REJECTED") overdue++;
    }
  }

  const stats = {
    creators: listCreators().length,
    activeCampaigns: campaigns.filter((c) => c.status === "active").length,
    pendingReview: count("SUBMITTED"),
    rejected: count("REJECTED"),
    approvedToPublish: count("APPROVED"),
    publishConfirm: count("PUBLISHED_SUBMITTED"),
    published: count("PUBLISHED_SUBMITTED") + count("PUBLISHED_CONFIRMED"),
    archived: count("PUBLISHED_CONFIRMED"),
    overdue,
  };

  const pendingList = posts
    .filter((p) => p.status === "SUBMITTED" || p.status === "PUBLISHED_SUBMITTED")
    .map(postSummary)
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));

  const recentLogs = listRecentLogs(8).map((log) => ({
    ...log,
    operatorNickname: findUserById(log.operatorId)?.nickname ?? "系统",
  }));

  return NextResponse.json({ stats, pendingList, recentLogs });
}
