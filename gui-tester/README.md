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

## Starten (lokal im Docker, #269)

Braucht nur Git und Docker Desktop (Linux-Container), kein Node.js:

```powershell
.\docker-lokal.ps1                     # Stand von main holen, Abbild bauen, Container «eduksx-ui» neu erzeugen
.\docker-lokal.ps1 -Branch mein-zweig  # Stand eines anderen Branches, z. B. eines Pull Requests
.\docker-lokal.ps1 -LokaleModule       # GUI-Tester prüft auch Module auf diesem Rechner
.\docker-lokal.ps1 -Port 4181          # wenn 4180 belegt ist, z. B. durch start.ps1
```

Derselbe Aufruf aktualisiert: Er holt den neuesten Stand und ersetzt den Container. Schlägt der Bau fehl, läuft der
bisherige Container weiter. Der Checkout liegt in `%LOCALAPPDATA%\eduksx-ui-docker`; der Arbeitsordner bleibt
unberührt, nicht gepushte Änderungen sind nicht dabei (dafür `.\start.ps1`). Das Skript läuft auch ohne Repo-Ordner.

**Alles in einem Schritt:** `.\aktualisieren.ps1` bringt zusätzlich den Arbeitsordner auf den neuesten Stand von `main`
(fehlt er, wird er ausgecheckt) und ruft danach `docker-lokal.ps1 -LokaleModule` auf. Bei nicht eingecheckten Änderungen
oder eigenen Commits auf `main` bricht es ab, ohne etwas zu ändern. `-OhneLokaleModule` lässt den Container für sich.

