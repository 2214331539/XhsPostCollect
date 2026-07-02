"use client";

import { useRef, useState } from "react";
import type { Asset } from "@/lib/types";

/**
 * 素材上传：真实文件走 /api/files（demo 存内存），
 * 也可一键添加示例图方便快速体验。
 */
export default function Uploader({
  assets,
  onChange,
  disabled,
}: {
  assets: Asset[];
  onChange: (next: Asset[]) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const pickFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    try {
      const added: Asset[] = [];
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/files", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "上传失败");
        added.push({
          id: data.id,
          fileType: data.fileType,
          fileName: data.fileName,
          mimeType: data.mimeType,
          fileSize: data.fileSize,
          url: data.url,
          sortOrder: 0,
        });
      }
      onChange([...assets, ...added].map((a, i) => ({ ...a, sortOrder: i })));
    } catch (e) {
      setError(e instanceof Error ? e.message : "上传失败");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const addSample = () => {
    const seed = `demo-${Math.random().toString(36).slice(2, 8)}`;
    const asset: Asset = {
      id: `local_${seed}`,
      fileType: "image",
      fileName: "示例图.svg",
      mimeType: "image/svg+xml",
      fileSize: 2048,
      url: `/api/placeholder/${seed}?label=${encodeURIComponent("示例素材")}`,
      sortOrder: assets.length,
    };
    onChange([...assets, asset]);
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...assets];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next.map((a, i) => ({ ...a, sortOrder: i })));
  };

  const remove = (index: number) => {
    onChange(assets.filter((_, i) => i !== index).map((a, i) => ({ ...a, sortOrder: i })));
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {assets.map((a, i) => (
          <div key={a.id} className="group relative">
            {a.fileType === "video" ? (
              <video src={a.url} className="h-24 w-24 rounded-xl bg-black object-cover" />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={a.url} alt={a.fileName} className="h-24 w-24 rounded-xl object-cover" />
            )}
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-md bg-black/60 px-1.5 py-[1px] text-[10px] text-white">
                封面
              </span>
            )}
            {a.fileType === "video" && (
              <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-[1px] text-[10px] text-white">
                视频
              </span>
            )}
            {!disabled && (
              <div className="absolute inset-0 hidden items-center justify-center gap-1 rounded-xl bg-black/45 group-hover:flex">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  aria-label="前移"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-xs"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label="删除"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-xs text-accent"
                >
                  ✕
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  aria-label="后移"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-xs"
                >
                  →
                </button>
              </div>
            )}
          </div>
        ))}

        {!disabled && (
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-black/[0.15] text-ink-3 transition-colors hover:border-black/[0.3] hover:text-ink-2"
            >
              <span className="text-xl leading-none">{uploading ? "…" : "＋"}</span>
              <span className="text-[11px]">{uploading ? "上传中" : "上传素材"}</span>
            </button>
            <button
              type="button"
              onClick={addSample}
              className="text-[11px] text-ink-3 underline-offset-2 hover:text-ink-2 hover:underline"
            >
              添加示例图
            </button>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(e) => pickFiles(e.target.files)}
      />
      {error && <p className="mt-2 text-xs text-accent">{error}</p>}
      <p className="mt-2 text-[11px] text-ink-3">
        第一张为封面 · 支持图片与视频，单个不超过 25MB（demo 存于内存，重启后清空）
      </p>
    </div>
  );
}
