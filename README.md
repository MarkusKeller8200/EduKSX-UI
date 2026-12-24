# EduKSX-UI

Design-System der EduKSX-Plattform: Design-Tokens (tokens.json, DTCG), Kontrastprüfung und React-Bausteine als npm-Paket @eduksx/ui für alle EduKSX-Module.

Grundlage: [KONZEPT-DESIGN.md](https://github.com/MarkusKeller8200/EduKSX-Architektur/blob/main/docs/KONZEPT-DESIGN.md)
Marke, Namen und Farben aller Module: [docs/KONZEPT-MARKE.md](docs/KONZEPT-MARKE.md) – verbindlich für alle EduKSX-Module.
Wann was eingesetzt wird (Farben, Bausteine, Layout, GUI-Profile, Texte): [docs/GUIDELINE.md](docs/GUIDELINE.md).
in EduKSX-Architektur. Das CI von MarKusSXCH bestimmt das Aussehen, dieses Paket die Bausteine; Barrierefreiheit geht
vor (WCAG 2.1 AA, eCH-0059).

## Inhalt (0.1)

| Teil | Datei / Export |
| --- | --- |
| Design-Tokens «EduKSX» (DTCG) | `tokens/tokens.json` – einzige Quelle für Farben, Schrift (Grössen, Gewichte, Textrollen), Abstände, Radien, Schatten, Breakpoints, Seitenbreiten und Animation (`docs/KONZEPT-TOKENS.md`) |
| CSS-Variablen hell/dunkel | `@eduksx/ui/tokens.css` (`:root`, `.dark`) |
| Tailwind-4-Theme | `@eduksx/ui/theme.css` (`bg-primary`, `text-sm`, `rounded-md`, `shadow-sm`, `max-w-page-optimized`, Variante `desk:`, Textrollen `typo-h1` … `typo-small`) |
| Variablen für Plugins | `@eduksx/ui/eduksx.css` (`--eduksx-*`) |
| Kontrastprüfung | `contrastRatio()`, `checkTheme()`, `KNOWN_TOKENS` – auch für die Aktivierung von Themes |
| Wortmarke | `<BrandWordmark suffix="Glossary" />` nach CI-Komponentenkontrakt |
| Icons | `<EduksxIcon name="glossary" variant="color\|mono\|tile" />`; Dateien (SVG, PNG) unter `@eduksx/ui/icons/…`, siehe `icons/README.md` |
| Bediensymbole (Lucide) | `import { Sun } from '@eduksx/ui/lucide'` – `lucide-react` kommt mit dem Paket, Module importieren nicht direkt (DS35, KONZEPT-MARKE §6.2); Nutzung je Modul erfasst `scripts/verwendung.mjs` |
| Kopfzeile mit Modulwechsel | `<AppHeader product="Glossary" modules={…} currentModule="glossary" />` (Plattform S7) |
| Fusszeile | `<AppFooter version="0.17.1" versionHref="/versionen" privacyHref="/datenschutz" sourceUrl="…" />` mit Pflichtlinks in fester Reihenfolge, Signatur und Handy-Ansicht (`docs/GUIDELINE.md` §4.1, #123) |
| Verlauf | `<HistoryList entries={…} fieldLabels={…} />` für `data_changes` (DB-Standard A7) |
| Grundbausteine (#27) | `Button`, `IconButton`, `Tooltip`, `Field` mit `Input`/`Textarea`/`NativeSelect`, `Checkbox`, `Table…`, `Dialog`, `AlertDialog` (Rückfrage), `Alert` (Hinweisbox) – Varianten wie shadcn/ui, siehe `docs/KONZEPT-BAUSTEINE.md` |

## Verwenden

Das Paket liegt öffentlich auf npm (ab 0.13.0):

```bash
npm install @eduksx/ui
```

Vorabversionen tragen die Marke `beta` (`npm install @eduksx/ui@beta`). Jede Version hängt zusätzlich als
`eduksx-ui-X.Y.Z.tgz` am GitHub-Release; auf npm liegt genau diese Datei.

```css
/* app.css des Moduls (Tailwind 4) */
@import "tailwindcss";
@import "@eduksx/ui/tokens.css";
@import "@eduksx/ui/theme.css";
@source "../../node_modules/@eduksx/ui/dist";
```

- **Dunkelmodus:** nur über die Klasse `.dark` (z. B. auf `<html>`), kein automatisches `prefers-color-scheme`.
  Das Modul setzt die Klasse selbst, etwa über einen Umschalter System/Hell/Dunkel.
- **Plugins (`eduksx.css`):** `--eduksx-*` verweist auf die Variablen aus `tokens.css`; fehlt diese, gelten die
  hellen Standardwerte.
- **Schrift:** Das Paket liefert keine Schriftdatei. Module hosten Inter und für Code/IDs JetBrains Mono selbst (kein
  Abruf bei Google Fonts); `--font-sans` und `--font-mono` sind gesetzt, Rückfall nur `system-ui` bzw. `ui-monospace`.
  Keine plattformabhängigen Schriften (KONZEPT-MARKE 3.4, M6).
- **Weniger Bewegung:** Dauern nur über die Tokens (`transition-colors`, `duration-(--duration-normal)`); bei
  `prefers-reduced-motion` setzt `tokens.css` sie auf 0 ms.

## Testseite

Alle grafischen und UI-Entscheide sind auf der Testseite sichtbar und prüfbar – hell, dunkel und in den
Pflicht-Ansichten Handy, Tablet und Desktop: **https://markuskeller8200.github.io/EduKSX-UI/** (nach Aktivierung von
GitHub Pages). Lokal: `npm run site`. Aufbau und neue Bausteine ergänzen: [docs/TESTSEITE.md](docs/TESTSEITE.md).

## GUI-Tester

Prüft eine laufende Oberfläche (z. B. ein Modul auf `localhost`) oder die Testseite gegen alle Regeln, in allen
Pflicht-Ansichten hell und dunkel: Windows `.\gui-tester\start.ps1` (im Docker: `.\docker-lokal.ps1`, samt Aktualisieren des Ordners: `.\aktualisieren.ps1`), sonst `./gui-tester/start.sh`. Nur lokal bzw.
auf einem DEV-System, nie PROD oder TEST – siehe [`gui-tester/README.md`](gui-tester/README.md).

## Entwickeln

```bash
npm ci
npm run check   # Tokens erzeugen, Typen, Tests, Build, Testseite
npm run site    # Testseite lokal mit Neuladen bei Änderungen
```

Tokens nur in `tokens/tokens.json` ändern; `dist/` und `src/generated/` entstehen beim Build.

### Öffentliche Schnittstelle

Das Paket hat mehrere Einstiege mit unterschiedlicher Zusage (#222, #224):

| Stufe | Einstieg | Zusage |
| --- | --- | --- |
| stabil | `@eduksx/ui` (`src/index.ts`) | Ein Export bleibt. Was wegfällt, trägt zuerst ein Release lang `@deprecated` mit dem Ersatz und wird frühestens im Release danach entfernt. |
| Core | `@eduksx/ui/core` (`src/core.ts`) | Alles, was das Backend von EduKSX-Core kennt (heute `createCoreMailClient`). Der Haupteinstieg bleibt ohne Wissen über ein Backend. |
| experimentell | `@eduksx/ui/experimental` (`src/experimental.ts`) | Darf sich in jedem Release ändern oder entfallen. Hier beginnen neue Bausteine, bis ein Modul sie produktiv nutzt. |

`npm run api:check` (Teil von `npm run check`) vergleicht die stabilen Exporte mit dem letzten Release-Tag und scheitert,
wenn einer fehlt oder von Wert zu Typ wechselt. Die Namen stehen in `api/stabil.json`; nach einem neuen Export
`npm run api:update` ausführen, damit er im Pull Request sichtbar ist.

- **Gewollter Bruch:** Name mit Begründung und Issue in `api/ausnahmen.json`, dazu «Übernahme nötig» im CHANGELOG. Nach dem
  Release wird die Liste geleert.
- **Grössenbudget:** `api/budget.json` nennt je gebauter Datei die Obergrenze in Bytes (gzip). Heute 130 000 für
  `dist/index.js` bei rund 118 000 gemessen. Wer das Budget anhebt, begründet es im Pull Request.
- **Grenzen:** Geprüft werden Namen und Art (Wert oder Typ) der Exporte, nicht die Eigenschaften der Bausteine. Geänderte
  Eigenschaften stehen weiterhin als «Übernahme nötig» im CHANGELOG. CSS-Dateien, Tokens und Icons sind nicht Teil der Prüfung.

## Mitmachen

Fehler, Verbesserungen und Ideen bitte über die Issue-Formulare melden. Wie Meldungen freigegeben und umgesetzt
werden, steht in [CONTRIBUTING.md](CONTRIBUTING.md) und [docs/GITHUB-ABLAUF.md](docs/GITHUB-ABLAUF.md).
Sicherheitslücken bitte nicht öffentlich melden, sondern wie in [SECURITY.md](SECURITY.md) beschrieben.

## Versionen

Änderungen stehen im [CHANGELOG.md](CHANGELOG.md). Releases entstehen nach Freigabe automatisch (`package.json`,
Workflow `release.yml`).
