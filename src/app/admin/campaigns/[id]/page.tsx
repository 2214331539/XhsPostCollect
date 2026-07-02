"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, Btn, Card, Empty, Loading, Modal, Notice, StatusBadge } from "@/components/ui";
import { api } from "@/lib/client";
import { daysLeft, fmtDate, fmtDateTime } from "@/lib/format";
import type { Campaign } from "@/lib/types";
import type { PostSummaryDto } from "@/lib/serialize";

interface Participant {
  creator: { id: string; nickname: string; xhsNickname?: string; fansCount?: number };
  joinedAt: string;
  post: PostSummaryDto | null;
}

interface CreatorOption {
  id: string;
  nickname: string;
  xhsNickname?: string;
  fansCount?: number;
}

/* ---------- 追加邀请博主 ---------- */

function InviteModal({
  campaignId,
  existingIds,
  open,
  onClose,
  onInvited,
}: {
  campaignId: string;
  existingIds: Set<string>;
  open: boolean;
  onClose: () => void;
  onInvited: () => void;
}) {
  const [creators, setCreators] = useState<CreatorOption[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setSelected(new Set());
    setError("");
    api<{ creators: CreatorOption[] }>("/api/admin/creators").then((d) =>
      setCreators(d.creators.filter((c) => !existingIds.has(c.id)))
    );
  }, [open, existingIds]);

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const invite = async () => {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/campaigns/${campaignId}/creators`, {
        method: "POST",
        json: { creatorIds: [...selected] },
      });
      onInvited();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "邀请失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="邀请博主加入任务" width={520}>
      {!creators ? (
        <Loading />
      ) : creators.length === 0 ? (
        <Empty text="所有已注册博主都已加入该任务。新博主注册后可在此邀请。" />
      ) : (
        <>
          <div className="grid gap-2">
            {creators.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle(c.id)}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                  selected.has(c.id) ? "border-ink bg-black/[0.04]" : "border-black/[0.08] hover:border-black/[0.2]"
                }`}
              >
                <Avatar name={c.nickname} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{c.nickname}</span>
                  <span className="block text-xs text-ink-3">
                    {c.xhsNickname}
                    {c.fansCount ? ` · ${c.fansCount.toLocaleString()} 粉丝` : ""}
                  </span>
                </span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border text-[11px] ${
                    selected.has(c.id) ? "border-ink bg-ink text-white" : "border-black/[0.15] text-transparent"
                  }`}
                >
                  ✓
                </span>
              </button>
            ))}
          </div>
          {error && <p className="mt-3 text-[13px] text-accent">{error}</p>}
          <div className="mt-5 flex justify-end gap-2.5">
            <Btn variant="ghost" onClick={onClose}>
              取消
            </Btn>
            <Btn onClick={invite} disabled={busy || selected.size === 0}>
              {busy ? "邀请中…" : `邀请（${selected.size}）`}
            </Btn>
          </div>
        </>
      )}
    </Modal>
  );
}

export default function AdminCampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{ campaign: Campaign; participants: Participant[] } | null>(null);
  const [error, setError] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);

  const load = () =>
    api<{ campaign: Campaign; participants: Participant[] }>(`/api/admin/campaigns/${id}`)
      .then(setData)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;

  const { campaign: c, participants } = data;
  const left = daysLeft(c.deadline);
  const existingIds = new Set(participants.map((p) => p.creator!.id));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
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
        {c.status === "active" && <Btn onClick={() => setInviteOpen(true)}>＋ 邀请博主</Btn>}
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
          <Empty
            text="还没有博主加入该任务。"
            action={
              c.status === "active" ? (
                <Btn size="sm" variant="outline" onClick={() => setInviteOpen(true)}>
                  邀请博主
                </Btn>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {participants.map((p) => (
              <li key={p.creator!.id} className="flex items-center gap-4 py-3.5">
                <Avatar name={p.creator!.nickname} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {p.creator!.nickname}
                    <span className="ml-2 text-xs font-normal text-ink-3">{p.creator!.xhsNickname}</span>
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

      <InviteModal
        campaignId={c.id}
        existingIds={existingIds}
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={load}
      />
    </div>
  );
}
