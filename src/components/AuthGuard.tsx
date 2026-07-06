"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Role } from "@/lib/types";
import type { SafeUser } from "@/lib/serialize";
import { Loading } from "./ui";

/** 客户端鉴权守卫：校验登录态与角色，未通过则跳转 */
export default function AuthGuard({
  role,
  children,
}: {
  role: Role;
  children: (user: SafeUser) => React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<SafeUser | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (!d.user) {
          router.replace("/login");
          return;
        }
        if (d.user.role !== role) {
          if (d.user.role === "admin") router.replace("/admin");
          else if (d.user.role === "creator") router.replace("/creator");
          else router.replace("/login");
          return;
        }
        setUser(d.user);
      })
      .catch(() => {
        if (!cancelled) router.replace("/login");
      });
    return () => {
      cancelled = true;
    };
  }, [role, router]);

  if (!user) return <Loading />;
  return <>{children(user)}</>;
}
