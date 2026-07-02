import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "./store";
import type { Role, SessionPayload, User } from "./types";

const SECRET = process.env.SESSION_SECRET || "postcollect-demo-secret";
const COOKIE_NAME = "pc_session";
const WEEK = 7 * 24 * 3600;

function sign(data: string) {
  return crypto.createHmac("sha256", SECRET).update(data).digest("base64url");
}

export function createSessionToken(user: User): string {
  const payload: SessionPayload = {
    userId: user.id,
    role: user.role,
    nickname: user.nickname,
    exp: Math.floor(Date.now() / 1000) + WEEK,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySessionToken(store.get(COOKIE_NAME)?.value);
}

export async function getSessionUser(): Promise<User | null> {
  const session = await getSession();
  if (!session) return null;
  return getDb().users.find((u) => u.id === session.userId) ?? null;
}

/** API 路由守卫：未登录或角色不符时返回带错误响应的对象 */
export async function requireRole(role?: Role): Promise<
  { user: User; error: null } | { user: null; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return { user: null, error: NextResponse.json({ error: "未登录或登录已过期" }, { status: 401 }) };
  }
  if (role && user.role !== role) {
    return { user: null, error: NextResponse.json({ error: "没有权限执行此操作" }, { status: 403 }) };
  }
  return { user, error: null };
}

export function setSessionCookie(res: NextResponse, user: User) {
  res.cookies.set(COOKIE_NAME, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: WEEK,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
}
