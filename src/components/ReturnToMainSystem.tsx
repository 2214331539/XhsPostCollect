import { mainSystemLoginUrl } from "@/lib/mainSystem";

export default function ReturnToMainSystem({
  variant = "nav",
}: {
  variant?: "nav" | "sidebar" | "public";
}) {
  const href = mainSystemLoginUrl();

  if (variant === "sidebar") {
    return (
      <a
        href={href}
        className="flex items-center justify-center rounded-xl border border-black/[0.08] px-3 py-2 text-[13px] font-medium text-ink-2 transition-colors hover:border-black/[0.16] hover:bg-black/[0.03] hover:text-ink"
      >
        返回系统
      </a>
    );
  }

  if (variant === "public") {
    return (
      <a
        href={href}
        className="rounded-full border border-black/[0.1] bg-surface px-4 py-2 text-[13px] font-medium text-ink-2 shadow-card transition-colors hover:border-black/[0.2] hover:text-ink"
      >
        返回系统
      </a>
    );
  }

  return (
    <a
      href={href}
      className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-2 hover:bg-black/[0.05] hover:text-ink"
    >
      返回系统
    </a>
  );
}
