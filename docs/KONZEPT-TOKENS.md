# Konzept: Typografie- und Basis-Tokens (#25, #26)

Stand: 2026-11-22 (0.1.0 – Grundgerüst) · Status: **IN ARBEIT**

Gilt für alle EduKSX-Module (Verbindlichkeit siehe `AGENTS.md` und `KONZEPT-MARKE.md` §1). Werte stehen nur in
`tokens/tokens.json` (DTCG); der Build erzeugt daraus `tokens.css` (Variablen hell/dunkel), `theme.css`
(Tailwind 4) und `eduksx.css` (`--eduksx-*` für Plugins). Farben, Marke und Schriftfamilien: `KONZEPT-MARKE.md`.

## 1. Ziel

Bisher gab es ausser Farben nur einen Radius und die Schriftfamilien. Damit alle Module gleich aussehen, braucht es
gemeinsame Skalen für Schrift, Abstände, Radien, Schatten, Breakpoints und Animation (Auftrag Markus 22.11.2026).

**Quelle der Werte (BESCHLOSSEN 22.11.2026):** Intranet und Glossary nutzen heute die Tailwind-Standardskalen
(Auszählung 22.11.2026: `text-sm` über 700-mal, `gap-2`, `rounded-md`, `shadow-xs`). Die Tokens übernehmen diese
Werte, damit bestehende Seiten unverändert bleiben und der Umstieg auf `@eduksx/ui` nichts verschiebt.

