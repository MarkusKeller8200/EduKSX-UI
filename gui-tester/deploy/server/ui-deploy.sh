#!/bin/sh
# Erzwungener Befehl für den Deploy-Schlüssel von EduKSX-UI (#135, Muster wie EduKSX-Glossary und EduKSX-Registry).
# Der Schlüssel in GitHub kann damit nur diese Befehle ausführen – keine Shell, kein anderes Image, kein anderer Ordner.
#
# Einrichtung (einmalig als root, Anleitung gui-tester/README.md › DEV-Server):
#   install -m 755 -o root -g root ui-deploy.sh /usr/local/bin/ui-deploy
#   in /home/deploy/.ssh/authorized_keys:
#   command="/usr/local/bin/ui-deploy",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty ssh-ed25519 …
#
# Befehle (über SSH_ORIGINAL_COMMAND bzw. als Argumente):
#   dateien            compose.yaml und sichern.sh als tar von stdin übernehmen
#   ausrollen <image>  Image holen, starten, /api/info prüfen; sonst zurück auf das vorherige Image
#   status | logs      Zustand bzw. die letzten Zeilen des Protokolls
set -eu
set -f

TARGET="${EDUKSX_UI_TARGET:-/docker/eduksx-ui}"
REGISTRY="ghcr.io/markuskeller8200/eduksx-ui-dev"

# shellcheck disable=SC2086
set -- ${SSH_ORIGINAL_COMMAND:-$*}
if [ "${1:-}" = "ui-deploy" ]; then
    shift
fi

cd "$TARGET"
if [ ! -f .env ]; then
    echo "$TARGET/.env fehlt – einmal aus .env.beispiel anlegen (DEV_HOST, DEV_PASSWORT_HASH mit passwort.sh)" >&2
    exit 1
fi
chmod 600 .env

setze() {
    sed -i "/^$1=/d" .env
    printf '%s=%s\n' "$1" "$2" >> .env
}

port() {
    p="$(sed -n 's/^DEV_PORT=//p' .env | tail -n 1)"
    echo "${p:-4180}"
}

pruefen() {
    i=0
    while [ "$i" -lt 30 ]; do
        if curl -fsS -o /dev/null --max-time 5 "http://127.0.0.1:$(port)/api/info" 2>/dev/null; then
            return 0
        fi
        i=$((i + 1))
        sleep 2
    done
    return 1
}

case "${1:-}" in
    dateien)
        tmp="$(mktemp -d)"
        trap 'rm -rf "$tmp"' EXIT
        tar -x -C "$tmp" -f - --no-same-owner
        for f in compose.yaml .env.beispiel; do
            if [ -f "$tmp/$f" ]; then install -m 644 "$tmp/$f" "$TARGET/$f"; fi
        done
        if [ -f "$tmp/sichern.sh" ]; then install -m 755 "$tmp/sichern.sh" "$TARGET/sichern.sh"; fi
        echo "Dateien übernommen"
        ;;
    ausrollen)
        image="${2:-}"
        case "$image" in
            "$REGISTRY":[a-z0-9]*) ;;
            *) echo "Image nicht erlaubt: $image" >&2; exit 2 ;;
        esac
        alt="$(sed -n 's/^EDUKSX_UI_IMAGE=//p' .env | tail -n 1)"
        setze EDUKSX_UI_IMAGE "$image"
        if ! docker compose pull --quiet; then
            echo "Image nicht ladbar: $image – ist das Paket eduksx-ui-dev öffentlich?" >&2
            setze EDUKSX_UI_IMAGE "${alt:-$image}"
            exit 1
        fi
        docker compose up -d --remove-orphans
        if pruefen; then
            docker image prune -f > /dev/null
            host="$(sed -n 's/^DEV_HOST=//p' .env | tail -n 1)"
            echo "Online: https://$host ($image)"
        else
            echo "Prüfung von /api/info fehlgeschlagen" >&2
            docker compose logs --tail=60 eduksx-ui >&2 || true
            if [ -n "$alt" ] && [ "$alt" != "$image" ]; then
                echo "Zurück auf $alt" >&2
                setze EDUKSX_UI_IMAGE "$alt"
                docker compose up -d --remove-orphans
                pruefen && echo "Vorheriger Stand läuft wieder: $alt" >&2
            fi
            exit 1
        fi
        ;;
    status)
        docker compose ps
        ;;
    logs)
        docker compose logs --tail=80 eduksx-ui
        ;;
    *)
        echo "Erlaubt: dateien | ausrollen <image> | status | logs" >&2
        exit 2
        ;;
esac
