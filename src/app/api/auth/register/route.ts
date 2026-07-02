import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { addLog, createUser, findUserByEmail, hashPassword, newId } from "@/lib/store";
import { safeUser } from "@/lib/serialize";
import type { User } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const nickname = String(body.nickname ?? "").trim();
  const xhsNickname = String(body.xhsNickname ?? "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "邮箱格式不正确" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "密码至少需要 6 位" }, { status: 400 });
  }
  if (!nickname) {
    return NextResponse.json({ error: "请填写昵称" }, { status: 400 });
  }
  if (findUserByEmail(email)) {
    return NextResponse.json({ error: "该邮箱已注册，请直接登录" }, { status: 409 });
  }
  const user: User = {
    id: newId("u"),
    email,
    passwordHash: hashPassword(password),
    role: "creator",
    nickname,
    xhsNickname: xhsNickname || nickname,
    createdAt: new Date().toISOString(),
  };
  createUser(user);
  addLog(user.id, "注册", "user", user.id, `博主 ${nickname} 注册加入平台`);

  const res = NextResponse.json({ user: safeUser(user) });
  setSessionCookie(res, user);
  return res;
}
