# GUI-Guideline EduKSX (#28, #43)

Stand: 22.11.2026 · Verantwortlich: Markus Keller · Status: **BESCHLOSSEN** in den Teilen, die auf beschlossene
Konzepte verweisen; Punkte mit **EMPFOHLEN** sind Vorgaben ohne eigenen Entscheid, **ZU PRÜFEN** wird vor der
Umsetzung geklärt (Stufen nach `KONZEPT-VORLAGE.md`).

Diese Guideline sagt, **wann** was eingesetzt wird. Die Werte (Farben, Grössen, Abstände) stehen in
`tokens/tokens.json`, die Regeln dahinter in `KONZEPT-MARKE.md`, `KONZEPT-TOKENS.md` und `KONZEPT-BAUSTEINE.md`,
übergeordnet in KONZEPT-DESIGN (EduKSX-Architektur, DS1–DS13). Bei Widerspruch gelten die Konzepte; ein Widerspruch
wird dort entschieden und hier nachgeführt. Alle Regeln sind auf der Testseite (Seite «Guideline») mit Beispielen
prüfbar.

**Verbindlichkeit:** Alle EduKSX-Module folgen dieser Guideline. Vor einer Abweichung zuerst prüfen, ob die Regel
besser hier für alle Module geändert wird; bleibt sie, wird sie im Modul begründet und im Abweichungsregister
(`KONZEPT-MARKE.md` §8) eingetragen.

## 1. Grundsätze

1. **Barrierefreiheit geht vor** (WCAG 2.1 AA, eCH-0059): alles mit Tastatur bedienbar, sichtbarer Fokus, Kontrast
   geprüft, nichts nur über Farbe.
2. **Eine Quelle:** Farben, Schrift, Abstände nur über Tokens (`bg-primary`, `text-muted-foreground`, `gap-4` …), nie
   feste Werte im Modul. Sonst wirken Themes und Dunkelmodus dort nicht.
3. **Bausteine vor Eigenbau:** Gibt es einen Baustein in `@eduksx/ui`, wird er verwendet. Fehlt einer, wird er hier
   ergänzt, nicht im Modul nachgebaut.
4. **Gleiches sieht gleich aus:** gleiche Funktion, gleiches Symbol, gleicher Text, gleiche Stelle – in allen Modulen.
5. **Hell, dunkel und alle Pflicht-Ansichten** (Handy und Tablet hoch/quer, Darstellungsoptimiert, Breit, Voll) sind
   gleichwertig und werden geprüft.

## 2. Farben: wann welche (BESCHLOSSEN, KONZEPT-MARKE §5)

| Zweck | Token / Tailwind | Regel |
| --- | --- | --- |
| Grundfläche, Text | `bg-background`, `text-foreground` | Standard für Seiten |
| Karten, Dialoge, Menüs | `bg-card` / `bg-popover` mit `*-foreground` | heben sich durch Rahmen `border` und Schatten ab, nicht durch Farbe |
| Nebentext (Hinweise, Metadaten, Datum) | `text-muted-foreground` | nie für Pflichtangaben oder Fehler |
| **Hauptaktion** | `bg-primary` + `text-primary-foreground` (Knopf `default`) | **eine je Bereich** (Formular, Dialog, Seitenkopf) |
| Weitere Aktion mit Gewicht | `secondary` | sparsam, höchstens eine neben der Hauptaktion |
| Hervorhebung beim Darüberfahren, gewählter Eintrag | `accent` | immer zusammen mit Form (Fläche, Rahmen, Fettschrift) |
| Links, Fokus | `text-link`, `ring` | Links immer unterstrichen; Fokusrahmen 2 px |
| Status | `success`, `warning`, `destructive`, `info` (+ `*-soft`) | **immer mit Symbol und Text**, nie durch Markenfarben ersetzt |
| Gefahr (Löschen) | Knopf `destructive` | nur für unumkehrbare Schritte, immer mit Rückfrage |
| Feldrahmen | `border-input` | mind. 3 : 1 zur Fläche |
| Markenfarben | `brand-violet`, `brand-orange`, `brand-blue`, `brand-neutral` | **nur** Wortmarke, Icons, Signets, Diagrammreihen; nie für Text oder Zustände |
| Diagramme | `chart-1` … `chart-5` | Reihenfolge einhalten; Werte zusätzlich beschriften |