**Nichtziele:** Schriftdateien (Module hosten Inter und JetBrains Mono selbst, M6); eine dichtere Variante für die
Administration (gehört zu den GUI-Profilen, Idee #23); der Umschalter der Ansichten (Idee #19; Regel siehe 4.3).

## 2. Schrift (#25)

### 2.1 Grössen (BESCHLOSSEN 22.11.2026, T1)

| Token | Wert | Zeilenhöhe | Verwendung |
| --- | --- | --- | --- |
| `font.size.2xs` | 0,6875 rem (11 px), bei Dichte «komfortabel» 12 px | 1,45 | **nur dichte Raster** (Kalender, Stundenplan, Planner, Stempel, Tastenkürzel) – Ausnahme DS34 |
| `font.size.xs` | 0,75 rem (12 px) | 1,33 | Zusatzinfo, Zeitstempel, Badges – **kleinste erlaubte Grösse** |
| `font.size.sm` | 0,875 rem (14 px) | 1,43 | **Bedienelemente, Tabellen, Formulare, Menüs** |
| `font.size.base` | 1 rem (16 px) | 1,5 | **Fliesstext** |
| `font.size.lg` | 1,125 rem (18 px) | 1,56 | Einleitung, H3 |
| `font.size.xl` | 1,25 rem (20 px) | 1,4 | H2 |
| `font.size.2xl` | 1,5 rem (24 px) | 1,33 | H1 auf dem Handy |
| `font.size.3xl` | 1,875 rem (30 px) | 1,2 | H1 |

Tailwind: `text-2xs`, `text-xs` … `text-3xl` (gleiche Namen wie bisher).

### 2.2 Textrollen (BESCHLOSSEN 22.11.2026, T2)

| Rolle | Grösse | Gewicht | Zeilenhöhe | Klasse |
| --- | --- | --- | --- | --- |
| H1 Seitentitel | 24 px, ab `md` 30 px | 600 | 1,25, Laufweite −0,025 em | `typo-h1` |
| H2 Abschnitt | 20 px | 600 | 1,25, Laufweite −0,025 em | `typo-h2` |
| H3 | 18 px | 600 | 1,25 | `typo-h3` |
| H4 | 16 px | 600 | 1,5 | `typo-h4` |
| Einleitung | 18 px | 400 | 1,75 | `typo-lead` |
| Fliesstext | 16 px | 400 | 1,75 | `typo-body` |
| Bedienung | 14 px | 400 | 1,5 | `typo-ui` |
| Beschriftung, Knopf | 14 px | 500 | 1,5 | `typo-label` |
| Zusatzinfo | 12 px | 500 | 1,5 | `typo-small` |

Übernommen aus dem Intranet (`ui/typography.tsx`: H1 `text-2xl md:text-3xl`, H2 `text-xl`, H3 `text-lg`,
H4 `text-base`, Text `leading-7`); das Glossary (Markdown 30/20/17 px) passt H3 auf 18 px an.
Gewichte nach M7: 400 Text, 500 Beschriftungen, 600 Titel und Wortmarke, 700 stark (`font.weight.*`,
Tailwind `font-regular`, `font-medium`, `font-semibold`, `font-bold`).

### 2.3 Regeln (BESCHLOSSEN 22.11.2026)

- Alle Grössen in **rem**, nie in px: so greifen Browser-Schriftgrösse und **200 % Zoom** (WCAG 1.4.4). Der Build
  bricht ab, wenn eine Schriftgrösse oder ein Breakpoint nicht in rem steht.
- Kleiner als 12 px nur für Wortmarke und Grafiken, nie für lesbaren Text. **Ausnahme (BESCHLOSSEN 09.12.2026, DS34,
  #193):** `text-2xs` (11 px) für Beschriftungen in dichten Rastern, wo 12 px das Raster sprengen (Kalender,
  Stundenplan, Planner, Beta-Stempel, Zähler, Tastenkürzel). Bei Dichte «komfortabel» wächst sie auf 12 px. Nie für
  Fliesstext, keine Textrolle nutzt sie. Andere px-Grössen (`text-[10px]`, `text-[11px]`) sind nicht erlaubt.
- **Nur über Tokens (DS34, #193):** Bausteine nehmen Farben, Grössen und Bewegungen nur aus den Tokens – keine festen
  Farben (`#…`), keine Tailwind-Palette (`bg-sky-50`, `text-white`), keine Schriftgrösse in px, keine eigenen
  Style-Blöcke (Ausnahme `@page` im Druck). Inline-`style` nur für berechnete Lage und Grösse, Farben darin als
  `var(--…)`. Der Test `tests/nur-tokens.test.ts` prüft alle Bausteine.
- Fliesstext auf Lesebreite begrenzen (`max-w-prose`, 65 Zeichen, Richtwert 60–75); Listen, Tabellen und kurze
  Hinweise nutzen die volle Breite (Glossary DEC-023).
- Zeilenhöhe im Fliesstext mind. 1,5 (WCAG 1.4.12); Seiten dürfen nicht brechen, wenn Nutzer:innen Zeilen-, Wort-
  und Buchstabenabstand erhöhen – also keine festen Höhen für Textbehälter.
- Bei 200 % Zoom bleibt alles ohne waagrechtes Scrollen lesbar (WCAG 1.4.10 bei 320 px Breite), ausser Tabellen,
  die in ihrem Scrollbereich bleiben.

## 3. Abstände, Radien, Schatten (#26, BESCHLOSSEN 22.11.2026)

- **Abstände:** Raster 4 px (`size.spacing` = 0,25 rem → `p-1` = 4 px, `gap-2` = 8 px, `p-4` = 16 px). Üblich:
  `gap-1`/`gap-2` innerhalb eines Bausteins, `gap-4` zwischen Bausteinen, `p-4`/`p-6` in Karten, `gap-6`/`gap-8`
  zwischen Abschnitten. Halbe Stufen (`gap-0.5`, `gap-1.5`) nur für Feinausrichtung.
- **Radien:** `radius.sm` 6 px (Badge, Kbd, Code), `radius.md` 8 px (Knöpfe, Felder), `radius.lg` 10 px (Karten,
  Dialoge, Menüs; gleich `--radius`), `radius.xl` 14 px (grosse Flächen), `radius.full` (Pillen, Avatare,
  Schalter). Tailwind `rounded-sm` … `rounded-full`.
- **Schatten:** `shadow.xs` (Felder, Umriss-Knöpfe), `sm` (Karten), `md` (Menüs, Popover), `lg` (Dialoge,
  Meldungen). Im Dunkelmodus kräftiger (Deckkraft 40–50 % statt 5–10 %), weil Schatten auf dunklem Grund sonst
  verschwinden; Flächen trennt dort zusätzlich der Rahmen `border`. Die Wortmarke hat nie Schatten (KONZEPT-MARKE).

## 4. Breakpoints und Seitenbreiten (#26)

### 4.1 Breakpoints (BESCHLOSSEN 22.11.2026)

| Token | Wert | Bedeutung |
| --- | --- | --- |
| `breakpoint.sm` | 40 rem (640 px) | kein Handy hochkant |
| `breakpoint.md` | 48 rem (768 px) | Tablet hochkant; H1 wird 30 px |
| `breakpoint.lg` | 64 rem (1024 px) | Tablet quer, kleiner Laptop |
| `breakpoint.xl` | 80 rem (1280 px) | Desktop |
| `breakpoint.2xl` | 96 rem (1536 px) | grosser Bildschirm |

### 4.2 Variante `desk` (BESCHLOSSEN 22.11.2026, T3)

`desk:` gilt für «nicht Handy»: ab 640 px Breite, **ausser Handy quer** (grobe Bedienung und höchstens 500 px hoch).
Übernommen aus dem Glossary (#253, Gegenstück in JS `use-handy.tsx`). Für Umschaltungen zwischen Handy- und
Desktop-Bedienung (Navigation, Seitenleiste) `desk:` statt `sm:` verwenden; `sm:` … `2xl:` nur für Rasterbreiten.

```css
@custom-variant desk {
    @media (min-width: 40rem) and (pointer: fine), (min-width: 40rem) and (min-height: 501px) { @slot; }
}
```

### 4.3 Seitenbreiten – Ansicht (BESCHLOSSEN 06.12.2026, #70, DS15: verbindlich für alle Module)

Alle EduKSX-Module übernehmen das Konzept der Ansicht aus **EduKSX-Glossary** (DEC-023, #76, #144), seit #365 mit **drei Stufen** ohne «Mobil»,
gleiche Breiten, gleiche Regel für darstellungsoptimierte Seiten. Weniger Stufen oder andere Breiten sind nicht erlaubt;
eine Abweichung braucht einen Entscheid in diesem Konzept (Regel 1 der Übergabe), nicht nur im Modul.

| Ansicht | Schlüssel | Token | Breite | Tailwind |
| --- | --- | --- | --- | --- |
| Darstellungsoptimiert (**Vorgabe**) | `optimized` (Glossary: `narrow`) | `container.page-optimized` | 1152 px | `max-w-page-optimized` |
| Breit | `wide` | `container.page-wide` | 1536 px | `max-w-page-wide` |
| Voll | `full` | – | ganze Fensterbreite | `max-w-none` |
| Lesebreite | – | `container.prose` | 65 Zeichen | `max-w-prose` |

**Pflicht in jedem Modul:**

1. Auf dem Desktop sind alle drei Stufen und der Vollbild-Knopf Pflicht (DS9), Vorgabe «Darstellungsoptimiert».
   «Mobil» (384 px) entfällt seit 25.12.2026 (#365): Es machte die Seite nur schmal und zeigte nicht die Handy-Fassung.
   Ein gespeichertes `mobile` gilt als `optimized`. Die Handy-Fassung zeigt die Gerätevorschau (KONZEPT-BAUSTEINE §2.79).
2. **Seitenart – Höchststufe je Seite** (ergänzt 16.12.2026, #215; vorher: Detail- und Formularseiten immer schmal):

   | Seitenart | Schlüssel | Beispiele | Höchststufe | bei «Voll» gilt |
   | --- | --- | --- | --- | --- |
   | Info-Seite | `info` | Text, Hilfe, Übersicht ohne Arbeitsfläche | Breit | Breit (lange Zeilen schlecht lesbar) |
   | Arbeitsseite | `work` | Eingaben, Formulare, Detailseiten, Tabellen, Listen | Voll | Voll |
   | Schmale Seite | `narrow` | Anmeldung, Konto | Darstellungsoptimiert | 1152 px |

   Die gewählte Stufe wird auf die Höchststufe begrenzt (`min(gewählt, max)`). Die Seite
   richtet sich nach 4.3a aus (Vorgabe zentriert, mit Seitenleiste links). Welche Seite welche Art hat, legt das Modul in
   seinem Konzept fest; ohne Angabe gilt `work`.
3. Die Wahl gilt für Website und Administration gemeinsam und wird **nur im Browser** gespeichert (`localStorage`, feste
   Werte, ohne Personenbezug, kein Cookie, nicht im Konto). **Gleicher Speicher in allen Modulen (#72):** Schlüssel
   `eduksx:ansicht` mit den Werten `optimized` / `wide` / `full`; ein bisheriger Modul-Schlüssel
   (Glossary `view-width`, Registry `registry:ansicht`) wird beim ersten Laden einmalig übernommen und danach gelöscht.
4. **Eigenständig:** Die Ansicht setzt keine EduKSX-Plattform voraus (kein Ident, Connect oder Leitstand); sie
   funktioniert in jedem Modul allein, auch in öffentlichen Modulen ohne EduKSX-Kontext (z. B. Registry).
5. Fliesstext bleibt in jeder Ansicht auf Lesebreite (`max-w-prose`).
6. **Zugänge für Externe** (z. B. Link mit Token für Lehrpersonen ohne Konto) haben dieselben Umschalter wie alle
   anderen: Ansicht und Farbschema, ohne Einschränkung (Entscheid Markus 06.12.2026, #71).

**Baustein (#19, #70):** `ViewWidthToggle` mit `useViewWidth()` (gespeichert als `eduksx:ansicht`, Vorgabe
Darstellungsoptimiert; ein gespeichertes `narrow` gilt als `optimized`), `viewWidthClass(view, kind)` für den
Seitenbereich mit Seitenart `'info' | 'work' | 'narrow'` oder direkt einer Höchststufe (`true` = Kurzform für `'narrow'`,
bisherige Aufrufe bleiben gültig; entspricht `pageWidthClass` im Glossary), dazu `limitViewWidth`, `PAGE_KIND_MAX_WIDTH`
bzw. `VIEW_WIDTH_CLASSES`; dazu `FullscreenButton`. In der
Kopfzeile rechts, auf dem Handy ausgeblendet (`desk:`). Testseite: «ViewWidthToggle». Module, die eigene Hooks haben
(Glossary, Registry), behalten sie, solange Stufen, Breiten und Regeln gleich sind.

### 4.3a Ausrichtung der Seite (BESCHLOSSEN 13.12.2026, #212, DS37)

Zur Breite kommt eine zweite Einstellung: **wo** der Seitenbereich steht, wenn er schmaler als das Fenster ist.

| Ausrichtung | Schlüssel | Wirkung | Klasse am Seitenbereich |
| --- | --- | --- | --- |
| Automatisch (**Vorgabe**) | `auto` | links, wenn das Modul eine Navigation links hat (Seitenleiste `SideNav`, Inhaltsliste), sonst zentriert | je nach Modul |
| Zentriert | `center` | Seitenbereich in der Mitte (bisheriges Verhalten) | `mx-auto` |
| Links | `start` | Seitenbereich am linken Rand: keine Lücke zwischen Navigation und Inhalt, das Auge springt nicht | `ms-0 me-auto` |

**Regeln:**

1. Wirkt nur, wenn der Inhalt schmaler als das Fenster ist; bei «Voll» gibt es keinen Unterschied.
2. Seiten jeder Seitenart (4.3 Regel 2) folgen derselben Ausrichtung; die Fusszeile (`AppFooter`) richtet sich wie
   der Inhalt aus.
3. Das Modul sagt nur, ob es eine Navigation links hat (`sideNav`); die Person wählt im **Fenster «Erscheinungsbild»**
   (seltene Einstellung, Kopfzeile bleibt schlank, DS20). Dort kann sie zusätzlich **«Ausrichtung in der Kopfzeile
   zeigen»** einschalten: dann stehen drei Knöpfe Automatisch / Zentriert / Links neben der Breite (`ViewAlignToggle`,
   gespeichert als `eduksx:ausrichtung-kopfzeile` = `an`, Vorgabe aus). Jedes Modul setzt `ViewAlignToggle` neben
   `ViewWidthToggle`; er bleibt unsichtbar, bis die Person ihn einschaltet. «Auf Vorgabe zurücksetzen» stellt wieder
   «Automatisch» ein und blendet die Knöpfe aus.
4. Gespeichert wie die Breite nur im Browser: `localStorage` `eduksx:ausrichtung` mit `auto` / `center` / `start`,
   gleicher Speicher in allen Modulen, ohne Personenbezug, ohne Plattform.

**Baustein:** `useViewAlign()` (Vorgabe `auto`, folgt Änderungen aus dem Erscheinungsbild), `viewAlignClass(align,
sideNav)` statt `mx-auto` am Seitenbereich, `resolveViewAlign(align, sideNav)`; `AppFooter` mit `alignClassName`;
`AppearanceButton` zeigt den Abschnitt «Ausrichtung der Seite» samt Schalter selbst; `ViewAlignToggle` (`sideNav`) für die Kopfzeile. Testseite: `EDX-UI:ansicht/ausrichtung-zentriert-oder-links`.

```tsx
const [view] = useViewWidth();
const [align] = useViewAlign();
<div className={cn('w-full', viewWidthClass(view), viewAlignClass(align, /* Seitenleiste */ true))}>…</div>
```

### 4.4 Farbschema hell / dunkel (BESCHLOSSEN 06.12.2026, #71, DS16: verbindlich für alle Module)

Optionen nach DS8: **Hell**, **Dunkel**, **Wie System** (Vorgabe), Baustein `ColorSchemeToggle` mit `useColorScheme()`.
Für alle Module verbindlich – Weg der Registry (AD20/AD21):

1. **Nur `localStorage`**, **gleicher Speicher in allen Modulen** (#72): Schlüssel `eduksx:farbschema`, feste Werte
   `light` / `dark` / `system`; **kein Cookie**, nicht im Konto, ohne Personenbezug. Kein Server-Code nötig; läuft
   ohne EduKSX-Plattform. Ein bisheriger Wert (Glossary `appearance`) wird einmalig übernommen.
2. **Kein Aufblitzen:** Inline-Skript im `<head>` vor dem CSS (`colorSchemeInitScript()`), setzt `.dark` und
   `color-scheme` vor dem ersten Zeichnen. Es liest weder `location` noch `location.hash`. Zwei Wege mit gleichem Inhalt (#496,
   Status: Erledigt):
   - **In der Seite:** `<script nonce="…">` mit dem Text von `colorSchemeInitScript()`. Statt der Nonce geht ein Hash in der CSP; er
     ändert sich mit jeder Version, die den Text ändert, darum beim Bauen berechnen.
   - **Als Datei**, wenn die CSP nur Skripte als Datei erlaubt (`script-src 'self'`): `@eduksx/ui/startskript.js` beim Bauen in den
     öffentlichen Ordner kopieren und im `<head>` **vor dem CSS** laden, ohne `defer`, `async` oder `type="module"`, sonst blitzt
     die Seite auf. Keine eigene Kopie im Repository halten. Den Dateinamen mit der Version versehen oder kurz zwischenspeichern.
3. **PDFs und Ausdrucke bleiben immer hell**, unabhängig von der Wahl.
4. **Zugänge für Externe** zeigen dieselben Umschalter (Farbschema und Ansicht) wie alle anderen.
5. Farben nur über die Tokens von `@eduksx/ui` (Klasse `.dark`); Modul-eigene Dunkelfarben sind nicht erlaubt.

Ablösung: EduKSX-Glossary speichert heute zusätzlich ein Cookie `appearance` und rendert `.dark` auf dem Server; es
stellt auf diesen Weg um (Issue im Glossary).

### 4.5 Kontrastmodus (BESCHLOSSEN 06.12.2026, DS19)

Eigener Schalter neben Hell/Dunkel, wie im Prototyp EduKSX-Experience (GUI-EX). Er gilt in jedem Theme und in
beiden Farbschemata.

1. **Speicher:** `localStorage` `eduksx:kontrast` = `an`; aus = Schlüssel fehlt. Kein Cookie, ohne Personenbezug.
2. **Kein Aufblitzen:** `colorSchemeInitScript()` setzt `data-kontrast="an"` am Wurzelelement vor dem ersten Zeichnen.
3. **Werte:** `tokens/kontrast.json`, ausgegeben als `:root[data-kontrast="an"]` und `:root.dark[data-kontrast="an"]`.
   Hell: Schrift und Rahmen schwarz, Primär `#A85400` mit weisser Schrift (5,34 : 1), Links `#0037A6`.
   Dunkel: Hintergrund schwarz, Primär `#FF8A00` mit schwarzer Schrift, Fokus gelb `#FFD400`.
4. **Zusatzregeln:** keine Schatten und kein Weichzeichnen, Fokusrahmen 3 px, Links immer unterstrichen,
   Umschalter-Leiste mit Rahmen, gewählte Option zusätzlich mit 2-px-Kontur.
5. **Baustein:** `ContrastToggle` mit `useContrast()`, Symbol Lucide `Contrast`, in der Kopfzeile neben dem Farbschema.

### 4.6 Dichte, Animationen, Transparenz, Fenster «Erscheinungsbild» (BESCHLOSSEN 06.12.2026, DS20–DS22)

Weitere Schalter neben Farbschema, Ansicht und Kontrast: Dichte Kompakt / Normal / Komfortabel (`eduksx:dichte`,
Kompakt nur ab `desk`), «Animationen reduzieren» (`eduksx:bewegung`, setzt `--duration-*` auf 0 ms wie
`prefers-reduced-motion`) und «Transparenz deaktivieren» (`eduksx:transparenz`), gebündelt im Fenster
«Erscheinungsbild». Regeln und Kombinationen: `KONZEPT-OBERFLAECHE.md` §2.

### 4.7 Stil (DS20, #287)

Je Stil ein Satz Werte in `tokens/stile.json` (Titelschrift, Radien, Schatten, Seitenfläche, Startbild), ausgegeben als
`[data-stil="…"]` in `tokens.css`. Keine Farb-Tokens. Neue Tokens `font.title`, `radius.button`, `shadow.card`,
`shadow.flat`. Campus setzt auch `shadow.md` und `shadow.lg` weicher und grösser, damit Menüs und Dialoge zu den Karten passen (#387,
Status: Erledigt). Clay setzt Schatten mit `inset` (innen) und `raised`: plastische Karten ohne Rand, Kopf-, Fuss- und Seitenleiste in
der Seitenfläche (Status: Erledigt). Glas setzt `glass`: durchscheinende Flächen mit Unschärfe, deckend ohne Transparenz, im Kontrastmodus und im
Druck (#463, Status: Erledigt). Regeln in `KONZEPT-OBERFLAECHE.md` §2.1a. Status: Erledigt (0.16.0).

## 5. Animation (#26, BESCHLOSSEN 22.11.2026)

| Token | Wert | Verwendung |
| --- | --- | --- |
| `duration.fast` | 150 ms | Hover, Farbwechsel (Standard aller `transition-*`) |
| `duration.normal` | 200 ms | Aufklappen, Menüs, Popover |
| `duration.slow` | 300 ms | Dialoge, Seitenpanel |
| `easing.standard` | cubic-bezier(0.4, 0, 0.2, 1) | Bewegung innerhalb der Seite (Standard) |
| `easing.out` | cubic-bezier(0, 0, 0.2, 1) | Einblenden |
| `easing.in` | cubic-bezier(0.4, 0, 1, 1) | Ausblenden |

- Bei `prefers-reduced-motion: reduce` setzt `tokens.css` alle Dauern auf 0 ms (WCAG 2.3.3). Darum Dauern nur über
  die Tokens angeben: `transition-colors` (nimmt `duration.fast`), sonst `duration-(--duration-normal)`;
  keine festen `duration-300`.
- Nichts blinkt oder bewegt sich länger als 5 Sekunden von selbst (WCAG 2.2.2); Ladeanzeigen ausgenommen.

## 5a. Ebenen (BESCHLOSSEN 07.12.2026, DS27, #142)

Überlagerungen haben eine feste Reihenfolge. Im Code steht **nie ein fester `z-index`**, sondern immer ein Token
`layer.*` (CSS `--layer-*`, Tailwind `z-(--layer-dialog)`). Werte (in `tokens/tokens.json` seit #142; ein Test
prüft, dass in `src/components` kein fester `z-…`-Wert mehr steht):

| Token | Wert | Verwendung |
| --- | --- | --- |
| `layer.base` | 0 | normaler Inhalt |
| `layer.raised` | 10 | angeheftete Tabellenköpfe, Detailspalte, Fenster der Arbeitsfläche |
| `layer.header` | 20 | Kopfzeile, Taskleiste |
| `layer.dropdown` | 30 | Menüs, Popover, Auswahllisten |
| `layer.overlay` | 40 | Abdunkelung hinter Dialogen und Seitenpanel |
| `layer.dialog` | 50 | Dialog, Rückfrage, Seitenpanel, Befehlspalette |
| `layer.toast` | 60 | Meldungen (Toast) |
| `layer.tooltip` | 70 | Tooltip, immer zuoberst |

Ein Menü oder Tooltip innerhalb eines Dialogs liegt über dem Dialog (gerendert im Portal, eigener Wert gemäss Tabelle).

Dialog und Seitenpanel nutzen das native `<dialog>` mit `showModal()` und liegen damit in der obersten Ebene des
Browsers (über jedem `z-index`). Darum liegen Menü und Tooltip **im** Dialog, und der Meldungsbereich (`ToastProvider`)
ist ein Popover (`popover="manual"`), das bei jeder neuen Meldung nach oben gelegt wird – so gilt «Toast über allem»
auch bei offenem Dialog. Solange ein Dialog offen ist, ist die Seite dahinter gesperrt (inert): die Meldung ist
sichtbar, ihre Knöpfe sind erst nach dem Schliessen bedienbar. Prüfseite: Testseite › Grundlagen › Ebenen.

## 5b. Druck (BESCHLOSSEN 07.12.2026, DS27, #143)

Gemeinsame Druckregeln im Paket (`@media print`), damit alle Module gleich drucken:

- Gedruckt wird **immer hell und schwarz auf weiss**, unabhängig von Farbschema, Theme, Kontrastmodus und Dichte.
- Weg fallen Kopfzeile, Navigation, Fusszeile, Knöpfe, Schalter, Befehlspalette, Tooltips und die Arbeitsfläche
  (`data-print="hide"` für eigene Bedienelemente des Moduls).
- Oben stehen Wortmarke (bzw. Logo der Instanz) und Seitentitel, unten Druckdatum (`DD.MM.YYYY`) und Seitenzahl.
- Tabellen wiederholen den Kopf auf jeder Seite; Zeilen, Karten und Abschnitte werden nicht geteilt
  (`break-inside: avoid`); Überschriften bleiben beim folgenden Inhalt.
- Links zeigen ihre Adresse in Klammern, ausser interne Links der Bedienung.
- Hintergrundflächen und Schatten entfallen; Statusfarben bleiben nur als Rahmen, Symbol und Text erkennbar (5.2).

## 6. Ausgabe im Build

| Datei | Inhalt |
| --- | --- |
| `tokens.css` | `--text-*`, `--font-weight-*`, `--leading-*`, `--typo-<rolle>-*`, `--spacing`, `--radius-*`, `--shadow-*` (hell, `.dark`), `--container-*`, `--duration-*`, `--ease-*`; Media Queries für H1 ab `md` und für weniger Bewegung |
| `theme.css` | Tailwind-Namen zeigen auf diese Variablen (`@theme inline reference`), Breakpoints fest, Variante `desk`, Klassen `typo-*` |
| `eduksx.css` | dieselben Werte als `--eduksx-*` mit hellem Rückfallwert für Plugins |

Geprüft mit Tailwind 4.3 (22.11.2026): `text-sm`, `p-4`, `rounded-md`, `shadow-sm`, `max-w-page-optimized`,
`desk:flex`, `typo-h1`, `ease-out`, `transition-colors` greifen auf die Tokens. Tests: `tests/basis-tokens.test.ts`.

## 7. Entscheide

| Nr. | Frage | Optionen | Entscheid | Status |
| --- | --- | --- | --- | --- |
| T1 | Grundgrösse Bedienung und Tabellen | 14 px, Fliesstext 16 px / 16 px überall | 14 px Bedienung, 16 px Fliesstext, 12 px nur Zusatzinfo | BESCHLOSSEN 22.11.2026 |
| T2 | Titelstufen H1–H4 | wie Intranet 30/20/18/16 / gleichmässig 36/30/24/20 | wie Intranet: H1 30 (mobil 24), H2 20, H3 18, H4 16 | BESCHLOSSEN 22.11.2026 |
| T3 | Variante `desk` für alle Module | ins Paket übernehmen / nur Standard-Breakpoints | übernehmen | BESCHLOSSEN 22.11.2026 |
| T4 | Dichtere Darstellung für die Administration | – | GUI-Profile (DS12) plus Schalter Dichte (DS21, §4.6) | BESCHLOSSEN 06.12.2026 |
| T5 | Kleine Schrift in dichten Rastern (#193, DS34) | alles 12 px / eigener Eintrag 11 px / 10 px | eigener Eintrag `font.size.2xs` 11 px, bei «komfortabel» 12 px | BESCHLOSSEN 09.12.2026 |

## 8. Abstimmung mit dem Glossary

Die Werte entsprechen den Tailwind-Standards, die Glossary und Intranet heute nutzen; `desk` und die Seitenbreiten
stammen aus dem Glossary. Abweichend im Glossary: H3 im Markdown 1,05 rem (≈ 17 px) statt 18 px – beim Umstieg auf
`@eduksx/ui` angleichen (#16).
