#!/bin/bash
# 用 nativefier 打包成 macOS App
# 先确保 server 在跑，然后打包

set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "📦 打包 God4Agent.app..."

# 确保 nativefier 已安装
if ! command -v nativefier &>/dev/null; then
  echo "安装 nativefier..."
  npm install -g nativefier
fi

# 打包
nativefier \
  --name "God4Agent" \
  --icon "$SCRIPT_DIR/client/public/icon.png" \
  --width 1280 --height 800 \
  --min-width 800 --min-height 600 \
  --single-instance \
  --tray false \
  --disable-dev-tools \
  --platform darwin \
  --arch arm64 \
  "http://localhost:3747" \
  "$SCRIPT_DIR/build"

echo "✅ 打包完成: $SCRIPT_DIR/build/God4Agent-darwin-arm64/"
echo "   拖到 /Applications 即可使用"
echo "   注意：使用前需先运行 ./start.sh 启动后端服务"
