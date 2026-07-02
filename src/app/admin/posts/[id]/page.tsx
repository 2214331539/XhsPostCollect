"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import PhonePreview from "@/components/PhonePreview";
import VersionDiff from "@/components/VersionDiff";
import { Avatar, Btn, Card, Field, Loading, Modal, Notice, Select, StatusBadge, Textarea } from "@/components/ui";
import { api } from "@/lib/client";
import { fmtDateTime, SEVERITY_META } from "@/lib/format";
import type { PrecheckItem } from "@/lib/precheck";
import type { IssueSeverity, IssueType, PostVersion } from "@/lib/types";
import type { PostDetailDto } from "@/lib/serialize";

const ISSUE_TYPES: IssueType[] = ["标题问题", "正文问题", "图片问题", "视频问题", "产品卖点问题", "合规问题", "风格问题", "其他问题"];
const SEVERITIES: IssueSeverity[] = ["一般修改", "必须修改", "严重违规"];
const TARGETS = [
  { value: "title", label: "标题" },
  { value: "content", label: "正文" },
  { value: "image", label: "图片" },
  { value: "video", label: "视频" },
  { value: "general", label: "整体" },
];

const CHECKLIST = [
  "标题符合要求，无极限词",
  "正文符合品牌调性",
  "包含核心卖点",
  "包含指定话题标签",
  "无夸大宣传 / 违规词",
  "图片质量合格",
  "产品露出自然",
];

interface IssueDraft {
  key: number;
  issueType: IssueType;
  severity: IssueSeverity;
  targetType: string;
  problem: string;
  suggestion: string;
}

/* ---------- 审核历史 ---------- */

