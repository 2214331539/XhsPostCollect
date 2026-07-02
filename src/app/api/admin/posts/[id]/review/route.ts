import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { addLog, addReview, findUserById, getPost, newId, updatePost } from "@/lib/store";
import { postDetail } from "@/lib/serialize";
import type { IssueSeverity, IssueType, ReviewIssue, ReviewRecord } from "@/lib/types";

/** 审核：通过 / 打回（打回必须附结构化意见） */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("admin");
  if (error) return error;

  const { id } = await params;
  const post = getPost(id);
  if (!post) return NextResponse.json({ error: "投稿不存在" }, { status: 404 });

  if (post.status !== "SUBMITTED") {
    return NextResponse.json({ error: "该投稿当前不在待审核状态" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const decision = body.decision === "approve" ? "approve" : body.decision === "reject" ? "reject" : null;
  if (!decision) return NextResponse.json({ error: "审核结论无效" }, { status: 400 });

  const summary = String(body.summary ?? "").trim();
  const rawIssues: Record<string, unknown>[] = Array.isArray(body.issues) ? body.issues : [];
  const issues: ReviewIssue[] = rawIssues
    .map((i) => ({
      id: newId("ri"),
      issueType: String(i.issueType ?? "其他问题") as IssueType,
      severity: String(i.severity ?? "一般修改") as IssueSeverity,
      targetType: (["title", "content", "image", "video", "general"].includes(String(i.targetType))
        ? String(i.targetType)
        : "general") as ReviewIssue["targetType"],
      problem: String(i.problem ?? "").trim(),
      suggestion: String(i.suggestion ?? "").trim(),
    }))
    .filter((i) => i.problem);

  if (decision === "reject") {
    if (!summary) return NextResponse.json({ error: "打回时必须填写总体审核意见" }, { status: 400 });
    if (issues.length === 0) {
      return NextResponse.json({ error: "打回时至少要写一条具体问题，让博主知道怎么改" }, { status: 400 });
    }
  }

  const version = post.versions.find((v) => v.id === post.currentVersionId) ?? post.versions[post.versions.length - 1];
  const now = new Date().toISOString();
  const record: ReviewRecord = {
    id: newId("rr"),
    postId: post.id,
    postVersionId: version.id,
    versionNo: version.versionNo,
    reviewerId: user.id,
    decision,
    summary,
    issues,
    createdAt: now,
  };
  addReview(record);

  const creator = findUserById(post.creatorId);
  if (decision === "approve") {
    updatePost(post.id, { status: "APPROVED", approvedAt: now, reviewCount: post.reviewCount + 1, updatedAt: now });
    addLog(user.id, "审核通过", "post", post.id, `通过 ${creator?.nickname ?? ""} 的投稿（第 ${version.versionNo} 版）`);
  } else {
    updatePost(post.id, { status: "REJECTED", reviewCount: post.reviewCount + 1, updatedAt: now });
    addLog(user.id, "审核打回", "post", post.id, `打回 ${creator?.nickname ?? ""} 的投稿（第 ${version.versionNo} 版），提出 ${issues.length} 条修改意见`);
  }

  return NextResponse.json({ post: postDetail(getPost(post.id)!) });
}
