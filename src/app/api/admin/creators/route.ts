import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { safeUser } from "@/lib/serialize";

export async function GET() {
  const { error } = await requireRole("admin");
  if (error) return error;

  const db = getDb();
  const creators = db.users
    .filter((u) => u.role === "creator")
    .map((u) => {
      const posts = db.posts.filter((p) => p.creatorId === u.id);
      return {
        ...safeUser(u),
        campaignCount: db.campaignCreators.filter((cc) => cc.creatorId === u.id).length,
        postCount: posts.length,
        publishedCount: posts.filter((p) => p.status === "PUBLISHED_CONFIRMED" || p.status === "PUBLISHED_SUBMITTED").length,
        pendingCount: posts.filter((p) => p.status === "SUBMITTED").length,
      };
    });

  return NextResponse.json({ creators });
}