function ReviewHistory({ post }: { post: PostDetailDto }) {
  if (post.reviews.length === 0) return null;
  return (
    <Card className="p-5">
      <h3 className="mb-3 text-[14px] font-semibold">审核历史</h3>
      <ol className="space-y-3">
        {[...post.reviews].reverse().map((r) => (
          <li key={r.id} className="rounded-xl border border-black/[0.06] p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className={`font-semibold ${r.decision === "approve" ? "text-[#177a43]" : "text-[#c2570d]"}`}>
                {r.decision === "approve" ? "✓ 通过" : "✕ 打回"} · 第 {r.versionNo} 版
              </span>
              <span className="text-ink-3">{fmtDateTime(r.createdAt)}</span>
            </div>
            {r.summary && <p className="mt-1.5 text-[13px] leading-relaxed text-ink/90">{r.summary}</p>}
            {r.issues.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {r.issues.map((i) => (
                  <li key={i.id} className="text-xs leading-relaxed text-ink-2">
                    <span className={`mr-1.5 rounded-full px-1.5 py-0.5 ${SEVERITY_META[i.severity] ?? ""}`}>{i.severity}</span>
                    <span className="font-medium text-ink">{i.issueType}：</span>
                    {i.problem}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}

/* ---------- 页面 ---------- */

export default function ReviewCenterPage() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<PostDetailDto | null>(null);
  const [checks, setChecks] = useState<PrecheckItem[]>([]);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [busy, setBusy] = useState(false);

  // 审核表单
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [summary, setSummary] = useState("");
  const [issues, setIssues] = useState<IssueDraft[]>([]);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [diffPair, setDiffPair] = useState<[PostVersion, PostVersion] | null>(null);

  const load = async () => {
    try {
      const data = await api<{ post: PostDetailDto; precheck: PrecheckItem[] }>(`/api/admin/posts/${id}`);
      setPost(data.post);
      setChecks(data.precheck);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error && !post) return <Notice kind="error">{error}</Notice>;
  if (!post) return <Loading />;

  const version = post.versions.find((v) => v.id === post.currentVersionId) ?? post.versions[post.versions.length - 1];

  const addIssue = () =>
    setIssues([
      ...issues,
      { key: Date.now(), issueType: "合规问题", severity: "必须修改", targetType: "content", problem: "", suggestion: "" },
    ]);

  const setIssue = (key: number, patch: Partial<IssueDraft>) =>
    setIssues(issues.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const review = async (decision: "approve" | "reject") => {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ post: PostDetailDto }>(`/api/admin/posts/${post.id}/review`, {
        method: "POST",
        json: { decision, summary, issues },
      });
      setPost(data.post);
      setRejectOpen(false);
      setSummary("");
      setIssues([]);
      setFlash(decision === "approve" ? "已通过，等待博主发布。" : "已打回，博主会收到详细修改意见。");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失败");
    } finally {
      setBusy(false);
    }
  };

  const confirmPublish = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ post: PostDetailDto }>(`/api/admin/posts/${post.id}/confirm-publish`, { method: "POST" });
      setPost(data.post);
      setFlash("发布证明已确认，投稿归档。");
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失败");
    } finally {
      setBusy(false);
    }
  };

  const validIssues = issues.filter((i) => i.problem.trim());

  return (
    <div>
      {/* 顶部信息栏 */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/posts" className="text-[13px] text-ink-3 hover:text-ink-2">
            ← 投稿审核
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h1 className="text-[22px] font-semibold tracking-tight">{version.title || "（未填写标题）"}</h1>
            <StatusBadge status={post.status} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <Avatar name={post.creatorNickname} size={20} />
              {post.creatorNickname}
              {post.creator?.xhsNickname && <span className="text-ink-3">@{post.creator.xhsNickname}</span>}
            </span>
            <Link href={`/admin/campaigns/${post.campaignId}`} className="text-taglink hover:underline">
              {post.campaignName}
            </Link>
            <span>第 {version.versionNo} 版 · 已审核 {post.reviewCount} 次</span>
            {version.submittedAt && <span>提交于 {fmtDateTime(version.submittedAt)}</span>}
          </p>
        </div>
      </div>

      {flash && (
        <div className="mb-5">
          <Notice kind="success">{flash}</Notice>
        </div>
      )}
      {error && (
        <div className="mb-5">
          <Notice kind="error">{error}</Notice>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[auto_1fr_360px]">
        {/* 左：小红书预览 */}
        <div className="xl:sticky xl:top-8 xl:self-start">
          <p className="mb-2.5 text-center text-xs text-ink-3">发布效果预览 · 第 {version.versionNo} 版</p>
          <PhonePreview
            title={version.title}
            content={version.content}
            hashtags={version.hashtags}
            assets={version.assets}
            authorName={post.creatorXhsNickname || post.creatorNickname}
            timeLabel={version.submittedAt ? `提交于 ${fmtDateTime(version.submittedAt)}` : "未提交"}
          />
        </div>

        {/* 中：素材与详情 */}
        <div className="min-w-0 space-y-5">
          {version.submitNote && (
            <Card className="p-5">
              <h3 className="mb-1.5 text-[14px] font-semibold">博主备注</h3>
              <p className="text-[13px] leading-relaxed text-ink/90">{version.submitNote}</p>
            </Card>
          )}

          <Card className="p-5">
            <h3 className="mb-3 text-[14px] font-semibold">系统预检</h3>
            <ul className="space-y-1.5">
              {checks.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-[13px]">
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                      c.level === "error"
                        ? "bg-[#fdeaea] text-[#c0392b]"
                        : c.level === "warning"
                          ? "bg-[#fdf1e7] text-[#c2570d]"
                          : "bg-[#e9f6ee] text-[#177a43]"
                    }`}
                  >
                    {c.level === "error" ? "✕" : c.level === "warning" ? "!" : "✓"}
                  </span>
                  <span className={c.level === "pass" ? "text-ink-2" : "text-ink"}>{c.message}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-[14px] font-semibold">素材原图（{version.assets.length}）</h3>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {version.assets.map((a, i) => (
                <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="group relative">
                  {a.fileType === "video" ? (
                    <video src={a.url} className="aspect-square w-full rounded-xl bg-black object-cover" />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={a.url} alt={a.fileName} className="aspect-square w-full rounded-xl object-cover transition-opacity group-hover:opacity-85" />
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-black/55 px-1.5 py-[1px] text-[10px] text-white">
                    {i === 0 ? "封面" : i + 1}
                  </span>
                </a>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-[14px] font-semibold">文案原文</h3>
            <div className="space-y-3 text-[13px] leading-[1.9]">
              <p className="font-semibold">{version.title}</p>
              <p className="whitespace-pre-wrap text-ink/90">{version.content}</p>
              <p className="text-taglink">{version.hashtags.join(" ")}</p>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-[14px] font-semibold">版本记录（{post.versions.length}）</h3>
            <ol className="space-y-2.5">
              {[...post.versions].reverse().map((v, idx, arr) => {
                const prev = arr[idx + 1];
                return (
                  <li key={v.id} className="flex items-center gap-3 rounded-xl border border-black/[0.06] px-3.5 py-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/[0.05] font-mono text-[11px] font-semibold">
                      v{v.versionNo}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{v.title || "（未填写标题）"}</p>
                      <p className="text-[11px] text-ink-3">{v.submittedAt ? `提交于 ${fmtDateTime(v.submittedAt)}` : "未提交"}</p>
                    </div>
                    {prev && (
                      <button
                        onClick={() => setDiffPair([prev, v])}
                        className="shrink-0 rounded-full border border-black/[0.1] px-2.5 py-1 text-[11px] text-ink-2 hover:border-black/[0.25] hover:text-ink"
                      >
                        对比 v{prev.versionNo}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </Card>

          {post.publishRecord && (
            <Card className="p-5">
              <h3 className="mb-3 text-[14px] font-semibold">发布证明</h3>
              <div className="space-y-2 text-[13px] leading-relaxed">
                <p>
                  <span className="text-ink-3">笔记链接：</span>
                  <a href={post.publishRecord.xhsNoteUrl} target="_blank" rel="noreferrer" className="break-all text-taglink hover:underline">
                    {post.publishRecord.xhsNoteUrl}
                  </a>
                </p>
                <p>
                  <span className="text-ink-3">发布时间：</span>
                  {fmtDateTime(post.publishRecord.publishedAt)}
                </p>
                {post.publishRecord.note && (
                  <p>
                    <span className="text-ink-3">博主备注：</span>
                    {post.publishRecord.note}
                  </p>
                )}
                {post.publishRecord.screenshotUrl && (
                  <a href={post.publishRecord.screenshotUrl} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={post.publishRecord.screenshotUrl} alt="发布截图" className="mt-1 h-28 rounded-xl object-cover" />
                  </a>
                )}
                {post.publishRecord.confirmedAt && (
                  <p className="text-[#177a43]">✓ 已于 {fmtDateTime(post.publishRecord.confirmedAt)} 确认归档</p>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* 右：审核面板 */}
        <div className="space-y-5 xl:sticky xl:top-8 xl:self-start">
          {post.status === "SUBMITTED" ? (
            <Card className="p-5">
              <h3 className="mb-1 text-[15px] font-semibold">审核面板</h3>
              <p className="mb-4 text-xs text-ink-3">逐项核对后给出结论；打回必须写明具体问题与修改建议。</p>

              <div className="space-y-1">
                {CHECKLIST.map((item, i) => (
                  <label
                    key={i}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] hover:bg-black/[0.03]"
                  >
                    <input
                      type="checkbox"
                      checked={checked.has(i)}
                      onChange={() => {
                        const next = new Set(checked);
                        if (next.has(i)) next.delete(i);
                        else next.add(i);
                        setChecked(next);
                      }}
                      className="h-4 w-4 rounded accent-[#1d1d1f]"
                    />
                    <span className={checked.has(i) ? "text-ink-3 line-through" : "text-ink"}>{item}</span>
                  </label>
                ))}
              </div>

              <div className="mt-4">
                <Field label="总体审核意见" hint="打回时必填">
                  <Textarea rows={3} placeholder="整体评价与主要问题…" value={summary} onChange={(e) => setSummary(e.target.value)} />
                </Field>
              </div>

              <div className="mt-5 flex gap-2.5">
                <Btn className="flex-1" onClick={() => review("approve")} disabled={busy}>
                  ✓ 通过
                </Btn>
                <Btn variant="danger" className="flex-1" onClick={() => { if (issues.length === 0) addIssue(); setRejectOpen(true); }} disabled={busy}>
                  ✕ 打回修改
                </Btn>
              </div>
              <p className="mt-2.5 text-center text-[11px] text-ink-3">
                已核对 {checked.size}/{CHECKLIST.length} 项
              </p>
            </Card>
          ) : post.status === "PUBLISHED_SUBMITTED" ? (
            <Card className="p-5">
              <h3 className="mb-1 text-[15px] font-semibold">确认发布</h3>
              <p className="mb-4 text-xs text-ink-2">博主已提交发布链接与截图，请核对左侧发布证明后归档。</p>
              <Btn className="w-full" onClick={confirmPublish} disabled={busy}>
                {busy ? "处理中…" : "确认发布 · 归档"}
              </Btn>
            </Card>
          ) : (
            <Card className="p-5">
              <h3 className="mb-1.5 text-[15px] font-semibold">当前状态</h3>
              <StatusBadge status={post.status} />
              <p className="mt-2.5 text-[13px] leading-relaxed text-ink-2">
                {post.status === "REJECTED" && "已打回，等待博主按意见修改后重新提交。"}
                {post.status === "APPROVED" && "已通过审核，等待博主发布并回填链接。"}
                {post.status === "PUBLISHED_CONFIRMED" && "该投稿已完成全部流程并归档。"}
                {post.status === "DRAFT" && "博主还在编辑草稿，尚未提交审核。"}
              </p>
            </Card>
          )}

          <ReviewHistory post={post} />
        </div>
      </div>

      {/* 打回弹窗 */}
      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="打回修改" width={620}>
        <p className="mb-4 text-[13px] text-ink-2">
          打回必须让博主知道<strong className="text-ink">改哪里、怎么改</strong>。每条问题请写明具体位置与修改建议。
        </p>

        <Field label="总体审核意见" required>
          <Textarea rows={2} placeholder="例：整体氛围不错，但功效表达超线，修改后可过。" value={summary} onChange={(e) => setSummary(e.target.value)} />
        </Field>

        <div className="mt-5 space-y-4">
          {issues.map((issue, idx) => (
            <div key={issue.key} className="rounded-2xl border border-black/[0.08] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[13px] font-semibold">问题 {idx + 1}</span>
                <button onClick={() => setIssues(issues.filter((i) => i.key !== issue.key))} className="text-xs text-ink-3 hover:text-accent">
                  删除
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <Select value={issue.issueType} onChange={(e) => setIssue(issue.key, { issueType: e.target.value as IssueType })}>
                  {ISSUE_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
                <Select value={issue.severity} onChange={(e) => setIssue(issue.key, { severity: e.target.value as IssueSeverity })}>
                  {SEVERITIES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
                <Select value={issue.targetType} onChange={(e) => setIssue(issue.key, { targetType: e.target.value })}>
                  {TARGETS.map((t) => (
                    <option key={t.value} value={t.value}>
                      位置：{t.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="mt-2.5 space-y-2.5">
                <Textarea
                  rows={2}
                  placeholder='具体问题，例：正文中「全网第一」属于夸大表达，需要删除。'
                  value={issue.problem}
                  onChange={(e) => setIssue(issue.key, { problem: e.target.value })}
                />
                <Textarea
                  rows={2}
                  placeholder='修改建议，例：可以改成「最近用下来感觉比较惊喜」。'
                  value={issue.suggestion}
                  onChange={(e) => setIssue(issue.key, { suggestion: e.target.value })}
                />
              </div>
            </div>
          ))}
          <button onClick={addIssue} className="w-full rounded-2xl border border-dashed border-black/[0.15] py-2.5 text-[13px] text-ink-2 hover:border-black/[0.3] hover:text-ink">
            ＋ 添加一条问题
          </button>
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <Btn variant="ghost" onClick={() => setRejectOpen(false)}>
            取消
          </Btn>
          <Btn variant="accent" onClick={() => review("reject")} disabled={busy || !summary.trim() || validIssues.length === 0}>
            {busy ? "提交中…" : `确认打回（${validIssues.length} 条意见）`}
          </Btn>
        </div>
      </Modal>

      {/* 版本对比弹窗 */}
      <Modal open={!!diffPair} onClose={() => setDiffPair(null)} title="版本对比" width={640}>
        {diffPair && <VersionDiff prev={diffPair[0]} next={diffPair[1]} />}
      </Modal>
    </div>
  );
}
