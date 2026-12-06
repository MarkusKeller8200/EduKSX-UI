#!/usr/bin/env bash
# GUI-Tester von EduKSX-UI starten (macOS/Linux; #82). Windows: start.ps1.
#   ./gui-tester/start.sh [--neu-bauen] [--port 4181] [--ohne-browser]
# Läuft nur lokal (127.0.0.1). Nie auf PROD oder TEST.
set -euo pipefail
HIER="$(cd "$(dirname "$0")" && pwd)"
REPO="$(dirname "$HIER")"
PORT=4180; NEU=0; BROWSER=1
while [ $# -gt 0 ]; do
  case "$1" in
    --neu-bauen) NEU=1 ;;
    --port) PORT="$2"; shift ;;
    --ohne-browser) BROWSER=0 ;;
    *) echo "Unbekannt: $1"; exit 2 ;;
  esac; shift
done
command -v node >/dev/null || { echo "Node.js fehlt (20 oder neuer)."; exit 1; }
[ "$(node -p "process.versions.node.split('.')[0]")" -ge 20 ] || { echo "Node.js 20 oder neuer nötig."; exit 1; }
cd "$REPO"
[ -d node_modules ] || npm ci --no-audit --no-fund
{ [ "$NEU" = 1 ] || [ ! -f dist/tokens.css ]; } && npm run build
{ [ "$NEU" = 1 ] || [ ! -f dist-site/index.html ]; } && npm run site:build
cd "$HIER"
[ -d node_modules ] || npm ci --no-audit --no-fund
npx playwright install chromium
export GUI_TESTER_ENV=local GUI_TESTER_PORT="$PORT"
URL="http://127.0.0.1:$PORT/"
if [ "$BROWSER" = 1 ]; then
  ( sleep 2; command -v open >/dev/null && open "$URL" || xdg-open "$URL" >/dev/null 2>&1 || true ) &
fi
echo "GUI-Tester läuft auf $URL – beenden mit Ctrl+C"
exec node server.mjs
