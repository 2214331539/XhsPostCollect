"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Btn, Card, Loading, Notice, StatusBadge } from "@/components/ui";
import { api } from "@/lib/client";
import { daysLeft, fmtDate } from "@/lib/format";
import type { Campaign } from "@/lib/types";
import type { PostSummaryDto } from "@/lib/serialize";

function Chip({ children, tone = "gray" }: { children: React.ReactNode; tone?: "gray" | "red" | "blue" }) {
  const map = {
    gray: "bg-black/[0.05] text-ink-2",
    red: "bg-accent-soft text-accent",
    blue: "bg-[#eaf2fd] text-[#1d5cbf]",
  };
  return <span className={`rounded-full px-2.5 py-1 text-xs ${map[tone]}`}>{children}</span>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-[13px] font-semibold text-ink">{title}</h3>
      {children}
    </div>
  );
}

export default function CampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<{ campaign: Campaign; myPost: PostSummaryDto | null } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ campaign: Campaign; myPost: PostSummaryDto | null }>(`/api/creator/campaigns/${id}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;

  const { campaign: c, myPost } = data;
  const left = daysLeft(c.deadline);

  const startPost = async () => {
    setBusy(true);
    try {
      const res = await api<{ post: { id: string } }>("/api/creator/posts", {
        method: "POST",
        json: { campaignId: c.id },
      });
      router.push(`/creator/posts/${res.post.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "创建失败");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/creator" className="text-[13px] text-ink-3 hover:text-ink-2">
            ← 我的任务
          </Link>
          <h1 className="mt-1.5 text-[24px] font-semibold tracking-tight">{c.name}</h1>
          <p className="mt-1 text-sm text-ink-2">
            {c.productName} · 截止 {fmtDate(c.deadline)}
            {c.status === "active" && left > 0 && `（剩 ${left} 天）`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {myPost && <StatusBadge status={myPost.status} />}
          {myPost ? (
            <Btn onClick={() => router.push(`/creator/posts/${myPost.id}`)}>
              {myPost.status === "DRAFT" || myPost.status === "REJECTED" ? "继续编辑投稿" : "查看我的投稿"}
            </Btn>
          ) : (
            <Btn onClick={startPost} disabled={busy || c.status !== "active"}>
              {busy ? "创建中…" : "开始投稿"}
            </Btn>
          )}
        </div>
      </div>

      <Card className="space-y-6 p-7">
        <Section title="产品介绍">
          <p className="text-sm leading-relaxed text-ink/90">{c.brief}</p>
        </Section>
        <Section title="内容要求">
          <p className="text-sm leading-relaxed text-ink/90">{c.contentRequirements}</p>
        </Section>
        <Section title="素材要求">
          <p className="text-sm leading-relaxed text-ink/90">
            {c.materialRequirements}（图片 {c.minImages}-{c.maxImages} 张）
          </p>
        </Section>
        {c.referenceNotes && (
          <Section title="参考案例">
            <p className="text-sm leading-relaxed text-ink/90">{c.referenceNotes}</p>
          </Section>
        )}

        <div className="grid gap-5 border-t border-black/[0.06] pt-6 sm:grid-cols-2">
          <Section title="必带话题">
            <div className="flex flex-wrap gap-2">
              {c.requiredHashtags.map((t) => (
                <Chip key={t} tone="blue">{t}</Chip>
              ))}
            </div>
          </Section>
          <Section title="必含关键词">
            <div className="flex flex-wrap gap-2">
              {c.requiredKeywords.map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
            </div>
          </Section>
          <Section title="禁用词">
            <div className="flex flex-wrap gap-2">
              {c.forbiddenWords.map((t) => (
                <Chip key={t} tone="red">{t}</Chip>
              ))}
            </div>
          </Section>
          {c.competitorWords.length > 0 && (
            <Section title="竞品词（不可出现）">
              <div className="flex flex-wrap gap-2">
                {c.competitorWords.map((t) => (
                  <Chip key={t} tone="red">{t}</Chip>
                ))}
              </div>
            </Section>
          )}
        </div>
      </Card>
    </div>
  );
}
