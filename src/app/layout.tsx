import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "拾章 · 素人博主内容审核平台",
  description: "小红书种草内容的提交、审核与归档闭环",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
