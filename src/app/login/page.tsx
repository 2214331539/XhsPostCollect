"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import Brand from "@/components/Brand";
import { Btn, Card, Field, Input } from "@/components/ui";
import { api } from "@/lib/client";

const demoAccounts = [
  { label: "管理员 · 陈运营", email: "admin@demo.com", password: "admin123" },
  { label: "博主 · 林小满", email: "lin@demo.com", password: "demo123" },
  { label: "博主 · 阿茉", email: "mo@demo.com", password: "demo123" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const login = async (em: string, pw: string) => {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ user: { role: string } }>("/api/auth/login", {
        method: "POST",
        json: { email: em, password: pw },
      });
      router.replace(data.user.role === "admin" ? "/admin" : "/creator");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "登录失败");
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-10 flex flex-col items-center gap-4 text-center">
        <Brand size="lg" />
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">
            素人博主内容审核平台
          </h1>
          <p className="mt-1.5 text-sm text-ink-2">
            从种草草稿到发布归档，一条流程走完。
          </p>
        </div>
      </div>

      <Card className="w-full max-w-[400px] p-8">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            login(email, password);
          }}
        >
          <Field label="邮箱" required>
            <Input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="密码" required>
            <Input
              type="password"
              autoComplete="current-password"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error && <p className="text-[13px] text-accent">{error}</p>}
          <Btn type="submit" size="lg" disabled={busy} className="w-full">
            {busy ? "登录中…" : "登录"}
          </Btn>
        </form>

        <p className="mt-5 text-center text-[13px] text-ink-2">
          还没有账号？
          <Link href="/register" className="ml-1 font-medium text-ink underline-offset-2 hover:underline">
            博主注册
          </Link>
        </p>
      </Card>

      <div className="mt-8 w-full max-w-[400px]">
        <p className="mb-2.5 text-center text-xs text-ink-3">演示账号，点击直接登录</p>
        <div className="flex flex-wrap justify-center gap-2">
          {demoAccounts.map((acc) => (
            <button
              key={acc.email}
              disabled={busy}
              onClick={() => login(acc.email, acc.password)}
              className="rounded-full border border-black/[0.1] bg-surface px-3.5 py-1.5 text-xs text-ink-2 transition-colors hover:border-black/[0.25] hover:text-ink"
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
