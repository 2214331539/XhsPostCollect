import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { postDetail } from "@/lib/serialize";
import { precheck } from "@/lib/precheck";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireRole("admin");
  if (error) return error;

  const { id } = await params;
  const db = getDb();
  const post = db.posts.find((p) => p.id === id);
  if (!post) return NextResponse.json({ error: "投稿不存在" }, { status: 404 });

  const campaign = db.campaigns.find((c) => c.id === post.campaignId);
  const version = post.versions.find((v) => v.id === post.currentVersionId) ?? post.versions[post.versions.length - 1];

  return NextResponse.json({
    post: postDetail(post),
    precheck: campaign && version ? precheck(campaign, version) : [],
  });
}
