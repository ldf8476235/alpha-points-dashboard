#!/bin/bash

# ================= 配置信息 =================
# 服务器 IP
HOST="198.46.175.142"
# 用户名
USER="root"
# 密码
PASS="Wsldf981126"
# 远程目录 (请确保服务器上已经创建了这个目录)
REMOTE_DIR="/var/www/html/apd/"
# ===========================================

echo "🚀 [1/3] 开始构建项目..."
# 每次部署前自动重新打包，防止上传旧代码
npm run build

# 检查打包是否成功
if [ ! -d "dist" ]; then
  echo "❌ [Error] dist 目录不存在，构建失败。"
  exit 1
fi

echo "📤 [2/3] 正在上传文件到服务器 ($HOST)..."

# 使用 sshpass 自动输入密码并执行 scp
# -r: 递归复制整个目录
# -o StrictHostKeyChecking=no: 首次连接时不弹出确认提示
sshpass -p "$PASS" scp -r -o StrictHostKeyChecking=no ./dist/* $USER@$HOST:$REMOTE_DIR

if [ $? -eq 0 ]; then
  echo "✅ [3/3] 部署成功！"
  echo "🌍 访问地址: http://webfeng.org/apd"
else
  echo "❌ [Error] 上传失败，请检查网络或密码。"
fi