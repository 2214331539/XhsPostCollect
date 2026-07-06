"use client";

import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";
import AuthGuard from "@/components/AuthGuard";
import Brand from "@/components/Brand";
import LogoutButton from "@/components/LogoutButton";
import ReturnToMainSystem from "@/components/ReturnToMainSystem";
import { Avatar } from "@/components/ui";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard role="admin">
      {(user) => (
        <div className="flex min-h-screen">
          <aside className="fixed inset-y-0 left-0 z-40 hidden w-[220px] flex-col border-r border-black/[0.06] bg-surface px-4 py-5 md:flex">
            <Link href="/admin" className="mb-7 px-2">
              <Brand size="sm" />
            </Link>
            <AdminSidebar />
            <div className="mt-auto space-y-2 border-t border-black/[0.06] px-2 pt-4">
              <ReturnToMainSystem variant="sidebar" />
              <div className="flex items-center gap-2.5">
                <Avatar name={user.nickname} size={30} />
                <div>
                  <p className="text-[13px] font-medium leading-tight">{user.nickname}</p>
                  <p className="text-[11px] text-ink-3">管理员</p>
                </div>
              </div>
              <LogoutButton />
            </div>
          </aside>
          <div className="flex-1 md:pl-[220px]">
            <main className="mx-auto max-w-[1200px] px-6 py-8">{children}</main>
          </div>
        </div>
      )}
    </AuthGuard>
  );
}
