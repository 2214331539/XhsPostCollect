import { NextRequest, NextResponse } from "next/server";

/** 生成柔和浅色的示意图（demo 种子数据用，按 seed 稳定着色） */
export async function GET(req: NextRequest, { params }: { params: Promise<{ seed: string }> }) {
  const { seed } = await params;
  const label = req.nextUrl.searchParams.get("label") ?? "示例素材";

  let hash = 7;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) % 100000;
  const h1 = hash % 360;
  const h2 = (h1 + 36) % 360;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${h1}, 52%, 92%)"/>
      <stop offset="1" stop-color="hsl(${h2}, 48%, 84%)"/>
    </linearGradient>
  </defs>
  <rect width="900" height="1200" fill="url(#g)"/>
  <circle cx="700" cy="240" r="170" fill="hsl(${h2}, 50%, 88%)" opacity="0.8"/>
  <circle cx="180" cy="960" r="220" fill="hsl(${h1}, 55%, 89%)" opacity="0.7"/>
  <rect x="70" y="1028" width="${Math.min(760, label.length * 40 + 64)}" height="88" rx="44" fill="rgba(255,255,255,0.75)"/>
  <text x="110" y="1086" font-family="-apple-system, PingFang SC, sans-serif" font-size="40" fill="hsl(${h1}, 22%, 34%)">${label
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")}</text>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
