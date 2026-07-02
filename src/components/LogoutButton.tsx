"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/login");
        router.refresh();
      }}
      className="rounded-full px-3 py-1.5 text-[13px] text-ink-2 transition-colors hover:bg-black/[0.05] hover:text-ink"
    >
      退出登录
    </button>
  );
}
