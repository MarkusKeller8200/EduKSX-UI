#!/usr/bin/env bash
# Tägliche Sicherung der GUI-Prototypen auf dem DEV-Server (#135). Läuft auf dem Server (Linux), z. B. per cron:
#   30 2 * * * /docker/eduksx-ui-dev/sichern.sh >> /docker/eduksx-ui-dev/sichern.log 2>&1
# Schreibt eine konsistente Kopie der SQLite-Datei (VACUUM INTO) nach /data/sicherungen und behält 14 Tage.
set -euo pipefail
cd "$(dirname "$0")"
stempel=$(date +%Y-%m-%d)
docker compose exec -T eduksx-ui node --disable-warning=ExperimentalWarning -e "
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
fs.mkdirSync('/data/sicherungen', { recursive: true });
const ziel = '/data/sicherungen/prototypen-${stempel}.sqlite';
fs.rmSync(ziel, { force: true });
new DatabaseSync('/data/prototypen.sqlite').exec(\"VACUUM INTO '\" + ziel + \"'\");
for (const f of fs.readdirSync('/data/sicherungen').sort().reverse().slice(14)) fs.rmSync('/data/sicherungen/' + f);
console.log('Gesichert: ' + ziel);
"
