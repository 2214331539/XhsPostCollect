#!/bin/bash
# 拾章 · 一键启动脚本（前后端分离：FastAPI 后端 + Next.js 前端）
# 用法：
#   ./start.sh                 开发模式启动（默认）
#   ./start.sh --prod          生产模式启动（前端先构建再运行）
#   PORT=4000 ./start.sh       指定前端端口（默认 3100）
#   BACKEND_PORT=9000 ./start.sh  指定后端端口（默认 8100）

set -e
cd "$(dirname "$0")"

PORT="${PORT:-3100}"
BACKEND_PORT="${BACKEND_PORT:-8100}"
MAIN_SYSTEM_URL="${MAIN_SYSTEM_URL:-http://localhost:3000}"
export BACKEND_URL="http://localhost:$BACKEND_PORT"
export NEXT_PUBLIC_MAIN_SYSTEM_URL="$MAIN_SYSTEM_URL"

echo "════════════════════════════════════════"
echo "  拾章 · 素人博主内容审核平台"
echo "════════════════════════════════════════"

# 环境检查
if ! command -v node >/dev/null 2>&1; then
  echo "✗ 未检测到 Node.js，请先安装（https://nodejs.org，建议 18.18 及以上）"
  exit 1
fi
if ! command -v python3 >/dev/null 2>&1; then
  echo "✗ 未检测到 Python 3，请先安装（建议 3.9 及以上）"
  exit 1
fi
echo "✓ Node.js $(node --version) / Python $(python3 --version | cut -d' ' -f2)"

# 前端依赖
if [ ! -d node_modules ]; then
  echo "→ 安装前端依赖中…"
  npm install
fi
echo "✓ 前端依赖就绪"

# 后端依赖（venv）
if [ ! -d backend/.venv ]; then
  echo "→ 创建 Python 虚拟环境并安装后端依赖中…"
  python3 -m venv backend/.venv
  backend/.venv/bin/pip install -q --upgrade pip
  backend/.venv/bin/pip install -q -r backend/requirements.txt
fi
echo "✓ 后端依赖就绪"

# 端口占用检查
for p in "$PORT" "$BACKEND_PORT"; do
  if lsof -ti:"$p" >/dev/null 2>&1; then
    echo "✗ 端口 $p 已被占用（可用 PORT= / BACKEND_PORT= 换端口重试）"
    exit 1
  fi
done

echo ""
echo "  前端：      http://localhost:$PORT"
echo "  后端 API：  http://localhost:$BACKEND_PORT/api（文档 /api/docs）"
echo "  返回系统：  $MAIN_SYSTEM_URL"
echo "  管理员：    admin@demo.com / admin123（可用 ADMIN_* 环境变量覆盖）"
echo ""
echo "  按 Ctrl+C 同时停止前后端"
echo "════════════════════════════════════════"

# 启动后端（退出时一并清理）
(cd backend && exec .venv/bin/uvicorn app.main:app --port "$BACKEND_PORT") &
BACKEND_PID=$!
trap 'kill $BACKEND_PID 2>/dev/null' EXIT

# 等待后端就绪
for _ in $(seq 1 30); do
  if curl -s "http://localhost:$BACKEND_PORT/api/health" >/dev/null 2>&1; then
    echo "✓ 后端已就绪"
    break
  fi
  sleep 0.5
done

# 3 秒后自动打开浏览器
if command -v open >/dev/null 2>&1; then
  (sleep 3 && open "http://localhost:$PORT") &
fi

if [ "$1" = "--prod" ]; then
  echo "→ 生产模式：构建前端中…"
  npx next build
  exec npx next start -p "$PORT"
else
  exec npx next dev -p "$PORT"
fi
