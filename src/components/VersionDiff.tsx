"use client";

import { diffText } from "@/lib/diff";
import type { PostVersion } from "@/lib/types";

function DiffLine({ oldStr, newStr }: { oldStr: string; newStr: string }) {
  const segs = diffText(oldStr, newStr);
  return (
    <p className="whitespace-pre-wrap text-[13px] leading-[1.9]">
      {segs.map((s, i) =>
        s.type === "same" ? (
          <span key={i}>{s.text}</span>
        ) : s.type === "del" ? (
          <del key={i} className="rounded-[3px] bg-[#fdeaea] px-[1px] text-[#c0392b]">
            {s.text}
          </del>
        ) : (
          <ins key={i} className="rounded-[3px] bg-[#e9f6ee] px-[1px] text-[#177a43] no-underline">
            {s.text}
          </ins>
        )
      )}
    </p>
  );
}

/** 版本对比：标题、正文逐字 diff；话题与素材按增删列出 */
export default function VersionDiff({
  prev,
  next,
}: {
  prev: PostVersion;
  next: PostVersion;
}) {
  const prevTags = new Set(prev.hashtags);
  const nextTags = new Set(next.hashtags);
  const removedTags = prev.hashtags.filter((t) => !nextTags.has(t));
  const addedTags = next.hashtags.filter((t) => !prevTags.has(t));

  const prevUrls = new Set(prev.assets.map((a) => a.url));
  const nextUrls = new Set(next.assets.map((a) => a.url));
  const removedAssets = prev.assets.filter((a) => !nextUrls.has(a.url));
  const addedAssets = next.assets.filter((a) => !prevUrls.has(a.url));

  return (
    <div className="space-y-5">
      <p className="text-xs text-ink-3">
        第 {prev.versionNo} 版 → 第 {next.versionNo} 版 ·{" "}
        <del className="rounded-[3px] bg-[#fdeaea] px-1 text-[#c0392b]">红色为删除</del>{" "}
        <ins className="rounded-[3px] bg-[#e9f6ee] px-1 text-[#177a43] no-underline">绿色为新增</ins>
      </p>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-ink-2">标题</h4>
        <DiffLine oldStr={prev.title} newStr={next.title} />
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-ink-2">正文</h4>
        <DiffLine oldStr={prev.content} newStr={next.content} />
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-ink-2">话题标签</h4>
        {removedTags.length === 0 && addedTags.length === 0 ? (
          <p className="text-[13px] text-ink-3">无变化</p>
        ) : (
          <p className="text-[13px] leading-relaxed">
            {removedTags.map((t) => (
              <del key={t} className="mr-2 rounded-[3px] bg-[#fdeaea] px-1 text-[#c0392b]">
                {t}
              </del>
            ))}
            {addedTags.map((t) => (
              <ins key={t} className="mr-2 rounded-[3px] bg-[#e9f6ee] px-1 text-[#177a43] no-underline">
                {t}
              </ins>
            ))}
          </p>
        )}
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-ink-2">素材</h4>
        {removedAssets.length === 0 && addedAssets.length === 0 ? (
          <p className="text-[13px] text-ink-3">无变化（{next.assets.length} 个素材）</p>
        ) : (
          <div className="space-y-2 text-[13px]">
            {removedAssets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {removedAssets.map((a) => (
                  <span key={a.id} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.url} alt={a.fileName} className="h-16 w-16 rounded-lg object-cover opacity-50" />
                    <span className="absolute -right-1 -top-1 rounded-full bg-[#c0392b] px-1.5 text-[10px] text-white">删</span>
                  </span>
                ))}
              </div>
            )}
            {addedAssets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {addedAssets.map((a) => (
                  <span key={a.id} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.url} alt={a.fileName} className="h-16 w-16 rounded-lg object-cover" />
                    <span className="absolute -right-1 -top-1 rounded-full bg-[#1f9d57] px-1.5 text-[10px] text-white">增</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
