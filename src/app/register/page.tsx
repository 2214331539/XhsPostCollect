"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import Brand from "@/components/Brand";
import { Btn, Card, Field, Input } from "@/components/ui";
import { api } from "@/lib/client";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ nickname: "", xhsNickname: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/register", { method: "POST", json: form });
      router.replace("/creator");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "注册失败");
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-10 flex flex-col items-center gap-4 text-center">
        <Brand size="lg" />
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">博主注册</h1>
          <p className="mt-1.5 text-sm text-ink-2">注册后自动加入进行中的推广任务（演示）。</p>
        </div>
      </div>

      <Card className="w-full max-w-[400px] p-8">
        <form className="space-y-4" onSubmit={submit}>
          <Field label="昵称" required>
            <Input placeholder="平台内显示的名字" value={form.nickname} onChange={set("nickname")} />
          </Field>
          <Field label="小红书昵称" hint="选填">
            <Input placeholder="你的小红书账号昵称" value={form.xhsNickname} onChange={set("xhsNickname")} />
          </Field>
          <Field label="邮箱" required>
            <Input type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set("email")} />
          </Field>
          <Field label="密码" required hint="至少 6 位">
            <Input type="password" autoComplete="new-password" placeholder="设置登录密码" value={form.password} onChange={set("password")} />
          </Field>
          {error && <p className="text-[13px] text-accent">{error}</p>}
          <Btn type="submit" size="lg" disabled={busy} className="w-full">
            {busy ? "注册中…" : "创建账号"}
          </Btn>
        </form>
        <p className="mt-5 text-center text-[13px] text-ink-2">
          已有账号？
          <Link href="/login" className="ml-1 font-medium text-ink underline-offset-2 hover:underline">
            去登录
          </Link>
        </p>
      </Card>
    </main>
  );
}
