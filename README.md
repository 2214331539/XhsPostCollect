# 拾章 · 素人博主内容审核平台

小红书种草内容的 **提交 → 审核 → 打回修改 → 版本对比 → 发布归档** 全流程闭环（按《设计文档.md》实现的第一版 MVP）。

## 快速开始

```bash
npm install
npm run dev
```

打开 http://localhost:3100 （或直接运行 `./start.sh`；用 `PORT=xxxx ./start.sh` 可自定义端口）

## 演示账号

| 角色 | 邮箱 | 密码 |
| --- | --- | --- |
| 管理员（陈运营） | admin@demo.com | admin123 |
| 博主（林小满，有被打回稿件） | lin@demo.com | demo123 |
| 博主（陈多多，有待审核稿件） | chen@demo.com | demo123 |
| 博主（阿茉，两个版本已通过） | mo@demo.com | demo123 |
| 博主（王一舟，待确认归档） | wang@demo.com | demo123 |

登录页底部有一键登录按钮；也可以直接注册新博主账号（demo 中自动加入进行中的任务）。

## 功能总览

**博主端**：任务列表 / 任务详情（要求、禁用词、必带话题）→ 投稿编辑器（标题、正文、话题、图片视频上传、排序）→ iPhone 样式小红书实时预览 → 提交前自动预检（禁用词 / 竞品词 / 关键词 / 话题 / 图片数量）→ 查看结构化打回意见 → 修改自动生成新版本并重新提交 → 通过后获得发布包（一键复制文案、下载素材）→ 回填笔记链接与截图。

**管理后台**：数据看板（8 项运营指标、待处理队列、操作日志）→ 任务管理（创建任务、审核规则、邀请博主、进度跟踪）→ 博主管理 → 投稿审核列表（状态筛选、CSV 导出）→ 审核中心（左：手机预览 / 中：素材与文案详情 / 右：审核 checklist + 结论）→ 打回必填结构化意见（问题类型 × 严重程度 × 位置 + 修改建议）→ 版本逐字对比 → 发布证明确认归档。

**通用**：邮箱注册登录（HMAC 签名 HttpOnly Cookie 会话）、creator/admin 角色隔离（博主只能看到自己的内容）、完整帖子状态机（DRAFT → SUBMITTED → REJECTED/APPROVED → PUBLISHED_SUBMITTED → PUBLISHED_CONFIRMED）、操作审计日志。

## 技术说明

- Next.js 15（App Router）+ TypeScript + Tailwind CSS 4，前端页面与 REST API 路由同仓。
- **demo 数据存于服务端内存**（`src/lib/store.ts` 种子数据），重启后重置；上传的文件也存内存（单个 ≤ 25MB）。
- 生产化路径（对应设计文档第七节）：API 路由平移到 FastAPI、内存 store 换 PostgreSQL、文件上传换对象存储直传（`/api/files` 已按「上传-确认-引用」结构预留）、会话换 JWT + Redis。

## 目录结构

```
src/
  lib/            类型、内存数据库与种子数据、鉴权、自动预检、diff
  app/api/        auth / creator / admin / files 四组 REST 接口
  app/creator/    博主端页面
  app/admin/      管理后台页面
  components/     手机预览、上传器、版本对比、UI 基件
```
