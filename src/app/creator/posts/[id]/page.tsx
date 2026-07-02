"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import PhonePreview from "@/components/PhonePreview";
import Uploader from "@/components/Uploader";
import VersionDiff from "@/components/VersionDiff";
import { Btn, Card, Field, Input, Loading, Modal, Notice, StatusBadge, Textarea } from "@/components/ui";
import { api } from "@/lib/client";
import { fmtDateTime } from "@/lib/format";
import { SEVERITY_META } from "@/lib/format";
import { precheck as runPrecheck, precheckHasError, type PrecheckItem } from "@/lib/precheck";
import type { Asset, PostVersion } from "@/lib/types";
import type { PostDetailDto } from "@/lib/serialize";

/* ---------- 话题标签输入 ---------- */

function TagInput({ tags, onChange, disabled }: { tags: string[]; onChange: (t: string[]) => void; disabled?: boolean }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim().replace(/^#+/, "");
    if (!t) return;
    const tag = `#${t}`;
    if (!tags.includes(tag)) onChange([...tags, tag]);
    setDraft("");
  };
  return (
    <div className={`flex flex-wrap items-center gap-2 rounded-xl border border-black/[0.1] bg-surface px-2.5 py-2 ${disabled ? "opacity-60" : ""}`}>
      {tags.map((t) => (
        <span key={t} className="flex items-center gap-1 rounded-full bg-[#eaf2fd] px-2.5 py-1 text-xs text-taglink">
          {t}
          {!disabled && (
            <button type="button" aria-label={`删除 ${t}`} onClick={() => onChange(tags.filter((x) => x !== t))} className="text-taglink/60 hover:text-taglink">
              ✕
            </button>
          )}
        </span>
      ))}
      {!disabled && (
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder={tags.length === 0 ? "输入话题后回车，如 夏日护肤" : "＋话题"}
          className="h-6 min-w-[90px] flex-1 bg-transparent text-[13px] outline-none placeholder:text-ink-3"
        />
      )}
    </div>
  );
}

/* ---------- 预检面板 ---------- */

