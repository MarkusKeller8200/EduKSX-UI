#!/usr/bin/env bash
# GUI-Tester von EduKSX-UI starten (macOS/Linux; #82). Windows: start.ps1.
#   ./gui-tester/start.sh [--neu-bauen] [--port 4181] [--ohne-browser] [--mit-datenbank]
# Freigaben und Wünsche kommen aus site/src/stand.json, nur zum Ansehen (#406); --mit-datenbank nur zum Entwickeln dieser Funktion.
# Läuft nur lokal (127.0.0.1). Nie auf PROD oder TEST.
set -euo pipefail
HIER="$(cd "$(dirname "$0")" && pwd)"
REPO="$(dirname "$HIER")"
PORT=4180; NEU=0; BROWSER=1; NUR_LESEN=ja
while [ $# -gt 0 ]; do
  case "$1" in
    --neu-bauen) NEU=1 ;;
    --port) PORT="$2"; shift ;;
    --ohne-browser) BROWSER=0 ;;
    --mit-datenbank) NUR_LESEN=nein ;;
    *) echo "Unbekannt: $1"; exit 2 ;;
  esac; shift
done
command -v node >/dev/null || { echo "Node.js fehlt (22.13 oder neuer)."; exit 1; }
node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22||(a===22&&b>=13)?0:1)" || { echo "Node.js 22.13 oder neuer nötig (GUI-Prototypen, SQLite)."; exit 1; }
cd "$REPO"
# Stand = Commit + lokale Änderungen an Quellen; weicht er vom letzten Bau ab, wird neu gebaut (#97).
STAND="$(git rev-parse HEAD 2>/dev/null || true)
$(git status --porcelain -- src site tokens icons scripts package.json package-lock.json 2>/dev/null || true)"
STAND="$(printf '%s' "$STAND")"  # Zeilenumbrüche am Ende wie beim Einlesen entfernen
LOCK="$(sha256sum package-lock.json 2>/dev/null || shasum -a 256 package-lock.json)"; LOCK="${LOCK%% *}"
if [ ! -d node_modules ] || [ "$(cat node_modules/.bau-lock 2>/dev/null)" != "$LOCK" ]; then
  npm ci --no-audit --no-fund && printf '%s' "$LOCK" > node_modules/.bau-lock
fi
if [ "$NEU" = 1 ] || [ ! -f dist-site/index.html ] || [ "$(cat dist-site/.bau-stand 2>/dev/null)" != "$STAND" ]; then
  npm run build && npm run site:build && printf '%s' "$STAND" > dist-site/.bau-stand
else
  echo "Build ist aktuell (gleicher Stand wie beim letzten Start)"
fi
cd "$HIER"
[ -d node_modules ] || npm ci --no-audit --no-fund
npx playwright install chromium
export GUI_TESTER_ENV=local GUI_TESTER_PORT="$PORT" GUI_PROTOTYP_NUR_LESEN="$NUR_LESEN"
URL="http://127.0.0.1:$PORT/"
if [ "$BROWSER" = 1 ]; then
  ( sleep 2; command -v open >/dev/null && open "$URL" || xdg-open "$URL" >/dev/null 2>&1 || true ) &
fi
echo "Stand: Branch $(git -C "$REPO" branch --show-current), Commit $(git -C "$REPO" rev-parse --short HEAD)"
echo "Testseite mit Hauptmenü: $URL  (GUI-Tester: ${URL}#/gui-tester)"
echo "GUI-Tester läuft auf $URL – beenden mit Ctrl+C"
exec node --disable-warning=ExperimentalWarning server.mjs
