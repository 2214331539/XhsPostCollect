export default function Brand({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const box = size === "lg" ? "h-12 w-12 rounded-2xl text-[22px]" : size === "md" ? "h-9 w-9 rounded-xl text-[17px]" : "h-7 w-7 rounded-lg text-[14px]";
  const word = size === "lg" ? "text-[22px]" : size === "md" ? "text-[17px]" : "text-[15px]";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex items-center justify-center bg-accent font-semibold text-white ${box}`}
      >
        拾
      </span>
      <span className={`font-semibold tracking-tight text-ink ${word}`}>拾章</span>
    </span>
  );
}
