import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { postSummary } from "@/lib/serialize";

export async function GET() {
  const { error } = await requireRole("admin");
  if (error) return error;

  const db = getDb();
  const posts = db.posts;
  const count = (s: string) => posts.filter((p) => p.status === s).length;

  // 逾期未提交：任务已过截止且博主没有已提交/已通过的投稿
  let overdue = 0;
  for (const c of db.campaigns) {
    if (new Date(c.deadline).getTime() > Date.now()) continue;
    for (const cc of db.campaignCreators.filter((x) => x.campaignId === c.id)) {
      const post = posts.find((p) => p.campaignId === c.id && p.creatorId === cc.creatorId);
      if (!post || post.status === "DRAFT" || post.status === "REJECTED") overdue++;
    }
  }

  const stats = {
    creators: db.users.filter((u) => u.role === "creator").length,
    activeCampaigns: db.campaigns.filter((c) => c.status === "active").length,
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

  const recentLogs = [...db.auditLogs]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8)
    .map((log) => ({
      ...log,
      operatorNickname: db.users.find((u) => u.id === log.operatorId)?.nickname ?? "系统",
    }));

  return NextResponse.json({ stats, pendingList, recentLogs });
}
