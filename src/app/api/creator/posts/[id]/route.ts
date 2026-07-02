import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  getCampaign,
  getPost,
  insertVersion,
  newId,
  updatePost,
  updateVersionContent,
} from "@/lib/store";
import { postDetail } from "@/lib/serialize";
import { precheck } from "@/lib/precheck";
import type { Asset, PostVersion } from "@/lib/types";

function findOwnPost(id: string, userId: string) {
  const post = getPost(id);
  if (!post || post.creatorId !== userId) return null;
  return post;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("creator");
  if (error) return error;
  const { id } = await params;
  const post = findOwnPost(id, user.id);
  if (!post) return NextResponse.json({ error: "投稿不存在" }, { status: 404 });

  const campaign = getCampaign(post.campaignId);
  const version = post.versions.find((v) => v.id === post.currentVersionId) ?? post.versions[post.versions.length - 1];
  return NextResponse.json({
    post: postDetail(post),
    precheck: campaign && version ? precheck(campaign, version) : [],
  });
}

/** 保存草稿：已提交过的版本不可变，打回后保存会自动生成新版本 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("creator");
  if (error) return error;
  const { id } = await params;
  const post = findOwnPost(id, user.id);
  if (!post) return NextResponse.json({ error: "投稿不存在" }, { status: 404 });

  if (post.status !== "DRAFT" && post.status !== "REJECTED") {
    return NextResponse.json({ error: "当前状态不可编辑（仅草稿或被打回的投稿可修改）" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const title = String(body.title ?? "");
  const content = String(body.content ?? "");
  const hashtags: string[] = Array.isArray(body.hashtags)
    ? body.hashtags.map((t: unknown) => String(t).trim()).filter(Boolean)
    : [];
  const assets: Asset[] = Array.isArray(body.assets)
    ? body.assets.map((a: Record<string, unknown>, i: number) => ({
        // 素材行 id 由服务端生成（每个版本独立成行，避免主键冲突）
        id: newId("asset"),
        fileType: a.fileType === "video" ? ("video" as const) : ("image" as const),
        fileName: String(a.fileName ?? "素材"),
        mimeType: String(a.mimeType ?? "image/jpeg"),
        fileSize: Number(a.fileSize ?? 0),
        url: String(a.url ?? ""),
        sortOrder: i,
      }))
    : [];
  const submitNote = String(body.submitNote ?? "");

  const latest = post.versions[post.versions.length - 1];
  const now = new Date().toISOString();
  let version: PostVersion;
  if (latest.submittedAt) {
    // 被打回后的修改 → 生成新版本，保留历史
    version = {
      id: newId("pv"),
      postId: post.id,
      versionNo: latest.versionNo + 1,
      title,
      content,
      hashtags,
      assets,
      submitNote,
      createdAt: now,
    };
    insertVersion(version);
    updatePost(post.id, { currentVersionId: version.id, updatedAt: now });
  } else {
    version = { ...latest, title, content, hashtags, assets, submitNote };
    updateVersionContent(version);
    updatePost(post.id, { updatedAt: now });
  }

  const fresh = getPost(post.id)!;
  const campaign = getCampaign(post.campaignId);
  return NextResponse.json({
    post: postDetail(fresh),
    precheck: campaign ? precheck(campaign, version) : [],
  });
}
