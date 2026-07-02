import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { getDb, hashPassword, newId, addLog } from "@/lib/store";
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
  const db = getDb();
  if (db.users.some((u) => u.email === email)) {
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
  db.users.push(user);
  // demo：新注册博主自动加入进行中的任务，便于体验完整流程
  db.campaigns
    .filter((c) => c.status === "active")
    .forEach((c) =>
      db.campaignCreators.push({ campaignId: c.id, creatorId: user.id, joinedAt: new Date().toISOString() })
    );
  addLog(user.id, "注册", "user", user.id, `博主 ${nickname} 注册加入平台`);

  const res = NextResponse.json({ user: safeUser(user) });
  setSessionCookie(res, user);
  return res;
}
