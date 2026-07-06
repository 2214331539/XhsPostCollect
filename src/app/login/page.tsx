"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Brand from "@/components/Brand";
import ReturnToMainSystem from "@/components/ReturnToMainSystem";
import { Btn, Card, Field, Input } from "@/components/ui";
import { api } from "@/lib/client";
import { mainSystemLoginUrl } from "@/lib/mainSystem";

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
      <div className="absolute right-5 top-5">
        <ReturnToMainSystem variant="public" />
      </div>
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
          <a
            href={mainSystemLoginUrl("creator-register")}
            className="ml-1 font-medium text-ink underline-offset-2 hover:underline"
          >
            博主注册
          </a>
        </p>
      </Card>
    </main>
  );
}
