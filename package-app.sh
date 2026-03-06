#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ELECTRON_DIR="$SCRIPT_DIR/electron"
CLIENT_DIR="$SCRIPT_DIR/client"
BUILD_DIR="$SCRIPT_DIR/build"

echo "📦 God4Agent App 打包脚本"
echo "=========================="

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未找到 Node.js，请先安装"
    exit 1
fi

# Step 1: Build client
echo ""
echo "🔨 步骤 1/4: 构建前端..."
cd "$CLIENT_DIR"
npm install --silent
npm run build
echo "✅ 前端构建完成"

# Step 2: Create icon if not exists
if [ ! -f "$SCRIPT_DIR/client/public/icon.icns" ]; then
    echo ""
    echo "🎨 步骤 2/4: 创建应用图标..."

    # Create iconset directory
    ICONSET_DIR="$SCRIPT_DIR/client/public/icon.iconset"
    mkdir -p "$ICONSET_DIR"

    # Generate different sizes using sips (macOS built-in)
    if command -v sips &> /dev/null; then
        # Create base icon using ffmpeg or imagemagick if available
        if command -v ffmpeg &> /dev/null; then
            ffmpeg -f lavfi -i "color=c=#6366f1:s=1024x1024:d=1" -frames:v 1 "$SCRIPT_DIR/client/public/icon_base.png" -y 2>/dev/null || true
        fi

        # If we have a base icon, create all sizes
        if [ -f "$SCRIPT_DIR/client/public/icon_base.png" ]; then
            sips -z 16 16 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_16x16.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_16x16.png"
            sips -z 32 32 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_16x16@2x.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_16x16@2x.png"
            sips -z 32 32 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_32x32.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_32x32.png"
            sips -z 64 64 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_32x32@2x.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_32x32@2x.png"
            sips -z 128 128 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_128x128.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_128x128.png"
            sips -z 256 256 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_128x128@2x.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_128x128@2x.png"
            sips -z 256 256 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_256x256.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_256x256.png"
            sips -z 512 512 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_256x256@2x.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_256x256@2x.png"
            sips -z 512 512 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_512x512.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_512x512.png"
            sips -z 1024 1024 "$SCRIPT_DIR/client/public/icon_base.png" --out "$ICONSET_DIR/icon_512x512@2x.png" 2>/dev/null || cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_512x512@2x.png"
        else
            # Fallback: copy existing icon to all sizes
            for size in 16 32 128 256 512; do
                cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_${size}x${size}.png"
                cp "$SCRIPT_DIR/client/public/icon.png" "$ICONSET_DIR/icon_${size}x${size}@2x.png"
            done
        fi

        # Create icns file
        iconutil -c icns "$ICONSET_DIR" -o "$SCRIPT_DIR/client/public/icon.icns" 2>/dev/null || true
        rm -rf "$ICONSET_DIR"

        if [ -f "$SCRIPT_DIR/client/public/icon.icns" ]; then
            echo "✅ 图标创建完成"
        else
            echo "⚠️  图标创建失败，将使用默认图标"
        fi
    else
        echo "⚠️  sips 不可用，跳过图标创建"
    fi
else
    echo "✅ 图标已存在"
fi

# Step 3: Install electron dependencies
echo ""
echo "📦 步骤 3/4: 安装 Electron 依赖..."
cd "$ELECTRON_DIR"
npm install --silent
echo "✅ Electron 依赖安装完成"

# Step 4: Build app
echo ""
echo "🔨 步骤 4/4: 打包应用..."
npm run build-mac-arm 2>/dev/null || npm run build-mac
echo "✅ 应用打包完成"

# Summary
echo ""
echo "=========================="
echo "✅ God4Agent 打包成功!"
echo ""
echo "📍 输出位置:"
if [ -d "$BUILD_DIR" ]; then
    ls -1 "$BUILD_DIR"/*.dmg 2>/dev/null || ls -1 "$BUILD_DIR"/mac*/ 2>/dev/null || echo "   $BUILD_DIR/"
fi
echo ""
echo "🚀 使用方法:"
echo "   1. 打开生成的 .dmg 文件"
echo "   2. 将 God4Agent 拖到 Applications 文件夹"
echo "   3. 从启动台或 Applications 文件夹启动"
echo ""
echo "⚠️  注意: 首次启动可能需要右键点击并选择'打开'以绕过安全警告"
