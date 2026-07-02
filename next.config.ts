import type { NextConfig } from "next";

// 前后端分离：/api/* 统一代理到 FastAPI 后端。
// 注意：生产模式（next build + next start）下 rewrites 目标在构建时固化，
// 若修改 BACKEND_URL 需要重新构建；开发模式在启动时读取。
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8100";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
