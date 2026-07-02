import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { getDb, hashPassword } from "@/lib/store";
import { safeUser } from "@/lib/serialize";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) {
    return NextResponse.json({ error: "请输入邮箱和密码" }, { status: 400 });
  }
  const user = getDb().users.find(
    (u) => u.email.toLowerCase() === String(email).toLowerCase().trim()
  );
  if (!user || user.passwordHash !== hashPassword(String(password))) {
    return NextResponse.json({ error: "邮箱或密码不正确" }, { status: 401 });
  }
  const res = NextResponse.json({ user: safeUser(user) });
  setSessionCookie(res, user);
  return res;
}
