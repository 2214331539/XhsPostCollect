import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { postSummary } from "@/lib/serialize";

export async function GET(req: NextRequest) {
  const { error } = await requireRole("admin");
  if (error) return error;

  const status = req.nextUrl.searchParams.get("status");
  const campaignId = req.nextUrl.searchParams.get("campaignId");

  let posts = getDb().posts.slice();
  if (status) posts = posts.filter((p) => p.status === status);
  if (campaignId) posts = posts.filter((p) => p.campaignId === campaignId);

  const list = posts
    .map(postSummary)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return NextResponse.json({ posts: list });
}
