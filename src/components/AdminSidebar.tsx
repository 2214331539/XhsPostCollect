"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "数据看板", icon: "◧" },
  { href: "/admin/posts", label: "投稿审核", icon: "☰" },
  { href: "/admin/campaigns", label: "任务管理", icon: "◎" },
  { href: "/admin/creators", label: "博主管理", icon: "◉" },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map((it) => {
        const active =
          it.href === "/admin" ? pathname === "/admin" : pathname.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
              active
                ? "bg-black/[0.06] font-semibold text-ink"
                : "text-ink-2 hover:bg-black/[0.04] hover:text-ink"
            }`}
          >
            <span className="w-4 text-center text-[15px] leading-none opacity-70">{it.icon}</span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
