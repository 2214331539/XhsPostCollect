"use client";

import Link from "next/link";
import AuthGuard from "@/components/AuthGuard";
import Brand from "@/components/Brand";
import LogoutButton from "@/components/LogoutButton";
import ReturnToMainSystem from "@/components/ReturnToMainSystem";
import { Avatar } from "@/components/ui";

export default function CreatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard role="creator">
      {(user) => (
        <div className="min-h-screen">
          <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-canvas/80 backdrop-blur-xl">
            <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
              <Link href="/creator">
                <Brand size="sm" />
              </Link>
              <nav className="flex items-center gap-2">
                <Link
                  href="/creator"
                  className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-black/[0.05]"
                >
                  我的任务
                </Link>
                <ReturnToMainSystem />
                <span className="mx-1 h-4 w-px bg-black/[0.1]" />
                <span className="flex items-center gap-2 text-[13px] text-ink-2">
                  <Avatar name={user.nickname} size={26} />
                  {user.nickname}
                </span>
                <LogoutButton />
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
        </div>
      )}
    </AuthGuard>
  );
}
