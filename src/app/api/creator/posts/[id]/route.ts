import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb, newId } from "@/lib/store";
import { postDetail } from "@/lib/serialize";
import { precheck } from "@/lib/precheck";
import type { Asset, PostVersion } from "@/lib/types";

async function findOwnPost(id: string, userId: string) {
  const post = getDb().posts.find((p) => p.id === id);
  if (!post || post.creatorId !== userId) return null;
  return post;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("creator");
  if (error) return error;
  const { id } = await params;
  const post = await findOwnPost(id, user.id);
  if (!post) return NextResponse.json({ error: "投稿不存在" }, { status: 404 });

  const db = getDb();
  const campaign = db.campaigns.find((c) => c.id === post.campaignId);
  const detail = postDetail(post);
  const version = post.versions.find((v) => v.id === post.currentVersionId) ?? post.versions[post.versions.length - 1];
  return NextResponse.json({
    post: detail,
    precheck: campaign && version ? precheck(campaign, version) : [],
  });
}

/** 保存草稿：已提交过的版本不可变，打回后保存会自动生成新版本 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole("creator");
  if (error) return error;
  const { id } = await params;
  const post = await findOwnPost(id, user.id);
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
        id: String(a.id ?? newId("asset")),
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
      createdAt: new Date().toISOString(),
    };
    post.versions.push(version);
    post.currentVersionId = version.id;
  } else {
    latest.title = title;
    latest.content = content;
    latest.hashtags = hashtags;
    latest.assets = assets;
    latest.submitNote = submitNote;
    version = latest;
  }
  post.updatedAt = new Date().toISOString();

  const campaign = getDb().campaigns.find((c) => c.id === post.campaignId);
  return NextResponse.json({
    post: postDetail(post),
    precheck: campaign ? precheck(campaign, version) : [],
  });
}
