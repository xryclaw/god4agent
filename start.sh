#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SERVER_DIR="$SCRIPT_DIR/server"
CLIENT_DIR="$SCRIPT_DIR/client"

echo "🤖 God4Agent 启动中..."
echo ""

# 检查 node
if ! command -v node &>/dev/null; then
  echo "❌ 未找到 Node.js，请先安装"
  exit 1
fi

# 安装 server 依赖
echo "📦 安装 server 依赖..."
cd "$SERVER_DIR" && npm install --silent

# 检查是否需要构建 client
if [ ! -d "$CLIENT_DIR/dist" ]; then
  echo "🔨 构建前端..."
  cd "$CLIENT_DIR" && npm install --silent && npm run build --silent
  echo "✅ 前端构建完成"
fi

# 启动 server（后台）
echo "🚀 启动 API Server..."
cd "$SERVER_DIR" && node index.js &
SERVER_PID=$!

# 等待 server 启动
sleep 2

# 检查 server 是否正常
if curl -s http://localhost:3747/api/health > /dev/null 2>&1; then
  echo "✅ God4Agent 已启动: http://localhost:3747"
  echo "   PID: $SERVER_PID"
  echo ""
  echo "   按 Ctrl+C 停止"
  open http://localhost:3747
  # 等待子进程
  wait $SERVER_PID
else
  echo "⚠️  Server 未就绪，请手动访问 http://localhost:3747"
  wait $SERVER_PID
fi
