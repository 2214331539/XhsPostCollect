# 拾章 · 素人博主内容审核平台

小红书种草内容的 **提交 → 审核 → 打回修改 → 版本对比 → 发布归档** 全流程闭环（按《设计文档.md》实现）。

## 快速开始

```bash
./start.sh            # 一键启动（首次自动安装依赖），默认 http://localhost:3100
./start.sh --prod     # 生产模式（先构建再运行）
PORT=4000 ./start.sh  # 自定义端口
```

或手动：`npm install && npm run dev`。

## 账号与数据

- **管理员**：首次启动自动创建，默认 `admin@demo.com / admin123`。
  生产部署请通过环境变量覆盖：`ADMIN_EMAIL`、`ADMIN_PASSWORD`、`ADMIN_NICKNAME`。
- **博主**：在登录页点「博主注册」自建账号，注册后由管理员在任务详情页邀请加入任务。
- **存储**：业务数据存于本地 SQLite（`data/postcollect.db`，WAL 模式），上传的图片/视频存于 `data/uploads/`，重启不丢失。`data/` 已被 git 忽略。
- 会话密钥可通过 `SESSION_SECRET` 环境变量指定。

## 典型使用流程

1. 管理员登录 → 任务管理 → 创建任务（填写产品介绍、内容/素材要求、禁用词、必带话题，并勾选邀请博主）。
2. 博主注册登录 → 我的任务 → 进入任务 → 编辑投稿（标题/正文/话题/图片视频，右侧实时小红书预览）→ 通过自动预检后提交。
3. 管理员在审核中心（左预览 / 中素材详情 / 右审核面板）通过或打回；打回必须填写结构化意见（问题类型 × 严重程度 × 位置 + 修改建议）。
4. 博主按意见修改（自动生成新版本，可逐字对比历史版本）重新提交。
5. 通过后博主获得发布包（复制文案、下载素材），前往小红书发布，回填笔记链接与截图。
6. 管理员核对发布证明 → 确认归档。

## 技术说明

- Next.js 15（App Router）+ TypeScript + Tailwind CSS 4，前端页面与 REST API 路由同仓。
- 数据层：better-sqlite3，表结构按设计文档第六节（users / campaigns / campaign_creators / posts / post_versions / assets / review_records / review_issues / publish_records / audit_logs / files）。
- 鉴权：HMAC 签名的 HttpOnly Cookie 会话，creator / admin 角色隔离（博主只能访问自己的投稿）。
- 后续扩展路径（设计文档第七、八节）：文件上传可换对象存储直传（`/api/files` 已按「上传-确认-引用」结构预留），高并发时数据层可平移 PostgreSQL。

## 目录结构

```
src/
  lib/            类型、SQLite 数据层、鉴权、自动预检、diff
  app/api/        auth / creator / admin / files 四组 REST 接口
  app/creator/    博主端页面
  app/admin/      管理后台页面
  components/     手机预览、上传器、版本对比、UI 基件
data/             本地数据库与上传文件（git 忽略）
```
