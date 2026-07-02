import type { PostStatus } from "./types";

export const STATUS_META: Record<
  PostStatus,
  { label: string; short: string; className: string; dot: string }
> = {
  DRAFT: {
    label: "草稿中",
    short: "草稿",
    className: "bg-black/[0.05] text-ink-2",
    dot: "bg-ink-3",
  },
  SUBMITTED: {
    label: "已提交 · 待审核",
    short: "待审核",
    className: "bg-[#eaf2fd] text-[#1d6ae5]",
    dot: "bg-[#1d6ae5]",
  },
  REJECTED: {
    label: "已打回 · 待修改",
    short: "已打回",
    className: "bg-[#fdf1e7] text-[#c2570d]",
    dot: "bg-[#e07a24]",
  },
  APPROVED: {
    label: "已通过 · 待发布",
    short: "待发布",
    className: "bg-[#e9f6ee] text-[#177a43]",
    dot: "bg-[#1f9d57]",
  },
  PUBLISHED_SUBMITTED: {
    label: "已发布 · 待确认",
    short: "待确认",
    className: "bg-[#e7f5f4] text-[#0d7570]",
    dot: "bg-[#12938c]",
  },
  PUBLISHED_CONFIRMED: {
    label: "已确认 · 已归档",
    short: "已归档",
    className: "bg-[#eef0f4] text-[#4b5563]",
    dot: "bg-[#6b7280]",
  },
};

export function fmtDate(iso: string | undefined | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fmtDateTime(iso: string | undefined | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${fmtDate(iso)} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function daysLeft(deadline: string) {
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
}

export const SEVERITY_META: Record<string, string> = {
  一般修改: "bg-black/[0.05] text-ink-2",
  必须修改: "bg-[#fdf1e7] text-[#c2570d]",
  严重违规: "bg-[#fdeaea] text-[#c0392b]",
};
