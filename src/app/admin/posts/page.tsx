"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Btn, Card, Empty, Loading, StatusBadge } from "@/components/ui";
import { api } from "@/lib/client";
import { fmtDateTime, STATUS_META } from "@/lib/format";
import type { PostStatus } from "@/lib/types";
import type { PostSummaryDto } from "@/lib/serialize";

const tabs: { key: PostStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "全部" },
  { key: "SUBMITTED", label: "待审核" },
  { key: "REJECTED", label: "已打回" },
  { key: "APPROVED", label: "待发布" },
  { key: "PUBLISHED_SUBMITTED", label: "待确认" },
  { key: "PUBLISHED_CONFIRMED", label: "已归档" },
  { key: "DRAFT", label: "草稿" },
];

function exportCsv(rows: PostSummaryDto[]) {
  const header = ["博主", "所属任务", "帖子标题", "状态", "版本数", "审核次数", "提交时间", "最后更新"];
  const lines = rows.map((p) =>
    [
      p.creatorNickname,
      p.campaignName,
      p.title,
      STATUS_META[p.status]?.label ?? p.status,
      p.versionCount,
      p.reviewCount,
      p.submittedAt ? fmtDateTime(p.submittedAt) : "",
      fmtDateTime(p.updatedAt),
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
  );
  const blob = new Blob(["﻿" + [header.join(","), ...lines].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `投稿导出_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<PostSummaryDto[] | null>(null);
  const [tab, setTab] = useState<PostStatus | "ALL">("ALL");

  useEffect(() => {
    api<{ posts: PostSummaryDto[] }>("/api/admin/posts").then((d) => setPosts(d.posts));
  }, []);

  const filtered = useMemo(
    () => (posts ?? []).filter((p) => tab === "ALL" || p.status === tab),
    [posts, tab]
  );

  if (!posts) return <Loading />;

  const countOf = (key: PostStatus | "ALL") =>
    key === "ALL" ? posts.length : posts.filter((p) => p.status === key).length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight">投稿审核</h1>
          <p className="mt-1 text-sm text-ink-2">所有博主的投稿，按状态跟踪审核闭环。</p>
        </div>
        <Btn variant="outline" onClick={() => exportCsv(filtered)}>
          导出 CSV（{filtered.length}）
        </Btn>
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] transition-colors ${
              tab === t.key
                ? "bg-ink font-medium text-white"
                : "bg-surface text-ink-2 shadow-card hover:text-ink"
            }`}
          >
            {t.label} {countOf(t.key)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <Empty text="该状态下暂无投稿。" />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/[0.06] text-xs text-ink-3">
                <th className="px-6 py-3.5 font-medium">帖子</th>
                <th className="px-4 py-3.5 font-medium">博主</th>
                <th className="px-4 py-3.5 font-medium">所属任务</th>
                <th className="px-4 py-3.5 text-center font-medium">版本 / 审核</th>
                <th className="px-4 py-3.5 font-medium">提交时间</th>
                <th className="px-4 py-3.5 font-medium">状态</th>
                <th className="px-6 py-3.5 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.04]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-black/[0.02]">
                  <td className="max-w-[280px] px-6 py-3">
                    <div className="flex items-center gap-3">
                      {p.coverUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={p.coverUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className="h-10 w-10 shrink-0 rounded-lg bg-canvas" />
                      )}
                      <span className="truncate font-medium">{p.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-2">{p.creatorNickname}</td>
                  <td className="max-w-[180px] truncate px-4 py-3 text-ink-2">{p.campaignName}</td>
                  <td className="px-4 py-3 text-center font-mono text-ink-2">
                    v{p.versionNo} / {p.reviewCount}
                  </td>
                  <td className="px-4 py-3 text-ink-3">{p.submittedAt ? fmtDateTime(p.submittedAt) : "—"}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} short />
                  </td>
                  <td className="px-6 py-3 text-right">
                    <Link href={`/admin/posts/${p.id}`} className="font-medium text-taglink hover:underline">
                      {p.status === "SUBMITTED" ? "去审核" : "详情"} →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
