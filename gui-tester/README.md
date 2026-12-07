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

## DEV-Server (#135, Entscheid Markus 07.12.2026)

Die App läuft als Docker-Abbild auf dem **eigenen DEV-Server** hinter Traefik mit Anmeldung (Cloudflare-Weg
entfallen). Nie auf PROD oder TEST: Der Server startet nur mit `GUI_TESTER_ENV=dev` und einem Host mit «dev» im Namen.

- **Abbild:** Workflow «DEV-Abbild» baut `gui-tester/Dockerfile` bei jedem Merge auf `main` und stellt es als
  `ghcr.io/markuskeller8200/eduksx-ui-dev:latest` (und `:<commit>`) bereit; bei PRs nur Probelauf.
- **Dateien:** `deploy/server/` – `docker-compose.yml` (Traefik-Labels, Anmeldung, Volume `/data`), `.env.beispiel`,
  `deploy-dev.ps1` (Ausrollen von Windows), `sichern.sh` (tägliche Sicherung der SQLite-Datei).
- **Daten:** Volume `daten` → `/data/prototypen.sqlite` (GUI-Prototypen), `/data/berichte`, `/data/sicherungen`.

Einmal auf dem Server (Ordner z. B. `/docker/eduksx-ui-dev`):

1. DNS `ui-dev…` auf den Server, Traefik läuft (Netzwerk, Einstiegspunkt und Zertifikat wie in `.env.beispiel`).
2. `docker login ghcr.io` mit einem Token mit `read:packages` (das Paket ist privat).
3. `.env` aus `.env.beispiel` anlegen: `DEV_HOST`, `DEV_ANMELDUNG` (`htpasswd -nbB markus '<passwort>'`, jedes `$`
   verdoppeln), optional `GUI_PROTOTYP_GITHUB_TOKEN` für den Abgleich (#133).
4. Sicherung per cron: `30 2 * * * /docker/eduksx-ui-dev/sichern.sh >> /docker/eduksx-ui-dev/sichern.log 2>&1`
   (behält 14 Tage im Volume; das Volume gehört in die Server-Sicherung, z. B. restic).

Danach bei jedem neuen Stand von Windows aus:

```powershell
.\gui-tester\deploy\server\deploy-dev.ps1 -Server deploy@<server>
```

Das Skript kopiert Compose-Datei und Sicherung, holt das neueste Abbild, startet neu und zeigt Version, Commit und
Adresse. Die Daten bleiben erhalten.

## Sicherheit

- Lokal nur `127.0.0.1`; auf DEV nur hinter Anmeldung.
- Zieladressen per Liste; Weiterleitungen zu anderen Hosts werden abgebrochen (kein Sprungbrett ins Netz).
- `bypassCSP` nur in den Prüf-Browsern, damit axe-core geladen werden kann – die geprüfte Seite wird nicht verändert.
- Texte der geprüften Seite werden in Oberfläche und Bericht nur als Text eingesetzt.
- Die Prüfung nutzt die Seite wie eine Person ohne Anmeldung; Zugangsdaten werden nie eingegeben.

## Abhängigkeiten

Eigenes `package.json` (nicht Teil von `@eduksx/ui`): Playwright (Apache-2.0) und axe-core (MPL-2.0). SQLite kommt
mit Node (`node:sqlite`). Eingetragen in `docs/third-party.json`.
