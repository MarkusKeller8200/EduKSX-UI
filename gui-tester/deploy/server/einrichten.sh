#!/usr/bin/env bash
# Einmalige Einrichtung von EduKSX-UI auf dem Hostinger-VPS der DEV-Umgebungen (#135). Als root im Browser-Terminal
# (hPanel → VPS → Browser-Terminal). Fragt nur das Passwort für die Anmeldung ab (passwort.sh); alles andere ist fest.
# Kann gefahrlos nochmals laufen: eine vorhandene .env bleibt.
#
#   curl -fsSL https://raw.githubusercontent.com/MarkusKeller8200/EduKSX-UI/<branch>/gui-tester/deploy/server/einrichten.sh -o /tmp/einrichten.sh
#   less /tmp/einrichten.sh && bash /tmp/einrichten.sh <branch>
set -euo pipefail
BRANCH="${1:-main}"
QUELLE="https://raw.githubusercontent.com/MarkusKeller8200/EduKSX-UI/$BRANCH/gui-tester/deploy/server"
ORDNER=/docker/eduksx-ui
HOST=ui-dev.markussx.ch
schritt() { printf '\n\033[1;36m» %s\033[0m\n' "$1"; }

[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen."; exit 1; }
id deploy >/dev/null 2>&1 || { echo "Benutzer deploy fehlt (sollte von Glossary/Registry da sein)."; exit 1; }

schritt "1/2 Ordner $ORDNER und Dateien"
install -d -m 750 -o deploy -g deploy "$ORDNER"
for f in compose.yaml .env.beispiel sichern.sh; do curl -fsSL "$QUELLE/$f" -o "$ORDNER/$f"; done
chmod 755 "$ORDNER/sichern.sh"
if [ -f "$ORDNER/.env" ]; then
    echo ".env besteht schon – bleibt unverändert."
else
    sed -e "s|^DEV_HOST=.*|DEV_HOST=$HOST|" "$ORDNER/.env.beispiel" > "$ORDNER/.env"
    echo "EDUKSX_UI_IMAGE=ghcr.io/markuskeller8200/eduksx-ui-dev:latest" >> "$ORDNER/.env"
    chown deploy:deploy "$ORDNER/.env" && chmod 600 "$ORDNER/.env"
    echo ".env angelegt."
fi
if ! grep -q '^DEV_PASSWORT_HASH=scrypt:' "$ORDNER/.env"; then
    curl -fsSL "$QUELLE/passwort.sh" -o /tmp/passwort.sh && bash /tmp/passwort.sh "$ORDNER" && rm -f /tmp/passwort.sh
fi
chown deploy:deploy "$ORDNER" "$ORDNER"/compose.yaml "$ORDNER"/.env.beispiel "$ORDNER"/sichern.sh

schritt "2/2 Sicherung jede Nacht um 02:30"
# crontab -l scheitert ohne vorhandene Tabelle, grep -v ohne Treffer: beides darf das Skript nicht abbrechen
alt="$(crontab -l 2>/dev/null | grep -v "$ORDNER/sichern.sh" || true)"
printf '%s\n30 2 * * * %s/sichern.sh >> %s/sichern.log 2>&1\n' "$alt" "$ORDNER" "$ORDNER" | sed '/^$/d' | crontab -
echo "cron eingetragen."

printf '\n\033[1;32mServer fertig.\033[0m Neue Stände von main holt Komodo selbst (gui-tester/README.md › DEV-Server).\n'
