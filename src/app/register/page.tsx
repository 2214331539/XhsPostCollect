"use client";

import { useEffect } from "react";
import Brand from "@/components/Brand";
import ReturnToMainSystem from "@/components/ReturnToMainSystem";
import { Loading } from "@/components/ui";
import { mainSystemLoginUrl } from "@/lib/mainSystem";

export default function RegisterPage() {
  useEffect(() => {
    window.location.replace(mainSystemLoginUrl("creator-register"));
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="absolute right-5 top-5">
        <ReturnToMainSystem variant="public" />
      </div>
      <div className="mb-10 flex flex-col items-center gap-4 text-center">
        <Brand size="lg" />
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">博主注册</h1>
          <p className="mt-1.5 text-sm text-ink-2">正在前往小红书图文 Agent 注册入口。</p>
        </div>
      </div>
      <Loading />
    </main>
  );
}
