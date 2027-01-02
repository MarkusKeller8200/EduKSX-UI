# Testseite des Designsystems (#15, Ideen #17, #19, #21)

Stand: 2026-11-22 · Status: **IN ARBEIT**

Einstiegspunkt auf GitHub Pages: **https://markuskeller8200.github.io/EduKSX-UI/** (sobald Pages aktiviert ist).
Lokal: `npm run site` (Entwicklung mit Neuladen), `npm run site:build` und `npm run site:preview` (gebaute Seite).

## 1. Regel (BESCHLOSSEN 22.11.2026, Auftrag Markus)

Alle grafischen und UI-Entscheide müssen **visuell prüfbar** sein. Wer einen Token, eine Markenregel oder einen
Baustein ändert oder neu einführt, macht ihn im selben PR auf der Testseite sichtbar. Ein Entscheid gilt erst als
abnahmebereit, wenn er dort hell und dunkel und in allen Pflicht-Ansichten (§3) angeschaut werden kann.

## 2. Aufbau

| Teil | Datei | Inhalt |
| --- | --- | --- |
| Seiten | `site/src/registry.ts` | eine Zeile je Seite: deutscher Titel, Code-Name (`code`, #372), Gruppe, Status, Konzept, Issues, Komponente |
| Menüstruktur | `site/src/menue.ts` | 11 Hauptmenüs mit Symbol, Erklärung und Untergruppen (#179, #372); jede Seite genau einmal (Test) |
| Icon je Seite | `site/src/seiten-icons.ts` | ein Lucide-Icon je Seite für Seitenleiste und Inhaltsverzeichnis, keines doppelt (#378, Test) |
| Inhaltsverzeichnis | `site/src/sections/uebersicht.tsx` | Startseite der App: Bereiche und Seiten nummeriert in der Reihenfolge des Menüs, Sprungleiste, je Seite Name, Code-Name, Stand und Zweck (#372) |
| Freigaben & Status | `site/src/sections/freigaben.tsx` | eigene Seite `#/freigaben` mit Stand aller Bausteine und Sammelfreigabe (#351, #372), Überarbeitungen je Modul (#420); `DataTable` mit den Nummern des Inhaltsverzeichnisses, gruppiert nach Bereich, Untergruppe oder Status, sortierbar (#375) |
| Menü umschalten | Kopfzeile «Menü» | Seitenleiste (`SidebarLayout` + `SideNav`) in der Variante Schlicht (Vorgabe, #362), Fläche oder Balken, gemerkt je Browser |
| Kopfzeile mit Vorschau, Fusszeile, Rahmen | `site/src/app.tsx` | `AppHeader`/`AppFooter` wie in den Modulen; Gerätevorschau, Menü, Vergleich; Navigation |
| Einstellungen | `site/src/settings.ts` | je Browser in `localStorage`, nur Anzeige, ändert nichts für andere |
| Hilfsbausteine | `site/src/ui.tsx` | `Example`, `Block`, `Table`, `StatusBadge`, `Swatch` |
| Seiten | `site/src/sections/` | Grundlagen, Marke; Bausteine unter `sections/bausteine/` |
| Schriften | `site/public/fonts/` | Inter, JetBrains Mono und Space Grotesk (nur Titel, #287), selbst gehostet (M6), OFL-Lizenztexte daneben |
| Prüfseiten und Werkzeuge | `site/src/sections/` (z. B. `schriftgewichte.tsx`, `gui-tester.tsx`) | Seiten der App wie alle anderen; keine eigenen HTML-Seiten mehr (#97) |
| Lokaler Server | `gui-tester/server.mjs` | liefert die gebaute Testseite unter `/` (mit Hauptmenü und GUI-Tester) und `/testseite/` (Prüfziel), dazu `/api/…` und `/berichte/` |
| Prüfung | `scripts/check-site.mjs`, `tests/testseite.test.tsx` | keine fremden Schriftabrufe; jede Seite zeichnet sich |
| Ausrollen | `.github/workflows/testseite.yml` | PR: bauen; `main`: bauen und auf GitHub Pages ausrollen |

Werkzeug (BESCHLOSSEN 22.11.2026): eigene Vite-Seite mit React statt Storybook – keine neue Pflicht-Abhängigkeit,
zeigt die echten Bausteine im EduKSX-Look und lässt sich zum GUI-Tester nach Intranet-Vorbild ausbauen (#21).
Tailwind 4 und Lucide sind nur Entwicklungsabhängigkeiten der Testseite, nicht des Pakets.

## 3. Kopfzeile, Vorschau und Fusszeile

Seit #163 hat die Testseiten-App dieselbe **Kopfzeile** und **Fusszeile** wie jedes Modul (GUIDELINE §4 und §4.1,
Vorbild EduKSX-Registry): `AppHeader` mit Wortmarke «EduKSX-UI», rechts Suche, Ansicht und Vollbild, Farbschema,
Kontrast, Erscheinungsbild; unten `AppFooter` mit Version, Beta-Stempel, Hilfe, Quellcode (MIT), Fehler melden und
Signatur. Seit #365 steht die **Vorschau** in derselben Zeile direkt neben dem Modulnamen (vorher eigene Leiste).

| Ort | Gruppe | Optionen | Herkunft |
| --- | --- | --- | --- |
| Kopfzeile | Suche | `CommandPaletteButton` (Seiten, Farbschema, Themes, Erscheinungsbild) | DS23 |
| Kopfzeile | Ansicht (Desktop) | `ViewWidthToggle` Darstellungsoptimiert, Breit, Voll, dazu `FullscreenButton` | Idee #19, DS15 |
| Kopfzeile | Farbschema | `ColorSchemeToggle` Hell, Dunkel, Wie System | Idee #17, DS16 |
| Kopfzeile | Kontrast | `ContrastToggle`, `data-kontrast="an"`, gespeichert unter `eduksx:kontrast` | DS19 |
| Kopfzeile | Erscheinungsbild | `AppearanceButton`: Stil (Klassisch, Campus, Bühne, Clay, Glas), Modul-Symbole, Theme (EduKSX - Orange, Blau, Violett, Neutral), Dichte, Animationen, Transparenz | DS11, DS20 |
| Neben dem Modulnamen | Gerätevorschau | `DevicePreview`: Desktop, Handy, Tablet, dazu «Querformat» | Idee #19, #365 |
| Neben dem Modulnamen | Vergleich | Beispiele hell und dunkel nebeneinander (`Columns2`); die Seite bleibt dabei hell | #15 |

Handy und Tablet zeigen dieselbe Seite in einem `iframe` in Gerätegrösse, damit Breakpoints und `desk:` wirklich
greifen (mit Kopf- und Fusszeile in der Handy-Form); passt das Gerät nicht ins Fenster, wird es verkleinert (Angabe in Prozent). Gerätegrössen (EMPFOHLEN):
Handy 390 × 844, Tablet 820 × 1180 CSS-Pixel (`PREVIEW_DEVICE_SIZES`).

**Pflicht-Ansichten** (aus Idee #19, für jede Oberfläche): Handy hoch und quer, Tablet hoch und quer,
Darstellungsoptimiert, Breit, Voll – jeweils hell und dunkel.

## 3a. Gruppe «Core»: Test-UI für EduKSX-Core (#129)

Core hat keine eigene Oberfläche. Seine Bausteine mit Bedienung bekommen hier je eine Seite in der Gruppe «Core»
(`site/src/sections/core/`), gebaut mit den Bausteinen von `@eduksx/ui`. Jede Seite läuft mit **Beispieldaten im
Browser** (auch auf GitHub Pages) oder gegen den **Core-Testhost** der Testplattform (lokal, `/core/` → Testhost,
EduKSX-Core `docs/TESTEN.md`). Erste Seite: «E-Mail-Versand» (`MailConnections`).

| Seite | Inhalt | Status |
| --- | --- | --- |
| «E-Mail-Versand» (`core-mail`) | Beispieldaten oder Core-Testhost | Erledigt |
| «E-Mail-Versand»: Mit Microsoft anmelden (#522) | Beispieldaten, Seite von Microsoft nachgestellt | Erledigt |
| «E-Mail-Versand»: Anleitungen für Microsoft 365 und Infomaniak (#518) | feste Texte im Baustein, allgemein für alle Schulen | Erledigt |
| «Systemzustand» (`core-system`, #479) | nur Beispieldaten | Erledigt |
| «Rechte und Rollen» (`core-rechte`, #484) | nur Beispieldaten; Zuordnung, Matrix und Rechteübersicht am selben Stand | Erledigt |
| «Ablauf der Anmeldung» (`core-anmeldung`, #484) | nur Beispieldaten; mit Absicht ohne Eingabefelder | Erledigt |
| «Konten» (`core-konten`, #484) | nur Beispieldaten; Adressen nur zur Auswahl | Erledigt |
| «Einstellungen und ihre Herkunft» (`core-einstellungen`, #484) | nur Beispieldaten; kein Wert aus der Umgebung, Geheimnis nur «gesetzt» | Erledigt |
| «Historie und Sicherheitsprotokoll» (`core-protokoll`, #484) | nur Beispieldaten; Personendaten nur als «geändert» | Erledigt |

Regeln für neue Core-Seiten: Der Stand bleibt nur im Arbeitsspeicher und ist nach dem Neuladen weg. Seiten zu Rechten nennen Funktionen und
Rollen, nie Personen. Zuoberst steht mit `Verbindlichkeit`, ob der Baustein für Module Pflicht ist, gleich wie in der
[Übersicht des Core](https://markuskeller8200.github.io/EduKSX-Core/bausteine.html).

## 3b. Gruppe «Seitenmuster» (#146–#149, DS28)

Ganze Seiten aus den Bausteinen als **Vorlage** für die Module (KONZEPT-OBERFLAECHE §3.8–§3.15): Liste, Detail, Liste
mit Detail, Formular, Assistent, Einstellungen, Suchtreffer, Import/Export. Dateien unter `site/src/sections/muster/`,
Gerüst `MusterSeite` (Beispiel in `<Example>`, Aufbau, Verwendung, Zum Prüfen). Nur erfundene Daten (Geräte, Klassen).

## 3c. Gruppen «Planner» und «KI» (#150–#156, DS29)

Bausteine für EduKSX-Planner und alle Module mit KI (KONZEPT-BAUSTEINE 2.53–2.59), je eine Seite mit dem Gerüst
`BausteinSeite`: Kalenderansichten, Termine bearbeiten, Zeitstrahl und Ressourcen, Stundenplan; KI-Unterhaltung,
KI-Nachvollziehbarkeit, KI: Datenschutz und Freigabe. Dateien unter `site/src/sections/planner/` und
`site/src/sections/ki/`. Beispieldaten erfunden, «heute» fest auf Dienstag, 16.03.2027, 10:20 (gleiche Bilder im
Bildvergleich); keine echte KI, Antworten sind fest hinterlegt.

## 3d. Gruppe «Verwaltung» und weitere Fachbausteine (#183–#187, DS32)

Fachbausteine aus EduKSX-Prototyp (KONZEPT-BAUSTEINE 2.60–2.67) im Menü Fachbausteine › Verwaltung (Rechtsverweis und
Gesetz, Prüfergebnis, Freigabeweg, Aufgaben und Mitteilungen, Soll/Ist/Saldo, Funktionendiagramm) und › Ablage (Ablage,
Abgleich und App installieren); dazu Markdown und Kurzbezeichnung (Daten anzeigen), Löschen (Eingabe › Knöpfe) und das
Seitenmuster Entwickler. Datei `site/src/sections/fach/fach.tsx`. Gesetzestexte gekürzt und sinngemäss, nur zur
Anschauung; alle Personen erfunden.

## 4. Neuen Baustein ergänzen (z. B. aus #27)

1. Seite `site/src/sections/bausteine/<name>.tsx` mit dem Gerüst `BausteinSeite` (Beispiele, Verwendung, Zum Prüfen).
   Beispiele immer in `<Example>`, damit Farbschema und Vergleich greifen; nur erfundene Beispieldaten.
2. Eintrag in `ENTRIES` (`site/src/registry.ts`), Titel auf Deutsch, der Name im Code als `code` (z. B. «Farbschema», `ColorSchemeToggle`), Gruppe `Bausteine`, Status (`entwicklung` → `beta` →
   `freigegeben`; bei Bausteinen zeigt das Schild den Stand aus «Status & Verlauf», #302), Konzept und Issues; dazu ein Icon in `site/src/seiten-icons.ts` und die id an der passenden Stelle in `site/src/menue.ts` (Hauptmenü bzw.
   Untergruppe), sonst schlägt der Test der Menüstruktur fehl.
3. Kennung im HTML: `data-edx="<id>"` am äussersten Element und an jedem Teil mit `data-slot`, dazu die Zuordnung in
   `scripts/verwendung.mjs` und der Name in `src/inspector-titel.ts` (#280; Test `tests/entwicklermodus.test.tsx`).
4. `npm run check` – der Test zeichnet jede Seite und prüft die Überschrift.

Neue Grundlagen (Tokens), Prüfseiten und Werkzeuge genauso, immer als Seite der App mit den Bausteinen von
`@eduksx/ui` (keine eigenen HTML-Seiten, #97). Neue Hauptbereiche brauchen in `MENUE` ein
Symbol und einen Satz zum Zweck; das Inhaltsverzeichnis entsteht daraus von selbst. Die Nummern zeigen nur die
Reihenfolge und verschieben sich mit neuen Seiten; zum Verweisen dient die Kennung (§4a).

## 4a. Kennung und «Für KI kopieren» (#191, DS33)

Seitenkopf und jedes `<Example label="…">` zeigen die Kennung (`EDX-UI:<seite>` bzw. `EDX-UI:<seite>/<beispiel>`)
und «Für KI kopieren». Beschriftungen von Beispielen müssen je Seite eindeutig sein; der Test
`tests/ki-kennung.test.tsx` prüft das für alle Seiten. Der Text der Anweisung entsteht in `site/src/ki.ts` aus dem
Eintrag in `registry.ts` und dem Code unter «Verwendung» (`BausteinSeite`, `MusterSeite`). Regel: KONZEPT-BAUSTEINE §6.9.

## 5. Entscheide

| Nr. | Frage | Entscheid | Status |
| --- | --- | --- | --- |
| TS1 | Werkzeug der Testseite | eigene Vite-Seite (React), kein Storybook | BESCHLOSSEN 22.11.2026 |
| TS2 | Gerätegrössen der Pflicht-Ansichten | Handy 390 × 844, Tablet 820 × 1180 | EMPFOHLEN |
| TS3 | GitHub Pages aktivieren (Source «GitHub Actions») | aktiviert durch Markus | BESCHLOSSEN 22.11.2026 |

## 5a. Automatische Prüfung mit axe-core (DS7, #14)

`tests/barrierefreiheit.test.tsx` zeichnet jede Seite der Testseite in jsdom und prüft sie mit axe-core
(`tests/a11y.ts`). Verstösse «serious» und «critical» lassen `npm run check` und damit die CI scheitern,
«moderate» und «minor» erscheinen nur als Warnung im Protokoll. Nicht geprüft werden dort Kontrast (jsdom rechnet
keine Farben, dafür gibt es die Kontrastprüfung) und eingebettete Iframes (Prüfseiten, im Browser prüfen). Neue
Bausteine sind automatisch dabei, sobald ihre Seite in `site/src/registry.ts` steht.

## 5b. GUI-Tester (DS13, #44)

Jede Baustein-Seite hat die Reiter **Beispiele** (mit Verwendung und Prüfliste), **Status & Verlauf**,
**Überarbeitung** und **Wünsche** (Gerüst `BausteinSeite`, `site/src/sections/bausteine/vorlage.tsx`). Die Seite
«Freigaben & Status» zeigt den Stand aller Bausteine.

- **Pflege im Code:** `site/src/versionen.ts` je Baustein: Stände (keine Versionsnummer je Baustein, DS36; «Geändert in» aus dem CHANGELOG), Status Entwicklung →
  Prüfung → Freigegeben (ältere «abgelöst»), Verlauf mit Datum, Person, Bemerkung, Issues; nach einer Freigabe die
  Liste «zu überarbeiten» (Modul, Seite, erledigt). Höchstens eine offene Version; bis zu ihrer Freigabe bleibt die
  zuletzt freigegebene verbindlich. Änderungen kommen per Pull Request – das ist der Nachweis, wer wann was freigab.
- **Wünsche** sind GitHub-Issues mit der Ideen-Vorlage (Label `idee`, Titel «Idee: Wunsch <Baustein> – …»); der Reiter
  verlinkt Erfassen und Liste. Sie werden beim Anlegen der nächsten Version übernommen («in v1.1.0»).
- Freigeben darf Projektverantwortliche:r; Status `freigegeben` im Inhaltsverzeichnis erst nach der Freigabe einer
  Version.

## 5c. GUI-Tester lokal und DEV (#82)

Eigenes Werkzeug im Ordner `gui-tester/` (README dort): prüft eine Modul-Adresse oder die Testseite gegen **alle
Regeln** – automatisch in allen Pflicht-Ansichten hell und dunkel (axe-core, Schrift, Touch-Ziele, Reflow, Umschalter,
Seitenbreite, Speicher, Aufblitzen, Texte), dazu eine Liste zum Abhaken von Hand; Bericht HTML/JSON mit
Bildschirmfotos und Issue-Entwurf. Start lokal mit `gui-tester\start.ps1` (Windows) bzw. `gui-tester/start.sh`.
DEV: Hostinger-VPS der DEV-Umgebungen per Docker hinter Traefik mit Anmeldung, `ui-dev.markussx.ch` (#135, `gui-tester/deploy/server/`); startet nie mit PROD oder TEST.

## 5d. Bildvergleichstests (BESCHLOSSEN 07.12.2026, DS27, #144)

Jede Seite der Bausteine, der Fachbausteine (Core, Planner, KI, Verwaltung) und der Seitenmuster (#349) wird bei jedem PR
mit Referenzbildern verglichen (Playwright `toHaveScreenshot`): hell, dunkel und Kontrast, Desktop und Handy. Weicht ein Bild ab, scheitert die CI; die Differenzbilder liegen als Artefakt am Lauf.
Referenzbilder liegen im Repo und werden **nur bewusst** aktualisiert (eigener Befehl, Änderung im PR sichtbar und vom
Verantwortlichen abgenommen).

**Umsetzung (#144).** `gui-tester/bildvergleich.mjs` baut auf dem Playwright des GUI-Testers auf (keine neue
Abhängigkeit, B1; PNG lesen und schreiben mit `node:zlib`) und nimmt von jeder
dieser Seiten (Gruppen in `gui-tester/lib/vergleich-seiten.mjs`) den Bereich «Beispiele» auf (`data-slot="baustein-beispiele"` in der Vorlage) – in vier Varianten:

| Variante | Fenster | Einstellung |
| --- | --- | --- |
| `desktop-hell` | 1280 × 800 | `eduksx:farbschema` = light |
| `desktop-dunkel` | 1280 × 800 | dark |
| `desktop-kontrast` | 1280 × 800 | light, `eduksx:kontrast` = an |
| `handy-hell` | 390 × 844 | light |

Ruhig gestellt: Animationen aus, feste Uhrzeit (07.12.2026 10:00, Europe/Zurich), Schrift geladen. Ein Pixel gilt als
anders, wenn ein Farbkanal um mehr als 40 abweicht; erlaubt sind 0,01 % abweichende Pixel je Bild, andere Grösse ist
immer eine Abweichung.

**Farbflächen (#289):** Wo ein Pixel in beiden Bildern mit seinen acht Nachbarn übereinstimmt, gibt es keine
Kantenglättung. Dort zählt schon eine Abweichung von mehr als 3, erlaubt sind 16 solche Pixel je Bild. Farbige Schrift
und Striche unter 3 Pixeln haben keine Fläche; für sie gilt weiter die Schwelle 40.

- **Referenzbilder:** `gui-tester/bildvergleich/referenz/<variante>/<seite>.png`, im Repo.
- **CI:** Workflow `bildvergleich` bei jedem PR. Abweichung → Lauf rot, Artefakt «bildvergleich» mit
  `<seite>-ist.png`, `-referenz.png` und `-diff.png` (rot = anders) je Variante. Die Liste im Lauf nennt je Bild auch die
  Zahl der Pixel mit anderer Flächenfarbe.
- **Bewusst aktualisieren:** am PR das Label `bildvergleich-aktualisieren` setzen oder auf dem PR-Branch «Run workflow»
  mit «aktualisieren» (nie auf `main`); der Lauf schreibt die neuen Bilder als Commit auf den Branch (Änderung im PR
  sichtbar) und entfernt das Label wieder. Aus PowerShell:
  `.\gui-tester\bildvergleich.ps1 -Aktualisieren` (mit GitHub CLI, sonst öffnet sich die Workflow-Seite).
- **Lokal ansehen:** `.\gui-tester\bildvergleich.ps1 -Lokal [-Seite tabellen]` bzw. `npm run bildvergleich` im
  Ordner `gui-tester`. Referenz ist Linux in der CI; unter Windows weichen Schriften leicht ab, lokal also nur ansehen.
- **Neue Baustein-Seite:** Ohne Referenzbild scheitert der Lauf («Referenzbild fehlte») – einmal «aktualisieren».

## 5e. Neue Version (#162, DS30)

Der Build legt `version.json` (`version`, `stage`, `build`) neben `index.html` (Plugin in `site/vite.config.ts`). Die
App fragt sie mit `NewVersionNotice` ab und zeigt nach einem neuen Ausrollen (GitHub Pages, DEV) das Banner «Neue
Version verfügbar» mit «Neu laden». Im Entwicklungsserver (`npm run site`) ist die Abfrage aus. Prüfen: Seite «Neue
Version» › «Ausgerollte Version jetzt prüfen» zeigt, was gerade ausgerollt ist.

## 6. Später

- Ausbau zum GUI-Tester (#21): je Baustein Reiter Beispiele, Versionen & Status, Überarbeitung, Wünsche (#44).
- Sprachwahl und Prüfseite der Übersetzungen (UEBERNAHME-INTRANET-GUI §4).
