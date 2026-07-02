"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Btn, Card, Loading } from "@/components/ui";
import { api } from "@/lib/client";
import { daysLeft, fmtDate } from "@/lib/format";
import type { Campaign } from "@/lib/types";

type CampaignRow = Campaign & {
  creatorCount: number;
  postCount: number;
  pendingCount: number;
  publishedCount: number;
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRow[] | null>(null);

  useEffect(() => {
    api<{ campaigns: CampaignRow[] }>("/api/admin/campaigns").then((d) => setCampaigns(d.campaigns));
  }, []);

  if (!campaigns) return <Loading />;

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight">任务管理</h1>
          <p className="mt-1 text-sm text-ink-2">创建推广任务，跟踪每位博主的投稿进度。</p>
        </div>
        <Link href="/admin/campaigns/new">
          <Btn>＋ 创建任务</Btn>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {campaigns.map((c) => {
          const left = daysLeft(c.deadline);
          return (
            <Link key={c.id} href={`/admin/campaigns/${c.id}`}>
              <Card className="group h-full p-6 transition-shadow hover:shadow-pop">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-semibold tracking-tight group-hover:underline group-hover:underline-offset-4">
                      {c.name}
                    </h2>
                    <p className="mt-1 text-[13px] text-ink-2">{c.productName}</p>
                  </div>
                  {c.status === "ended" ? (
                    <span className="shrink-0 rounded-full bg-black/[0.05] px-2.5 py-1 text-xs text-ink-2">已结束</span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-[#e9f6ee] px-2.5 py-1 text-xs font-medium text-[#177a43]">
                      进行中{left > 0 && ` · 剩 ${left} 天`}
                    </span>
                  )}
                </div>
                <div className="mt-5 grid grid-cols-4 gap-2 border-t border-black/[0.06] pt-4 text-center">
                  {[
                    ["博主", c.creatorCount],
                    ["投稿", c.postCount],
                    ["待审核", c.pendingCount],
                    ["已发布", c.publishedCount],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="font-mono text-[18px] font-semibold">{value}</p>
                      <p className="mt-0.5 text-[11px] text-ink-3">{label}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-right text-xs text-ink-3">截止 {fmtDate(c.deadline)}</p>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
