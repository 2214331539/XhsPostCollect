import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { safeUser } from "@/lib/serialize";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null });
  return NextResponse.json({ user: safeUser(user) });
}
