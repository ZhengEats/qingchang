#!/bin/bash
# 《清场》一键部署：本地打包 → scp → 远程解压 → 重启服务 → 公网验证
# 用法：在 Git Bash 里执行  bash deploy/deploy.sh
# 说明：主入口 https://wenpingan.online:37823/ （需防火墙放行 37823）；
#       过渡入口 https://wenpingan.online:37821/qingchang/ （走《拾星》已放行的 37821，无需改控制台）
set -e

HOST=159.75.133.71
SSH_USER=ubuntu
REMOTE_DIR=/home/ubuntu/qingchang
URL_MAIN="https://wenpingan.online:37823/"
URL_FALLBACK="https://wenpingan.online:37821/qingchang/"

cd "$(dirname "$0")/.."
[ -f boss_face.js ] || { echo "缺少 boss_face.js（二总真人立绘，仅本地有，不入库；线上部署必须带上它）"; exit 1; }
TAR=/tmp/qingchang.tar.gz
tar czf "$TAR" index.html boss_face.js manifest.webmanifest icon-180.png icon-192.png icon-512.png -C deploy serve.py qingchang.service

scp -q "$TAR" "$SSH_USER@$HOST:/tmp/qingchang.tar.gz"
ssh "$SSH_USER@$HOST" "set -e
  mkdir -p $REMOTE_DIR
  tar xzf /tmp/qingchang.tar.gz -C $REMOTE_DIR
  rm -f /tmp/qingchang.tar.gz
  sudo cp $REMOTE_DIR/qingchang.service /etc/systemd/system/qingchang.service
  sudo systemctl daemon-reload
  sudo systemctl enable qingchang >/dev/null 2>&1 || true
  sudo systemctl restart qingchang
  sleep 1
  systemctl is-active qingchang
  ln -sfn $REMOTE_DIR /home/ubuntu/shixing/qingchang"

echo -n "verify $URL_MAIN -> HTTP "
curl -sS --noproxy '*' -m 12 -o /dev/null -w '%{http_code}\n' "$URL_MAIN" 2>/dev/null || echo "blocked(端口未放行)"
echo -n "verify $URL_FALLBACK -> HTTP "
curl -sS --noproxy '*' -m 12 -o /dev/null -w '%{http_code}\n' "$URL_FALLBACK"
