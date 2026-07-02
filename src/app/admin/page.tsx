"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, Card, Empty, Loading, StatusBadge } from "@/components/ui";
import { api } from "@/lib/client";
import { fmtDateTime } from "@/lib/format";
import type { PostSummaryDto } from "@/lib/serialize";

interface DashboardData {
  stats: {
    creators: number;
    activeCampaigns: number;
    pendingReview: number;
    rejected: number;
    approvedToPublish: number;
    publishConfirm: number;
    archived: number;
    overdue: number;
  };
  pendingList: PostSummaryDto[];
  recentLogs: { id: string; action: string; detail: string; operatorNickname: string; createdAt: string }[];
}

function StatTile({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <Card className="p-5">
      <p className={`font-mono text-[30px] font-semibold leading-none tracking-tight ${highlight && value > 0 ? "text-accent" : "text-ink"}`}>
        {value}
      </p>
      <p className="mt-2 text-[13px] text-ink-2">{label}</p>
    </Card>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    api<DashboardData>("/api/admin/dashboard").then(setData);
  }, []);

  if (!data) return <Loading />;
  const { stats, pendingList, recentLogs } = data;

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[24px] font-semibold tracking-tight">数据看板</h1>
        <p className="mt-1 text-sm text-ink-2">全部任务与投稿的实时进度。</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="合作博主" value={stats.creators} />
        <StatTile label="进行中任务" value={stats.activeCampaigns} />
        <StatTile label="待审核投稿" value={stats.pendingReview} highlight />
        <StatTile label="发布待确认" value={stats.publishConfirm} highlight />
        <StatTile label="已打回待修改" value={stats.rejected} />
        <StatTile label="已通过待发布" value={stats.approvedToPublish} />
        <StatTile label="已归档" value={stats.archived} />
        <StatTile label="逾期未提交" value={stats.overdue} highlight />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">待处理</h2>
            <Link href="/admin/posts" className="text-[13px] text-taglink hover:underline">
              全部投稿 →
            </Link>
          </div>
          {pendingList.length === 0 ? (
            <Empty text="没有待处理的投稿，一切就绪。" />
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {pendingList.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/admin/posts/${p.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-black/[0.03]"
                  >
                    {p.coverUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={p.coverUrl} alt="" className="h-11 w-11 rounded-lg object-cover" />
                    ) : (
                      <span className="h-11 w-11 rounded-lg bg-canvas" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.title}</p>
                      <p className="mt-0.5 text-xs text-ink-3">
                        {p.creatorNickname} · {p.campaignName}
                      </p>
                    </div>
                    <StatusBadge status={p.status} short />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-[15px] font-semibold">最近动态</h2>
          {recentLogs.length === 0 ? (
            <Empty text="暂无操作记录。" />
          ) : (
            <ul className="space-y-4">
              {recentLogs.map((log) => (
                <li key={log.id} className="flex items-start gap-3">
                  <Avatar name={log.operatorNickname} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-relaxed text-ink/90">{log.detail}</p>
                    <p className="mt-0.5 text-[11px] text-ink-3">
                      {log.operatorNickname} · {fmtDateTime(log.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
