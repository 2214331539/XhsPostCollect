import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb, addLog } from "@/lib/store";
import { postDetail } from "@/lib/serialize";

/** 审核通过后，博主回填小红书笔记链接与发布截图 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("creator");
  if (error) return error;
  const { id } = await params;
  const db = getDb();
  const post = db.posts.find((p) => p.id === id && p.creatorId === user.id);
  if (!post) return NextResponse.json({ error: "投稿不存在" }, { status: 404 });

  if (post.status !== "APPROVED" && post.status !== "PUBLISHED_SUBMITTED") {
    return NextResponse.json({ error: "投稿尚未通过审核，无法提交发布证明" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const xhsNoteUrl = String(body.xhsNoteUrl ?? "").trim();
  if (!/^https?:\/\/.+/.test(xhsNoteUrl)) {
    return NextResponse.json({ error: "请填写有效的小红书笔记链接（以 http 开头）" }, { status: 400 });
  }

  post.publishRecord = {
    xhsNoteUrl,
    screenshotUrl: body.screenshotUrl ? String(body.screenshotUrl) : undefined,
    publishedAt: body.publishedAt ? String(body.publishedAt) : new Date().toISOString(),
    note: body.note ? String(body.note) : undefined,
  };
  post.status = "PUBLISHED_SUBMITTED";
  post.updatedAt = new Date().toISOString();
  addLog(user.id, "提交发布证明", "post", post.id, `${user.nickname} 提交了发布链接，等待管理员确认`);

  return NextResponse.json({ post: postDetail(post) });
}