**Freigaben nur zum Ansehen (#406):** Freigaben, Wünsche und Bemerkungen kommen bei jeder Aktualisierung aus
`site/src/stand.json` des geholten Stands, ohne eigene Datenbank (`GUI_PROTOTYP_NUR_LESEN=ja`). Freigegeben wird auf dem
DEV-Server; lokal erscheint es, sobald der Pull Request mit dem Stand gemergt und der Container aktualisiert ist. Eine
ältere Datei `prototypen.sqlite` im Volume wird nicht mehr gelesen und nicht gelöscht.

Berichte des GUI-Testers liegen im Volume `eduksx-ui-daten` und bleiben bei der Aktualisierung erhalten; sie sind getrennt
von den Daten von `start.ps1`. Der Container startet mit Docker Desktop wieder, bis `docker stop eduksx-ui`.
Ganz entfernen: `docker rm -f eduksx-ui`, mit Daten zusätzlich `docker volume rm eduksx-ui-daten`.

**Einheitlicher Einstieg (#367):** Bauen und starten übernimmt `docker/lokal.sh` mit `docker/compose.lokal.yaml`, nach dem Vertrag
«Lokal in Docker» des GitHub-Blueprints (`docs/GITHUB-ABLAUF.md` §6, ab 0.17.0). Damit rollt auch ein Werkzeug neue Stände
von selbst aus. Direkt aufrufen (Windows: Git Bash):

| Aufruf | Was |
|---|---|
| `bash docker/lokal.sh --ohne-pull` | ausgecheckten Stand bauen, danach den Container ersetzen; letzte Zeile `Bereit: <Adresse> (Stand <Commit>)` |
| `bash docker/lokal.sh --nur-bauen` | nur das Abbild bauen, der laufende Container bleibt |

Keine Rückfrage, keine Tests, Rückgabewert 0 nur bei Erfolg. Port und «lokale Module» bleiben, wie sie beim bisherigen
Container waren; ändern mit `EDUKSX_UI_PORT=4181` bzw. `EDUKSX_UI_LOKALE_MODULE=ja` vor dem Aufruf. Ein Container von vor #367
wird beim ersten Aufruf abgelöst, die Daten im Volume bleiben.

Lokale Module (#271): `localhost` ist im Container der Container selbst. Erst mit `-LokaleModule` führen `localhost`,
`*.localhost` und `*.test` zum eigenen Rechner, für den GUI-Tester und für den Testhost von EduKSX-Core
(`http://127.0.0.1:8000`). Die Adresse bleibt die gewohnte, z. B. `http://localhost:8080`. Die Einstellung gilt bis zum
nächsten Aufruf von `docker-lokal.ps1` ohne `-LokaleModule`, wirkt nur in der Umgebung `local`, und fremde Adressen bleiben gesperrt. Branches von vor #269 sind im Container nicht erreichbar.

## GUI-Prototypen (#132)

Der Server speichert Versionen, Status, Wünsche und abgehakte Übernahmen (#420) der Bausteine in SQLite (`node:sqlite`, daher
**Node 22.13 oder neuer**). Datei: `GUI_PROTOTYP_DB` (Vorgabe `gui-tester/daten/prototypen.sqlite`, nicht im Repo;
im Docker-Abbild `/data/prototypen.sqlite`). Ein leerer Speicher übernimmt `site/src/stand.json`. Mit
`GUI_PROTOTYP_NUR_LESEN=ja` (lokaler Docker, `start.ps1`, `start.sh`, #406) gibt es keine Datenbank, nur den Stand aus
dieser Datei. Zum Entwickeln der Freigabe-Funktion: `.\start.ps1 -MitDatenbank` bzw. `start.sh --mit-datenbank`; eine
bestehende lokale Datenbank bleibt liegen. Person im Verlauf:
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

Die App läuft als Docker-Abbild auf dem **Hostinger-VPS der DEV-Umgebungen** (`76.13.156.138`, neben Intranet,
Glossary-dev und Registry-dev) hinter dem vorhandenen Traefik, mit Anmeldung. Gleiches Muster wie Glossary und Registry:
GitHub baut das Abbild, Komodo prüft alle 10 Minuten auf einen neuen Stand und holt ihn selbst, mit Prüfung und
Rücksprung (#254). Aus diesem Repository gibt es keinen Zugang zum Server. Nie auf PROD oder TEST: Der Server startet nur
mit `GUI_TESTER_ENV=dev` und einem Host mit «dev» im Namen.

| Umgebung | Server | Adresse | Wann | Daten |
|---|---|---|---|---|
| dev | Hostinger-VPS (Traefik) | `ui-dev.markussx.ch` | jeder Merge auf `main`, spätestens 10 Minuten nach dem Bau (Komodo) | GUI-Prototypen (SQLite), nur erfundene Beispiele |

- **Abbild:** `ghcr.io/markuskeller8200/eduksx-ui-dev:latest` und `:<commit>`; bei PRs nur Probelauf. Dev zeigt immer
  `main`; einen Branch schaut man lokal im Docker an (`docker-lokal.ps1`).
- **Herkunftsnachweis:** Jedes veröffentlichte Abbild trägt eine Attestation. Prüfen:
  `gh attestation verify oci://ghcr.io/markuskeller8200/eduksx-ui-dev:latest --repo MarkusKeller8200/EduKSX-UI`
- **Dateien:** `deploy/server/` – `compose.yaml` (Traefik-Labels, Volume `/data`), `.env.beispiel`, `passwort.sh`,
  `einrichten.sh`, `sichern.sh` (tägliche Sicherung), `deploy-dev.ps1` (Notausgang von Hand). Änderungen an diesen
  Dateien kommen nicht mit dem Abbild auf den Server; sie sind dort bzw. im Stack der Betriebsplattform nachzuführen.
- **Daten:** Volume `daten` → `/data/prototypen.sqlite` (GUI-Prototypen), `/data/berichte`, `/data/sicherungen`.
- **Traefik** läuft dort mit `network_mode: host` (aus dem Intranet-Setup); er findet den Container über die Labels,
  ein gemeinsames Netz braucht es nicht. Einstiegspunkt `websecure`, Zertifikat `letsencrypt`.

### Anmeldung (Login-Seite statt Basic Auth)

Die App meldet selbst an: Ohne Sitzung leitet jede Seite auf `/anmelden` (Baustein `LoginForm`, KONZEPT-BAUSTEINE
§2.47), nach der Anmeldung geht es zur gewünschten Seite zurück. Der Server (`lib/anmeldung.mjs`) prüft Benutzer
(`DEV_BENUTZER`, Vorgabe `markus`) und Passwort gegen den scrypt-Hash `DEV_PASSWORT_HASH` und setzt ein signiertes
Cookie (HttpOnly, Secure, SameSite=Lax, `DEV_SITZUNG_TAGE`, Vorgabe 7). Nach 5 Fehlversuchen je Adresse (30 insgesamt)
in 15 Minuten ist 15 Minuten Pause. Ohne Anmeldung erreichbar sind nur `/anmelden`, `/assets/`, `/fonts/`,
`/favicon.png` und `/api/info` (nur Umgebung und Version, für die Prüfung beim Ausrollen); die eigene Prüfung des
GUI-Testers läuft von innen über `127.0.0.1`. Ohne `DEV_PASSWORT_HASH` startet die App auf DEV nicht.

**Passwort ändern in der App** (#219): Angemeldet in der Kopfzeile «Passwort ändern» wählen, aktuelles Passwort und
zweimal das neue (mindestens 12 Zeichen). Der Server prüft das aktuelle Passwort (gleiche Sperre wie bei der
Anmeldung), speichert den neuen scrypt-Hash in `DEV_PASSWORT_DATEI` (auf DEV `/data/passwort-hash`, nur für den
Besitzer lesbar) und meldet alle anderen Sitzungen ab; die eigene bleibt angemeldet. Dieser Hash gilt vor
`DEV_PASSWORT_HASH` aus `.env` und übersteht jedes Ausrollen.

**Passwort setzen oder vergessen** (ein neues Passwort meldet alle Sitzungen ab), als root auf dem Server. Das Skript
löscht auch einen in der App gesetzten Hash, danach gilt wieder `.env`:

```bash
curl -fsSL https://raw.githubusercontent.com/MarkusKeller8200/EduKSX-UI/main/gui-tester/deploy/server/passwort.sh -o /tmp/passwort.sh
less /tmp/passwort.sh && bash /tmp/passwort.sh
```

Lokal ist die Anmeldung aus; zum Ausprobieren `DEV_PASSWORT_HASH` setzen (Hash: `node lib/anmeldung.mjs hash`, Passwort
über die Eingabe).

### Einmalig auf dem Server (hPanel → VPS → Browser-Terminal, als root)

Der Benutzer `deploy` besteht bereits (Glossary, Registry). Am einfachsten alles mit `einrichten.sh` (fragt nur das
Passwort für die Anmeldung):

```bash
curl -fsSL https://raw.githubusercontent.com/MarkusKeller8200/EduKSX-UI/main/gui-tester/deploy/server/einrichten.sh -o /tmp/einrichten.sh
less /tmp/einrichten.sh && bash /tmp/einrichten.sh
```

Von Hand, Schritt für Schritt:

```bash
# 1. Ordner und Umgebung (Passwort für die Anmeldung frei wählen)
install -d -m 750 -o deploy -g deploy /docker/eduksx-ui
cd /docker/eduksx-ui
curl -fsSL https://raw.githubusercontent.com/MarkusKeller8200/EduKSX-UI/main/gui-tester/deploy/server/.env.beispiel -o .env
nano .env                                          # DEV_HOST eintragen
chown deploy:deploy .env && chmod 600 .env
curl -fsSL https://raw.githubusercontent.com/MarkusKeller8200/EduKSX-UI/main/gui-tester/deploy/server/passwort.sh -o /tmp/passwort.sh
bash /tmp/passwort.sh                              # Passwort für die Anmeldung → DEV_PASSWORT_HASH in .env

# 2. Sicherung (nach dem ersten Ausrollen)
( crontab -l 2>/dev/null; echo '30 2 * * * /docker/eduksx-ui/sichern.sh >> /docker/eduksx-ui/sichern.log 2>&1' ) | crontab -
```

### DNS (markussx.ch)

`A ui-dev → 76.13.156.138` (gleiche IP wie glossary-dev), **nur DNS** (graue Wolke), damit Traefik das Zertifikat bezieht.

### GitHub (EduKSX-UI)

Zum Ausrollen braucht es in GitHub keine Variablen und keine Secrets.

Optional für den Abgleich der Freigaben (#133): fein eingeschränktes Token nur für EduKSX-UI (Contents und Pull
requests lesen/schreiben) **auf dem Server** in `.env` als `GUI_PROTOTYP_GITHUB_TOKEN` – nie in GitHub oder im Chat.
Wirksam wird es erst, wenn der Container neu angelegt wird (in Komodo den Stack `eduksx-dev-eduksx-ui` ausrollen; ein
blosser Neustart liest `.env` nicht neu).

### Erstes Ausrollen

1. Actions → **DEV-Abbild** → Run workflow (`main`). Baut, prüft und veröffentlicht.
2. Nach dem ersten Lauf ist das Paket privat: GitHub → Profil → Packages → `eduksx-ui-dev` → Package settings →
   Change visibility → **Public** (der Server holt ohne Anmeldung; im Abbild stehen keine Geheimnisse). Danach holt
   Komodo das Abbild spätestens nach 10 Minuten.
3. Prüfen: `https://ui-dev.markussx.ch/` zeigt die Anmeldeseite, nach der Anmeldung das Hauptmenü.

Danach kommt jeder Merge auf `main` von selbst auf dev; bei einem Fehler startet wieder das vorherige Abbild. Die Daten
bleiben im Volume erhalten. Notausgang von Hand: `.\gui-tester\deploy\server\deploy-dev.ps1 -Server root@76.13.156.138`.

## Sicherheit

- Lokal nur `127.0.0.1`; auf DEV nur hinter Anmeldung.
- Zieladressen per Liste; Weiterleitungen zu anderen Hosts werden abgebrochen (kein Sprungbrett ins Netz).
- `bypassCSP` nur in den Prüf-Browsern, damit axe-core geladen werden kann – die geprüfte Seite wird nicht verändert.
- Texte der geprüften Seite werden in Oberfläche und Bericht nur als Text eingesetzt.
- Die Prüfung nutzt die Seite wie eine Person ohne Anmeldung; Zugangsdaten werden nie eingegeben.

## Abhängigkeiten

Eigenes `package.json` (nicht Teil von `@eduksx/ui`): Playwright (Apache-2.0) und axe-core (MPL-2.0). SQLite kommt
mit Node (`node:sqlite`). Eingetragen in `docs/third-party.json`.
