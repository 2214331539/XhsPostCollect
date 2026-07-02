import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { listPosts } from "@/lib/store";
import { postSummary } from "@/lib/serialize";
import type { PostStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { error } = await requireRole("admin");
  if (error) return error;

  const status = req.nextUrl.searchParams.get("status") as PostStatus | null;
  const campaignId = req.nextUrl.searchParams.get("campaignId");

  const posts = listPosts({
    status: status ?? undefined,
    campaignId: campaignId ?? undefined,
  }).map(postSummary);

  return NextResponse.json({ posts });
}
