"use client";

import { STATUS_META } from "@/lib/format";
import type { PostStatus } from "@/lib/types";
import { useEffect } from "react";

/* ---------- 按钮 ---------- */

type BtnVariant = "primary" | "accent" | "ghost" | "outline" | "danger";

const btnStyles: Record<BtnVariant, string> = {
  primary:
    "bg-ink text-white hover:bg-black active:scale-[0.98] disabled:bg-ink-3",
  accent:
    "bg-accent text-white hover:bg-accent-deep active:scale-[0.98] disabled:bg-ink-3",
  ghost: "text-ink-2 hover:bg-black/[0.05] disabled:text-ink-3",
  outline:
    "border border-black/[0.12] bg-surface text-ink hover:bg-black/[0.03] disabled:text-ink-3",
  danger:
    "border border-accent/30 bg-surface text-accent hover:bg-accent-soft disabled:text-ink-3",
};

export function Btn({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: "h-8 px-3.5 text-[13px]",
    md: "h-10 px-5 text-sm",
    lg: "h-11 px-7 text-[15px]",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-all duration-150 disabled:cursor-not-allowed ${btnStyles[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}

/* ---------- 卡片 ---------- */

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-2xl bg-surface shadow-card ${className}`}>
      {children}
    </div>
  );
}

/* ---------- 表单 ---------- */

export function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline gap-2 text-[13px] font-medium text-ink">
        {label}
        {required && <span className="text-accent">*</span>}
        {hint && <span className="font-normal text-ink-3">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

const inputBase =
  "w-full rounded-xl border border-black/[0.1] bg-surface px-3.5 text-sm text-ink placeholder:text-ink-3 outline-none transition-shadow focus:border-black/[0.25] focus:shadow-[0_0_0_3px_rgba(29,29,31,0.06)]";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className = "", ...rest } = props;
  return <input className={`${inputBase} h-10 ${className}`} {...rest} />;
}

export function Textarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>
) {
  const { className = "", ...rest } = props;
  return (
    <textarea
      className={`${inputBase} min-h-[90px] py-2.5 leading-relaxed ${className}`}
      {...rest}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { className = "", ...rest } = props;
  return <select className={`${inputBase} h-10 ${className}`} {...rest} />;
}

/* ---------- 状态徽章 ---------- */

export function StatusBadge({
  status,
  short = false,
}: {
  status: PostStatus;
  short?: boolean;
}) {
  const meta = STATUS_META[status];
  if (!meta) return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {short ? meta.short : meta.label}
    </span>
  );
}

/* ---------- 头像 ---------- */

const avatarHues = [14, 32, 152, 200, 226, 262, 340];

export function Avatar({
  name,
  size = 32,
}: {
  name: string;
  size?: number;
}) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  const hue = avatarHues[h % avatarHues.length];
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-medium text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `hsl(${hue}, 42%, 62%)`,
      }}
    >
      {name.slice(0, 1)}
    </span>
  );
}

/* ---------- 弹层 ---------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  width = 560,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal
        className="max-h-[88vh] w-full overflow-y-auto rounded-3xl bg-surface p-7 shadow-pop"
        style={{ maxWidth: width }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-2 hover:bg-black/[0.05]"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- 空状态 / 加载 ---------- */

export function Empty({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="text-2xl">🗒️</span>
      <p className="text-sm text-ink-2">{text}</p>
      {action}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 py-20 text-ink-3">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/[0.1] border-t-ink-2" />
      加载中…
    </div>
  );
}

/* ---------- 轻提示 ---------- */

export function Notice({
  kind = "info",
  children,
}: {
  kind?: "info" | "success" | "error";
  children: React.ReactNode;
}) {
  const styles = {
    info: "bg-[#eaf2fd] text-[#1d5cbf]",
    success: "bg-[#e9f6ee] text-[#177a43]",
    error: "bg-[#fdeaea] text-[#c0392b]",
  };
  return (
    <div className={`rounded-xl px-4 py-3 text-[13px] leading-relaxed ${styles[kind]}`}>
      {children}
    </div>
  );
}
