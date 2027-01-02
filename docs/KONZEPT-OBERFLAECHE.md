# Konzept: Erscheinungsbild und Bedienmuster (aus dem Prototyp GUI-EX)

Stand: 2026-12-06 (0.5.0) · Status: **BESCHLOSSEN** 06.12.2026 (DS20–DS24, zehn Entscheide von Markus)

Gilt für alle EduKSX-Module (Verbindlichkeit siehe `AGENTS.md` und `KONZEPT-MARKE.md` §1). Die Regeln stammen aus dem
Prototyp EduKSX-Experience (GUI-EX 0.6.0, Repo EduKSX-Prototyp, `prototypen/gui-ex`) und sind hier vollständig
ausformuliert; der Prototyp ist nicht die Quelle. Farben und Marke: `KONZEPT-MARKE.md`; Tokens, Ansicht (DS15),
Farbschema (DS16) und Kontrastmodus (DS19): `KONZEPT-TOKENS.md` §4; Profile (DS12): `GUIDELINE.md` §5.

## 1. Ziel

Zwei Dinge sind getrennt:

- **Erscheinungsbild** – wie es aussieht: Schalter, die die Person wählt und die in jedem Modul gleich wirken.
- **Bedienmuster** – wie man arbeitet: Ansichten je Art der Arbeit, die ein Modul passend zu seinen Daten anbietet.

Es gibt nicht *ein* Layout für alles (GUI-EX, 24.11.2026): eine Befehlszeile eignet sich nicht zum Bearbeiten von
Tabellen, eine Tabelle nicht für den Tagesüberblick auf dem Handy.

**Nichtziele:** keine frei konfigurierbaren Layouts je Person; keine
zweite Akzentfarbe neben dem Theme; keine parallelen Oberflächen je Modul.

## 2. Erscheinungsbild (DS20–DS22)

### 2.1 Ebenen

