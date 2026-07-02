import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { addLog, findUserById, getPost, updatePost, upsertPublishRecord } from "@/lib/store";
import { postDetail } from "@/lib/serialize";

/** 管理员确认博主提交的发布证明 → 归档 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("admin");
  if (error) return error;

  const { id } = await params;
  const post = getPost(id);
  if (!post) return NextResponse.json({ error: "投稿不存在" }, { status: 404 });

  if (post.status !== "PUBLISHED_SUBMITTED" || !post.publishRecord) {
    return NextResponse.json({ error: "该投稿还没有待确认的发布证明" }, { status: 400 });
  }

  const now = new Date().toISOString();
  upsertPublishRecord(post.id, { ...post.publishRecord, confirmedBy: user.id, confirmedAt: now });
  updatePost(post.id, { status: "PUBLISHED_CONFIRMED", updatedAt: now });

  const creator = findUserById(post.creatorId);
  addLog(user.id, "确认归档", "post", post.id, `确认 ${creator?.nickname ?? ""} 的发布证明，投稿归档`);

  return NextResponse.json({ post: postDetail(getPost(post.id)!) });
}
