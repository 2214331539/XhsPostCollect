"use client";

import { mainSystemLoginUrl } from "@/lib/mainSystem";

export default function LogoutButton() {
  return (
    <button
      onClick={async () => {
        try {
          await fetch("/api/auth/logout", { method: "POST" });
        } finally {
          window.location.assign(mainSystemLoginUrl());
        }
      }}
      className="rounded-full px-3 py-1.5 text-[13px] text-ink-2 transition-colors hover:bg-black/[0.05] hover:text-ink"
    >
      退出登录
    </button>
  );
}
