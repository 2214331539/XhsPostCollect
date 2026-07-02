"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, Empty, Loading, StatusBadge } from "@/components/ui";
import { api } from "@/lib/client";
import { daysLeft, fmtDate } from "@/lib/format";
import type { Campaign } from "@/lib/types";
import type { PostSummaryDto } from "@/lib/serialize";

type CampaignRow = Campaign & { myPost: PostSummaryDto | null };

export default function CreatorHome() {
  const [campaigns, setCampaigns] = useState<CampaignRow[] | null>(null);

  useEffect(() => {
    api<{ campaigns: CampaignRow[] }>("/api/creator/campaigns").then((d) =>
      setCampaigns(d.campaigns)
    );
  }, []);

  if (!campaigns) return <Loading />;

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[24px] font-semibold tracking-tight">我的任务</h1>
        <p className="mt-1 text-sm text-ink-2">
          选择一个任务开始投稿，或继续处理进行中的稿件。
        </p>
      </div>

      {campaigns.length === 0 ? (
        <Empty text="暂时没有参与中的任务，等待管理员邀请。" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {campaigns.map((c) => {
            const left = daysLeft(c.deadline);
            return (
              <Link key={c.id} href={`/creator/campaigns/${c.id}`}>
                <Card className="group h-full p-6 transition-shadow hover:shadow-pop">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[16px] font-semibold leading-snug tracking-tight group-hover:underline group-hover:underline-offset-4">
                        {c.name}
                      </h2>
                      <p className="mt-1 text-[13px] text-ink-2">{c.productName}</p>
                    </div>
                    {c.status === "ended" ? (
                      <span className="shrink-0 rounded-full bg-black/[0.05] px-2.5 py-1 text-xs text-ink-2">
                        已结束
                      </span>
                    ) : (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                          left <= 3 ? "bg-accent-soft text-accent" : "bg-black/[0.05] text-ink-2"
                        }`}
                      >
                        {left > 0 ? `剩 ${left} 天` : "已截稿"}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-ink-2">
                    {c.brief}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-black/[0.06] pt-4">
                    <span className="text-xs text-ink-3">
                      截止 {fmtDate(c.deadline)} · 图片 {c.minImages}-{c.maxImages} 张
                    </span>
                    {c.myPost ? (
                      <StatusBadge status={c.myPost.status} short />
                    ) : c.status === "active" ? (
                      <span className="text-xs font-medium text-taglink">去投稿 →</span>
                    ) : (
                      <span className="text-xs text-ink-3">未投稿</span>
                    )}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
