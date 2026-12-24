#!/usr/bin/env bash
# Publica o Teclado Vivo na VPS. Banco SQLite em /opt/digitar/dados (persistente).
set -euo pipefail
cd "$(dirname "$0")"
SSH="ssh -i ${VPS_KEY:-$HOME/.ssh/nexodesk-vps} -o BatchMode=yes"
VPS="${VPS:-root@77.216.203.35}"
find . -name '._*' -delete 2>/dev/null || true
$SSH "$VPS" 'mkdir -p /opt/digitar/app /opt/digitar/dados'
rsync -az --delete --exclude '._*' --exclude '.DS_Store' -e "$SSH" server.mjs Dockerfile public "$VPS:/opt/digitar/app/"
$SSH "$VPS" 'bash -s' <<'REMOTE'
set -euo pipefail
cd /opt/digitar
chown -R 1000:1000 dados
docker image inspect digitar:1 >/dev/null 2>&1 && docker tag digitar:1 digitar:anterior || true
docker build -q -t digitar:1 app >/dev/null
docker rm -f digitar >/dev/null 2>&1 || true
docker run -d --name digitar --restart unless-stopped --network easypanel \
  --memory 128m --cpus 0.5 --read-only --tmpfs /tmp:size=16m --log-opt max-size=5m --log-opt max-file=2 \
  -v /opt/digitar/dados:/data digitar:1 >/dev/null
sleep 3; docker ps --filter name=^digitar$ --format '{{.Names}} {{.Status}}'; docker logs --tail 5 digitar
REMOTE
