# GUI-Tester – EduKSX-UI

Prüft eine Oberfläche gegen **alle Regeln** von EduKSX-UI (Guideline, KONZEPT-TOKENS, KONZEPT-BAUSTEINE,
KONZEPT-MARKE, Entscheide DS7–DS18) – automatisch, wo es geht, sonst als Liste zum Abhaken (#82).

Läuft **lokal** oder auf einem **DEV-System**. **Nie auf PROD oder TEST:** Der Server startet nur mit
`GUI_TESTER_ENV=local` oder `dev`, auf DEV nur mit einem Host, der «dev» im Namen trägt, und prüft keine Adressen mit
prod/test/staging im Namen.

## Starten (lokal)

Windows (PowerShell, ohne WSL), im Repo-Ordner:

```powershell
.\start.ps1                        # alles in einem: baut bei Bedarf, startet Testseite und GUI-Tester
.\start.ps1 -NeuBauen              # Neubau erzwingen
.\start.ps1 -Port 4181
```

Das Skript merkt sich den gebauten Stand (Commit und lokale Änderungen). Nach `git pull` oder einem Branch-Wechsel
baut es Bibliothek und Testseite von selbst neu, nach einer geänderten `package-lock.json` installiert es die
Abhängigkeiten neu. Es öffnet `http://127.0.0.1:4180/`: die **Testseite** mit Hauptmenü (Stand mit Version, Branch und Commit, letzte
Berichte). Der **GUI-Tester** ist dort eine Seite (`#/gui-tester`, Gruppe «Werkzeuge»), gebaut mit den Bausteinen von
`@eduksx/ui` (#97). Prüfziel für die Bausteine bleibt `/testseite/`. `.\gui-tester\start.ps1` geht weiterhin.

Blockiert PowerShell das Skript, einmalig für diese Sitzung erlauben:
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`.

macOS/Linux: `./start.sh` (gleiche Optionen: `--neu-bauen`, `--port`, `--ohne-browser`).

Danach `http://127.0.0.1:4180/` (Hauptmenü) – nur auf dem eigenen Rechner erreichbar.

## GUI-Prototypen (#132)

Der Server speichert Versionen, Status, Wünsche und Überarbeitungen der Bausteine in SQLite (`node:sqlite`, daher
**Node 22.13 oder neuer**). Datei: `GUI_PROTOTYP_DB` (Vorgabe `gui-tester/daten/prototypen.sqlite`, nicht im Repo;
im Docker-Abbild `/data/prototypen.sqlite`). Ein leerer Speicher übernimmt `site/src/stand.json`. Person im Verlauf:
`GUI_PROTOTYP_PERSON` (Vorgabe «Markus Keller»). Schreiben nur per JSON von derselben Herkunft. Regeln:
`docs/KONZEPT-BAUSTEINE.md` §6.

## Test-UI für EduKSX-Core (#129)

Lokal leitet der Server `/core/…` an den Testhost von EduKSX-Core weiter (Vorgabe `http://127.0.0.1:8000`, ändern mit
`EDUKSX_CORE_URL`; nur Adressen auf diesem Rechner, ohne Cookies). Damit zeigt die Seite «Core › E-Mail-Versand»
(`#/core-mail`, Daten «Core-Testhost») die echten Endpunkte. Testhost starten: in EduKSX-Core
`bash tests/dienste/testplattform.sh ui` (Windows `tests\dienste\testplattform.ps1 ui`), Anleitung dort in
`docs/TESTEN.md`. Auf DEV gibt es keine Weiterleitung.

## Was geprüft wird

- **Adresse:** lokal `localhost`, `127.0.0.1`, `*.localhost`, `*.test` und Hosts aus `GUI_TESTER_ZIELE`
  (Komma-Liste). «Testseite eintragen» prüft die mitgelieferte Testseite (`/testseite/`) – so lassen sich die Regeln an
  den Bausteinen selbst prüfen.
- **Pflicht-Ansichten (DS9):** Handy hoch/quer, Tablet hoch/quer, Desktop Darstellungsoptimiert, Breit und Voll,
  jeweils **hell und dunkel**, dazu 320 px für den Reflow. Je Ansicht ein Bildschirmfoto.
- **Automatisch:** axe-core (DS7; die Wortmarke `[data-wortmarke]` ist als Logo von der Kontrastprüfung ausgenommen,
  WCAG 1.4.3), Sprache `de-CH`, Touch-Ziele 24 × 24, Reflow, Schrift Inter und selbst gehostet,
  kleinste Schrift 12 px, Kopfzeile und `<main>`, Umschalter Farbschema / Ansicht / Vollbild (DS8, DS9, DS15),
  Seitenbreite je Ansicht, Speicher nur `eduksx:farbschema` / `eduksx:ansicht` ohne Cookie (DS16, #72), kein
  Aufblitzen in Dunkel, Lesebreite, kein «ß», Schuljahr-Schreibweise (DS18), Knopftexte.
- **Von Hand:** Tastatur, Bedeutung nicht nur über Farbe, Knopf-Reihenfolge, nur Bausteine aus `@eduksx/ui`, Externe
  mit denselben Umschaltern, PDFs hell, Ton und Meldungen, Kleinzahlregel (DS17), Datum/Zahlen, Tokens, Icons,
  Wortmarke.

Der Regelkatalog steht in `lib/regeln.mjs` mit Quelle je Regel. Neue Regel im Konzept → dort ergänzen.

## Ergebnis

Je Prüfung ein Ordner `gui-tester/berichte/<Zeit>_<Host>/` mit `bericht.html`, `bericht.json` und den
Bildschirmfotos (nicht im Repo). Handprüfungen in der Oberfläche abhaken und **«Handprüfung speichern»**.
**«Issue-Entwurf öffnen»** öffnet ein neues GitHub-Issue im gewählten Repo mit den offenen Punkten als Testliste – nichts
wird automatisch angelegt.

## DEV-System (vorbereitet, Entscheid offen)

Beide Wege nutzen dasselbe Abbild (`gui-tester/Dockerfile`, Playwright-Basis mit Chromium):

| Weg | Dateien | Schutz |
| --- | --- | --- |
| **Cloudflare** (Containers) | `deploy/cloudflare/` (`wrangler.jsonc`, `worker.js`) | Cloudflare Access; der Worker prüft das Access-Token zusätzlich (`ACCESS_AUD`) |
| **Eigener Server** (Docker) | `deploy/server/docker-compose.yml` | nur `127.0.0.1:4180`; davor Cloudflare Tunnel mit Access oder Caddy mit Anmeldung |

Gemeinsam: `GUI_TESTER_ENV=dev`, `GUI_TESTER_PUBLIC_HOST=<host mit dev>`, Ziele nur aus `GUI_TESTER_ZIELE`, keine
Umgebung für PROD oder TEST, kein automatisches Ausrollen (kein Workflow). Berichte im Volume `/data/berichte`.

Cloudflare (sobald entschieden):

```bash
cd gui-tester/deploy/cloudflare
npm install
npx wrangler secret put ACCESS_AUD   # AUD-Tag der Access-Anwendung für ui-dev.markussx.ch
npx wrangler deploy
```

Eigener Server:

```bash
GUI_TESTER_PUBLIC_HOST=ui-dev.example.ch GUI_TESTER_ZIELE=glossary-dev.example.ch \
  docker compose -f gui-tester/deploy/server/docker-compose.yml up -d --build
```

## Sicherheit

- Lokal nur `127.0.0.1`; auf DEV nur hinter Anmeldung.
- Zieladressen per Liste; Weiterleitungen zu anderen Hosts werden abgebrochen (kein Sprungbrett ins Netz).
- `bypassCSP` nur in den Prüf-Browsern, damit axe-core geladen werden kann – die geprüfte Seite wird nicht verändert.
- Texte der geprüften Seite werden in Oberfläche und Bericht nur als Text eingesetzt.
- Die Prüfung nutzt die Seite wie eine Person ohne Anmeldung; Zugangsdaten werden nie eingegeben.

## Abhängigkeiten

Eigenes `package.json` (nicht Teil von `@eduksx/ui`): Playwright (Apache-2.0) und axe-core (MPL-2.0); für Cloudflare
zusätzlich `@cloudflare/containers` und Wrangler. Eingetragen in `docs/third-party.json`.