- **Orange ist nie Schrift** auf heller Fläche (2,36 : 1) und **nie der einzige Hinweis** auf einen Zustand.
- **Keine Farbe je Modul** (DS6): Module unterscheiden sich über ihr Icon.
- **Themes** (DS11): Mitgeliefert ist je Wortmarkenfarbe ein Theme: EduKSX - Orange (Standard), - Blau (`blau`), - Violett (`violett`), - Neutral (`neutral`) (#105); hoher Kontrast ist der Kontrastmodus (DS19, eigener Schalter, in jedem Theme); ein Modul setzt nur `data-theme`, nie
  eigene Farben. Wortmarke und Icons bleiben in jedem Theme in den CI-Farben.

### 2.1 Farben für den Bearbeitungsstand (BESCHLOSSEN 27.12.2026, #453)

Eine Farbe bedeutet in allen Modulen dasselbe. Immer Farbe, Symbol **und** Text; Baustein `StatusBadge`. Status: Erledigt.

| Bedeutung | Farbe | `status` | Beispiele für den Text |
| --- | --- | --- | --- |
| Offen | Grau | `open` | Offen, Zu prüfen |
| Geplant | Gestrichelt, ohne Fläche | `planned` | Geplant, Vorgesehen |
| In Arbeit | Blau | `active` | In Arbeit, Mit Rückfrage (Fragezeichen) |
| Erledigt | Grün | `done` | Erledigt, Bestätigt |
| Frist naht | Orange | `due` | Frist naht, Bis Freitag |
| Überfällig | Rot | `overdue` | Überfällig |

Fachliche Stände ausserhalb dieser Reihe erhalten keine neue Farbe, sondern die passende Bedeutung und ein eigenes Symbol.

- **Erscheinungsbild und Bedienmuster** (DS20–DS24): Dichte, Animationen, Transparenz im Fenster «Erscheinungsbild»;
  Suche und Befehle (`Ctrl/⌘ K`) in jedem Modul; Ansichten je Art der Arbeit (Kacheln, Cockpit, Zeitstrahl, Tabelle,
  Dossier mit Tabs, Detailspalte, Arbeitsfläche) – siehe `KONZEPT-OBERFLAECHE.md`.

## 3. Bausteine: wann welcher (BESCHLOSSEN, KONZEPT-BAUSTEINE)

| Situation | Baustein | Nicht |
| --- | --- | --- |
| Aktion auslösen (speichern, senden) | `Button` | Link mit `onClick` |
| Zu einer anderen Seite wechseln | Link (`<a>`, bei Bedarf `buttonClasses()`) | `Button` mit Navigation |
| Aktion nur mit Symbol (Werkzeugleiste, Kopfzeile) | `IconButton` (Name + Tooltip Pflicht) | Symbol ohne Namen |
| Zusatzinfo zu einem Bedienelement | `Tooltip` | wichtige Angaben nur im Tooltip |
| Eingabe | `Field` mit `Input`, `Textarea`, `NativeSelect`, `Checkbox` | Platzhalter als Beschriftung |
| Hinweis auf der Seite (bleibt stehen) | `Alert` | Dialog für reine Information |
| Eingabe oder Inhalt im Vordergrund | `Dialog` | Dialog im Dialog |
| Löschen, Unumkehrbares bestätigen | `AlertDialog` (Rückfrage) | Browser-`confirm()` |
| Kurze Rückmeldung nach einer Aktion | `Alert` mit `announce` (Toast folgt später) | Meldung, die nach Sekunden verschwindet, ohne Alternative |
| Daten in Zeilen und Spalten | `Table` | Tabelle für Layout |
| Fallzahlen von Personen in Statistiken | `StatCount` mit `StatCountLegend` (Pflicht, DS17) | rohe Kleinzahlen im Browser; eigene Darstellung von «< 5» |
| Änderungen eines Eintrags | `HistoryList` (Verlauf) | eigene Verlaufsansicht |
| Eigene Rollen und Rechte im Konto | `RightsOverview` (Pflicht, Architektur RO29) | eigene Darstellung; Rollen nur mit Farbe oder Transparenz ausgrauen |
| Rollen des Moduls vergeben, wenn Ident die Schule führt | `RoleAssignments` (Architektur RO30) | eigene Seite der Vergabe; Zuweisungen aus Ident im Modul speichern |
| Umschalter und Suche in der Kopfzeile (#475, Erledigt) | `HeaderTools` | einzelne Umschalter von Hand zusammenstellen |
| Zum vorherigen oder nächsten Eintrag blättern (#478, Erledigt) | `EntrySwitch`; zum Abarbeiten einer Liste `WorklistBar` | eigene Pfeile; beide Bausteine auf derselben Seite |
| Seite mit ungespeicherten Eingaben verlassen (#477, Erledigt) | `useLeaveGuard` mit `installBackGuard()`; in `EditSheet` und `SplitEditView` eingebaut | Rückfrage nur beim eigenen «Abbrechen» |
| Heikle Aktion mit zweitem Faktor bestätigen (#476, Erledigt) | `StepUpDialog` mit `useStepUp` | Passwort erneut abfragen; Entscheid im Browser |
| Kopfzeile | `AppHeader` mit `ModuleSwitcher` | eigene Kopfzeile je Modul |
| Fusszeile | `AppFooter` (§4.1) | eigene Fusszeile je Modul; Links nur auf der Startseite |
| Hell / Dunkel / Wie System | `ColorSchemeToggle` (Pflicht, DS8), `colorSchemeInitScript()` oder `@eduksx/ui/startskript.js` (#496) gegen Aufblitzen, nur `localStorage` (DS16) | Umschalter nur in den Einstellungen; Cookie für das Farbschema |
| Seitenbreite, Vollbild | `ViewWidthToggle`, `ViewAlignToggle` (erscheint erst nach Einschalten im Erscheinungsbild, DS37), `FullscreenButton` (Pflicht auf dem Desktop, DS9); Seitenbereich mit `viewAlignClass` | feste Seitenbreite |
| Erhöhter Kontrast | `ContrastToggle` mit `useContrast()`, nur `localStorage` `eduksx:kontrast` (DS19) | eigene Kontrastfarben im Modul |

- **Knopf-Reihenfolge:** Hauptaktion zuletzt (rechts), «Abbrechen» davor als `outline`. Auf dem Handy untereinander,
  Hauptaktion oben.
- **Symbole:** Lucide für Bedienung, EduKSX-Icons für Module; feste Zuordnungen in `KONZEPT-MARKE.md` §6.2 (DS10).
  Jede Option eines Umschalters hat ein eigenes Symbol.
- **Grössen:** Knöpfe `default` (36 px), in dichten Ansichten `sm` (32 px); Touch-Ziele nie unter 24 × 24 px.
  In einer Zeile haben alle Knöpfe dieselbe Höhe; die Kopfzeile verwendet durchgehend 36 px.

### 3.1 Regeln aus den Modulen (BESCHLOSSEN 27.12.2026, #445)

Aus EduKSX-Registry übernommen, sie gelten in allen Modulen.

| Nr. | Regel | Baustein | Status |
| --- | --- | --- | --- |
| 1 | **Knöpfe nebeneinander sind gleich gross** und fluchten waagrecht und senkrecht, in Tabellen auch über die Zeilen. Auf dem Handy stehen sie untereinander, die Hauptaktion oben. Symbol-Knöpfe und Umschalter sind nicht gemeint. | `ButtonRow`, in Tabellen mit `stack={false}` und `minWidth` | Erledigt |
| 2 | **Was nicht geht, bleibt sichtbar und inaktiv, mit Grund.** Der Grund steht als Text dabei und ist mit dem Knopf verknüpft (`aria-describedby`), nicht nur im Tooltip. | `SaveButton`, `MenuItem.disabledReason`, `ExportMenu unavailable` | Erledigt |
| 3 | **Fehlendes steht dort, wo man es ergänzt**, mit direkter Aktion. Leere Seiten erklären, wer was tut, und führen zum nächsten Schritt. | `TextButton`, `TabItem.hint`, `EmptyState` | Erledigt |
| 4 | **Stile unterscheiden sich nur in der Darstellung.** Funktionen, Rechte und Texte sind in Klassisch, Campus, Bühne, Clay und Glas gleich (KONZEPT-OBERFLAECHE §2.1a). | alle | Erledigt |

## 4. Seitenaufbau und Layout (BESCHLOSSEN, KONZEPT-DESIGN 6, KONZEPT-TOKENS §3–4)

- **Kopfzeile** auf allen Seiten gleich, von links: Modul-Icon und Wortmarke des Moduls (oder Logo der Instanz, M3), für Entwickler
  direkt daneben die Gerätevorschau (`DevicePreview` in `brandActions`, nur DEV und TEST, #365), danach rechts
  Suche, Ansicht, Farbschema, Kontrast, Modulwechsel, Person. Auf dem Handy bricht sie um; die Ansicht entfällt dort.
  Zugänge für Externe haben dieselben Umschalter für Ansicht und Farbschema (#71). PDFs bleiben immer hell.
  Module mit Seitenleiste: schlankere Kopfzeile nach §4.2.
- **Modul-Icon links oben (Pflicht, #361):** Jedes Modul zeigt sein Icon vor der Wortmarke, immer in der Fassung, die
  unter «Erscheinungsbild» gilt (Klar, Campus 2D, Bühne, Clay; «Wie Stil» nach KONZEPT-OBERFLAECHE §2.1a). `AppHeader` macht
  das von selbst aus `currentModule` bzw. `product`; kein eigenes `icon` übergeben. Ohne eigenes Icon im Set steht das
  Icon «EduKSX». Unter 360 px Breite entfällt es in der Kopfzeile mit Handy-Menü und steht oben im Menü.
  Module ohne Seitenleiste (#275): `sticky`, auf dem Handy eine Zeile mit Menü links (`mobileMenu`) und Symbolen rechts
  (`mobileActions`); das Menü des Bereichs steht in der zweiten Zeile (`secondRow`),
  höchstens sechs Hauptpunkte mit einer Unterebene, sonst Seitenleiste (KONZEPT-BAUSTEINE 2.17b, #416).
- **Seitenbreite (verbindlich, DS15, #70):** drei Stufen (#365, «Mobil» entfällt) – Darstellungsoptimiert
  1152 px (Vorgabe), Breit 1536 px, Voll. Ausrichtung nach KONZEPT-TOKENS 4.3a (`viewWidthClass`, `viewAlignClass`).
  Höchststufe je **Seitenart** (#215): Info-Seiten bis Breit, Arbeitsseiten (Eingaben, Formulare, Detailseiten,
  Tabellen, Listen) bis Voll, schmale Seiten (Anmeldung, Konto) immer 1152 px. Gilt für alle Module, auch ohne
  EduKSX-Plattform (KONZEPT-TOKENS 4.3).
- **Sitemap (Pflicht, #206):** Jedes Modul mit Oberfläche hat `/sitemap` (EduKSX-Architektur KONZEPT-MODULVORLAGE §4.5,
  Regeln S1–S7), gebaut mit `Sitemap` und `buildSitemap` aus den Menüdaten (KONZEPT-BAUSTEINE §2.72); im Menü der Person
  steht «Sitemap» zwischen «Hilfe» und «Abmelden».
- **Lesebreite:** Fliesstext höchstens `max-w-prose` (65 Zeichen); Tabellen, Listen und Kacheln dürfen breiter sein.
- **Raster 4 px.** Abstände: innerhalb eines Bausteins `gap-1`/`gap-2`, zwischen Bausteinen `gap-4`, in Karten
  `p-4`/`p-6`, **zwischen Abschnitten** `gap-6`/`gap-8` (bzw. `space-y-8`). Seitenrand auf dem Handy `p-4`, ab
  Tablet `p-6`, Desktop `p-8`.
- **Seitenkopf:** Titel `typo-h1` (eine `h1` je Seite), darunter ein Satz in `text-muted-foreground`, rechts die
  Hauptaktion der Seite. Überschriften ohne Sprung (h1 → h2 → h3).
- **Seitenleiste** und Desktop-Navigation über die Variante `desk:` (nicht Handy), nicht über `sm:`.
- **Leere Zustände** sagen, warum nichts da ist, und bieten den nächsten Schritt an («Noch keine Begriffe.
  Begriff anlegen»).

### 4.1 Fusszeile (BESCHLOSSEN 07.12.2026, #123; Darstellung 24.12.2026, #277)

Alle Module verwenden `AppFooter` aus `@eduksx/ui`, auf **jeder** Seite (nicht nur auf der Startseite). Vorbild ist die
Fusszeile von EduKSX-Glossary.

- **Aufbau:** links Version und Links, getrennt mit « · »; rechts die Signatur «Developed by MarKusSXCH» mit Wortmarke
  `developer` und Link auf `https://markussx.ch/eduksx` (KONZEPT-MARKE §3.3; abschaltbar nach M4, kein Arbeitgeber).
- **Position und Breite:** bleibt bei langen Seiten unten sichtbar (`sticky`, Vorgabe), mit Linie oben und
  Seitenhintergrund; der Inhalt hat dieselbe Breite wie der Seiteninhalt (`widthClassName={viewWidthClass(view)}`).
  Die Fusszeile verdeckt keinen Inhalt: sie steht im Fluss am Ende der Seite, nicht `fixed`.
- **Pflichtlinks in dieser Reihenfolge** (Texte fest, `FOOTER_LABELS`):

  | # | MV8 | Text | Ziel | Prop |
  | --- | --- | --- | --- | --- |
  | 1 | W1 | Version X.Y.Z | Versionsseite des Moduls («Das ist neu») | `version`, `versionHref` |
  | 2 | W5 | Hilfe | Hilfe in Einfacher Sprache | `helpHref` |
  | 3 | W6 | Datenschutz | Datenschutzhinweise der Instanz | `privacyHref` |
  | 4 | W7 | Rechtliches | Nutzungsbedingungen und Lizenzangaben | `legalHref` |
  | 5 | W8 | Impressum | eigene Seite, Angaben zur Betreiberin | `imprintHref` |
  | 6 | W2 | API | API-Beschreibung, `/api/docs` | `apiHref` |
  | 7 | W3 | Entwickler | Entwicklerhinweise, öffentlich | `developerHref` |
  | 8 | W4 | KI-Hinweise | Nutzung mit KI-Werkzeugen | `aiHref` |
  | – | – | *modulspezifisch* | z. B. Text prüfen, Administration, Sitemap | `links` |
  | 9 | W10 | z. B. «Daten CC BY 4.0» | Lizenz der Daten; ohne Freigabe sagt der Text das, Ziel «Rechtliches» | `dataLicense`, `dataLicenseUrl` |
  | 10 | W11 | GitHub Pages | Übersichtsseite des Repositorys | `pagesUrl` |
  | 11 | W9 | Quellcode (AGPL-3.0) | Quellcode **der laufenden Version** (Tag), AGPL-3.0 §13 | `sourceUrl`, `sourceLicense` |
  | 12 | W12 | Ko-fi | Sponsorseite; nur ein einfacher Link, nichts von fremden Servern | `sponsorUrl` |
  | 13 | W13 | Fehler melden | Issue-Formular des Moduls | `issuesUrl` |

  Fehlt eine Adresse, entfällt der Link; ein Modul ohne Pflichtlink vermerkt das als Abweichung (KONZEPT-MARKE §8).
- **Handy** (ohne `desk:`): eingeklappt eine Zeile – Signatur, rechts Kurzversion «vX.Y.Z» und Ausklapp-Knopf. Der Knopf ist ein
  `IconButton` mit `aria-expanded` und `aria-controls` («Version und Links anzeigen» / «… ausblenden») und öffnet
  Version und Links **über** der Zeile; er bleibt dabei am selben Ort. **Tablet und Desktop** (`desk:`): immer ausgeklappt, kein Knopf.
- **Links** (Glossary-Stil, kompakt, Entscheid Markus 24.12.2026): Linkfarbe `link`, unterstrichen beim Zeigen; als
  Fliesstext mit Zeilenhöhe 24 px (Abstand der Klickziele, WCAG 2.5.8), ein Linktext wird nie getrennt. Der Text der
  Fusszeile besteht nur aus Links, darum genügt die Farbe (WCAG 1.4.1). Fokus sichtbar; interne Links über
  `linkComponent` (z. B. Inertia); externe Links (Datenlizenz, GitHub Pages, Quellcode, Ko-fi, Fehler melden) öffnen in
  neuem Tab.
- **Alle 13 Punkte sind Pflicht** (EduKSX-Architektur KONZEPT-MODULVORLAGE §4.7, MV8, beschlossen 20.12.2026; #236).
  Für Oberflächen, die nur Entwickler:innen zum Testen dienen, genügen Version, Datenschutz, Impressum, Quellcode und
  Fehler melden (MV8-O1).
- **Beta-Stempel** (Wunsch Markus 07.12.2026): Jeder Build vor der stabilen Version zeigt seine Stufe als Stempel
  hinter der Version (`StageBadge`, Text «Beta», «Alpha» oder «RC», auch auf dem Handy neben «vX.Y.Z»); im Text der
  Version `0.7.0-beta` (`versionWithStage`). Die Stufe setzt der Build (`AppFooter stage="beta" build="<commit>"`),
  der kurze Commit steht im Tooltip. Erst die stabile Version (`stage="stabil"` oder leer) kommt ohne Stempel.
- **Version-Box in der Seitenleiste** (BESCHLOSSEN 08.12.2026, DS31, #174): Module mit Seitenleiste dürfen
  **zusätzlich** unten in der Seitenleiste eine Version-Box zeigen (`SideNavVersion`); die Fusszeile bleibt trotzdem
  Pflicht. Inhalt: Symbol `Tag`, «Version X.Y.Z», daneben der kurze Commit in `font-mono` (`translate="no"`), darunter
  die Stufe als Text («Developer Release», «Beta», «RC»; Tooltip mit Anzahl Änderungen seit der letzten Version und
  Zielversion) und bei Bedarf ein Hinweis zum Betrieb (z. B. «Prototyp»). Gestrichelter Rahmen, Text klein und
  gedämpft; die ganze Box ist ein Link auf die Versionsseite. In der eingeklappten Leiste entfällt sie.
  Die Signatur «Developed by MarKusSXCH» darf im Kopf der Seitenleiste stehen, in der Fusszeile bleibt sie trotzdem.

### 4.2 Module mit Seitenleiste (BESCHLOSSEN 08.12.2026, DS31, #174)

Module mit Hauptmenü in der Seitenleiste (`SideNav`, KONZEPT-BAUSTEINE 2.17a) dürfen die Kopfzeile verschlanken:

- **Seitenleiste oben:** Modul-Icon (`SideNavHeader` mit `module`, Pflicht, #361), Wortmarke des Moduls bzw. Logo der Instanz (M3) und darunter der Name der Organisation.
- **Seitenleiste unten:** Sprachwahl und Person (Benutzermenü mit Profil, Einstellungen, Abmelden).
- **Kopfzeile** bleibt auf allen Seiten, aber ohne Wortmarke, Sprache und Person. Von links: Knopf «Menü ein-/
  ausblenden», Breadcrumbs (2.17); rechts Suche (DS23, Pflicht), Ansicht, Farbschema, Kontrast, Modulwechsel.
- **Handy:** Die Seitenleiste ist im Seitenpanel; damit Wortmarke und Person ohne Öffnen erkennbar bleiben, zeigt die
  Kopfzeile dort zusätzlich das Modul-Icon links (`ModuleSymbol`, Link zur Startseite).
- Module **ohne** Seitenleiste (z. B. öffentliche Leseseiten) behalten die volle Kopfzeile nach §4.

## 5. GUI-Profile nach Modul- und Ansichtsart (DS12, Idee #23)

Nicht jede Oberfläche braucht dasselbe. Das Profil ergibt sich aus der **Modulart** und der **Art der Ansicht**; es
ist eine Regel für die Gestaltung, keine Technik (kein Attribut, keine eigenen Tokens).

**Modulart**

| Modulart | Beispiele | Schwerpunkt |
| --- | --- | --- |
| **Intern** (eine Organisation) | Intranet, Stundenplan, Einsatzplanung | angemeldete Personen, häufige Nutzung: Effizienz, Tastenkürzel, Tabellen erlaubt |
| **Öffentlich** | Glossary, Codex | ohne Anmeldung, seltene Nutzung: Lesbarkeit, Suche zuerst, wenig Bedienelemente |
| **Mobil** | Stempeluhr | Handy zuerst, Daumenbedienung: grosse Ziele, eine Aufgabe je Bildschirm |

**Art der Ansicht**

| Ansicht | Zweck | Dichte und Bausteine |
| --- | --- | --- |
| **Webseite** | Inhalte lesen und finden | luftig, Lesebreite, Ansicht Darstellungsoptimiert; Tabellen nur für echte Tabellendaten |
| **Anwendung** | Aufgaben erledigen | normale Dichte, Breit erlaubt; Formulare, Tabellen, Dialoge |
| **Administration** | Einstellungen, Listen, Rechte pflegen | **dichter und komplexer erlaubt**: Knöpfe `sm`, Tabellen mit Filtern, Seitenleiste, Ansicht Breit oder Voll |

**Regeln je Kombination**

| | Webseite | Anwendung | Administration |
| --- | --- | --- | --- |
| **Intern** | Startseite, Mitteilungen: Kacheln und Listen | Kern des Moduls: Tabellen, Formulare | volle Werkzeuge |
| **Öffentlich** | Kern des Moduls: Suche, Lesebreite, kaum Knöpfe | nur für angemeldete Beitragende (z. B. Vorschläge) | nur für Redaktion und Admin |
| **Mobil** | entfällt oder nur Info | eine Aufgabe je Bildschirm, Hauptaktion unten erreichbar, Knöpfe `lg` | auf dem Desktop, nicht mobil optimiert |

Für alle Profile gleich: Kopfzeile, Farben, Bausteine, Texte, Barrierefreiheit und Pflicht-Ansichten. Ein Profil
erlaubt nur, die Dichte und die Auswahl der Bausteine anzupassen.

## 6. Texte und Tonalität (BESCHLOSSEN, KONZEPT-MARKE §10; EMPFOHLEN wo vermerkt)

- **Sprache:** Deutsch für die Schweiz (`de-CH`): «ss» statt «ß», Datum `TT.MM.JJJJ`, Zeit `HH:MM:SS`, Zahlen mit
  Apostroph als Tausendertrennzeichen und Dezimalpunkt (1’250.50, wie `Intl.NumberFormat("de-CH")`).
- **Ton:** sachlich, freundlich, kurz; nicht belehrend, nicht werblich. Fachbegriffe nur, wo sie helfen, sonst
  Alltagssprache.
- **Anrede (EMPFOHLEN):** möglichst ohne direkte Anrede formulieren («Eintrag gespeichert», «Passwort vergessen?»).
  Wo eine Anrede nötig ist, gilt die des Moduls; sie wird im Modul einheitlich gehalten.
- **Knöpfe:** Verb im Infinitiv, möglichst ein Wort («Speichern», «Löschen», «Begriff anlegen»); nie «OK» oder
  «Ja/Nein».
- **Rückfragen:** Titel als Frage mit dem Gegenstand («Begriff löschen?»), Text mit der Folge («Der Begriff und sein
  Verlauf werden gelöscht.»), Knopf mit dem Verb («Löschen»).
- **Fehlermeldungen:** was passiert ist und was zu tun ist, ohne Schuldzuweisung und ohne Technik («Die E-Mail-Adresse
  fehlt ein @. Bitte prüfen.»); Feldfehler direkt beim Feld.
- **Erfolg:** kurz, im Perfekt bzw. Partizip («Gespeichert.»).
- **Leere Zustände und Hinweise:** ein Satz, dann der nächste Schritt.
- **Keine Entscheidnummern, Issue-Nummern oder internen Begriffe** in Anzeigetexten.
- **Status eines Moduls** nur wie freigegeben («In Entwicklung», «Öffentliche Beta» mit Datum); keine erfundenen
  Termine oder Funktionsversprechen.
- **Übersetzung:** Im Code stehen deutsche Texte; übersetzt werden auch Tooltips, Platzhalter, `aria-label` und `alt`.
  Daten (Namen, Titel, Inhalte) werden nicht übersetzt und mit `translate="no"` geschützt.

### 6.1 Schuljahr (BESCHLOSSEN 06.12.2026, #74, DS18: verbindlich für alle Module mit Schuljahren)

| Form | Schreibweise | Verwendung |
| --- | --- | --- |
| kurz | **SJ 27/28** | Tabellen, Namen, Knöpfe, Filter (z. B. «Einschulung SJ 27/28») |
| lang | **Schuljahr 2027/28** | Titel, Fliesstext, Dokumente, PDFs |

Nicht: «27/28», «SJ 2027/28», «2027–2028», «Schuljahr 27/28». Zwischen «SJ» bzw. «Schuljahr» und der Zahl steht ein
geschütztes Leerzeichen.

- **Speichern:** nur das **Startjahr** als ganze Zahl (`2027` für 2027/28), nie Text.
- **Stichtag** (ab wann ein Datum zum neuen Schuljahr gehört): **je Modul einstellbar, Vorgabe 1. August**. Der Admin
  entscheidet **einmalig je Modul**, woher er kommt: aus der eigenen Einstellung oder – wenn vorhanden – aus einem
  zentralen Modul mit Schuljahresdaten (holen oder abgleichen; bei Abweichung zeigt das Modul sie dem Admin an).
  Ohne zentrales Modul gilt die eigene Einstellung; die Regel setzt keine EduKSX-Plattform voraus.
- **TypeScript:** `formatSchoolYear(start, 'kurz' | 'lang')`, `schoolYearOf(datum, stichtag)`,
  `parseSchoolYear(text)` aus `@eduksx/ui`.
- **PHP (Muster, kein eigenes Paket):** in PHP-Modulen gleich umsetzen und mit denselben Testfällen prüfen:

```php
/** Schuljahr nach EduKSX-UI Guideline §6.1 (DS18). */
final class SchoolYear
{
    public static function format(int $start, string $style = 'kurz'): string
    {
        $two = fn (int $n): string => str_pad((string) ($n % 100), 2, '0', STR_PAD_LEFT);

        return $style === 'lang'
            ? "Schuljahr\u{00A0}{$start}/".$two($start + 1)
            : "SJ\u{00A0}".$two($start).'/'.$two($start + 1);
    }

    /** Startjahr zu einem Datum; Stichtag aus der Einstellung des Moduls (Vorgabe 1. August). */
    public static function of(\DateTimeInterface $date, int $month = 8, int $day = 1): int
    {
        $local = \DateTimeImmutable::createFromInterface($date)->setTimezone(new \DateTimeZone('Europe/Zurich'));
        $y = (int) $local->format('Y');
        $after = (int) $local->format('n') > $month
            || ((int) $local->format('n') === $month && (int) $local->format('j') >= $day);

        return $after ? $y : $y - 1;
    }
}
```

Testfälle (TS und PHP): 2027 → «SJ 27/28» / «Schuljahr 2027/28»; 2099 → «SJ 99/00»; 31.07.2027 → 2026; 01.08.2027 →
2027; 15.01.2028 → 2027; Stichtag 16.08.: 10.08.2027 → 2026, 16.08.2027 → 2027.

## 7. Prüfen vor dem Merge

- Testseite bzw. Modul in allen Pflicht-Ansichten, hell und dunkel, in jedem mitgelieferten Theme angeschaut.
- Nur mit Tastatur bedienbar, Fokus immer sichtbar, Zoom 200 % ohne waagrechtes Scrollen (ausser Tabellen).
- `npm run check`: Kontrastprüfung und axe-core («serious»/«critical» lassen die CI scheitern, DS7).
- Texte nach §6, Knöpfe nach §3, Farben nach §2.

## 8. Verlauf

- 31.12.2026: §3 vier Bausteine ergänzt (#475–#478), Regel 4 gilt auch für den Stil Glas (#463).
- 27.12.2026: §3.1 vier Regeln aus den Modulen (#445).
- 08.12.2026: §4.1 Version-Box in der Seitenleiste zusätzlich erlaubt; §4.2 Module mit Seitenleiste (#174, DS31).
- 07.12.2026: §4.1 Beta-Stempel hinter der Version (`StageBadge`).
- 24.12.2026: §4.1 Darstellung der Fusszeile im Glossary-Stil, kompakt, für alle Module (#277, Entscheid Markus).
- 07.12.2026: §4.1 Fusszeile mit `AppFooter` und Pflichtlinks (#123); Hilfe und Fehler melden Pflicht (Entscheid Markus).
- 22.11.2026: Angelegt (#28) mit GUI-Profilen (#43, DS12).
