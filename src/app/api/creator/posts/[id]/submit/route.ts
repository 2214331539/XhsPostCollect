import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb, addLog } from "@/lib/store";
import { postDetail } from "@/lib/serialize";
import { precheck, precheckHasError } from "@/lib/precheck";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("creator");
  if (error) return error;
  const { id } = await params;
  const db = getDb();
  const post = db.posts.find((p) => p.id === id && p.creatorId === user.id);
  if (!post) return NextResponse.json({ error: "投稿不存在" }, { status: 404 });

  if (post.status !== "DRAFT" && post.status !== "REJECTED") {
    return NextResponse.json({ error: "当前状态无法提交" }, { status: 400 });
  }

  const version = post.versions[post.versions.length - 1];
  if (version.submittedAt) {
    return NextResponse.json({ error: "该版本已提交过，请先修改内容生成新版本" }, { status: 400 });
  }

  const campaign = db.campaigns.find((c) => c.id === post.campaignId);
  if (!campaign) return NextResponse.json({ error: "任务不存在" }, { status: 404 });

  const checks = precheck(campaign, version);
  if (precheckHasError(checks)) {
    return NextResponse.json(
      { error: "自动预检未通过，请根据提示修改后再提交", precheck: checks },
      { status: 422 }
    );
  }

  version.submittedAt = new Date().toISOString();
  post.currentVersionId = version.id;
  post.status = "SUBMITTED";
  post.updatedAt = version.submittedAt;
  addLog(
    user.id,
    version.versionNo === 1 ? "提交投稿" : "重新提交",
    "post",
    post.id,
    `${user.nickname} 提交「${campaign.name}」投稿（第 ${version.versionNo} 版）`
  );

  return NextResponse.json({ post: postDetail(post), precheck: checks });
}
