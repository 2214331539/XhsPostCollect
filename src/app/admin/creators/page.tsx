"use client";

import { useEffect, useState } from "react";
import { Avatar, Card, Loading } from "@/components/ui";
import { api } from "@/lib/client";
import { fmtDate } from "@/lib/format";

interface CreatorRow {
  id: string;
  email: string;
  nickname: string;
  xhsNickname?: string;
  fansCount?: number;
  contentCategory?: string;
  contactWechat?: string;
  createdAt: string;
  campaignCount: number;
  postCount: number;
  publishedCount: number;
  pendingCount: number;
}

export default function CreatorsPage() {
  const [creators, setCreators] = useState<CreatorRow[] | null>(null);

  useEffect(() => {
    api<{ creators: CreatorRow[] }>("/api/admin/creators").then((d) => setCreators(d.creators));
  }, []);

  if (!creators) return <Loading />;

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[24px] font-semibold tracking-tight">博主管理</h1>
        <p className="mt-1 text-sm text-ink-2">共 {creators.length} 位合作博主。</p>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-black/[0.06] text-xs text-ink-3">
              <th className="px-6 py-3.5 font-medium">博主</th>
              <th className="px-4 py-3.5 font-medium">小红书账号</th>
              <th className="px-4 py-3.5 font-medium">内容方向</th>
              <th className="px-4 py-3.5 text-right font-medium">粉丝数</th>
              <th className="px-4 py-3.5 text-right font-medium">参与任务</th>
              <th className="px-4 py-3.5 text-right font-medium">投稿 / 已发布</th>
              <th className="px-6 py-3.5 text-right font-medium">加入时间</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.04]">
            {creators.map((c) => (
              <tr key={c.id} className="hover:bg-black/[0.02]">
                <td className="px-6 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={c.nickname} size={32} />
                    <div>
                      <p className="font-medium">{c.nickname}</p>
                      <p className="text-xs text-ink-3">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-ink-2">{c.xhsNickname ?? "—"}</td>
                <td className="px-4 py-3.5 text-ink-2">{c.contentCategory ?? "—"}</td>
                <td className="px-4 py-3.5 text-right font-mono text-ink-2">
                  {c.fansCount ? c.fansCount.toLocaleString() : "—"}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-ink-2">{c.campaignCount}</td>
                <td className="px-4 py-3.5 text-right font-mono text-ink-2">
                  {c.postCount} / {c.publishedCount}
                </td>
                <td className="px-6 py-3.5 text-right text-ink-3">{fmtDate(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