function PrecheckPanel({ items }: { items: PrecheckItem[] }) {
  const icon = { error: "✕", warning: "!", pass: "✓" };
  const style = {
    error: "bg-[#fdeaea] text-[#c0392b]",
    warning: "bg-[#fdf1e7] text-[#c2570d]",
    pass: "bg-[#e9f6ee] text-[#177a43]",
  };
  return (
    <ul className="space-y-1.5">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2 text-[13px] leading-relaxed">
          <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${style[it.level]}`}>
            {icon[it.level]}
          </span>
          <span className={it.level === "pass" ? "text-ink-2" : "text-ink"}>{it.message}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- 审核意见卡片 ---------- */

function ReviewFeedback({ post }: { post: PostDetailDto }) {
  const lastReject = [...post.reviews].reverse().find((r) => r.decision === "reject");
  if (!lastReject) return null;
  return (
    <Card className="border border-[#e07a24]/20 bg-[#fffbf7] p-6">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[15px] font-semibold">审核意见（第 {lastReject.versionNo} 版被打回）</h3>
        <span className="text-xs text-ink-3">
          {lastReject.reviewerNickname} · {fmtDateTime(lastReject.createdAt)}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-ink/90">{lastReject.summary}</p>
      <ul className="mt-4 space-y-3">
        {lastReject.issues.map((issue, i) => (
          <li key={issue.id} className="rounded-xl bg-surface p-4 shadow-card">
            <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-ink">
                {i + 1}. {issue.issueType}
              </span>
              <span className={`rounded-full px-2 py-0.5 ${SEVERITY_META[issue.severity] ?? ""}`}>{issue.severity}</span>
            </div>
            <p className="text-[13px] leading-relaxed text-ink/90">
              <span className="text-ink-3">问题：</span>
              {issue.problem}
            </p>
            {issue.suggestion && (
              <p className="mt-1 text-[13px] leading-relaxed text-ink/90">
                <span className="text-ink-3">建议：</span>
                {issue.suggestion}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- 版本历史 ---------- */

function VersionHistory({ post }: { post: PostDetailDto }) {
  const [diffPair, setDiffPair] = useState<[PostVersion, PostVersion] | null>(null);
  if (post.versions.length === 0) return null;
  const reviewsFor = (versionId: string) => post.reviews.filter((r) => r.postVersionId === versionId);

  return (
    <Card className="p-6">
      <h3 className="mb-4 text-[15px] font-semibold">版本记录</h3>
      <ol className="space-y-3">
        {[...post.versions].reverse().map((v, idx, arr) => {
          const prev = arr[idx + 1];
          const rs = reviewsFor(v.id);
          return (
            <li key={v.id} className="flex items-start gap-3 rounded-xl border border-black/[0.06] p-4">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] font-mono text-xs font-semibold">
                v{v.versionNo}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{v.title || "（未填写标题）"}</p>
                <p className="mt-0.5 text-xs text-ink-3">
                  {v.submittedAt ? `提交于 ${fmtDateTime(v.submittedAt)}` : "未提交"}
                  {v.submitNote && ` · 备注：${v.submitNote}`}
                </p>
                {rs.map((r) => (
                  <p key={r.id} className={`mt-1.5 text-xs ${r.decision === "approve" ? "text-[#177a43]" : "text-[#c2570d]"}`}>
                    {r.decision === "approve" ? "✓ 审核通过" : `✕ 被打回（${r.issues.length} 条意见）`} · {fmtDateTime(r.createdAt)}
                  </p>
                ))}
              </div>
              {prev && (
                <button
                  onClick={() => setDiffPair([prev, v])}
                  className="shrink-0 rounded-full border border-black/[0.1] px-3 py-1 text-xs text-ink-2 hover:border-black/[0.25] hover:text-ink"
                >
                  与 v{prev.versionNo} 对比
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <Modal open={!!diffPair} onClose={() => setDiffPair(null)} title="版本对比" width={640}>
        {diffPair && <VersionDiff prev={diffPair[0]} next={diffPair[1]} />}
      </Modal>
    </Card>
  );
}

/* ---------- 发布包与发布证明 ---------- */

function PublishSection({ post, onRefresh }: { post: PostDetailDto; onRefresh: () => void }) {
  const version = post.versions.find((v) => v.id === post.currentVersionId)!;
  const [url, setUrl] = useState(post.publishRecord?.xhsNoteUrl ?? "");
  const [note, setNote] = useState(post.publishRecord?.note ?? "");
  const [screenshotUrl, setScreenshotUrl] = useState(post.publishRecord?.screenshotUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const copy = async (label: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 1500);
  };

  const uploadShot = async (files: FileList | null) => {
    if (!files?.[0]) return;
    const form = new FormData();
    form.append("file", files[0]);
    const res = await fetch("/api/files", { method: "POST", body: form });
    const data = await res.json();
    if (res.ok) setScreenshotUrl(data.url);
    else setError(data.error || "截图上传失败");
  };

  const submitProof = async () => {
    setBusy(true);
    setError("");
    try {
      await api(`/api/creator/posts/${post.id}/publish-proof`, {
        method: "POST",
        json: { xhsNoteUrl: url, note, screenshotUrl },
      });
      onRefresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "提交失败");
    } finally {
      setBusy(false);
    }
  };

  const confirmed = post.status === "PUBLISHED_CONFIRMED";
  const submitted = post.status === "PUBLISHED_SUBMITTED" || confirmed;

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <h3 className="mb-1 text-[15px] font-semibold">发布包</h3>
        <p className="mb-4 text-[13px] text-ink-2">
          审核已通过。复制以下最终内容，前往小红书 App 发布，发布后回来提交链接与截图。
        </p>
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3 rounded-xl bg-canvas p-4">
            <div className="min-w-0">
              <p className="text-xs text-ink-3">标题</p>
              <p className="mt-0.5 text-sm font-medium">{version.title}</p>
            </div>
            <Btn size="sm" variant="outline" onClick={() => copy("title", version.title)}>
              {copied === "title" ? "已复制" : "复制"}
            </Btn>
          </div>
          <div className="flex items-start justify-between gap-3 rounded-xl bg-canvas p-4">
            <div className="min-w-0">
              <p className="text-xs text-ink-3">正文 + 话题</p>
              <p className="mt-0.5 line-clamp-3 whitespace-pre-wrap text-[13px] leading-relaxed text-ink/90">
                {version.content}
              </p>
            </div>
            <Btn size="sm" variant="outline" onClick={() => copy("content", `${version.content}\n\n${version.hashtags.join(" ")}`)}>
              {copied === "content" ? "已复制" : "复制"}
            </Btn>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="mb-2 text-xs text-ink-3">素材（点击下载原图）</p>
            <div className="flex flex-wrap gap-2">
              {version.assets.map((a) => (
                <a key={a.id} href={a.url} download={a.fileName} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt={a.fileName} className="h-16 w-16 rounded-lg object-cover transition-opacity hover:opacity-80" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="mb-1 text-[15px] font-semibold">发布证明</h3>
        {confirmed ? (
          <Notice kind="success">
            管理员已确认发布，本条投稿已归档。感谢配合！
          </Notice>
        ) : submitted ? (
          <Notice kind="info">发布证明已提交，等待管理员确认归档。</Notice>
        ) : (
          <p className="mb-4 text-[13px] text-ink-2">发布完成后，把笔记链接和截图交回来归档。</p>
        )}

        <div className="mt-4 space-y-4">
          <Field label="小红书笔记链接" required>
            <Input
              placeholder="https://www.xiaohongshu.com/explore/…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={submitted}
            />
          </Field>
          <Field label="发布截图" hint="选填">
            <div className="flex items-center gap-3">
              {screenshotUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={screenshotUrl} alt="发布截图" className="h-16 w-16 rounded-lg object-cover" />
              )}
              {!submitted && (
                <label className="cursor-pointer rounded-full border border-black/[0.1] px-4 py-2 text-[13px] text-ink-2 hover:border-black/[0.25]">
                  {screenshotUrl ? "更换截图" : "上传截图"}
                  <input type="file" accept="image/*" hidden onChange={(e) => uploadShot(e.target.files)} />
                </label>
              )}
            </div>
          </Field>
          <Field label="备注" hint="选填">
            <Input placeholder="例如：发布两小时数据情况" value={note} onChange={(e) => setNote(e.target.value)} disabled={submitted} />
          </Field>
          {error && <p className="text-[13px] text-accent">{error}</p>}
          {!submitted && (
            <Btn onClick={submitProof} disabled={busy}>
              {busy ? "提交中…" : "提交发布证明"}
            </Btn>
          )}
          {submitted && post.publishRecord && (
            <p className="text-xs text-ink-3">
              发布于 {fmtDateTime(post.publishRecord.publishedAt)}
              {post.publishRecord.confirmedAt && ` · 管理员确认于 ${fmtDateTime(post.publishRecord.confirmedAt)}`}
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

/* ---------- 页面主体 ---------- */

export default function PostEditor() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<PostDetailDto | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "save" | "submit">("");
  const [savedAt, setSavedAt] = useState("");

  // 表单状态
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [submitNote, setSubmitNote] = useState("");

  const load = async () => {
    try {
      const data = await api<{ post: PostDetailDto }>(`/api/creator/posts/${id}`);
      setPost(data.post);
      const v = data.post.versions.find((x) => x.id === data.post.currentVersionId)!;
      setTitle(v.title);
      setContent(v.content);
      setHashtags(v.hashtags);
      setAssets(v.assets);
      setSubmitNote(v.submitNote ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const editable = post?.status === "DRAFT" || post?.status === "REJECTED";

  const checks = useMemo(
    () =>
      post?.campaign
        ? runPrecheck(post.campaign, { title, content, hashtags, assets })
        : [],
    [post, title, content, hashtags, assets]
  );

  if (error && !post) return <Notice kind="error">{error}</Notice>;
  if (!post) return <Loading />;

  const save = async (silent = false) => {
    setBusy("save");
    setError("");
    try {
      const data = await api<{ post: PostDetailDto }>(`/api/creator/posts/${post.id}`, {
        method: "PUT",
        json: { title, content, hashtags, assets, submitNote },
      });
      setPost(data.post);
      if (!silent) setSavedAt(new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }));
      return data.post;
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
      return null;
    } finally {
      setBusy("");
    }
  };

  const submit = async () => {
    const saved = await save(true);
    if (!saved) return;
    setBusy("submit");
    setError("");
    try {
      const data = await api<{ post: PostDetailDto }>(`/api/creator/posts/${post.id}/submit`, { method: "POST" });
      setPost(data.post);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "提交失败");
    } finally {
      setBusy("");
    }
  };

  const hasError = precheckHasError(checks);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/creator/campaigns/${post.campaignId}`} className="text-[13px] text-ink-3 hover:text-ink-2">
            ← {post.campaignName}
          </Link>
          <h1 className="mt-1 flex items-center gap-3 text-[22px] font-semibold tracking-tight">
            我的投稿
            <StatusBadge status={post.status} />
          </h1>
        </div>
        {editable && (
          <div className="flex items-center gap-3">
            {savedAt && <span className="text-xs text-ink-3">已保存 {savedAt}</span>}
            <Btn variant="outline" onClick={() => save()} disabled={!!busy}>
              保存草稿
            </Btn>
            <Btn onClick={submit} disabled={!!busy || hasError} title={hasError ? "请先解决预检中的红色问题" : undefined}>
              {busy === "submit" ? "提交中…" : post.status === "REJECTED" ? "重新提交审核" : "提交审核"}
            </Btn>
          </div>
        )}
      </div>

      {post.status === "SUBMITTED" && (
        <Notice kind="info">已提交，等待管理员审核。审核期间内容不可修改。</Notice>
      )}
      {error && <Notice kind="error">{error}</Notice>}
      {post.status === "REJECTED" && <ReviewFeedback post={post} />}

      {(post.status === "APPROVED" || post.status === "PUBLISHED_SUBMITTED" || post.status === "PUBLISHED_CONFIRMED") && (
        <PublishSection post={post} onRefresh={load} />
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
        <div className="space-y-5">
          <Card className="space-y-5 p-6">
            <Field label="帖子标题" required hint="建议 20 字以内">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="一句吸引人的标题"
                disabled={!editable}
                maxLength={40}
              />
            </Field>
            <Field label="正文文案" required hint={`${content.length} 字`}>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="真实体验、生活化表达，避免硬广口吻…"
                disabled={!editable}
                rows={10}
              />
            </Field>
            <Field label="话题标签" required>
              <TagInput tags={hashtags} onChange={setHashtags} disabled={!editable} />
            </Field>
            <Field label="图片 / 视频素材" required>
              <Uploader assets={assets} onChange={setAssets} disabled={!editable} />
            </Field>
            <Field label="给审核的备注" hint="选填">
              <Input
                value={submitNote}
                onChange={(e) => setSubmitNote(e.target.value)}
                placeholder="例如：这次改了标题和第 2 张图"
                disabled={!editable}
              />
            </Field>
          </Card>

          {editable && (
            <Card className="p-6">
              <h3 className="mb-3 text-[15px] font-semibold">提交前自动检查</h3>
              <PrecheckPanel items={checks} />
            </Card>
          )}

          <VersionHistory post={post} />
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <p className="mb-2.5 text-center text-xs text-ink-3">小红书发布预览</p>
          <PhonePreview
            title={title}
            content={content}
            hashtags={hashtags}
            assets={assets}
            authorName={post.creatorXhsNickname || post.creatorNickname}
            timeLabel="编辑中"
          />
        </div>
      </div>
    </div>
  );
}
