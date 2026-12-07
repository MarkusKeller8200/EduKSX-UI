#!/usr/bin/env bash
# Einmalige Einrichtung von EduKSX-UI auf dem Hostinger-VPS der DEV-Umgebungen (#135). Als root im Browser-Terminal
# (hPanel → VPS → Browser-Terminal). Fragt nur das Passwort für die Anmeldung ab; alles andere ist fest.
# Kann gefahrlos nochmals laufen: vorhandene .env und vorhandener Schlüssel bleiben.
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

schritt "1/4 Ordner $ORDNER und Dateien"
install -d -m 750 -o deploy -g deploy "$ORDNER"
for f in compose.yaml .env.beispiel sichern.sh; do curl -fsSL "$QUELLE/$f" -o "$ORDNER/$f"; done
chmod 755 "$ORDNER/sichern.sh"
if [ -f "$ORDNER/.env" ]; then
    echo ".env besteht schon – bleibt unverändert."
else
    echo "Passwort für die Anmeldung auf https://$HOST (Benutzer markus, mindestens 12 Zeichen, wird nicht angezeigt):"
    while true; do
        read -rs -p "Passwort: " p1; echo
        read -rs -p "Wiederholen: " p2; echo
        if [ "${#p1}" -ge 12 ] && [ "$p1" = "$p2" ]; then break; fi
        echo "Zu kurz oder nicht gleich – nochmals."
    done
    zeile="$(docker run --rm httpd:2-alpine htpasswd -nbB markus "$p1" | tr -d '\r\n' | sed 's/\$/$$/g')"
    unset p1 p2
    sed -e "s|^DEV_HOST=.*|DEV_HOST=$HOST|" -e "s|^DEV_ANMELDUNG=.*|DEV_ANMELDUNG=$zeile|" "$ORDNER/.env.beispiel" > "$ORDNER/.env"
    echo "EDUKSX_UI_IMAGE=ghcr.io/markuskeller8200/eduksx-ui-dev:latest" >> "$ORDNER/.env"
    chown deploy:deploy "$ORDNER/.env" && chmod 600 "$ORDNER/.env"
    echo ".env angelegt."
fi
chown deploy:deploy "$ORDNER" "$ORDNER"/compose.yaml "$ORDNER"/.env.beispiel "$ORDNER"/sichern.sh

schritt "2/4 Erzwungener Befehl /usr/local/bin/ui-deploy"
curl -fsSL "$QUELLE/ui-deploy.sh" -o /tmp/ui-deploy.sh
install -m 755 -o root -g root /tmp/ui-deploy.sh /usr/local/bin/ui-deploy && rm /tmp/ui-deploy.sh

schritt "3/4 Deploy-Schlüssel (darf nur ui-deploy ausführen)"
if grep -q 'command="/usr/local/bin/ui-deploy"' /home/deploy/.ssh/authorized_keys 2>/dev/null; then
    echo "Schlüssel für ui-deploy ist schon eingetragen."
else
    ssh-keygen -q -t ed25519 -N "" -C "github-deploy-eduksx-ui" -f /root/ui-deploy-neu
    printf 'command="/usr/local/bin/ui-deploy",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty %s\n' \
        "$(cat /root/ui-deploy-neu.pub)" >> /home/deploy/.ssh/authorized_keys
    rm /root/ui-deploy-neu.pub
    echo "Eingetragen. Privater Schlüssel liegt in /root/ui-deploy-neu (Schritt 4)."
fi

schritt "4/4 Sicherung jede Nacht um 02:30"
# crontab -l scheitert ohne vorhandene Tabelle, grep -v ohne Treffer: beides darf das Skript nicht abbrechen
alt="$(crontab -l 2>/dev/null | grep -v "$ORDNER/sichern.sh" || true)"
printf '%s\n30 2 * * * %s/sichern.sh >> %s/sichern.log 2>&1\n' "$alt" "$ORDNER" "$ORDNER" | sed '/^$/d' | crontab -
echo "cron eingetragen."

printf '\n\033[1;32mServer fertig.\033[0m Jetzt in GitHub (EduKSX-UI → Settings → Environments → dev → Secrets):\n'
if [ -f /root/ui-deploy-neu ]; then
    printf '\n--- VPS_SSH_KEY (alles von BEGIN bis END kopieren) ---\n'
    cat /root/ui-deploy-neu
fi
printf '\n--- VPS_KNOWN_HOSTS ---\n'
ssh-keyscan -t ed25519 76.13.156.138 2>/dev/null
printf '\nDanach hier: shred -u /root/ui-deploy-neu\n'
