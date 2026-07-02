"use client";

import { useRef, useState } from "react";
import type { Asset } from "@/lib/types";

/**
 * 签名组件：iPhone 样式的小红书帖子预览。
 * 博主编辑时实时预览，管理员审核时还原发布效果。
 */
export default function PhonePreview({
  title,
  content,
  hashtags,
  assets,
  authorName,
  timeLabel = "预览效果",
}: {
  title: string;
  content: string;
  hashtags: string[];
  assets: Asset[];
  authorName: string;
  timeLabel?: string;
}) {
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const media = [...assets].sort((a, b) => a.sortOrder - b.sortOrder);

  const onScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="w-[330px] shrink-0 select-none rounded-[48px] bg-[#111113] p-[10px] shadow-pop">
      <div className="relative flex h-[660px] flex-col overflow-hidden rounded-[38px] bg-white">
        {/* 状态栏 */}
        <div className="flex items-center justify-between px-7 pb-1 pt-3 text-[12px] font-semibold text-ink">
          <span>9:41</span>
          <span className="absolute left-1/2 top-2.5 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-[#111113]" />
          <span className="flex items-center gap-1 text-[10px] tracking-tight">
            <span>●●●</span>
            <span className="inline-block h-[10px] w-[18px] rounded-[3px] border border-ink/60 relative after:absolute after:inset-[1.5px] after:right-[5px] after:rounded-[1px] after:bg-ink/80" />
          </span>
        </div>

        {/* 顶部导航 */}
        <div className="flex items-center gap-2 px-4 py-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-ink">
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft text-[12px] font-medium text-accent"
          >
            {(authorName || "我").slice(0, 1)}
          </span>
          <span className="flex-1 truncate text-[13px] font-medium">{authorName || "我的小红书"}</span>
          <span className="rounded-full border border-accent px-3 py-[3px] text-[12px] font-medium text-accent">
            关注
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-ink">
            <path d="M12 5v.01M12 12v.01M12 19v.01" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>

        {/* 媒体轮播 */}
        <div className="relative">
          {media.length > 0 ? (
            <>
              <div
                ref={trackRef}
                onScroll={onScroll}
                className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
              >
                {media.map((a) =>
                  a.fileType === "video" ? (
                    <video
                      key={a.id}
                      src={a.url}
                      controls
                      className="h-[300px] w-full shrink-0 snap-center bg-black object-contain"
                    />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      key={a.id}
                      src={a.url}
                      alt={a.fileName}
                      className="h-[300px] w-full shrink-0 snap-center object-cover"
                    />
                  )
                )}
              </div>
              {media.length > 1 && (
                <>
                  <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2 py-[2px] text-[11px] text-white">
                    {active + 1}/{media.length}
                  </span>
                  <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5">
                    {media.map((_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 w-1.5 rounded-full transition-colors ${
                          i === active ? "bg-accent" : "bg-white/70"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex h-[300px] items-center justify-center bg-canvas text-[13px] text-ink-3">
              上传素材后在此预览
            </div>
          )}
        </div>

        {/* 正文 */}
        <div className="flex-1 overflow-y-auto px-4 pb-3 pt-3">
          <h3 className="text-[15px] font-semibold leading-snug text-ink">
            {title || "帖子标题会显示在这里"}
          </h3>
          <p className="mt-2 whitespace-pre-wrap text-[13px] leading-[1.8] text-ink/90">
            {content || "正文内容会显示在这里…"}
          </p>
          {hashtags.length > 0 && (
            <p className="mt-2 text-[13px] leading-relaxed text-taglink">
              {hashtags.map((t) => (
                <span key={t} className="mr-1.5">
                  {t.startsWith("#") ? t : `#${t}`}
                </span>
              ))}
            </p>
          )}
          <p className="mt-3 text-[11px] text-ink-3">{timeLabel} · 广东</p>
        </div>

        {/* 底部互动栏 */}
        <div className="flex items-center gap-3 border-t border-black/[0.06] px-4 py-2.5">
          <span className="flex h-8 flex-1 items-center rounded-full bg-canvas px-3 text-[12px] text-ink-3">
            说点什么…
          </span>
          <span className="flex items-center gap-1 text-[12px] text-ink-2">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 20s-7-4.3-9-8.5C1.5 8 3.5 5 6.7 5c2 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.3-2.4 4.3-2.4 3.2 0 5.2 3 3.7 6.5-2 4.2-9 8.5-9 8.5z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            1.2k
          </span>
          <span className="flex items-center gap-1 text-[12px] text-ink-2">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3l2.7 5.6 6.3.9-4.5 4.3 1 6.2-5.5-3-5.5 3 1-6.2L3 9.5l6.3-.9L12 3z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            856
          </span>
          <span className="flex items-center gap-1 text-[12px] text-ink-2">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <path
                d="M21 12a8 8 0 01-8 8H4l2-3a8 8 0 1115-5z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            230
          </span>
        </div>
      </div>
    </div>
  );
}
