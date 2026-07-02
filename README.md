# 拾章 · 素人博主内容审核平台

小红书种草内容的 **提交 → 审核 → 打回修改 → 版本对比 → 发布归档** 全流程闭环（按《设计文档.md》实现）。开发计划与上线路线图见《DOC.md》。

## 架构（前后端分离）

```
浏览器 ──> Next.js 前端 (:3100)
              │  /api/* 反向代理
              ▼
          FastAPI 后端 (:8100)  ──>  SQLite (data/postcollect.db)
                                └──>  上传文件 (data/uploads/)
```

- **后端**：Python FastAPI（`backend/`），REST 接口 + JWT HttpOnly Cookie 会话 + 角色隔离，接口文档见 `http://localhost:8100/api/docs`。
- **前端**：Next.js 15 + TypeScript + Tailwind 4（`src/`），纯前端渲染，经 rewrites 将 `/api` 代理至后端（生产可换 nginx 反代）。
- **数据**：SQLite（表结构按《设计文档.md》第六节），上传文件落盘，`data/` 已被 git 忽略。

## 快速开始

```bash
./start.sh            # 一键启动前后端（首次自动装依赖），前端 http://localhost:3100
./start.sh --prod     # 生产模式（前端先构建再运行）
PORT=4000 BACKEND_PORT=9000 ./start.sh   # 自定义端口
```

手动启动：

```bash
# 后端
cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --port 8100

# 前端（另一个终端）
npm install && npm run dev
```

## 账号与配置

| 环境变量 | 说明 | 默认 |
| --- | --- | --- |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NICKNAME` | 首次启动引导的管理员账号 | admin@demo.com / admin123 / 管理员 |
| `SESSION_SECRET` | 会话签名密钥，**生产必须设置** | 内置开发默认值 |
| `COOKIE_SECURE` | HTTPS 部署时设为 `1` | 0 |
| `DATA_DIR` | 数据目录位置 | 项目根 `data/` |
| `BACKEND_URL` | 前端代理的后端地址 | http://localhost:8100 |

博主在登录页「博主注册」自建账号，由管理员在任务详情页邀请加入任务。

## 典型使用流程

1. 管理员登录 → 任务管理 → 创建任务（产品介绍、内容/素材要求、禁用词、必带话题、邀请博主）。
2. 博主注册登录 → 我的任务 → 编辑投稿（标题/正文/话题/素材，右侧实时小红书预览）→ 自动预检通过后提交。
3. 管理员在审核中心（左预览 / 中素材详情 / 右审核面板）通过或打回；打回必须填写结构化意见。
4. 博主按意见修改（自动生成新版本，可逐字对比）重新提交。
5. 通过后博主获得发布包（复制文案、下载素材），发布后回填笔记链接与截图。
6. 管理员核对发布证明 → 确认归档。

## 部署要点

- 后端 SQLite + 本地文件存储：**单实例部署**（单 uvicorn 进程即可支撑当前量级），`data/` 目录需纳入备份。
- 生产建议：nginx 终结 HTTPS → 静态/前端 → `/api` 转发后端；设置 `SESSION_SECRET`、`ADMIN_PASSWORD`、`COOKIE_SECURE=1`。
- 上线前加固清单与后续迭代计划见《DOC.md》。

## 目录结构

```
backend/
  app/
    main.py         FastAPI 入口、统一错误处理、/api/health
    config.py       环境变量配置
    db.py           SQLite 连接与建表、管理员引导
    repo.py         数据访问层
    security.py     JWT 会话与角色守卫
    precheck.py     提交自动预检（与前端同规则）
    serialize.py    DTO 组装
    routers/        auth / creator / admin / files
src/
  lib/              类型、DTO 定义、客户端预检、diff、请求封装
  app/              登录注册 / 博主端 / 管理后台页面
  components/       手机预览、上传器、版本对比、鉴权守卫、UI 基件
data/               本地数据库与上传文件（git 忽略）
```
