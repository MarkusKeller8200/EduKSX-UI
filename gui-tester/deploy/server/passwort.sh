#!/usr/bin/env bash
# Passwort für die Anmeldung der App auf DEV setzen oder ändern (Login statt Basic Auth). Als root im Browser-Terminal
# des VPS (hPanel → VPS → Browser-Terminal). Das Passwort wird nicht angezeigt, nicht gespeichert und nicht als
# Argument übergeben; in .env steht nur der scrypt-Hash (DEV_PASSWORT_HASH). Ein neues Passwort meldet alle ab.
# Normal ändert man das Passwort in der App («Passwort ändern» in der Kopfzeile, #219); dieses Skript ist für das
# Einrichten und für ein vergessenes Passwort. Es löscht den in der App gesetzten Hash (/data/passwort-hash).
#
#   curl -fsSL https://raw.githubusercontent.com/MarkusKeller8200/EduKSX-UI/main/gui-tester/deploy/server/passwort.sh -o /tmp/passwort.sh
#   less /tmp/passwort.sh && bash /tmp/passwort.sh
set -euo pipefail
ORDNER="${1:-/docker/eduksx-ui}"
[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen."; exit 1; }
[ -f "$ORDNER/.env" ] || { echo "$ORDNER/.env fehlt – zuerst einrichten.sh ausführen."; exit 1; }

echo "Neues Passwort für die Anmeldung (Benutzer markus, mindestens 12 Zeichen, wird nicht angezeigt):"
while true; do
    read -rs -p "Passwort: " p1; echo
    read -rs -p "Wiederholen: " p2; echo
    if [ "${#p1}" -ge 12 ] && [ "$p1" = "$p2" ]; then break; fi
    echo "Zu kurz oder nicht gleich – nochmals."
done
# Gleiches Format wie gui-tester/lib/anmeldung.mjs (hashErzeugen): scrypt:N:r:p:salz:hash, Passwort über stdin
hash="$(printf '%s' "$p1" | docker run --rm -i node:22-alpine node -e '
let r = "";
process.stdin.on("data", (d) => (r += d)).on("end", () => {
    const c = require("crypto");
    const s = c.randomBytes(16);
    const h = c.scryptSync(r.normalize("NFC"), s, 32, { N: 16384, r: 8, p: 1 });
    console.log(["scrypt", 16384, 8, 1, s.toString("base64"), h.toString("base64")].join(":"));
});')"
unset p1 p2
case "$hash" in scrypt:16384:8:1:*) ;; *) echo "Hash konnte nicht erzeugt werden."; exit 1 ;; esac

sed -i '/^DEV_PASSWORT_HASH=/d;/^DEV_ANMELDUNG=/d' "$ORDNER/.env"
grep -q '^DEV_BENUTZER=' "$ORDNER/.env" || echo "DEV_BENUTZER=markus" >> "$ORDNER/.env"
echo "DEV_PASSWORT_HASH=$hash" >> "$ORDNER/.env"
chmod 600 "$ORDNER/.env"
echo "Gespeichert in $ORDNER/.env (DEV_PASSWORT_HASH; die alte Zeile DEV_ANMELDUNG für Basic Auth ist entfernt)."
# Ein in der App geänderter Hash (#219) gilt vor .env: entfernen, damit das Passwort von hier gilt.
if (cd "$ORDNER" && docker compose run --rm --no-deps --entrypoint rm eduksx-ui -f /data/passwort-hash) >/dev/null 2>&1; then
    echo "In der App gesetztes Passwort entfernt (falls vorhanden)."
fi
if docker compose --project-directory "$ORDNER" ps --status running -q 2>/dev/null | grep -q .; then
    if grep -q 'DEV_PASSWORT_HASH' "$ORDNER/compose.yaml"; then
        (cd "$ORDNER" && docker compose up -d) && echo "App neu gestartet – das neue Passwort gilt."
    else
        echo "Läuft noch die Version mit Basic Auth: Das Passwort gilt ab dem nächsten Ausrollen (Merge auf main)."
    fi
fi
