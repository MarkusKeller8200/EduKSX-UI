#!/usr/bin/env bash
# EduKSX-UI auf dem eigenen Rechner in Docker bauen und starten (#367), Container «eduksx-ui», http://localhost:4180.
# Nur für den eigenen Rechner, nicht für den DEV-Server. Unter Windows in der Git Bash oder über docker-lokal.ps1.
#
#   bash docker/lokal.sh --ohne-pull    ausgecheckten Stand bauen, danach den Container ersetzen
#   bash docker/lokal.sh --nur-bauen    nur das Image bauen, der laufende Container bleibt unberührt
#
# Vertrag für Werkzeuge, die alle Module gleich bedienen (GitHub-Blueprint, docs/GITHUB-ABLAUF.md §6 «Lokal in Docker»):
#   - keine Rückfrage, keine Tests und Prüfungen, nichts von GitHub holen
#   - Freigaben, Wünsche und Bemerkungen kommen aus dem ausgecheckten Stand (site/src/stand.json), ohne Datenbank (#406)
#   - schlägt das Bauen fehl, läuft der bisherige Container weiter; die Daten im Volume «eduksx-ui-daten» bleiben immer
#   - Rückgabewert 0 nur, wenn der Container gesund läuft (bei --nur-bauen: wenn das Image gebaut ist)
#   - letzte Zeile bei Erfolg: «Bereit: <Adresse> (Stand <Commit>)» bzw. «Gebaut: Stand <Commit>»
#
# Freiwillig über Umgebungsvariablen; ohne Angabe gilt, was der bisherige Container hatte:
#   EDUKSX_UI_PORT=4181             anderer Port (Vorgabe 4180)
#   EDUKSX_UI_LOKALE_MODULE=ja      GUI-Tester darf Module auf diesem Rechner prüfen (Vorgabe nein, #271)
#   EDUKSX_UI_BRANCH=mein-zweig     Branch für die Anzeige (Vorgabe: der ausgecheckte)
set -euo pipefail

CONTAINER=eduksx-ui
PROJEKT=eduksx-ui
VOLUME=eduksx-ui-daten
KENNUNG=ch.eduksx.abbild
# Git Bash soll Pfade in Docker-Befehlen nicht in Windows-Pfade umschreiben
export MSYS_NO_PATHCONV=1

fehler() {
    printf '\n[Fehler] %s\n' "$*" >&2
    exit 1
}

# Umgebungsvariable des bisherigen Containers, leer ohne Container
bisher() {
    docker container inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$CONTAINER" 2> /dev/null | sed -n "s/^$1=//p" || true
}

branch() {
    local name
    name="$(git branch --show-current)"
    # Ohne Branch ausgecheckt (z. B. vom Wächter): der Branch von GitHub, der auf diesen Commit zeigt
    if [ -z "$name" ]; then
        name="$(git for-each-ref --points-at HEAD --format='%(refname:lstrip=3)' refs/remotes/origin | sed '/^HEAD$/d')"
        if grep -qx main <<< "$name"; then name=main; else name="${name%%$'\n'*}"; fi
    fi
    echo "${name:-ohne Branch}"
}

main() {
    local nur_bauen=nein stand adresse alt
    case "${1:-}" in
        --ohne-pull | "") ;;
        --nur-bauen) nur_bauen=ja ;;
        *) fehler "Unbekannte Angabe: $1 (erlaubt: --ohne-pull, --nur-bauen)" ;;
    esac

    cd "$(dirname "${BASH_SOURCE[0]}")/.."
    command -v git > /dev/null || fehler "Git fehlt: https://git-scm.com"
    command -v docker > /dev/null || fehler "Docker fehlt: https://www.docker.com/products/docker-desktop/"
    docker info > /dev/null 2>&1 || fehler "Docker läuft nicht. Bitte Docker Desktop starten."

    stand="$(git rev-parse --short=7 HEAD)"
    export LOKAL_COMMIT="$stand"
    export EDUKSX_UI_BRANCH="${EDUKSX_UI_BRANCH:-$(branch)}"
    export EDUKSX_UI_PORT="${EDUKSX_UI_PORT:-$(bisher GUI_TESTER_PORT)}"
    export EDUKSX_UI_LOKALE_MODULE="${EDUKSX_UI_LOKALE_MODULE:-$(bisher GUI_TESTER_LOKALE_MODULE)}"
    local compose=(docker compose -p "$PROJEKT" -f docker/compose.lokal.yaml)

    echo "Image bauen (Stand $stand, beim ersten Mal einige Minuten) …"
    "${compose[@]}" build || fehler "Bauen fehlgeschlagen. Ein bisheriger Container bleibt unverändert."
    if [ "$nur_bauen" = ja ]; then
        docker image prune -f --filter "label=$KENNUNG=ui" > /dev/null 2>&1 || true
        echo "Gebaut: Stand $stand"
        return 0
    fi

    docker volume create "$VOLUME" > /dev/null || fehler "Das Volume «$VOLUME» lässt sich nicht anlegen."

    # Container aus der Zeit vor Compose (#269) einmalig ablösen. Nur, wenn er von diesem Modul stammt und seine Daten im
    # Volume liegen; ein fremder Container mit demselben Namen bleibt.
    alt="$(docker container inspect -f "{{index .Config.Labels \"com.docker.compose.project\"}}|{{index .Config.Labels \"$KENNUNG\"}}|{{range .Mounts}}{{if eq .Destination \"/data\"}}{{.Name}}{{end}}{{end}}" "$CONTAINER" 2> /dev/null || true)"
    case "$alt" in
        "" | "$PROJEKT|"*) ;;
        "|ui|$VOLUME")
            echo "Bisherigen Container ohne Compose ablösen, die Daten im Volume «$VOLUME» bleiben …"
            docker stop "$CONTAINER" > /dev/null && docker rm "$CONTAINER" > /dev/null \
                || fehler "Der bisherige Container «$CONTAINER» lässt sich nicht ablösen."
            ;;
        *) fehler "Es gibt schon einen Container «$CONTAINER», den dieses Skript nicht angelegt hat. Zuerst umbenennen: docker rename $CONTAINER $CONTAINER-alt (und anhalten: docker stop $CONTAINER-alt)" ;;
    esac

    echo "Container ersetzen …"
    if ! "${compose[@]}" up -d --no-build --force-recreate --remove-orphans --wait --wait-timeout 300; then
        "${compose[@]}" logs --tail=60 ui >&2 || true
        fehler "Der Container startet nicht oder ist nicht gesund, Protokoll oben. Ist der Port ${EDUKSX_UI_PORT:-4180} belegt (z. B. durch start.ps1)? Dann beenden oder EDUKSX_UI_PORT=4181 setzen."
    fi

    # Abgelöste Images dieses Moduls entfernen, andere bleiben
    docker image prune -f --filter "label=$KENNUNG=ui" > /dev/null 2>&1 || true

    adresse="$(docker port "$CONTAINER" | head -n 1)"
    echo "Bereit: http://localhost:${adresse##*:} (Stand $stand)"
}

# In einer Zeile mit exit: Die Datei darf sich ändern, während sie läuft
main "$@"; exit
