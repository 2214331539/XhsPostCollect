"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, Card, Empty, Loading, Notice, StatusBadge } from "@/components/ui";
import { api } from "@/lib/client";
import { daysLeft, fmtDate, fmtDateTime } from "@/lib/format";
import type { Campaign } from "@/lib/types";
import type { PostSummaryDto } from "@/lib/serialize";

interface Participant {
  creator: { id: string; nickname: string; xhsNickname?: string; fansCount?: number };
  joinedAt: string;
  post: PostSummaryDto | null;
}

export default function AdminCampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{ campaign: Campaign; participants: Participant[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ campaign: Campaign; participants: Participant[] }>(`/api/admin/campaigns/${id}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;

  const { campaign: c, participants } = data;
  const left = daysLeft(c.deadline);

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/campaigns" className="text-[13px] text-ink-3 hover:text-ink-2">
          ← 任务管理
        </Link>
        <div className="mt-1.5 flex flex-wrap items-center gap-3">
          <h1 className="text-[24px] font-semibold tracking-tight">{c.name}</h1>
          {c.status === "ended" ? (
            <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-xs text-ink-2">已结束</span>
          ) : (
            <span className="rounded-full bg-[#e9f6ee] px-2.5 py-1 text-xs font-medium text-[#177a43]">
              进行中{left > 0 && ` · 剩 ${left} 天`}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-ink-2">
          {c.productName} · 截止 {fmtDate(c.deadline)}
        </p>
      </div>

      <Card className="space-y-4 p-7 text-sm leading-relaxed">
        <div>
          <h3 className="mb-1 text-[13px] font-semibold text-ink-2">产品介绍</h3>
          <p>{c.brief || "—"}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="mb-1 text-[13px] font-semibold text-ink-2">内容要求</h3>
            <p>{c.contentRequirements || "—"}</p>
          </div>
          <div>
            <h3 className="mb-1 text-[13px] font-semibold text-ink-2">素材要求</h3>
            <p>
              {c.materialRequirements || "—"}（{c.minImages}-{c.maxImages} 张图）
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2 border-t border-black/[0.06] pt-4 text-[13px]">
          <span>
            <span className="text-ink-3">必带话题：</span>
            {c.requiredHashtags.join(" ") || "—"}
          </span>
          <span>
            <span className="text-ink-3">关键词：</span>
            {c.requiredKeywords.join("、") || "—"}
          </span>
          <span>
            <span className="text-ink-3">禁用词：</span>
            <span className="text-accent">{c.forbiddenWords.join("、") || "—"}</span>
          </span>
          {c.competitorWords.length > 0 && (
            <span>
              <span className="text-ink-3">竞品词：</span>
              <span className="text-accent">{c.competitorWords.join("、")}</span>
            </span>
          )}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 text-[15px] font-semibold">博主进度（{participants.length}）</h2>
        {participants.length === 0 ? (
          <Empty text="还没有博主加入该任务。" />
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {participants.map((p) => (
              <li key={p.creator.id} className="flex items-center gap-4 py-3.5">
                <Avatar name={p.creator.nickname} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {p.creator.nickname}
                    <span className="ml-2 text-xs font-normal text-ink-3">{p.creator.xhsNickname}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-ink-3">
                    {p.post
                      ? `最近更新 ${fmtDateTime(p.post.updatedAt)} · 第 ${p.post.versionNo} 版`
                      : `加入于 ${fmtDate(p.joinedAt)} · 尚未开始投稿`}
                  </p>
                </div>
                {p.post ? (
                  <>
                    <StatusBadge status={p.post.status} short />
                    <Link href={`/admin/posts/${p.post.id}`} className="text-[13px] font-medium text-taglink hover:underline">
                      查看投稿 →
                    </Link>
                  </>
                ) : (
                  <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-xs text-ink-3">未投稿</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
