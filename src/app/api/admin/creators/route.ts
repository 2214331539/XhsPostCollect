import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { countCampaignsForCreator, listCreators, listPosts } from "@/lib/store";
import { safeUser } from "@/lib/serialize";

export async function GET() {
  const { error } = await requireRole("admin");
  if (error) return error;

  const creators = listCreators().map((u) => {
    const posts = listPosts({ creatorId: u.id });
    return {
      ...safeUser(u),
      campaignCount: countCampaignsForCreator(u.id),
      postCount: posts.length,
      publishedCount: posts.filter((p) => p.status === "PUBLISHED_CONFIRMED" || p.status === "PUBLISHED_SUBMITTED").length,
      pendingCount: posts.filter((p) => p.status === "SUBMITTED").length,
    };
  });

  return NextResponse.json({ creators });
}