| Ebene | Werte | Speicher (`localStorage`) | Attribut | Ort | Wer legt fest |
| --- | --- | --- | --- | --- | --- |
| Farbschema (DS16) | Hell / Dunkel / Wie System | `eduksx:farbschema` | Klasse `dark` | Kopfzeile | Person |
| Ansicht (DS15) | Darstellungsoptimiert / Breit / Voll | `eduksx:ansicht` | – | Kopfzeile | Person |
| Kontrast (DS19) | aus / an | `eduksx:kontrast` | `data-kontrast="an"` | Kopfzeile | Person |
| Theme = Akzent (DS11, DS20) | EduKSX - Orange (Vorgabe), - Blau, - Violett, - Neutral, Themes der Organisation | `eduksx:theme` (neu, #107) | `data-theme` | Fenster «Erscheinungsbild» | Organisation gibt frei, Person wählt daraus |
| Stil (DS20, #287) | Klassisch (Vorgabe) / Campus / Bühne / Clay / Glas | `eduksx:stil` (`klassisch`/`campus`/`buehne`/`clay`/`glas`) | `data-stil` | Fenster «Erscheinungsbild» | Modul oder Organisation gibt vor und frei, Person wählt daraus |
| Modul-Symbole (#287) | Wie Stil (Vorgabe) / Klar / Campus 2D / Bühne / Clay | `eduksx:modul-symbole` (`stil`/`klar`/`campus-2d`/`buehne-flach`/`clay`) | `data-symbole` | Fenster «Erscheinungsbild» | Person |
| Dichte (DS21) | Kompakt / Normal (Vorgabe) / Komfortabel | `eduksx:dichte` | `data-dichte` | Fenster «Erscheinungsbild» | Person |
| Animationen reduzieren (DS22) | aus / an | `eduksx:bewegung` = `aus` | `data-bewegung="aus"` | Fenster «Erscheinungsbild» | Person |
| Transparenz deaktivieren (DS22) | aus / an | `eduksx:transparenz` = `aus` | `data-transparenz="aus"` | Fenster «Erscheinungsbild» | Person |
| Ausrichtung der Seite (DS37, #212) | Automatisch (Vorgabe) / Zentriert / Links | `eduksx:ausrichtung` (`auto`/`center`/`start`) | – (Klasse am Seitenbereich) | Fenster «Erscheinungsbild», auf Wunsch zusätzlich Kopfzeile | Person; Regel KONZEPT-TOKENS 4.3a |

- **Speicher:** nur im Browser, feste Werte, kein Cookie, nicht im Konto, ohne Personenbezug (wie DS15/DS16); läuft
  ohne EduKSX-Plattform. Die Vorgabe der Organisation ist der Startwert. Fehlt ein Schlüssel, gilt die Vorgabe.
- **Kein Aufblitzen:** `colorSchemeInitScript()` setzt alle Attribute vor dem ersten Zeichnen, mit strenger CSP die Datei
  `@eduksx/ui/startskript.js` (KONZEPT-TOKENS §4.4, #496).
- **Fenster «Erscheinungsbild»** (Baustein `AppearanceDialog`): Stil, Modul-Symbole, Theme, Dichte, Ausrichtung der Seite, Animationen, Transparenz und der Knopf
  «Auf Vorgabe zurücksetzen». Alles wirkt sofort. Öffnet über einen Knopf in der Kopfzeile und über die Suche (§3.1).
- **Stil** (Formensprache neben dem Theme, Entscheid 25.12.2026, ändert DS20): Start mit **Klassisch** (heute),
  **Campus** (Vorgabe Modul-Symbole Campus 2D) und **Bühne**; dazu **Clay** (freigegeben 27.12.2026, Variante «ruhiger»); **Glas** (freigegeben 31.12.2026, #463); Papier ist nicht vorgesehen.
  Status: Erledigt (Umsetzung freigegeben 25.12.2026, «Alles auf einmal»), Regeln in §2.1a. Bausteine verwenden nur Tokens
  (Flächen, Schatten, Rundung, Abstände). Ein Stil darf nie den Farbschema-Schalter sperren («immer dunkel»), die Schrift
  nur bei Titeln ändern (M6) und muss die Kontrastprüfung bestehen.
- **Kein Grün und kein Rot als Hauptfarbe:** verwechselbar mit Erfolg und Fehler.

### 2.1a Stil, Modul-Symbole und Startbild (DS20, #287)

Theme = Farbe. Stil = Formen, Flächen, Schatten, Titelschrift und Bildsprache. Bedienmuster (§3) bleiben davon getrennt.

| Punkt | Regel | Status |
| --- | --- | --- |
| Technik | Je Stil ein Satz Werte in `tokens/stile.json` über denselben Bausteinen, `data-stil` am Wurzelelement oder an einem Bereich. Ein Stil setzt **keine** Farb-Tokens. Kein Baustein braucht eine eigene Fassung je Stil, ausser Modul-Symbolen und Startbild | Erledigt (0.16.0) |
| Neue Tokens | `font-title`, `radius-button`, `shadow-card`, `shadow-flat`; im Stil Klassisch gleich wie bisher | Erledigt (0.16.0) |
| Klassisch | unverändert, ohne Attribut | Erledigt (0.16.0) |
| Campus | Space Grotesk für Titel, rundere Ecken, weiche Schatten (auch Menüs und Dialoge), Verlauf Violett–Blau–Türkis als Seite, hell und dunkel (#387) | Erledigt |
| Bühne | Space Grotesk für Titel, grössere Seitentitel, runde Knöpfe, ruhige graue Seite | Erledigt (0.16.0) |
| Seitenfläche | Der Stil färbt `body`. Module mit einer eigenen deckenden Fläche über der ganzen Seite entfernen sie, sonst ist der Verlauf nicht sichtbar | Erledigt (0.16.0) |
| Schrift | Module liefern Space Grotesk selbst aus (M6). Fehlt sie, erscheint Inter | Erledigt (0.16.0) |
| Modul-Symbole | `ModuleSymbol` folgt der Wahl der Person. «Wie Stil» heisst im Stil Campus Campus 2D, im Stil Bühne die flachen Bühne-Symbole, im Stil Clay die Clay-Symbole, im Stil Glas ebenfalls Campus 2D, sonst Klar. Der Modulwechsel zeigt für Module aus dem Icon-Set das Symbol im gewählten Set, hell und dunkel (#299); für andere das Bild aus S7. Die Sets werden erst geladen, wenn sie gebraucht werden; als `data:`-Bild, die CSP des Moduls muss `img-src data:` erlauben | Erledigt (0.16.0) |
| Ein Set je Stil | Wählbar sind genau fünf Kacheln: Wie Stil, Klar, Campus 2D, Bühne, Clay (#427, Entscheide 27.12.2026). Ein gespeichertes «Campus 3D» wird zu Campus 2D | Erledigt |
| Plastische Symbole | Campus 3D und Bühne Podest sind nicht wählbar. Sie dürfen auf Internet- und Produktseiten fest gesetzt werden (`<ModuleSymbol set="campus-3d" />`, `set="buehne-podest"`), Podest ab etwa 64 px | Erledigt |
| Startbild | `PublicHero`: Text und Knöpfe in jedem Stil gleich; Bild Klassisch = Liste der Module, Campus = vier Kacheln mit Symbolen, Bühne = Bausteine in den Markenfarben, Clay = vier plastische Kacheln mit Symbolen, Glas = vier durchscheinende | Erledigt (0.16.0) |
| Vorgabe | `defaults.stil` (Modul oder Organisation), `styles` = freigegebene Stile; die Person darf wechseln. Mit nur einem Stil entfällt die Auswahl | Erledigt (0.16.0) |
| Kontrast vor Stil | Im Kontrastmodus keine Verläufe und Schatten; «Wie Stil» zeigt Klar, eine ausdrückliche Wahl der Symbole bleibt | Erledigt (0.16.0) |
| Prüfung | Jede Fläche mit jedem Theme hell und dunkel in der Kontrastprüfung (`tests/stile.test.tsx`), Testseite `EDX-UI:stil` im Bildvergleich hell, dunkel, Kontrast und Handy | Erledigt (0.16.0) |
| Clay | Variante «ruhiger»: Karten, Kacheln, Kennzahlen und Tabellen (`DataTable`) plastisch (Schatten aussen und innen, kein Rand), Felder, Knöpfe und Kennzeichen ohne Effekt; Ecken 16 px; Kopf-, Fuss- und Seitenleiste in der Seitenfläche; Schrift bleibt Inter. Auch dunkel keine eigenen Kartenfarben: Die Seite ist dunkler, damit sich die Karten abheben. Im Kontrastmodus und im Druck mit Rand | Erledigt |
| Glas | Durchscheinende Karten, Kopf-, Fuss- und Seitenleiste mit Unschärfe auf einem ruhigen Verlauf Hellblau–Violett–Apricot, dunkel Nachtblau–Violett. Deckkraft 65 % für Karten, 82 % für Leisten; Fenster, Menüs und Felder bleiben deckend. Der Verlauf ist so hell bzw. dunkel gewählt, dass graue Schrift und Links direkt darauf die Kontrastprüfung bestehen. Mit «Transparenz deaktivieren» (§2.3), im Kontrastmodus und im Druck deckend. Eigene Modul-Symbole gibt es nicht (#463) | Erledigt |

### 2.2 Dichte (DS21)

- Die Grunddichte gibt das Profil (DS12): Webseite luftig, Anwendung normal, Administration dicht. Der Schalter
  verschiebt sie um **eine Stufe**.
- Wirkt über Tokens: Abstände (`--spacing`), Zeilenhöhe von Tabellen, Polsterung von Karten und Knöpfen. Die
  Grundgrössen der Schrift (T1) bleiben; die genauen Werte je Stufe legt die Umsetzung (#107) in `tokens/tokens.json` fest.
- **Kompakt nur ab `desk`.** Auf Touch-Geräten bleiben Ziele mindestens 44 px (WCAG 2.5.8 verlangt mindestens 24 px).
- **Öffentliche Leseseiten** (Profil «Öffentlich», Ansichtsart «Webseite») ignorieren Kompakt.
- Zeilenhöhe Kompakt mindestens 32 px, damit der 3-px-Fokusrahmen des Kontrastmodus nichts überdeckt.

### 2.3 Animationen und Transparenz (DS22)

- «Animationen reduzieren» setzt alle `--duration-*` auf 0 ms – genau wie `prefers-reduced-motion`. Es genügt eines
  von beiden (ODER).
- «Transparenz deaktivieren» entfernt `backdrop-filter` und halbtransparente Flächen (z. B. Overlay hinter Dialogen wird
  deckend). Heute gibt es kaum Transparenz; der Schalter ist für spätere Bausteine vorbereitet.
- Beide wirken in jedem Theme, beiden Farbschemata und zusätzlich zum Kontrastmodus.

### 2.4 Kombinationen

Rangfolge: **Kontrast vor Stil und Theme vor Dichte.** Stil und Theme sind unabhängig voneinander.

| Kombination | Urteil | Regel |
| --- | --- | --- |
| Kontrastmodus + jedes Theme | sinnvoll | Kontrast übersteuert Rahmen, Schatten, Fokus (DS19); jedes Theme bleibt in seinem Farbton, abgedunkelt |
| Stil + jedes Theme | sinnvoll | der Stil setzt keine Farb-Tokens |
| Kontrastmodus + Stil Campus oder Bühne | sinnvoll | Formen und Titelschrift bleiben, Verläufe und Schatten entfallen |
| Kontrastmodus + Dichte Kompakt | sinnvoll | Zeilenhöhe Kompakt mindestens 32 px |
| Dichte Kompakt + Touch (Handy, Tablet) | nicht sinnvoll | Kompakt wirkt nur ab `desk` |
| Dichte Kompakt + öffentliche Leseseite | nicht sinnvoll | Seite bleibt Normal |
| Dichte Komfortabel auf dem Handy | sinnvoll | weniger Spalten, Lesebreite bleibt |
| Ansicht Voll + Dichte Komfortabel + Tabelle | sinnvoll | Tabelle nutzt die Breite, Fliesstext bleibt `max-w-prose` |
| Theme der Organisation + andere Wahl der Person | sinnvoll | nur aus den freigegebenen Themes |
| Animationen reduzieren + Systemeinstellung | sinnvoll | eines genügt |
| Druck, PDF | – | immer hell, Standard-Theme, Normal, ohne Kontrastmodus (wie DS16) |

### 2.5 Prüfung

Der GUI-Tester prüft zusätzlich zu Ansichten × Farbschema × Themes × Kontrast die Dichten Kompakt und Komfortabel.
Animationen und Transparenz brauchen keine eigene Prüfrunde.

## 3. Bedienmuster je Art der Arbeit (DS23, DS24)

Ein Modul bietet die Ansichten an, die zu seinen Daten passen (z. B. Staffing: Tabelle + Zeitstrahl; Time: Startseite
+ Tabelle für Korrekturen; Codex: Tabelle + Lesesicht). Die Suche ist überall gleich.

| Art der Arbeit | Muster | Baustein | Ansicht Mobil | Stand |
| --- | --- | --- | --- | --- |
| Schnell finden oder auslösen | Suche und Befehle (§3.1) | `CommandPalette` | Vollbild-Fenster | Pflicht, Baustein jetzt (#108) |
| Tagesüberblick, unterwegs | Startseite mit Kacheln (§3.2) | `Tile` | einspaltig, Dock unten | Baustein jetzt (#109) |
| Kennzahlen auf einen Blick | Cockpit (§3.2) | `ProgressRing`, Verlaufskurve | Ringe untereinander | Baustein jetzt (#109) |
| Planen mit Fristen und Abläufen | Zeitstrahl (§3.3) | – | senkrechte Liste | Regeln; Baustein mit Planner/Flow |
| Massendaten erfassen und korrigieren | Tabelle/Raster (§3.4) | `DataTable` | Liste mit Karten | Baustein vorhanden (`DataTable`) |
| An einzelnen Datensätzen arbeiten | Dossier mit Tabs (§3.5) | `RecordTabs`, `RecordSections`, `ProtectedValue` | Auswahlliste statt Tabs | Bausteine seit 0.17.0 (#391), Erledigt |
| Kurz ansehen oder ändern, ohne die Liste zu verlassen | Detailspalte (§3.6) | – | Blatt von unten | Regeln; Baustein bei Bedarf |
| Vergleichen, mehrere Dinge parallel | Arbeitsfläche (§3.7) | `Workspace` | entfällt | optional ab grossem Bildschirm, Baustein jetzt (#111) |

**Seitenmuster (DS28, Meilenstein 0.8.0, #146–#149):** Aufbau ganzer Seiten aus den Bausteinen, damit gleiche Aufgaben
in allen Modulen gleich aussehen und sich gleich bedienen. Die Muster sind **Vorlagen** (Beispiel auf der Testseite,
Gruppe «Seitenmuster»), keine starren Seitenbausteine; neu im Paket ist nur, was sonst jedes Modul selbst bauen müsste:
`Wizard`, `ErrorSummary`, `FormActions` mit `useUnsavedChanges`, `ColumnMapping` mit `parseCsv`/`guessMapping`
(BESCHLOSSEN 07.12.2026, O11).

| Aufgabe | Seitenmuster | Pflicht-Bausteine | Handy |
| --- | --- | --- | --- |
| Datensätze finden und auswählen | Liste (§3.8) | `PageHeader`, `SearchField`, `Item`/`Table`, `Pagination`, `EmptyState` | Karten statt Spalten, Filter im `Sheet` |
| Einen Datensatz ansehen | Detail (§3.9) | `Breadcrumbs`, `PageHeader`, `PageSection` oder `Card`, `MoreMenu` | Abschnitte untereinander, Aktionen im Menü |
| Liste durchgehen und nebenbei ansehen | Liste mit Detail (§3.10) | `SplitView`, `Item` | Detail als eigene Seite mit «Zurück» |
| Erfassen und bearbeiten | Formular (§3.11) | `Field`, `FieldGroup`, `ErrorSummary`, `FormActions` | einspaltig, Speichern unten |
| Ablauf in Schritten | Assistent (§3.12) | `Wizard` (mit `Stepper`) | Schritte untereinander |
| Einstellungen | Einstellungen (§3.13) | `SettingRow`, `Switch`, `FieldGroup`, `FormActions`, `Toast` | Gruppen untereinander |
| Suchen über alles | Suchtreffer (§3.14) | `SearchField`, `ToggleGroup`, `Item`, `Pagination` | Filter als Auswahl über der Liste |
| Überblick für den Tag | Cockpit (§3.18) | `PageHeader`, `ItemList`, `Metric`, `TrendLine`, `MeterBar` | untereinander: Zu erledigen, Kennzahlen, Diagramme |
| Ohne Anmeldung nachschlagen | Öffentliche Startseite mit Suche (§3.19) | `PublicHero`, `SearchField`, `AlphabetBar`, `Item`, `EmptyState` | Startbild kurz, Suche danach |
| Daten hinein und hinaus | Import/Export (§3.15) | `Wizard`, `FileDrop`, `ColumnMapping`, `Table`, `AlertDialog` | Zuordnung als Liste, Vorschau scrollt |

**Ansicht wechseln (Auftrag vom 26.12.2026, UI-Review A14, #396):** Beim Wechsel zwischen Ansichten derselben Daten (Liste,
Karten, Kalender, Zeitstrahl, Dichte) bleiben **Auswahl, Suche, Filter, Sortierung und nicht gespeicherte Eingaben** erhalten.
Lässt sich etwas in der neuen Ansicht nicht zeigen, sagt ein Hinweis, was fehlt. Status: Erledigt.

### 3.1 Suche und Befehle (DS23, Pflicht in jedem Modul)

- Öffnet mit `Ctrl/⌘ K`, mit `/` (nicht, wenn der Fokus in einem Eingabefeld steht) und über die Lupe in der Kopfzeile.
- Eine Eingabe («Suchen oder Befehl …») als Combobox mit Trefferliste in Gruppen (Aktionen, Datensätze, Seiten,
  Module). Ohne Eingabe: häufige Aktionen und die nächsten Aufgaben.
- Tastatur: ↑↓ wählt, Enter führt aus, Esc schliesst; der Fokus kehrt an die vorige Stelle zurück.
- Treffer liefert das Modul; gemeinsam aus `@eduksx/ui`: Farbschema, Kontrast, «Erscheinungsbild …».
- Nur Treffer, die die Person sehen darf. Ein gemeinsamer Suchdienst über alle Module ist ZU PRÜFEN (EduKSX-Core).

### 3.2 Startseite: Kacheln und Cockpit (DS24)

- **Kacheln:** grosse Kacheln mit Symbol, Titel, lebendem Inhalt (z. B. Stempeluhr, nächster Termin, offene
  Signaturen) und einer Hauptaktion. Raster je nach Breite, auf dem Handy einspaltig; Dock unten mit den drei bis fünf
  Hauptaktionen. Kein seitliches Wischen zwischen Seiten.
- **Cockpit:** Kennzahlen als Ringe, Verlaufskurve mit Soll-Linie, Schnellschalter, Aufgaben mit Fortschritt. **Kein
  fester Dunkel-Stil**: folgt Farbschema, Theme und Kontrast wie alles andere.
- Jeder Wert steht auch als Text da (nicht nur Ring oder Kurve); Status immer mit Symbol und Text.

### 3.3 Zeitstrahl (DS24)

- Bahn je Modul oder Thema, Tage als Spalten, Jetzt-Linie, Wochenende schraffiert; Zoom Woche / 2 Wochen / Monat;
  Filter je Bahn.
- Aufgaben als Karten mit Fortschrittsbalken; Klick öffnet die Detailspalte (§3.6) mit Fortschritt und abhakbaren
  Teilschritten.
- Schmal (Mobil, Darstellungsoptimiert unter `desk`): senkrechte Liste nach Datum.
- Baustein `PlannerTimeline` seit Meilenstein 0.9.0 (#152, DS29, KONZEPT-BAUSTEINE 2.55), mit Meilensteinen,
  Abhängigkeiten und Ressourcenplan (`ResourcePlan`).

### 3.4 Tabelle und Raster (DS24)

- Direkt in der Zelle bearbeiten: Enter/F2 oder Tippen, Esc bricht ab, Tab springt weiter; Pfeiltasten bewegen.
- Zeilen wählen mit Klick, Shift, Leertaste; Sammeländerung für die Auswahl.
- Geänderte Zellen sind markiert; Rückgängig, Verwerfen und Speichern sind immer sichtbar.
- Summenzeile, Prüfhinweise je Zeile (z. B. Pensum über 100 %), Statuszeile (Auswahl, Anzahl, Summen, Hinweise).
- Optional: Detailbereich oben für die gewählte Zeile, feste Ansichten mit Zählern in einer Seitenleiste, Mini-Grafiken
  und Kennzeichen (mit Text) in der Zeile, Spaltenwahl, Filter, Sortierung.
- Barrierefreiheit nach dem Grid-Muster: eine Zelle im Tab-Fokus, Pfeiltasten innerhalb.
- Mobil: keine Raster-Bearbeitung; Liste mit Karten und Bearbeiten im Formular.
- Keine neue Bibliothek ohne Prüfung von Lizenz und Pflege.

### 3.5 Dossier mit Tabs (DS24)

- Dossier: Kopf mit wenigen Kernangaben, Abschnittsmenü mit Zählern, Karten mit Feldern; leere Felder kompakt statt
  vieler «–».
- **Tabs nur für Datensätze** (Dossiers), nicht für Module oder Listen; der Start-Tab ist fest.
- Höchstens **8** offene Tabs; beim neunten rutscht der älteste nicht angeheftete nach «Zuletzt geöffnet».
- Anheften; Schliessen mit × und mit der mittleren Maustaste; Wechsel mit Alt+1–9 bzw. Pfeiltasten in der Tableiste.
- Offene Tabs stehen in der Adresse (Link teilbar, Zurück-Taste bleibt sinnvoll) und überstehen das Neuladen.
- Tabtitel wahlweise mit **Kürzel** statt vollem Namen (Bildschirm im Unterricht oder in Sitzungen sichtbar).
- Schmal: Auswahlliste «Geöffnet / Zuletzt» statt Tabs.
- **Datenschutz:** Heikle Angaben (z. B. Sozialversicherungsnummer, Geburtsdatum, Adresse, Notizen) stehen nicht im
  Klartext auf der Übersicht: je nach Rolle ausgeblendet («Keine Berechtigung») oder erst nach «Anzeigen» sichtbar.
  Jedes Anzeigen wird protokolliert (wer, was, wann). Welche Angaben je Rolle geschützt sind und wie lange das
  Protokoll bleibt, legt das Modul mit dem Datenschutz fest – ZU PRÜFEN je Modul.

### 3.6 Detailspalte (DS24)

- Kurz einen Datensatz ansehen oder ändern, ohne die Liste zu verlassen.
- Als Spalte rechts nur in den Ansichten Breit und Voll; in Darstellungsoptimiert als Seitenpanel über dem Inhalt;
  auf dem Handy als Blatt von unten.
- Esc schliesst, der Fokus kehrt zur Zeile zurück.

### 3.7 Arbeitsfläche (DS24, optional)

- Verschiebbare und vergrösserbare Fenster, Taskleiste, «Anordnen»; Elemente per Ziehen z. B. in einen Wochenkalender.
- **Nur auf dem Desktop (`desk`) in den Ansichten Breit und Voll** und nur, wenn das Modul sie anbietet; sonst gelten
  Tabs (§3.5) und Detailspalte (§3.6).
- Ganz per Tastatur bedienbar: Fenster wechseln, verschieben, schliessen; Fenster mit Titel, nicht modal.
- Baustein `Workspace` (#111): `view` = gewählte Ansicht, `fallback` = Tabs/Detailspalte des Moduls. Tastatur: Taskleiste
  mit Tab; `Alt+Bild↓` / `Alt+Bild↑` wechselt das Fenster; Griff «verschieben» bzw. «Grösse ändern» mit Pfeiltasten
  (16 px, mit Shift 64 px); − minimiert, × schliesst. Fenster bleiben innerhalb der Fläche, mindestens 240 × 160 px.
  Lage und Grösse gelten nur bis zum Neuladen (speichern kann das Modul später, falls nötig).

### 3.8 Liste (DS28, #147)

- **Aufbau:** Seitenkopf (`PageHeader`) mit Titel, Anzahl und Hauptaktion («Erfassen»); darunter Werkzeugleiste mit
  Suche, Filtern und Sortierung; dann die Liste; unten «Seite x von y» (`Pagination`).
- **Filter:** wenige häufige Filter direkt sichtbar (Auswahl), weitere in einem Seitenpanel «Filter». Gesetzte Filter
  stehen als entfernbare Kennzeichen über der Liste, mit «Alle zurücksetzen».
- **Sortierung:** Auswahl «Sortieren nach» (Liste) oder Spaltenkopf (Tabelle, §3.4); die gewählte Sortierung ist sichtbar.
- **Leerzustand:** zwei Fälle unterscheiden – «Noch keine Einträge» (mit Hauptaktion) und «Keine Treffer» (mit
  «Filter zurücksetzen»). Nie eine leere Fläche.
- **Seiten:** seitenweise, Vorgabe 25 je Seite (wählbar 25/50/100), kein endloses Nachladen (EMPFOHLEN, O14). Suche,
  Filter, Sortierung und Seite stehen in der Adresse (Link teilbar, Zurück-Taste stimmt).
- **Anzahl** der Treffer als Text, für Bildschirmleser angesagt (`role="status"`).
- **Handy:** Einträge als Karten (`Item`), Filter im Seitenpanel von unten; die Hauptaktion bleibt sichtbar.

### 3.9 Detail (DS28, #147)

- **Aufbau:** `Breadcrumbs` (Liste › Datensatz), Seitenkopf mit Titel, Status als Kennzeichen (Symbol + Text) und
  Aktionen: eine Hauptaktion («Bearbeiten»), Weiteres im Menü «…» (`MoreMenu`), Löschen zuletzt und mit Rückfrage.
- **Abschnitte** als Karten mit Überschrift; Angaben als Begriff/Wert-Liste. Leere Angaben werden zusammengefasst
  («Keine weiteren Angaben») statt vieler «–». Viele Abschnitte: Abschnittsmenü oder Reiter (`Tabs`), heikle Angaben
  nach §3.5 (Datenschutz).
- Verlauf (`HistoryList`) als letzter Abschnitt oder eigener Reiter.
- **Handy:** Abschnitte untereinander, Aktionen im Menü «…» bis auf die Hauptaktion.

### 3.10 Liste mit Detail (DS28, #147)

- Liste links, Detail des gewählten Eintrags rechts in derselben Seite (`SplitView`), Trennlinie verschiebbar.
- Nur in den Ansichten Breit und Voll bzw. ab `desk`; schmal öffnet ein Eintrag das Detail als **eigene Seite** mit
  «Zurück zur Liste» (Detailspalte §3.6 bleibt für kurzes Ansehen über dem Inhalt).
- **Bearbeiten statt ansehen (#469):** `SplitEditView`. Ohne Auswahl nutzt die Liste die ganze Breite, die Eingabe fährt beim Öffnen
  von rechts herein; die Breite wird gemerkt (KONZEPT-BAUSTEINE 2.24a). Status: Erledigt.
- Gewählter Eintrag ist markiert (`aria-current`), ↑/↓ wechselt in der Liste, Enter öffnet; die Auswahl steht in der
  Adresse. Ohne Auswahl zeigt die Detailseite «Eintrag links wählen».

### 3.11 Formular (DS28, #148)

- **Abschnitte** als `FieldGroup` mit Überschrift; einspaltig, auf breiten Bildschirmen kurze Felder nebeneinander.
- **Pflichtfelder** mit `*` und Hinweis oben «Felder mit * sind Pflicht». Freiwillige Felder nicht extra markieren.
- **Prüfen** beim Verlassen eines Felds nur, wenn schon einmal etwas drin war; sonst beim Speichern. Nach «Speichern» mit
  Fehlern: `ErrorSummary` oben bekommt den Fokus, nennt die Anzahl und verlinkt jedes Feld; das Feld zeigt den Fehler
  mit Symbol und Text (sagt, wie es richtig geht).
- **Speichern/Abbrechen** in `FormActions`: Speichern rechts als Hauptknopf, Abbrechen daneben; lange Formulare mit
  angehefteter Leiste. Erfolg als kurze Meldung (`Toast`), danach zurück zur Detailseite.
- **Ungespeicherte Änderungen:** Hinweis in der Leiste; Verlassen innerhalb des Moduls fragt «Änderungen verwerfen?»
  (`AlertDialog`), Schliessen des Tabs warnt der Browser (`useUnsavedChanges`). Kein automatisches Speichern ohne
  Hinweis (O12).

### 3.12 Assistent (DS28, #148)

- Für Abläufe mit 3–7 Schritten, die aufeinander aufbauen (Import, Einrichten, Geräteausgabe). Bis 2 Schritte: Formular.
- `Wizard`: Schrittanzeige oben, je Schritt eine Überschrift (bekommt beim Wechsel den Fokus), unten «Zurück» links und
  «Weiter» rechts. «Weiter» prüft den Schritt; Fehler stehen über dem Inhalt.
- Vor dem Abschluss eine **Übersicht** mit «Ändern» je Schritt; die Abschluss-Aktion heisst nach dem, was passiert
  («Importieren», «Ausgeben»). Abbrechen fragt nach, wenn schon etwas eingegeben ist.
- Zurück verliert keine Eingaben. Handy: Schritte untereinander, Knöpfe in voller Breite erlaubt.

### 3.13 Einstellungen (DS28, #149)

- Gruppen (`FieldGroup` bzw. Karten) mit Überschrift; je Einstellung eine `SettingRow` (Beschriftung, Hinweis, Steuerelement rechts).
- **Wann gilt eine Änderung (BESCHLOSSEN 07.12.2026, O13):** Schalter (`Switch`) und einfache Auswahl ohne Folgen gelten
  **sofort** und melden das kurz («Gespeichert», `Toast`). Gruppen mit Eingaben oder Folgen (z. B. Mailserver,
  Schuljahr wechseln) haben ein **eigenes Speichern** je Gruppe (`FormActions`) und den Hinweis auf ungespeicherte
  Änderungen. In einer Gruppe nie beides mischen.
- Persönliche Einstellungen (nur diese Person, z. B. Erscheinungsbild) und Einstellungen für alle (Modul/Schule) stehen
  getrennt und sind so beschriftet. Gefährliches («Alle Daten löschen») zuunterst in eigener Gruppe mit Rückfrage.

### 3.14 Suchtreffer (DS28, #149)

- Volle Trefferseite, wenn die Suche (§3.1, `CommandPalette`) mehr findet, als sie zeigt («Alle Treffer für …»), oder
  bei Enter ohne Auswahl.
- Suchfeld oben mit der Eingabe, darunter Filter nach Art (Alle, Personen, Dokumente, Seiten …) mit Anzahl; Treffer
  gruppiert nach Art, Suchbegriff im Treffer hervorgehoben (`<mark>`, nicht nur Farbe), Ort/Modul als Zusatz.
- Keine Treffer: Hinweis mit Vorschlägen (Schreibweise prüfen, Filter «Alle»). Nur Treffer, die die Person sehen darf.

### 3.15 Import/Export (DS28, #149)

- **Import als Assistent** (`Wizard`): 1. Datei wählen (`FileDrop`, Typ und Grösse geprüft, Vorlage zum Herunterladen),
  2. Spalten zuordnen (`ColumnMapping`, Vorschlag nach Spaltennamen, Pflichtfelder markiert), 3. Prüfen (Vorschau der
  ersten Zeilen, Zählung gültig/fehlerhaft, fehlerhafte Zeilen mit Grund), 4. Ergebnis.
- **Fehlerhafte Zeilen (BESCHLOSSEN 07.12.2026, O15):** Die gültigen Zeilen werden erst nach Rückfrage importiert
  («12 von 14 Zeilen importieren?»); die fehlerhaften lassen sich als CSV herunterladen, korrigieren und erneut importieren.
- **Alles auf einer Seite (#504, Status: Erledigt):** Statt des Assistenten genügt für kurze Listen `ListInput` (Datei oder Einfügen aus Excel,
  Zuordnung) und danach `ImportResult` für Vorschau und Ergebnis (KONZEPT-BAUSTEINE 2.102). O15 gilt gleich.
- **Export:** Format wählen (CSV mit Semikolon für Excel, später XLSX/PDF), Umfang (alle / aktuelle Auswahl / Filter),
  Spalten; Dateiname mit Modul und Datum (`eduksx-<modul>-JJJJ-MM-TT.csv`). Personendaten nur, wenn die Rolle sie sehen darf.
- Import ist rückgängig zu machen oder wird im Verlauf protokolliert (Modul entscheidet; ZU PRÜFEN je Modul).

### 3.16 Entwickler (DS32, #187)

Jedes Modul hat eine Seite **Entwickler** (in allen Modul-Prototypen vorhanden) für Schnittstellen-Nutzende und
Betrieb, hinter der Anmeldung mit passender Rolle.

- Kopf: Modulname, **Version der Schnittstelle**, Link auf die OpenAPI-Datei (3.1).
- Reiter (`Tabs`): **Schnittstelle**, **Datenmodell** (nach DB-Standard: englische Namen, deutsche Beschreibungen),
  **Anforderungen** (Pflichtenheft mit Prüfpunkten und Status).
- Schnittstelle gruppiert nach Ressource; je Aufruf `ApiEndpoint` (KONZEPT-BAUSTEINE 2.71) mit Methode als Text, Pfad,
  Berechtigung, Parametern und Beispielen (nur erfundene Daten, kopierbar).
- Eine interaktive Referenz (Scalar, Swagger UI) darf das Modul zusätzlich einbinden; sie gehört nicht in `@eduksx/ui`.

### 3.17 Versionen (#380)

Jedes Modul hat eine Seite **Versionen**. Sie ist das Ziel der Versionsnummer in der Fusszeile (`AppFooter`) und der
Version-Box in der Seitenleiste (`SideNavVersion`).

- **Installierte Version** zuoberst: Nummer, Stufe (`StageBadge`), Build und Datum; bei Vorabversionen dazu die Zahl der
  Änderungen seit der letzten Version und das Ziel.
- **«Fehler melden»** und **«Idee vorschlagen»** öffnen das Formular des Moduls mit eingetragener Version. Es überträgt
  keine Personendaten in ein öffentliches Repository.
- **«Neuerungen als Mitteilung»** (Schalter, nur Verwaltung, gilt sofort): Nach einem Release erscheinen die Punkte «Für
  Mitarbeitende» einmal als Mitteilung; Punkte mit einem Recht nur für Personen mit diesem Recht.
- **Je Version eine Karte**, neueste zuerst, mit Datum und Abschnitten aus dem CHANGELOG (`Markdown`, ohne HTML). Die
  laufende Version trägt «aktuell», Unveröffentlichtes heisst «In Entwicklung (Ziel x.y.z)».

### 3.18 Cockpit (#394)

Übersicht für den Tag, ergänzt §3.2. Auftrag vom 26.12.2026 (UI-Review, A13). Status: Erledigt.

- Reihenfolge: **Zu erledigen** (mit Frist als Text), dann höchstens **vier Kennzahlen**, dann höchstens **zwei Diagramme**.
- Jede Kennzahl führt zur gefilterten Liste dahinter. Töne gliedern nur, der Text sagt, was los ist.
- Ein Filter für die ganze Seite oben rechts; der Stand der Daten steht im Seitenkopf.
- Nichts offen: «Nichts offen» statt einer leeren Fläche. Personen-Statistiken nur mit `StatCount` (DS17).

### 3.19 Öffentliche Startseite mit Suche (#394)

Einstieg ohne Anmeldung, z. B. Glossary oder Codex. Auftrag vom 26.12.2026 (UI-Review, A13). Status: Erledigt.

- Startbild (`PublicHero`) mit einem Satz, was man hier findet; direkt darunter das Suchfeld.
- Zweiter Weg für alle, die den Begriff nicht kennen: A–Z (`AlphabetBar`) oder Themen.
- Treffer als Liste mit Kurztext; Anmelden ruhig am Schluss und in der Kopfzeile.
- **Datenschutz:** nichts von fremden Servern laden, Suchbegriffe nicht mit Personenbezug speichern.

## 4. Entscheide

| Nr. | Frage | Entscheid | Status |
| --- | --- | --- | --- |
| O1 | Wählbare Stile (Formensprache)? | vorerst keine; Tokens stilfähig halten | BESCHLOSSEN 06.12.2026 (DS20) |
| O2 | Akzent getrennt vom Theme? | nein, Theme = Akzent, nur Themes je Wortmarkenfarbe | BESCHLOSSEN 06.12.2026 (DS20) |
| O3 | Dichte als Schalter? | ja, Kompakt / Normal / Komfortabel | BESCHLOSSEN 06.12.2026 (DS21) |
| O4 | Animationen reduzieren, Transparenz deaktivieren? | beide | BESCHLOSSEN 06.12.2026 (DS22) |
| O5 | Ort und Speicher der Schalter | Kopfzeile wie heute, Fenster «Erscheinungsbild», nur Browser | BESCHLOSSEN 06.12.2026 (DS20) |
| O6 | Suche und Befehle | Baustein, Pflicht in jedem Modul | BESCHLOSSEN 06.12.2026 (DS23) |
| O7 | Startseite | Kacheln und Cockpit | BESCHLOSSEN 06.12.2026 (DS24) |
| O8 | Arbeitsfläche | optional ab grossem Bildschirm | BESCHLOSSEN 06.12.2026 (DS24) |
| O9 | Tabelle, Dossier, Detailspalte | Regeln jetzt, Bausteine bei Bedarf | BESCHLOSSEN 06.12.2026 (DS24) |
| O10 | Zeitstrahl | Regeln jetzt, Baustein mit Planner/Flow (seit 0.9.0 `PlannerTimeline`, DS29) | BESCHLOSSEN 06.12.2026 (DS24) |
| O11 | Seitenmuster: Form im Paket | Vorlagen auf der Testseite plus wenige neue Bausteine (`Wizard`, `ErrorSummary`, `FormActions`, `ColumnMapping`) | BESCHLOSSEN 07.12.2026 (DS28) |
| O12 | Ungespeicherte Änderungen | Hinweis in der Speichern-Leiste, Rückfrage beim Verlassen, kein stilles automatisches Speichern | EMPFOHLEN |
| O13 | Einstellungen: wann gilt eine Änderung | Schalter und einfache Auswahl sofort, Gruppen mit Eingaben oder Folgen mit eigenem Speichern | BESCHLOSSEN 07.12.2026 (DS28) |
| O14 | Lange Listen | seitenweise (25/50/100), kein endloses Nachladen | EMPFOHLEN |
| O15 | Import mit fehlerhaften Zeilen | gültige Zeilen nach Rückfrage importieren, Fehlerliste als CSV | BESCHLOSSEN 07.12.2026 (DS28) |

## 5. Issues

| Issue | Inhalt | Meilenstein |
| --- | --- | --- |
| #107 | Fenster «Erscheinungsbild» mit Dichte, Animationen und Transparenz | 0.5.0 |
| #108 | Suche und Befehle (`CommandPalette`) | 0.5.0 |
| #109 | Startseite: Kacheln und Cockpit | 0.5.0 |
| #110 | Dieses Konzept | 0.5.0 |
| #111 | Arbeitsfläche, optional | Funktionen |
| #146 | Konzept Seitenmuster (§3.8–§3.15) | 0.8.0 |
| #147 | Seitenmuster Liste, Detail, Liste mit Detail | 0.8.0 |
| #148 | Seitenmuster Formular und Assistent | 0.8.0 |
| #149 | Seitenmuster Einstellungen, Suchtreffer, Import/Export | 0.8.0 |
| #152 | Zeitstrahl als Baustein (§3.3) | 0.9.0 |
| #380 | Seitenmuster Versionen (§3.17) | 0.17.0 |
| #391 | Dossier: Datensatz-Reiter und geschützter Wert (§3.5) | 0.17.0 |
| #394 | Seitenmuster Cockpit und Öffentliche Startseite (§3.18, §3.19) | 0.17.0 |
| #396 | Regel zum Wechsel der Ansicht, Status §2.1a | 0.17.0 |

## 6. Verlauf

- 2026-12-31: §2.1a Stil Glas (#463).
- 2026-12-26: §3.18 Cockpit, §3.19 Öffentliche Startseite, Regel zum Wechsel der Ansicht, §3.5 mit Bausteinen; §2.1a auf dem Stand von 0.16.0, Campus nachgeschärft (#387, #391, #394, #396).
- 2026-12-26: Seitenmuster Versionen §3.17 (#380).
- 2026-12-25: §2.1a Stil, Modul-Symbole und Startbild umgesetzt (#287, DS20); Rangfolge §2.4 ergänzt.
- 2026-12-07: Seitenmuster §3.8–§3.15 (DS28, #146–#149), Entscheide O11–O15; Bausteine `Wizard`, `ErrorSummary`, `FormActions`, `ColumnMapping`; Testseite Gruppe «Seitenmuster».
- 2026-12-07: Baustein `Workspace` für die Arbeitsfläche (#111), Testseite «Workspace (Arbeitsfläche)».
- 2026-12-06: Angelegt aus dem Prototyp GUI-EX 0.6.0; zehn Entscheide von Markus (DS20–DS24, EduKSX-Architektur).
