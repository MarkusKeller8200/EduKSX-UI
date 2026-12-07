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

**Nichtziele:** keine frei konfigurierbaren Layouts je Person; keine wählbaren Stile (Formensprache) vorerst; keine
zweite Akzentfarbe neben dem Theme; keine parallelen Oberflächen je Modul.

## 2. Erscheinungsbild (DS20–DS22)

### 2.1 Ebenen

| Ebene | Werte | Speicher (`localStorage`) | Attribut | Ort | Wer legt fest |
| --- | --- | --- | --- | --- | --- |
| Farbschema (DS16) | Hell / Dunkel / Wie System | `eduksx:farbschema` | Klasse `dark` | Kopfzeile | Person |
| Ansicht (DS15) | Mobil / Darstellungsoptimiert / Breit / Voll | `eduksx:ansicht` | – | Kopfzeile | Person |
| Kontrast (DS19) | aus / an | `eduksx:kontrast` | `data-kontrast="an"` | Kopfzeile | Person |
| Theme = Akzent (DS11, DS20) | EduKSX - Orange (Vorgabe), - Blau, - Violett, - Neutral, Themes der Organisation | `eduksx:theme` (neu, #107) | `data-theme` | Fenster «Erscheinungsbild» | Organisation gibt frei, Person wählt daraus |
| Dichte (DS21) | Kompakt / Normal (Vorgabe) / Komfortabel | `eduksx:dichte` | `data-dichte` | Fenster «Erscheinungsbild» | Person |
| Animationen reduzieren (DS22) | aus / an | `eduksx:bewegung` = `aus` | `data-bewegung="aus"` | Fenster «Erscheinungsbild» | Person |
| Transparenz deaktivieren (DS22) | aus / an | `eduksx:transparenz` = `aus` | `data-transparenz="aus"` | Fenster «Erscheinungsbild» | Person |

- **Speicher:** nur im Browser, feste Werte, kein Cookie, nicht im Konto, ohne Personenbezug (wie DS15/DS16); läuft
  ohne EduKSX-Plattform. Die Vorgabe der Organisation ist der Startwert. Fehlt ein Schlüssel, gilt die Vorgabe.
- **Kein Aufblitzen:** `colorSchemeInitScript()` setzt alle Attribute vor dem ersten Zeichnen.
- **Fenster «Erscheinungsbild»** (Baustein `AppearanceDialog`): Theme, Dichte, Animationen, Transparenz und der Knopf
  «Auf Vorgabe zurücksetzen». Alles wirkt sofort. Öffnet über einen Knopf in der Kopfzeile und über die Suche (§3.1).
- **Keine Stile** (Formensprache wie «Glas», «Papier», «Neo-Dunkel»): eine Formensprache für alle. Bausteine verwenden
  trotzdem nur Tokens (Flächen, Schatten, Rundung, Abstände), damit Stile später möglich bleiben. Ein späterer Stil darf
  nie den Farbschema-Schalter sperren («immer dunkel»), nie die Schrift ändern (Inter, M6) und muss die Kontrastprüfung
  bestehen.
- **Kein Grün und kein Rot als Hauptfarbe:** verwechselbar mit Erfolg und Fehler.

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

Rangfolge: **Kontrast vor Theme vor Dichte.**

| Kombination | Urteil | Regel |
| --- | --- | --- |
| Kontrastmodus + jedes Theme | sinnvoll | Kontrast übersteuert Rahmen, Schatten, Fokus (DS19); jedes Theme bleibt in seinem Farbton, abgedunkelt |
| Kontrastmodus + Dichte Kompakt | sinnvoll | Zeilenhöhe Kompakt mindestens 32 px |
| Dichte Kompakt + Touch (Handy, Tablet) | nicht sinnvoll | Kompakt wirkt nur ab `desk` |
| Dichte Kompakt + öffentliche Leseseite | nicht sinnvoll | Seite bleibt Normal |
| Dichte Komfortabel + Ansicht Mobil | sinnvoll | weniger Spalten, Lesebreite bleibt |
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
| Massendaten erfassen und korrigieren | Tabelle/Raster (§3.4) | heute `Table`, später `DataGrid` | Liste mit Karten | Regeln; Baustein bei Bedarf |
| An einzelnen Datensätzen arbeiten | Dossier mit Tabs (§3.5) | – | Auswahlliste statt Tabs | Regeln; Baustein bei Bedarf |
| Kurz ansehen oder ändern, ohne die Liste zu verlassen | Detailspalte (§3.6) | – | Blatt von unten | Regeln; Baustein bei Bedarf |
| Vergleichen, mehrere Dinge parallel | Arbeitsfläche (§3.7) | `Workspace` | entfällt | optional ab grossem Bildschirm, Baustein jetzt (#111) |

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
- Baustein entsteht mit dem ersten Modul, das ihn braucht (EduKSX-Planner oder EduKSX-Flow).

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
| O10 | Zeitstrahl | Regeln jetzt, Baustein mit Planner/Flow | BESCHLOSSEN 06.12.2026 (DS24) |

## 5. Issues

| Issue | Inhalt | Meilenstein |
| --- | --- | --- |
| #107 | Fenster «Erscheinungsbild» mit Dichte, Animationen und Transparenz | 0.5.0 |
| #108 | Suche und Befehle (`CommandPalette`) | 0.5.0 |
| #109 | Startseite: Kacheln und Cockpit | 0.5.0 |
| #110 | Dieses Konzept | 0.5.0 |
| #111 | Arbeitsfläche, optional | Funktionen |

## 6. Verlauf

- 2026-12-07: Baustein `Workspace` für die Arbeitsfläche (#111), Testseite «Workspace (Arbeitsfläche)».
- 2026-12-06: Angelegt aus dem Prototyp GUI-EX 0.6.0; zehn Entscheide von Markus (DS20–DS24, EduKSX-Architektur).
