# Lückenliste: externer Komponentenkatalog (#145)

Stand: 2026-12-07 · Status: **BESCHLOSSEN** (DS29, Entscheid Markus 07.12.2026)

Markus hat am 07.12.2026 einen allgemeinen Komponentenkatalog eingebracht (ChatGPT, rund 580 Einträge in 20
Bereichen, dazu Seitenmuster und Grundlagen). Er wurde mit dem Stand von `@eduksx/ui` verglichen. Ergebnis:

- **Übernommen als Regel:** Zustände (KONZEPT-MARKE 5.4, DS26), Ebenen und Druck (KONZEPT-TOKENS §5a/§5b, DS27),
  Bildvergleichstests (TESTSEITE §5d, DS27), Seitenmuster (DS28, Meilenstein 0.8.0).
- **Vorgezogen:** Planner- und KI-Bausteine (DS29, Meilenstein 0.9.0, #150–#156).
- **Alles Übrige ist eine Lücke, kein Auftrag.** Gebaut wird erst, wenn ein Modul den Baustein braucht. Dann kommt
  der Eintrag mit dem Modul als Issue in einen Meilenstein; die Spalte «Gebraucht von» wird nachgeführt
  (siehe auch «Verwendet in», #134).
- **Nicht vorgesehen:** eigene Pakete je Bereich (ein Paket `@eduksx/ui`, DS3), wählbare GUI-Stile (DS20), Schrift von
  rechts nach links (UEBERNAHME-INTRANET-GUI «Später»), reine Layout-Hilfen, die Tailwind schon abdeckt (Box, Flex,
  Stack, Grid, Spacer, Container).

Die Liste wird vor jedem neuen Meilenstein gesichtet, zusammen mit den Ideen.

Stand 08.12.2026: Die Einträge «0.9.0» sind gebaut (KONZEPT-BAUSTEINE 2.53–2.59, Testseite Gruppen «Planner» und «KI»).

Stand 08.12.2026 (später): Abgleich mit EduKSX-Prototyp und nochmals mit dem INTRANET (Auftrag Markus, DS32). Was mehrere
Module brauchen oder im INTRANET schon allgemein vorhanden war, ist jetzt gebaut (**0.10.0**, #183–#187,
KONZEPT-BAUSTEINE 2.60–2.71, KONZEPT-OBERFLAECHE §3.16). Die Stempeluhr von EduKSX-Time bleibt im Modul (nur dort
gebraucht).

Abkürzungen: **da** = in `@eduksx/ui` vorhanden · **0.7.0** = Bausteine aus dem INTRANET (#136–#139) · **0.8.0** =
Seitenmuster (#146–#149) · **0.9.0** = Planner und KI (#150–#156) · **0.10.0** = Fachbausteine aus den Prototypen und Rest INTRANET (#183–#187).

## Abgleich je Bereich

| Bereich | Vorhanden oder geplant | Lücke (bei Bedarf) | Gebraucht von |
| --- | --- | --- | --- |
| 1 Layout & Container | Kopf- und Fusszeile (da), Seitenpanel, Geteilte Ansicht, Scrollbereich, Karten (0.7.0), Kacheln/Bento (`TileGrid`, da), Arbeitsfläche mit Fenstern (`Workspace`, da) | Grössenverstellbare Bereiche, Masonry, Seitenverhältnis (INTRANET «Später») | |
| 2 Navigation | Modulwechsel (da), Befehlspalette (da, DS23), Dock (da), Menü, Tabs, Seiten, Schrittanzeige, Kontextmenü, Aufklappen (0.7.0) | Baumnavigation, Mega-Menü, Brotkrümel, Inhaltsverzeichnis/Scrollspy, Navigation unten auf dem Handy, Navigationsleiste mit Symbolen | |
| 3 Buttons & Aktionen | Button, IconButton (da), Knopfgruppe (0.7.0) | Split-Button, Kopieren-Knopf als eigener Baustein, Werkzeugleiste, gebaut 0.17.0: Leiste für die Auswahl `SelectionBar`, Export-Menü `ExportMenu` (#390); Löschen mit Rückfrage `DeleteButton` (0.10.0) | |
| 4 Formulare | Field, Input, Textarea, Select, Checkbox (da); Eingabegruppe, Dropdown, Optionsfelder, Schalter, Auswahl mit Suche, Mehrfachauswahl, Datumsauswahl, Datei hochladen, Schieberegler, Fragebogen (0.7.0) | Zeit- und Datumsbereich (0.9.0 geprüft: Termin hat Von/Bis und mehrtägig; eigener Bereichs-Baustein weiter bei Bedarf), Kennzeichen-Eingabe; gebaut 0.17.0: Personenauswahl mit Treffern vom Server (`Combobox`, `MultiSelect` mit `onSearch`, #388), Einmal-Code `OneTimeCodeInput` (#374); Passwortstärke, Adresse, Farbwahl, Unterschrift, Regel-/Formel-Editor | |
| 5 Daten & Tabellen | Table, StatCount, Verlauf, bearbeitbare Tabelle `DataTable`, `EmptyState` (da); Tabellen, Typografie, Eintrag, Badges/Avatar, Akkordeon, Fortschritt, Diagramme, Zeitleiste, Codeblock, Begriff (0.7.0); Liste mit Detail (0.8.0); Diff (0.9.0, KI) | Baum-Tabelle, Pivot, virtuelle Liste, Kanban (da: `AssignBoard`, seit 0.17.0 mit Plätzen und Sperren, #392), JSON-Ansicht, Vergleichstabelle; gebaut 0.10.0: Soll/Ist/Saldo `TargetActual`, Markdown, Kurzbezeichnung `FitLabel`, Rechtsverweis und Gesetzesansicht | Staffing, Time, Codex |
| 6 Rückmeldung & Status | Alert (da), Meldungen, Rückfrage, Banner, Ladezustände (0.7.0); Leer, Lädt, Wartet, Offline als Zustände (DS26) | Hintergrundaufträge, Konfliktlösung (Dialog); gebaut 0.16.0: Wartungsseite (#324); gebaut 0.10.0: Glocke `NotificationBell`, Abgleich `SyncStatus` | Sign, Time |
| 7 Dialoge & Overlays | Dialog, AlertDialog, Tooltip (da); Popover, Vorschaukarte, Seitenpanel (0.7.0) | Vollbild-Dialog, Bildbetrachter (Lightbox), geführte Tour | |
| 8 Suche & Filter | Befehlspalette mit Treffern (da, DS23); Suchtreffer (0.8.0); gespeicherte Ansichten, Filter je Spalte, Spaltenauswahl und Gruppieren (da, `DataTable`) | Abfrage-Editor; gebaut 0.17.0: aktive Filter `FilterChips` (#390), A–Z-Leiste `AlphabetBar` (#393) | |
| 9 Dashboards & Diagramme | Cockpit, ProgressRing, TrendLine (da); Diagramme (0.7.0) | weitere Diagrammarten (Heatmap, Sankey, Karte …) nur mit Bedarf und geprüfter Bibliothek | |
| 10 Kalender & Planung | Zeitstrahl-Regeln (DS24); Kalenderansichten, Termine, Zeitstrahl/Ressourcen, Stundenplan (0.9.0) | Buchungskalender, Schichtplan, Gantt | EduKSX-Planner |
| 11 Editoren | – | Rich-Text/Markdown-Editor, Code-Editor, Versionsverlauf, Kommentare, Whiteboard | |
| 12 Dateien & Medien | Datei hochladen (0.7.0) | Dateivorschau/PDF-Ansicht (im Modul), Galerie, Karussell (INTRANET «Später»), Bildzuschnitt; gebaut 0.17.0: QR-Code `QrCode` (#374); gebaut 0.10.0: Ordnerbaum und Dateiliste `FolderTree`/`FileList` | Sign |
| 13 Prozesse & Workflows | Schrittanzeige, Fragebogen (0.7.0); Assistent (0.8.0) | Checkliste, Aktivitäts-/Audit-Log, Workflow- und Regel-Editor; gebaut 0.10.0: Freigabeweg `ApprovalFlow`, Prüfergebnis `CheckResults`, Eingang `TaskInbox`, Funktionendiagramm `ResponsibilityMatrix` | EduKSX-Flow, Staffing, Sign, Time |
| 14 Benutzer & Berechtigungen | – (Anmeldung über EduKSX-Ident) | Benutzermenü, Profil, Rollen- und Rechtematrix, Teilen-Dialog, Einladen | EduKSX-Ident |
| 15 Kommunikation | KI-Unterhaltung (0.9.0, gemeinsame Teile mit Chat) | Kommentar-Verlauf, Posteingang, Anwesenheit, Reaktionen, Kontaktkarte | |
| 16 KI | Unterhaltung, Nachvollziehbarkeit, Datenschutz und Freigabe (0.9.0) | Modell-/Agentenauswahl, Tokenverbrauch, KI-Nutzungsübersicht, KI-Richtlinien | EduKSX-AI |
| 17 Einstellungen | Farbschema, Ansicht, Kontrast, Fenster «Erscheinungsbild» mit Theme, Dichte, Bewegung, Transparenz (da, DS20–DS22); Einstellungen (0.8.0) | Sprache, Benachrichtigungen, Tastenkürzel-Übersicht | |
| 18 Drag & Drop | Drag & Drop mit Liste, Tafel, Dateiablage, Spalten (0.7.0) | Zoom/Verschieben einer Fläche, Rückgängig/Wiederholen, Ebenen- und Objektpanel | |
| 19 Administration & Integrationen | Test-UI Core: `MailConnections` (da, #129), `SystemStatus` (da, #479); Import/Export (0.8.0) | Verbindungs-Assistent, Feldzuordnung (mit Import/Export prüfen), Log-Ansicht, Webhooks, Sicherung; gebaut 0.10.0: Seitenmuster Entwickler mit `ApiEndpoint` | EduKSX-Core, alle Module |
| 20 Hilfe & Recht | Fusszeile mit allen Pflichtlinks nach MV8 (da, `AppFooter`) | gebaut 0.17.0: Fehlerseiten 403/404/419/500 `ErrorPage` (#395); Willkommen/Onboarding, Neuigkeiten-Dialog, Kontexthilfe, Info-Dialog | |

## Grundlagen und Seitenmuster aus dem Katalog

| Katalog | Stand in EduKSX-UI |
| --- | --- |
| Design Tokens, Farben, Typografie, Abstände, Rahmen, Schatten, Animation, Breakpoints | da (KONZEPT-TOKENS, `tokens/tokens.json`) |
| Z-Index-System | DS27, KONZEPT-TOKENS §5a (#142) |
| Theme Engine, Icon-System | da (DS10, DS11, DS20; KONZEPT-MARKE) |
| Barrierefreiheit, Fokus, Tastatur, Touch | da (WCAG 2.1 AA, axe-core DS7, Regeln je Baustein) |
| i18n / l10n | Texte Deutsch mit Übersteuerung, Formate `DD.MM.YYYY` (da); Sprachkonzept UEBERNAHME-INTRANET-GUI §4 |
| RTL | nicht vorgesehen |
| Druck | DS27, KONZEPT-TOKENS §5b (#143) |
| Komponentenzustände | DS26, KONZEPT-MARKE 5.4 (#141) |
| Doku, Spielwiese | da (Testseite und GUI-Tester, DS13/DS25) |
| Visuelle Regressionstests | DS27, TESTSEITE §5d (#144) |
| Seitenmuster | Startseite und Tabelle (DS24); Liste, Detail, Liste mit Detail, Formular, Assistent, Einstellungen, Suchtreffer, Import/Export (DS28, 0.8.0); übrige Muster (Kanban, Kalender, Audit, Monitoring …) bei Bedarf |
| Paketaufteilung `@edux/*` | nicht vorgesehen (DS3: ein Paket `@eduksx/ui`) |
