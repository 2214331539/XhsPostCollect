#!/bin/bash
# 拾章 · 一键启动脚本
# 用法：
#   ./start.sh          开发模式启动（默认，改代码即时生效）
#   ./start.sh --prod   生产模式启动（先构建再运行，速度更快）
#   PORT=4000 ./start.sh  指定端口

set -e
cd "$(dirname "$0")"

PORT="${PORT:-3100}"

echo "════════════════════════════════════════"
echo "  拾章 · 素人博主内容审核平台"
echo "════════════════════════════════════════"

# 检查 Node.js
if ! command -v node >/dev/null 2>&1; then
  echo "✗ 未检测到 Node.js，请先安装（https://nodejs.org，建议 18.18 及以上）"
  exit 1
fi
echo "✓ Node.js $(node --version)"

# 首次运行自动安装依赖
if [ ! -d node_modules ]; then
  echo "→ 首次运行，安装依赖中…"
  npm install
  echo "✓ 依赖安装完成"
else
  echo "✓ 依赖已就绪"
fi

# 端口占用检查
if lsof -ti:"$PORT" >/dev/null 2>&1; then
  echo "✗ 端口 $PORT 已被占用，可用 PORT=其他端口 ./start.sh 重试"
  exit 1
fi

echo ""
echo "  地址：      http://localhost:$PORT"
echo "  管理员：    admin@demo.com / admin123"
echo "  博主示例：  lin@demo.com  / demo123"
echo "  （登录页底部也有一键演示登录）"
echo ""
echo "  按 Ctrl+C 停止服务"
echo "════════════════════════════════════════"

# 3 秒后自动打开浏览器（后台等待，不阻塞服务启动）
if command -v open >/dev/null 2>&1; then
  (sleep 3 && open "http://localhost:$PORT") &
fi

if [ "$1" = "--prod" ]; then
  echo "→ 生产模式：构建中…"
  npx next build
  exec npx next start -p "$PORT"
else
  exec npx next dev -p "$PORT"
fi
