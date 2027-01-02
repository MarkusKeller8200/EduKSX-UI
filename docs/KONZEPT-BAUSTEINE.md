# Konzept: Grundbausteine (#27)

Stand: 2026-11-22 (0.2) · Status: **UMGESETZT** (im Beta-Test)

Gilt für alle EduKSX-Module (Verbindlichkeit: `AGENTS.md`, `KONZEPT-MARKE.md` §1). Vorbild sind die Bausteine aus dem
INTRANET (`UEBERNAHME-INTRANET-GUI.md` §5, Nummern in Klammern); Farben und Zustände nach `KONZEPT-MARKE.md` 5.2–5.4
und 6.2, Grössen nach `KONZEPT-TOKENS.md`.

Stufen nach `KONZEPT-VORLAGE.md`: **BESCHLOSSEN** (mit Datum), **EMPFOHLEN**, **OFFEN**, **ZU PRÜFEN**.

## 1. Ziel

Die ersten Grundbausteine in `@eduksx/ui`, damit Module Knöpfe, Formulare, Tabellen, Dialoge und Hinweise nicht mehr
selbst bauen (Auftrag Markus 22.11.2026, Issue #27).

**Nichtziele:** bearbeitbare Tabelle mit Filtern und Excel-Bedienung (später eigener Baustein), Auswahl mit Suche,
Mehrfachauswahl, Datumsauswahl, Optionsfelder, Schalter, Toast (eigene Issues); Musterseite (#15, eigener Thread).

## 2. Bausteine

Jeder Baustein: Farben nur über Tokens, hell und dunkel, ganz mit Tastatur bedienbar, sichtbarer Fokusrahmen
(`outline` 2 px in `ring`), Texte auf Deutsch als Vorgabe und per Eigenschaft übersteuerbar (Übersetzung im Modul).
Jedes Element trägt `data-slot` (z. B. `data-slot="button"`), damit Musterseite und Tests es finden.

### 2.1 Button (2.1) – `Button`, `IconButton`, `buttonClasses()`

| Variante (`variant`) | Deutsch | Aussehen | Verwendung |
| --- | --- | --- | --- |
| `default` | Hauptknopf | Orange als Fläche, dunkle Schrift (nie weiss) | eine Hauptaktion je Bereich |
| `secondary` | Nebenknopf | helles Orange, braune Schrift | weitere Aktion mit Gewicht |
| `outline` | Umriss | Rahmen `input`, Fläche `background` | Abbrechen, neutrale Aktionen |
| `ghost` | Text | nur Schrift, Fläche beim Darüberfahren | Werkzeugleisten, Symbol-Knöpfe |
| `destructive` | Gefahr | Rot als Fläche, Schrift `destructive-contrast` | Löschen, Unumkehrbares |
| `link` | Link | funktionales Blau, **immer unterstrichen** | Navigation im Text |

- **Grössen** (`size`): `sm` 32 px, `default` 36 px, `lg` 40 px (16 px Schrift), `icon` 36 × 36, `icon-sm` 32 × 32,
  `icon-xs` 28 × 28 (nur innerhalb einer Umschalter-Leiste).
  Alle über dem Mindestziel 24 × 24 px (WCAG 2.5.8).
- **Zustände** (KONZEPT-MARKE 5.4): Normal · Hover (Fläche heller bzw. dunkler gemischt) · Fokus (Ring) · Gedrückt
  (Fläche stärker gemischt) · Deaktiviert (`disabled`, 50 % Deckkraft) · Lädt (`loading`: Ladeanzeige, bleibt
  fokussierbar, `aria-busy` und `aria-disabled`, löst nichts aus) · Umschalter (`aria-pressed`, gewählte Option als
  Fläche in `primary`, kein Ring; Kontrastmodus ergänzt eine Kontur). Die Mischung `color-mix(in srgb, …)` ist so gewählt, dass die Schrift in jedem Zustand mind. 4,5 : 1
  behält; der Test rechnet das hell und dunkel nach.
- `type="button"` ist Vorgabe (kein ungewolltes Absenden). Symbol vor dem Text mit `icon={…}` (Lucide, 16 px).
- **`IconButton`** (nur Symbol): `label` ist Pflicht und wird `aria-label` **und** Tooltip (KONZEPT-MARKE 6.2); das
  Symbol ist `aria-hidden`; `pressed` für Umschalter.
- **Umschalter-Leiste** (`TOGGLE_GROUP_CLASSES`, `data-slot="toggle-group"`): Fläche `muted`, 36 px hoch, innen 4 px
  Abstand, Optionen `icon-xs`. So sind alle Knöpfe einer Kopfzeile 36 px hoch (`ViewWidthToggle`,
  `ColorSchemeToggle`, `FullscreenButton`, `ContrastToggle`, Knöpfe `default`).
- **Links, die wie Knöpfe aussehen:** `<a className={buttonClasses({ variant: 'outline' })}>`.

**Je nach Breite ausblenden (#439, Status: Erledigt):** `className="hidden sm:inline-flex"` wirkt direkt am Baustein, eine Hülle
ist nicht nötig. `cn` lässt dafür die Anzeigeart des Bausteins weg, sobald in einer späteren Angabe `hidden` steht; bei
`IconButton` geht die Klasse an die Hülle des Tooltips, damit keine Lücke bleibt. Gilt für alle Bausteine, die `className` mit `cn` übernehmen.

### 2.1a Textaktion (#443) – `TextButton`, `textButtonClasses()`

Ergänzt Fehlendes direkt neben der Angabe («Zuweisen», «Ergänzen»). Unterstrichen ist nur der Text, nicht das Symbol;
mindestens 32 px hoch, sichtbarer Fokus. Links, auch mit dem Link-Baustein eines Routers, erhalten dieselbe Gestalt mit
`textButtonClasses()`. Eigener Baustein statt Änderung an `Button variant="link"`, damit bestehende Links im Text ihre
Höhe behalten. Experimenteller Einstieg. Status: Erledigt.

### 2.2 Tooltip (4.1) – `Tooltip`

- Erscheint beim Darüberfahren (nach 300 ms) und sofort beim Fokussieren; bleibt, solange die Maus darauf liegt;
  Esc schliesst ihn, ohne den Fokus zu verschieben (WCAG 1.4.13).
- Ergänzender Text wird per `aria-describedby` vorgelesen; wiederholt er nur den Namen (Symbol-Knopf), bleibt er
  stumm (`describe={false}`).
- Nur Zusatzinformation: nichts, was man zum Bedienen zwingend braucht, keine Links darin. Auf Touch-Geräten gibt es
  keinen Hover – darum hat jeder Symbol-Knopf zusätzlich sein `aria-label`.
- **Am Rand** (#276) verschiebt er sich seitlich in den sichtbaren Bereich (Fenster bzw. scrollende Leiste) und wechselt
  ohne Platz auf die andere Seite. Er macht die Seite nie breiter.

### 2.3 Formularfelder (2.3, 2.5) – `Field`, `Input`, `Textarea`, `NativeSelect`, `Checkbox`, `Label`, `FieldHint`, `FieldError`

```tsx
<Field label="E-Mail" hint="Adresse der Schule" error={fehler} required>
    <Input type="email" />
</Field>
```

- `Field` verbindet Beschriftung (`for`/`id`), Hinweis und Fehler (`aria-describedby`, `aria-invalid`,
  `aria-errormessage`) automatisch; `required` und `disabled` gehen an das Feld.
- **Reihenfolge:** Beschriftung, Hinweis, Feld, Fehler. Beschriftung immer sichtbar – der Platzhalter ersetzt sie nie.
- **Nebeneinander** (#276): `FieldRow` (`columns` 2–4) stellt Beschriftung, Hinweis, Feld und Fehler in gemeinsame
  Zeilen (Subgrid); Felder bleiben bündig, auch wenn nur eines einen Hinweis hat. Auf dem Handy untereinander.
- **Grau** sind nur gesperrte und schreibgeschützte Felder. Eigene Felder mit `FIELD_CONTROL_CLASSES` setzen dafür
  `data-readonly`.
- **Pflicht:** `*` hinter der Beschriftung (für Bildschirmleser `required` am Feld). Formulare mit Pflichtfeldern
  erklären `*` einmal oben («* Pflichtfeld»).
- **Fehler** immer mit Symbol und Text, beginnt für Bildschirmleser mit «Fehler:»; der Text sagt, was falsch ist und
  wie es richtig geht. Feldrahmen dann rot (`destructive`).
- **Rahmen** `input` mit mind. 3 : 1 zum Hintergrund (WCAG 1.4.11), beim Darüberfahren `muted-foreground`, beim
  Fokus `ring`; gesperrt und nur lesen mit Fläche `muted`.
- **Schrift im Feld:** 16 px auf dem Handy, ab `md` 14 px – übernommen aus dem INTRANET, weil iOS bei Feldern unter
  16 px beim Antippen hineinzoomt (Ergänzung zu T1).
- **Auswahl:** vorerst das Auswahlfeld des Browsers (`NativeSelect`), mit `placeholder="Bitte wählen"` als leere erste
  Wahl (bei Pflichtfeldern nicht wählbar). Auswahl mit Suche folgt als eigener Baustein.
- **Kontrollkästchen** (`Checkbox`): natives Kästchen in Akzentfarbe, Beschriftung rechts und anklickbar,
  `indeterminate` für «teilweise gewählt». Für sofort wirksame Einstellungen später den Schalter verwenden.

### 2.4 Tabelle (3.1, einfache Tabelle) – `Table`, `TableCaption`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableEmpty`

- Echte Tabellen-Elemente; `TableCaption` benennt die Tabelle (oben, sichtbar). Spaltenköpfe `scope="col"`.
- **Breite Tabellen** scrollen in ihrem Bereich, nicht die Seite (WCAG 1.4.10). Die Tabelle misst selbst, auch nach einer Änderung von
  Fenster oder Inhalt: Nur wenn sie seitlich scrollt, ist der Bereich per Tab erreichbar und wird angesagt (WCAG 2.1.1).
  `scrollLabel` gibt ihm einen Namen, sonst heisst er «Tabelle, seitlich verschiebbar» (#501, Status: Erledigt).
- **Andere breite Inhalte** (Tabellen aus Markdown, Formeln, Schemas) erhalten denselben Rahmen mit `WideContent` (experimentell).
  `CodeBlock` verhält sich gleich.
- **Sortieren:** `TableHead sort="asc|desc|none" onSort={…}` macht den Kopf zum Knopf mit Pfeil und setzt `aria-sort`;
  das Sortieren selbst macht das Modul.
- **Zahlen** mit `numeric` rechtsbündig und gleich breiten Ziffern. **Gewählte Zeile** (`selected`): Fläche `accent`
  plus Balken links (nicht nur Farbe). **Leer:** `TableEmpty` mit «Keine Einträge.».
- Schrift 14 px (T1), Zeilen ohne feste Höhe (Text darf umbrechen).

**Ohne Treffer (#450, Status: Erledigt):** `TableEmpty onReset` zeigt «Suche und Filter zurücksetzen». Nur übergeben, wenn Suche oder Filter der Grund
sind; danach setzt das Modul den Fokus ins Suchfeld.

### 2.4a Bearbeitbare Tabelle (3.1, #138) – `DataTable`

Grundlage ist die Personenliste. Die einfache `Table` (2.4) bleibt für kurze Listen ohne Bearbeiten.
- **Werkzeugleiste:** Suche über alle sichtbaren Spalten (ohne Akzente, Gross/Klein egal), «Ansicht» (gespeicherte
  Spalten, Sortierung, Filter), «Spalten» (ein-/ausblenden, mindestens eine bleibt), «Export» (sichtbare Zeilen und
  Spalten als CSV mit Semikolon, UTF-8 mit BOM für Excel), «Rückgängig». Anzahl «x von y Zeilen» und Auswahl werden
  angesagt (aria-live).
- **Filter je Spalte** unter dem Kopf: Text enthält; Zahl auch mit Vergleich (`>5`, `<=3`, `=80`, Apostroph erlaubt);
  Auswahl genau («Alle» = kein Filter).
- **Sortieren:** Klick im Kopf auf → ab → aus; Umschalt+Klick fügt eine Stufe hinzu (höchstens drei, Nummer neben
  dem Pfeil); `aria-sort` am Kopf. Zahlen numerisch, Text nach de-CH.
- **Bearbeiten** (mit `onRowsChange`): Tabelle als `grid`, eine Zelle im Tab-Ablauf (roving tabindex).
  Pfeile, Pos1/Ende (mit Ctrl ganz oben/unten) wählen; Enter, F2, Doppelklick oder direkt lostippen bearbeitet;
  Enter speichert und geht nach unten (Umschalt nach oben), Tab nach rechts, Esc bricht ab; Entf leert; Ctrl/⌘ Z
  macht die letzten 50 Änderungen rückgängig. Spalten mit `editable: false` sind gesperrt.
- **Auswahl** (`selectable`): Kästchen je Zeile mit Namen, Kopf-Kästchen «alle sichtbaren» (teilweise = gemischt).
- **Farbige Werte** (`colors` je Spalte) als `ValueBadge` (2.39). Kopfzeile bleibt beim Scrollen stehen, der Bereich
  scrollt in sich (höchstens 32 rem hoch). Mit `scroll="page"` (#311) wächst die Tabelle mit der Seite; ihr Kopf klebt
  unter `--kopf-hoehe`, solange nichts seitlich scrollen muss. Kleben darunter weitere Leisten (Breadcrumbs), setzt
  das Modul `--tabelle-oben`.
- **Gruppen** (`groupKeys`, #274): Auswahl «Gruppieren»; Zwischenzeilen mit Name und Anzahl, als Knopf auf- und
  zuklappbar (`aria-expanded`). Sortieren wirkt in der Gruppe; ist nach der Gruppenspalte sortiert, dreht das die Gruppen.
  Mit `groupsCollapsed` (#311) sind sie anfangs zu.
- **Spaltenbreiten** (`resizable`): Splitter am Kopf (`role="separator"`): ziehen, Pfeiltasten 16 px, mit Umschalt 64 px;
  Doppelklick oder Enter passt an den Inhalt an. «Spalten» › «Breiten zurücksetzen». `width` je Spalte ist
  ein Richtwert (#305): Bei wenig Platz wird die Spalte schmaler, höchstens bis zu ihrem Inhalt.
- **Merken** (`storageKey`): Breiten, Sortierung und die Spalte der Gruppierung im Browser unter
  `eduksx:tabelle:<name>`, ohne Personenbezug. Auf- und zugeklappte Gruppen werden nicht gemerkt, weil ihre Namen
  Personendaten sein können.
- **Werkzeugleiste in einer Zeile** (#305): eigene Filter mit `toolbarStart` direkt nach der Suche, eigene Knöpfe mit
  `toolbar` am Ende. Reicht die Breite nicht, bleiben von «Gruppieren», «Spalten» und «Export» nur die Symbole; erst
  danach bricht die Leiste um. `exportable={false}` blendet den Export aus, Pflicht bei Listen, die niemand als Datei
  mitnehmen soll. Das ersetzt keine Prüfung der Rechte.
- **Liste und Karten** (`layout="list" | "cards"`, #312): gleiche Einträge, gleiche Suche, Sortierung und Gruppen.
  Titel, Felder und Knöpfe kommen aus den sichtbaren Spalten; je Spalte legt `card` (`title`, `field`, `hidden`) den Platz
  fest, eigener Inhalt mit `renderCard` und `renderItem`. Sortieren und Filter stehen hinter «Anzeige».
- **Sortierung von aussen** (`sort`, `onSortChange`, #312): z. B. für ein Ansichtsmenü; sie wird dann nicht gemerkt.
- **Handy** (#304): Jede Zeile erscheint als Karte; sichtbar sind nur die Suche und «Anzeige» (Sortieren, Gruppieren,
  Filter, Felder, Export, eigene Knöpfe). Bearbeitbare Tabellen bleiben Tabelle, `mobileLayout` ändert die Vorgabe.
  Lange Listen zeigen 25 Einträge und den Knopf «Weitere anzeigen», damit das Seitenende erreichbar bleibt.
- **Stehende Spalten** (`pin: 'left' | 'right'`): Schlüsselspalte links, Aktionen rechts; auf dem Handy nur links.
- **Freier Inhalt** (`cell`), eigener Wert zum Sortieren (`sortValue`), Knopfspalte (`action`: ohne Sortieren, Filter,
  Suche und Export). **Viele Zeilen:** die ersten 80 sofort, der Rest in Schritten.
- **Bereiche wie in Excel** (#382, in jeder bearbeitbaren Tabelle): Ziehen, Umschalt+Klick, Umschalt+Pfeile oder Ctrl/⌘ A
  wählen; Ctrl/⌘ C und V kopieren und einfügen, auch von und nach Excel. Ein Wert füllt den ganzen Bereich, ein Block
  wiederholt sich, wenn er mehrfach hineinpasst. Ctrl/⌘ D füllt nach unten, Entf leert, Ctrl/⌘ Y wiederholt. Was
  nicht in die Spalte passt (kein Datum, unbekannte Auswahl), bleibt weg und wird gezählt gemeldet (`role="status"`).
- **Datum und Mehrfachauswahl** (`type: 'date' | 'multi'`, #382): Datum eintippen oder mit Alt+Pfeil runter im Kalender wählen,
  Mehrfachauswahl als Liste mit Häkchen. Werte: `JJJJ-MM-TT` oder `null` und `string[]`.
- **Neue Zeile** (`createRow`): Knopf und Kontextmenü; sie hebt Suche und Filter auf, damit die leere Zeile sichtbar ist.
  Einfügen über das Ende hinaus hängt Zeilen an.
- **Filter mit Bedingungen** (`filterBuilder`): je Bedingung Spalte, Vergleich und Wert, verknüpft mit UND oder ODER. Leer,
  zwischen, heute, diese Woche (ab Montag), dieser und letzter Monat, dieses Jahr. Unvollständige Bedingungen zählen nicht.
- **Spalten verschieben und fixieren** (`reorderable`): Kopf ziehen, Alt+Pfeil links/rechts, Kontextmenü oder Knöpfe unter
  «Spalten». Reihenfolge und Fixierung werden mit `storageKey` gemerkt.
- **Eigene Ansichten** (`onViewsChange`): Name vergeben, wählen, löschen (mit Rückfrage). Das Modul speichert sie auf dem
  Server bei der Person, nicht im Browser: Filter können Personendaten enthalten.
- **Kontextmenü** (2.23): Rechtsklick, langes Drücken, Umschalt+F10 oder Menütaste auf Zelle und Spaltenkopf; eigene Einträge
  mit `rowMenu`. Dieselben Aktionen stehen immer auch sichtbar zur Verfügung (Knöpfe, «Spalten», `MoreMenu` in der Zeile).
- **Laden und Fehler** (#389, DS26): `loading` zeigt beim ersten Laden Platzhalterzeilen, beim Nachladen bleiben die Zeilen
  stehen. `error` meldet den Fehler über der Tabelle mit «Nochmals versuchen» (`onRetry`); geladene Zeilen bleiben sichtbar.
- **Seite für Seite vom Server** (`server`, #389): für grosse Listen und Personendaten. Der Browser erhält nur die sichtbare
  Seite (Datenminimierung); Suche, Filter, Sortierung und Seite gehen als Anfrage (`DataTableQuery`) an das Modul, beim
  Tippen nach 0,3 Sekunden. Ohne Gruppen und Export, weil beides alle Zeilen braucht; einen Export macht dann der Server.
  «Alle auswählen» gilt für die sichtbare Seite. Der Server prüft die Rechte bei jeder Anfrage selbst.
- **Seite steuert, Tabelle zeigt** (#359): `searchable`, `filterable` und `columnPicker` auf `false` blenden Suche, Filterzeile und
  «Spalten» einzeln aus; mit `search` kommt der Suchtext von aussen, damit nie zwei Suchfelder dastehen.
  `onVisibleRowsChange` meldet die gefilterten Zeilen in der angezeigten Reihenfolge, z. B. für einen eigenen Export.
- **Gruppen von aussen** (`groups`, #359): Titel, Reihenfolge und Zeilen bestimmt das Modul, z. B. «Heute» vor «Diese Woche».
  Eine Zeile darf in mehreren Gruppen stehen; was in keiner steht, folgt unter «Ohne Gruppe». Ausgewählt und gemeldet wird
  jede Zeile einmal.
- **Umbruch** (`wrap` je Spalte, #359): Lange Texte brechen in der Zelle um, statt mit «…» zu enden.
- **Aus dem INTRANET noch offen** (nach Bedarf): Sortieren-Dialog mit drei Stufen (Umschalt+Klick kann dasselbe).
- **Ohne Treffer** (#450, Status: Erledigt): «Suche und Filter zurücksetzen» unter dem Text, sobald Suche, Filter oder Bedingungen gesetzt sind; ohne sie
  steht «Keine Einträge.» ohne Knopf. Schränkt die Seite selbst ein, übergibt sie `filtered` und `onResetFilters`. Der Fokus
  geht ins Suchfeld, ohne Suchfeld auf die Tabelle.

### 2.5 Dialog (4.1) – `Dialog`

- Natives `<dialog>` mit `showModal()`: Seite dahinter gesperrt, Fokus bleibt im Dialog, Esc schliesst; der Baustein
  ergänzt Titel (`aria-labelledby`), Beschreibung (`aria-describedby`), Klick daneben schliesst, «Schliessen» oben
  rechts als Symbol-Knopf, Fokus zurück auf den auslösenden Knopf.
- Gesteuert (`open`, `onOpenChange`); Knöpfe im `footer`, Hauptaktion zuletzt (rechts), auf dem Handy untereinander
  mit der Hauptaktion oben. Breiten `sm` 384, `md` 512 (Vorgabe), `lg` 672 px; auf dem Handy volle Breite mit Rand.

### 2.6 Rückfrage (4.2) – `AlertDialog`

- Für Löschen und unumkehrbare Schritte: `role="alertdialog"`, **schliesst nicht mit Klick daneben**, Fokus zuerst
  auf «Abbrechen», Esc gilt als Abbrechen.
- Titel als Frage («Eintrag löschen?»), Beschreibung mit der Folge, Bestätigungsknopf als Verb («Löschen»);
  `tone="destructive"` (Vorgabe, roter Knopf) oder `default` (z. B. «Freigeben»).
- `onConfirm` darf ein Promise liefern: Knopf zeigt «lädt», Dialog schliesst nach Erfolg und bleibt bei Fehler offen.

### 2.7 Hinweisbox (4.1) – `Alert`

- Varianten `info`, `success`, `warning`, `destructive` mit festem Symbol (Lucide `Info`, `CircleCheck`,
  `TriangleAlert`, `CircleAlert`), Titel in der Statusfarbe auf der hellen Statusfläche, Text in `foreground`,
  Balken links. Für Bildschirmleser beginnt die Box mit der Art («Warnung: …»).
- `announce` nur für Hinweise, die nach einer Aktion erscheinen: Fehler und Warnung als `alert` (sofort), Erfolg und
  Info als `status` (höflich). Mit der Seite geladene Hinweise werden nicht angesagt.
- Optional `action` (Knopf zur Behebung) und `onDismiss` (Symbol-Knopf «Hinweis schliessen»).
- Ein Wort, das nicht in die Spalte passt, wird umgebrochen und ragt nicht über den Rahmen (#316).

### 2.8 Kleinzahl in Statistiken (#73, DS17) – `StatCount`, `StatCountLegend`

**Verbindlich für jedes Modul, das in Statistiken Personen zählt** (Entscheid Markus 06.12.2026; Vorschlag aus
EduKSX-Registry U33). Läuft ohne EduKSX-Plattform.

| Wert | Anzeige | Bildschirmleser |
| --- | --- | --- |
| 0 | `0` | «0» |
| 1 bis Schwelle − 1 | `< 5` | «weniger als 5» |
| sekundär unterdrückt (würde eine Kleinzahl rückrechenbar machen, z. B. über Totale oder Differenzen) | `–` | «ausgeblendet» |
| ab Schwelle | Zahl, `de-CH` (1’250) | Zahl |

- **Schwelle:** Vorgabe **5**; ein Modul darf eine andere Schwelle in seinem Konzept festlegen (`threshold`).
- **Unterdrücken im Backend:** Kleinzahlen und sekundär unterdrückte Werte verlassen den Server nie als Zahl; der
  Baustein erhält `{ suppressed: 'small' }` bzw. `{ suppressed: 'secondary' }`. Die sekundäre Unterdrückung (Totale,
  Differenzen, Filter) rechnet das Modul.
- **Legende Pflicht:** `StatCountLegend` unter jeder Statistik mit Kleinzahlregel; der Tooltip (`title`) ist nur Zusatz.
- **Jede Ausgabe:** Die Regel gilt auch für Druck, PDF und Export. Ob ein Modul überhaupt exportiert, entscheidet sein
  Konzept (Registry: kein Export, AD18).
- Nur für Zählungen von Personen; Nutzungszahlen ohne Personenbezug (z. B. Aufrufe im Glossary) brauchen die Regel nicht.

### 2.9 Erscheinungsbild (#107, DS20–DS22) – `AppearanceButton`, `AppearanceDialog`, `useAppearance`

- Knopf «Erscheinungsbild» (Lucide `Palette`) in der Kopfzeile neben Farbschema, Kontrast und Ansicht; öffnet das
  Fenster mit Theme, Dichte, «Animationen reduzieren», «Transparenz deaktivieren» und «Auf Vorgabe zurücksetzen».
- `defaults` = Vorgabe von Organisation bzw. Modul, `themes` = freigegebene Themes (DS11). Gespeichert nur in
  `localStorage` (`eduksx:theme`, `eduksx:dichte`, `eduksx:bewegung`, `eduksx:transparenz`); fehlt ein Schlüssel, gilt
  die Vorgabe. Mehrere Stellen einer Seite und andere Tabs bleiben gleich (Ereignis `eduksx:erscheinungsbild`).
- Öffentliche Leseseiten setzen `data-dichte-fest` am Inhalt. Regeln: `KONZEPT-OBERFLAECHE.md` §2.

### 2.10 Suchen und Befehle (#108, DS23) – `CommandPalette`, `CommandPaletteButton`, `filterCommands`

- Pflicht in jedem Modul: Knopf «Suchen» (Lupe) zuerst in der Kopfzeile; `Ctrl/⌘ K` und `/` (ausser beim Tippen)
  öffnen das Fenster, ebenso das Ereignis `eduksx:suche-oeffnen`.
- Einträge (`CommandItem`) mit Gruppe, Titel, Hinweis, Suchwörtern, optional Symbol; leere Eingabe zeigt die
  Vorschläge (`suggested`). Alle Wörter müssen passen (Titel, Hinweis, Suchwörter, Gruppe).
- Bedienung: Pfeiltasten, Pos1/Ende, Enter, Escape; Muster Combobox mit Liste (ARIA). Handy: Vollbild mit
  «Schliessen», ab sm zentriert. `APPEARANCE_COMMAND` öffnet das Fenster «Erscheinungsbild».
- Regeln: `KONZEPT-OBERFLAECHE.md` §3.1.

### 2.11 Startseite (#109, DS23) – `Tile`, `TileGrid`, `Dock`, `ProgressRing`, `TrendLine`

- Kacheln: `TileGrid` (eine Spalte, ab sm automatisch ab 16rem), `Tile` mit Titel, Symbol, Inhalt und Link über die
  ganze Kachel (Zielgrösse mind. 44 px) oder eigener Aktion. `Dock`: höchstens fünf Aktionen unten auf Handy und
  Tablet, ab desk ausgeblendet; aktuelle Seite fett mit Balken (nicht nur Farbe).
- Cockpit: `ProgressRing` (Wert/Maximum, Text in der Mitte, Beschreibung als Text) und `TrendLine` (Verlauf mit
  optionalem Sollwert, «Werte als Text» zum Aufklappen). Kein fester Dunkel-Stil, Farben aus Theme und Farbschema.
- Regeln: `KONZEPT-OBERFLAECHE.md` §3.2.

### 2.12 Banner (aus dem INTRANET, #139) – `Banner`

Hinweis über die ganze Breite oben auf der Seite: Wartung, Prototyp, neue Version. Arten Info, Warnung, Erfolg, immer
mit Symbol und Text; benannter Bereich (`role="region"`, Name = Art). Optional mit Aktion und «Banner schliessen» (das
Modul merkt sich das Schliessen). Höchstens ein Banner je Seite. Für Rückmeldungen auf eine Aktion: Hinweisbox oder
Toast.

### 2.13 Ladezustände (#139) – `Spinner`, `Skeleton`, `SkeletonText`

Spinner für kurze Wartezeiten (sagt «Wird geladen» einmal an, `role="status"`), auch im Knopf (`Button loading`).
Platzhalter in der Form des Inhalts für Listen, Karten und Tabellen; stumm (`aria-hidden`), der ladende Bereich trägt
`aria-busy`. Bei «weniger Bewegung» dreht und pulsiert nichts. Der Inhalt ersetzt die Platzhalter ohne Springen.

### 2.14 Popover (#139) – `Popover`

Kleines Fenster an einem Knopf für Hilfe, Filter oder eine kurze Auswahl, nicht modal. Öffnen per Klick, Enter oder
Leertaste; der Fokus springt ins Fenster (`role="dialog"` mit Namen), der Knopf meldet `aria-expanded`. Schliessen mit
Esc, Klick daneben oder einem Knopf darin («Übernehmen»); danach Fokus zurück zum Knopf. Längere Inhalte: Dialog oder
Seitenpanel. Am Rand rückt das Fenster in den sichtbaren Bereich; fehlt auf der gewünschten Seite der Platz, öffnet es
gegenüber (#326).

### 2.15 Vorschaukarte (#139) – `HoverCard`

Kleine Vorschau beim Darüberfahren (500 ms Verzögerung) oder Fokussieren eines Links, z. B. einer Person. Nur
Zusatzinformation ohne Bedienelemente; der Link führt immer zur ganzen Seite. Bleibt, solange die Maus darauf liegt,
schliesst mit Esc (WCAG 1.4.13). Für Bildschirmleser Beschreibung des Links. Am Rand wie das Popover (#326).

### 2.16 Kurze Meldungen (#139, ergänzt B3) – `ToastProvider`, `useToast`

Bestätigung nach einer Aktion, ohne die Arbeit zu unterbrechen («Gespeichert», «Gelöscht – Rückgängig»). Bereich
«Meldungen» unten rechts (Handy: unten über die Breite), höchstens drei, neueste unten. Verschwindet nach 6 s und hält
bei Maus oder Fokus an (WCAG 2.2.1); Fehler bleiben, bis sie geschlossen werden. Erfolg und Hinweis höflich
(`status`), Warnung und Fehler sofort (`alert`). Nie der einzige Ort einer wichtigen Angabe.

Die **Rückfrage** (2.6) erfüllt die Regeln des INTRANET bereits: schliesst nicht mit Klick daneben, Fokus zuerst auf
«Abbrechen», Esc gilt als Abbrechen.

### 2.17 Menü (aus dem INTRANET, #136) – `SideNav`, `DropdownMenu`, `MoreMenu`, `Breadcrumbs`, `NavMenu`

- **Seitenleiste** (`SideNav`): Hauptmenüs mit eigener Farbe und Symbol, Untermenüs aufklappbar (`aria-expanded`), der
  aktive Eintrag mit `aria-current="page"` und Markierung links. Die Gruppe mit dem aktiven Eintrag ist beim Laden
  offen. Auf dem Handy liegt die Seitenleiste im Seitenpanel von links. Ausführlich in 2.17a.
- **Aktionsmenü** (`DropdownMenu`, ARIA «Menu Button»): Aktionen zu einer Zeile oder Seite. Enter, Leertaste oder Pfeil
  runter öffnen (Pfeil hoch: letzter Eintrag), im Menü Pfeil hoch/runter, Pos1/Ende und Anfangsbuchstabe, Enter wählt,
  Esc schliesst; der Fokus geht zurück an den Knopf. **Gefährliches zuletzt:** rot (`destructive-foreground`, #307) und mit Trennlinie, der Baustein
  sortiert selbst (`orderMenuItems`); Löschen fragt danach mit der Rückfrage (2.6) nach. Gesperrte Einträge bleiben
  sichtbar. `MoreMenu` ist derselbe Baustein mit dem Symbol-Knopf «…» («Weitere Aktionen»).
  `header` (#379) zeigt Text über den Einträgen, z. B. wer angemeldet ist; er ist kein Menüeintrag und beschreibt das Menü.
- **Breadcrumbs:** zeigen, wo man ist (`nav` «Pfad», letzter Eintrag `aria-current="page"`). Der **erste Eintrag öffnet
  das Menü wieder** (z. B. Seitenleiste auf dem Handy). Auf dem Handy nur erster und letzter Eintrag, dazwischen «…».
  **Breadcrumbs bleiben immer stehen** (BESCHLOSSEN 08.12.2026, Markus): Die Pfad-Leiste klebt direkt unter der
  Kopfzeile (`position: sticky`, Ebene `layer.raised`) und scrollt nie mit, auf jedem Gerät und mit jedem Menü
  (Seitenleiste, Liste, Menü oben). `SidebarLayout` macht das selbst (`topbar`, gleicher `top` wie die Seitenleiste);
  ohne `SidebarLayout` setzt das Modul die Leiste selbst klebend. Sprungziele und Fokus verschwinden nicht darunter:
  `scroll-padding-top` = Kopfzeile + Pfad-Leiste. Im Druck steht die Leiste normal im Fluss. Die Seite wiederholt den
  Pfad nicht noch einmal über dem Titel.
- **Navigationsmenü oben** (`NavMenu`): wenige Bereiche als Links, Gruppen klappen eine Liste von Links auf
  (Disclosure, keine `role="menu"`, weil es Links sind); Esc und Klick daneben schliessen. Wann erlaubt: 2.17b.
- Die Kopfzeile (`AppHeader`, `ModuleSwitcher`) bleibt unverändert; das Hauptmenü eines Moduls ist die Seitenleiste.

**Grund bei gesperrten Einträgen (#437, Status: Erledigt):** `disabledReason` steht unter der Bezeichnung und wird mit ihr
vorgelesen. Solche Einträge sind mit Pfeiltasten, Pos1/Ende und Anfangsbuchstabe erreichbar, lösen aber nichts aus. Gesperrte
Einträge ohne Grund werden weiter übersprungen. Gilt für `DropdownMenu`, `MoreMenu` und `ContextMenu`.
**Knopf nur mit Symbol (#438, Status: Erledigt):** Enthält `trigger` keinen Text, wird `label` der Name des Knopfs; `chevron={false}`
lässt den Pfeil weg.

### 2.17a Seitenleiste im Detail (aus dem INTRANET, BESCHLOSSEN 08.12.2026, DS31, #174)

Bausteine: `SideNav` (Menüs, `variant`, `storageKey`), `SidebarLayout` (Rahmen mit `header`, `nav`, `footer`,
`topbar`), `SidebarTrigger`, `SideNavHeader`, `SideNavVersion`, `SideNavLanguage`, `SideNavUser`; Einstellung
«überlagernd» mit `useSidebarOverlaySetting` / `setSidebarOverlay` (`SIDEBAR_OVERLAY_LABELS`).

**Aufbau von oben nach unten.** Kopf (fest) – Steuerung – Hauptmenüs (scrollen) – Fuss (fest). Nur der Bereich der
Hauptmenüs scrollt; Kopf und Fuss bleiben immer sichtbar.

- **Kopf** (optional, GUIDELINE §4.2): Modul-Icon (`module`, #361) und Wortmarke des Moduls bzw. Logo der Instanz über die ganze Breite, darunter der
  Name der Organisation (z. B. Schule) in `text-muted-foreground`. Ein Klick führt zur Startseite des Moduls
  («Zur Startseite»). In der eingeklappten Leiste nur das Modul-Icon bzw. `mark`.
- **Steuerung** unter dem Kopf, zwei Symbol-Knöpfe (16 px, Tooltip):
  - «Alle Menüs aufklappen» / «Alle Menüs zuklappen» (Symbol wechselt; gesperrt, wenn nichts mehr zu tun ist).
  - Schalter «Nur ein Menü offen» (`aria-pressed`): Wer ein Hauptmenü aufklappt, klappt alle anderen zu. Ist der
    Schalter an, gibt es nur noch «Alle zuklappen».
- **Hauptmenüs** in einer von drei **Varianten** (Entscheide Markus 08.12.2026 und 25.12.2026, das Modul wählt eine für alle Gruppen):
  - `variant="flaeche"`: jede Gruppe als getönte Fläche (Höhe 40 px, `radius.lg`) mit farbigem Symbol (20 px) und
    fetter Beschriftung. Fläche aus dem Token der Gruppe gemischt mit dem Hintergrund (z. B.
    `color-mix(in oklab, var(--chart-2) 14%, var(--sidebar))`), **Schrift in `sidebar-foreground`**, damit der Kontrast
    in jedem Theme und im Kontrastmodus hält (dort Fläche ohne Tönung, mit Rahmen).
  - `variant="balken"` (Vorgabe): schmaler Farbbalken aus dem Token links, Fläche neutral.
  - `variant="schlicht"` (#362): ohne Farbe je Gruppe, Symbole in `muted-foreground`. Einträge mit Untereinträgen sind
    **Zwischentitel** und klappen nicht selbst; so bleibt ein Hauptmenü mit vielen Seiten in einem Schritt lesbar.
    Aktuelle Seite und Punkt in `sidebar-primary`. Für Menüs, in denen Farben je Gruppe nichts aussagen, z. B. die
    Testseite.
  - Farben **nur aus Tokens** (`var(--chart-1)` … `var(--chart-n)`, `--sidebar-border` für neutrale Gruppen wie
    Einstellungen), nie feste Farbnamen. Die Farbe trägt keine Bedeutung allein (Name und Symbol bleiben).
- **Ebenen:** höchstens drei – Hauptmenü › Eintrag › Untereinträge. Ein Eintrag mit Untereinträgen klappt selbst auf
  (Pfeil rechts, eingerückt). Mehr Tiefe gehört auf die Seite (Reiter, Abschnittsmenü).
  In der Variante Schlicht steht die mittlere Ebene als Zwischentitel.
- **Aktuelle Seite:** Eintrag mit `aria-current="page"`, Fläche `sidebar-accent` und Balken links in der Farbe der
  Gruppe. Ist eine Gruppe mit der aktuellen Seite zugeklappt, zeigt sie rechts einen **Punkt** in ihrer Farbe mit
  Text für Bildschirmleser («enthält die aktuelle Seite»).
- **Zustand merken:** Am Bildschirm merkt sich der Browser je Gruppe und Untermenü offen/zu (`localStorage`
  `eduksx:nav:<modul>`), ebenso «Nur ein Menü offen». Ohne gemerkten Zustand ist eine Gruppe offen, wenn sie die
  aktuelle Seite enthält. **Auf dem Handy** ist beim Öffnen des Menüs alles zu (ausser der Gruppe der aktuellen Seite).
- **Besondere Einträge:**
  - **Geplant:** Eintrag sichtbar, Text gedämpft, Symbol neutral, rechts klein «geplant»; Tooltip «… (geplant)».
  - **Extern:** öffnet in neuem Tab oder in neuem Fenster (Grösse in % des Bildschirms), rechts das Symbol
    `ExternalLink` (12 px); Bildschirmleser hören «öffnet in neuem Tab».
  - **Fachanwendung** (eingebettete Anwendung, die Platz braucht): klappt die Seitenleiste nach der Auswahl am
    Bildschirm auf die Hauptmenüs ein (eingeklappt).
- **Nach der Auswahl** schliesst sich das Menü auf dem Handy.
- **Fuss** (fest, von oben): optional «App installieren» (PWA), **Version-Box** (`SideNavVersion`, GUIDELINE §4.1),
  Sprachwahl (kompakt, Flagge und Sprachname in der eigenen Sprache), **Person** (`SideNavUser`: Profilbild, sonst Initialen, Name,
  Menü mit Profil, Einstellungen, Darstellung, Hilfe, **Sitemap** (#206, §2.72), Abmelden; öffnet nach oben bzw. in der Symbolleiste
  nach rechts). «Sitemap» steht zwischen «Hilfe» und «Abmelden»; die Module geben den Eintrag in `items` mit.
  Das Menü beginnt mit einem Kopf aus Bild, Name, E-Mail und Rolle (#379); jeder Eintrag trägt ein Symbol. Das Bild kommt
  vom Modul (`image`), lädt es nicht, erscheinen die Initialen. Profilbilder sind Personendaten: nur Adressen der eigenen
  Instanz, kein fremder Bilddienst.

**Einklappen und Breite (nur Tablet und Desktop, `desk:`).**

- **Eingeklappt** (Knopf und `Ctrl/⌘ B`, Entscheid Markus 25.12.2026, #362): **ein Eintrag je Hauptmenü**, nie alle
  Seiten einzeln, in allen drei Varianten. Ein Klick öffnet die Seiten daneben, Untergruppen als Zwischentitel; der Fokus
  geht auf die aktuelle bzw. erste Seite. Esc, Klick daneben, Verlassen mit Tab und die Wahl einer Seite schliessen.
  - **Mit Kurzwort** (Vorgabe, 96 px): Symbol und darunter `short` des Hauptmenüs, höchstens etwa 11 Zeichen. Ohne
    `short` wird der Name gekürzt. Der volle Name steht im Tooltip und für Bildschirmleser.
  - **Nur Symbole** (56 px): `collapsedText={false}` an `SidebarLayout`, wenn ein Modul den Platz braucht.
  - Jedes Hauptmenü braucht ein eigenes Symbol. Das Hauptmenü der aktuellen Seite ist markiert.
  - Kopf zeigt nur das Signet; Version-Box und Sprache entfallen, die Person bleibt als Avatar.
- **Breite ziehen:** Trennlinie am rechten Rand (`role="separator"`, `aria-valuemin`/`-max`), 200–480 px, Pfeiltasten
  in Schritten von 16 px, Doppelklick stellt die Standardbreite (256 px) wieder her. Die Breite merkt sich der
  Browser (`eduksx:nav:breite`). Wie Geteilte Ansicht (2.24).
- **Überlagernd** (Einstellung je Browser, `eduksx:nav:ueberlagernd`): «Aus» (Vorgabe, die Leiste nimmt Platz ein),
  «Bei schmalem Fenster» (unter 1280 px) oder «Immer». Überlagernd öffnet die Leiste über dem Inhalt, z. B. wenn das
  Modul im Browser geteilt neben einer anderen Anwendung läuft. Die Wahl steht in den Einstellungen › Darstellung.

**Handy (ohne `desk:`).** Seitenleiste im Seitenpanel von links (2.18). **Wischen** von links nach rechts öffnet,
von rechts nach links schliesst (mindestens 60 px waagrecht, schneller als 0,7 s, deutlich waagrecht). Nicht in
Bereichen, die selbst waagrecht scrollen (Tabellen), und nicht in Eingabefeldern; ein Bereich kann sich mit
`data-no-swipe` ausnehmen. Wischen ist nie der einzige Weg (Menü-Knopf, erster Eintrag der Breadcrumbs).

**Anzahl offener Einträge (#446, Kachel vom 27.12.2026, Status: Erledigt):** `count` an `NavLink` und `NavGroup` steht rechts im Eintrag, ab
100 «99+», bei 0 nichts; Bildschirmleser lesen «3 offen» (`countLabel`, Vorgabe «offen»). Zugeklappt zeigt das Hauptmenü die
Summe seiner Seiten, in der eingeklappten Leiste klein am Symbol. Pfad, Suche und Sitemap verwenden nur `label`.

### 2.17b Menü oben oder Seitenleiste (BESCHLOSSEN 26.12.2026, ergänzt DS31, #416)

- **Vorgabe ist die Seitenleiste.** Das Menü oben (`NavMenu`, zweite Zeile der Kopfzeile, `secondRow`) ist erlaubt, wenn ein Modul
  **höchstens sechs Hauptpunkte und eine Unterebene** hat und nicht absehbar wächst. Sonst `SideNav`. Status: Erledigt.
- Grund, gemessen mit zehn Hauptpunkten: zwei Zeilen bei 1360 px und fünf auf dem Handy; mit «Mehr» sind bei 1360 px drei, bei
  1024 px fünf davon versteckt. Die Seitenleiste zeigt alle und trägt drei Ebenen.
- **Was nicht passt** (`overflow="more"`), steht unter «Mehr · n», mit den Untereinträgen als Gruppen. Enthält «Mehr» die aktuelle
  Seite, ist es markiert. Vorgabe bleibt der Umbruch (`wrap`). Status: Erledigt.
- **Aktiver Punkt:** Linie (Vorgabe) oder Fläche in der Hauptfarbe (`variant="flaeche"`), je Modul nur eine Art; bei «Kontrast erhöht»
  mit Rahmenlinie. Symbole vor der Bezeichnung mit `icons`, nie ohne Text. Status: Erledigt.
- Auf dem Handy gehört das Menü in das Menü der Kopfzeile (`mobileMenu`); «Mehr» ist dort nur der Notbehelf.

### 2.18 Seitenpanel (#136) – `Sheet`

Fährt von der Seite oder von unten ein: Details, Filter oder Bearbeiten, ohne die Seite zu verlassen. **Rechts** Details
und Bearbeiten (Vorgabe, 400 px, `sm` 320, `lg` 560), **links** das Menü auf dem Handy, **unten** (Drawer) Aktionen auf
dem Handy (höchstens 85 % hoch, Griff oben). Technik wie der Dialog (2.5, natives `<dialog>`): Seite dahinter gesperrt,
Fokus bleibt im Panel, **Esc, Klick daneben und «Schliessen»** schliessen, Fokus zurück an den Auslöser. Knöpfe unten
fest (Hauptaktion zuletzt). Ungespeicherte Änderungen fragen vor dem Schliessen nach.

**Menü der Kopfzeile auf dem Handy (#306):** `variant="menu"` ist schmal (288 px, höchstens 85 %), ohne runde Ecken; Kopf
und Fuss bleiben stehen, nur die Einträge scrollen. `AppHeader` nutzt es für `mobileMenu`: oben Modul-Icon (#361) und
Schriftzug der Anwendung («Menü» nur für Bildschirmleser), unten `mobileMenuFooter` für Farbschema und Kontrast. Als
Funktion bekommt der Inhalt `close`; `close(sucheOeffnen)` öffnet die Suche erst nach dem Schliessen. Den Bereich neben dem
Schriftzug, z. B. «Administration», setzt `area` (#313), auf dem Handy ausgeblendet.

**Ort von Eingabefenstern (#468):** Auf grossen Bildschirmen ist der Weg vom Klick zum rechten Rand und zu «Speichern» ganz unten
lang. Mit `placement="auto"` richtet sich der Ort ab **1280 px Fensterbreite** nach der Grösse; das Modul gibt nichts weiter an:

| Fenster | Ort |
| --- | --- |
| Schmal (`sm`, `md`) | beim Auslöser: unterhalb und linksbündig; ohne Platz unten oberhalb, ohne Platz rechts rechtsbündig |
| Schmal, aber weder unten noch oben Platz | in der Mitte |
| Breit (`lg`) | in der Mitte |

Das Fenster ist so hoch wie sein Inhalt, die Knöpfe stehen direkt unter den Feldern; ist der Inhalt höher als der Bildschirm,
rollen nur die Felder. Es folgt dem Auslöser, wenn die Seite rollt, und bleibt ganz im Bild. Unter 1280 px bleibt es am rechten
Rand. `EditSheet` (2.18a) verhält sich immer so, ein eigenes Formular im `Sheet` setzt `placement="auto"`. Details, Filter, Menü
und Hilfe (2.18b) bleiben am Rand (`edge`, Vorgabe), weil man sie neben der Seite liest. Die Grenze von 1280 px und die Ableitung
aus der Grösse sind seit dem 01.01.2027 bestätigt. Status: Erledigt.

### 2.18a Eingabefenster (#441, #468) – `EditSheet`

`Sheet` mit Formular, im Fuss «Abbrechen» und «Speichern» (`SaveButton`, 2.51); die Eingabetaste speichert. Solange `dirty` gilt, fragt jeder
Weg hinaus «Änderungen verwerfen?»: Esc, Klick daneben, «Schliessen», «Abbrechen». Während `saving` bleibt das Panel offen.
Schliesst der Browser es von sich aus (Zurück-Geste), öffnet `Sheet` es wieder, solange `open` gilt.
Nach dem Verwerfen setzt das Modul die Eingaben in `onDiscard` zurück. Danach steht der Fokus wieder auf dem auslösenden
Knopf. Experimenteller Einstieg. Status: Erledigt.

### 2.18b Hilfe im Seitenpanel (#458) – `HelpSheet`

Hilfesymbol neben einem Feld oder Titel, das ein Kapitel der Anleitung im `Sheet` zeigt. Die Seite dahinter bleibt stehen, Eingaben
bleiben erhalten, der Fokus kehrt zum Hilfesymbol zurück. `label` sagt, was erscheint («Beurteilungskriterien anzeigen»). Mit `href` steht
im Fuss ein Link zur ganzen Anleitung mit dem Hinweis «(neuer Tab)». Neben das Label setzen, nicht hinein. Den Inhalt liefert
das Modul. Experimenteller Einstieg. Status: Erledigt.

### 2.19 Reiter (#136) – `Tabs`, `useTabParam`

Teilt eine Seite in Bereiche, von denen immer einer sichtbar ist (ARIA «Tabs»). Pfeiltasten links/rechts wechseln
sofort, **Pos1/Ende** an Anfang und Ende, gesperrte Reiter werden übersprungen; nur der gewählte Reiter ist mit Tab
erreichbar. Reiter mit oder ohne Symbol (16 px, immer mit Text). Ein **gesperrter Reiter** bleibt sichtbar
(`aria-disabled`), der Grund steht in der Nähe. Reiter nicht für Schritte eines Ablaufs (dafür 2.21).

**Reiter einer Seite (#442, Status: Erledigt):** `hint` zeigt einen Punkt am Reiter, der Text («Angaben fehlen») wird vorgelesen; im Reiter
selbst steht er zusätzlich sichtbar. `size="lg"` für die Reiter einer ganzen Seite. `useTabParam(tabs)` (experimentell) hält die Wahl
in der Adresse (`?tab=…`), ohne einen Router vorauszusetzen; unbekannte Werte ergeben den ersten Reiter.
Ein Link des Routers auf einen anderen Reiter wirkt sofort, wo der Browser ihn meldet (Navigation API), sonst ab dem nächsten Rendern der Seite.

**Nach dem Speichern (#449, Status: Erledigt):** Leitet der Server auf dieselbe Seite ohne Reiter um, bleibt der gewählte offen und `useTabParam` trägt ihn wieder
in die Adresse ein. «Dieselbe Seite» heisst gleicher Pfad, die übrigen Angaben in der Adresse zählen nicht. Auf einer anderen Seite
wird nichts eingetragen; wer später zurückkommt, beginnt beim ersten Reiter. Das gilt für jeden Router, Module passen nichts an.
Zurück und Vor im Browser gelten nicht als Umleitung. Ein Link, der den ersten Reiter öffnen soll, nennt ihn in der Adresse.

### 2.20 Seitenweise Anzeige (#136) – `Pagination`

Blättern in langen Listen ausserhalb der Tabelle (Mitteilungen, Verlauf; für Tabellen gilt 2.4).
«Zurück»/«Weiter» mit Text, Seitenzahlen mit **«…»** für Lücken (erste und letzte Seite immer, die aktuelle mit je einem
Nachbarn; `pageRange`). Die aktuelle Seite trägt `aria-current="page"`; am Anfang/Ende ist der Knopf gesperrt. Auf dem
Handy nur «Seite x von y» zwischen den Knöpfen. Über der Liste steht, was gezeigt wird («Mitteilungen 31–40 von 120»).

### 2.20a Blättern ohne Gesamtzahl (#505) – `MorePages`

Kennung `EDX-UI:seitenweise`. Experimentell. Status: Erledigt.

- Für Listen, die beim Lesen wachsen oder deren Zählen langsam ist (Protokolle), und für Blättern mit Zeiger (`CursorPagination` des
  Core). Ist die Zahl der Seiten bekannt, gilt `Pagination` (2.20). Eigener Baustein, weil er weder Seitenzahlen noch Sprünge kennt.
- `previous` und `next` haben je eine Beschriftung (Vorgabe «Zurück», «Weiter»; im Protokoll «Neuere», «Ältere») und entweder `href`
  (Link, `null` = gibt es nicht) oder `onClick`. Der nicht mögliche Knopf ist gesperrt, auf der einzigen Seite erscheint nichts.
- `label` nennt den Bereich, `page` steht dazwischen und wird beim Wechsel angesagt. Sperrt sich der eben gedrückte Knopf, geht der
  Fokus auf den anderen.

### 2.21 Schrittanzeige (#136) – `Stepper`

Zeigt Abläufe in Schritten (Geräteausgabe, Import, Versand): **erledigt** (Haken, Primärfarbe), **aktuell** (fett,
`aria-current="step"`), **offen** (grau). Der Zustand steht für Bildschirmleser auch als Text («Schritt 2 von 4,
aktueller Schritt»). Schritte mit Titel und kurzer Beschreibung; ab Tablet nebeneinander, **auf dem Handy
untereinander**. «Zurück»/«Weiter» stehen darunter (Hauptaktion rechts, im letzten Schritt «Abschliessen»).

### 2.22 Umschalter und Aufklappen (#136) – `ToggleGroup`, `Toggle`, `Collapsible`

- **Umschaltgruppe:** genau eine von wenigen Optionen (Ansicht Liste/Karten, Zeitraum). Leiste wie Farbschema und
  Ansicht (36 px, `bg-muted`, gewählte Option als Fläche), Knöpfe mit `aria-pressed`; nur Symbole nur mit Tooltip und
  `aria-label`. `ColorSchemeToggle` und `ViewWidthToggle` sind feste Fälle davon. Reicht die Breite nicht (Handy),
  bricht die Leiste um (#309).
- **Ein/Aus-Knopf** (`Toggle`): eine Einstellung, die sofort gilt («Nur meine»), `aria-pressed`; der Zustand ist auch
  ohne Farbe erkennbar (Rahmen, Haken). In Formularen mit «Speichern» stattdessen Checkbox oder Schalter.
- **Aufklappbarer Bereich** (`Collapsible`): Knopf mit `aria-expanded` und Pfeil, Inhalt bleibt im Fluss der Seite
  (kein Überlagern), z. B. «Erweiterte Suche». Für mehrere gleichartige Bereiche untereinander.

### 2.22a Auswahl als Knöpfe (#455) – `ChoiceButtons`, `ChoiceButtonsHint`

Eine von wenigen Möglichkeiten je Zeile, z. B. A, B oder C. Optionsfelder (`radiogroup`) mit einem Tabstopp je Gruppe. Experimenteller Einstieg.
Status: Erledigt.

- **Tasten** (Kachel vom 27.12.2026): links und rechts ändern die Wahl, auf und ab wechseln die Zeile (Gruppen mit gleichem `set`), das erste
  Zeichen wählt direkt, Entf leert (`clearable`). Mit `advance` springt der Fokus nach dem Buchstaben zur nächsten Zeile. Weil auf und ab
  sonst die Wahl ändern, steht `ChoiceButtonsHint` einmal über der Liste.
- **Gesperrt** (`disabledReason` je Knopf oder für die Gruppe): Schloss und gestrichelter Rand; der Knopf erhält den Fokus und nennt den Grund.
- 44 px hoch auf dem Handy, ab `md` 32 px. Zum Umschalten einer Ansicht bleibt `ToggleGroup`, für längere Texte `RadioGroup`.

### 2.23 Kontextmenü (#136) – `ContextMenu` mit `MoreMenu`

Aktionen mit **Rechtsklick**, **langem Drücken** (Touch, 500 ms, z. B. iPad), **Shift+F10** oder der **Menütaste**.
Bedienung im Menü wie beim Aktionsmenü (2.17), das Menü bleibt im Fenster. Das Kontextmenü ist nie der einzige Weg:
**immer zusätzlich ein sichtbarer Knopf «…»** (`MoreMenu`) mit denselben Aktionen in derselben Reihenfolge.

### 2.24 Geteilte Ansicht (#136) – `SplitView`

Zwei Bereiche nebeneinander mit verschiebbarer Trennlinie, z. B. Liste links und Details rechts (ARIA «Window
Splitter», `role="separator"` mit Wert in Prozent). **Ziehen mit Maus und Touch**, **Pfeiltasten** (2 %, mit Shift
10 %), **Pos1/Ende** an die Grenzen, **Doppelklick** oder Enter zurück auf die Vorgabe. Grenzen für kleinste und
grösste Breite (Vorgabe 20–80 %). Unter Tablet-Breite stehen die Bereiche untereinander, ohne Trennlinie.

### 2.24a Liste mit einfahrender Eingabe (#469) – `SplitEditView`

Für Listen, die man Eintrag für Eintrag bearbeitet. Ohne Auswahl nutzt die Liste die ganze Breite. Öffnet ein Eintrag, rückt sie auf
zwei Drittel zusammen, und die Eingabe fährt von rechts ins letzte Drittel; bei «Bewegung aus» und `prefers-reduced-motion` ohne
Animation. Fuss, Eingabetaste und Rückfrage wie `EditSheet`, die Knöpfe stehen direkt unter den Feldern.

- **Liste bleibt bedienbar.** Der Wechsel zum nächsten Eintrag läuft über `leave` und fragt bei ungespeicherten Änderungen zuerst
  nach. Der Fokus geht ins erste Feld (`entryKey`), beim Schliessen zurück zum Eintrag. Esc schliesst, solange der Fokus in der Eingabe ist.
- **Trennlinie** wie 2.24, Liste 40–80 %. Die Breite gilt für **alle Seiten des Moduls** und liegt nur im Browser
  (`localStorage`, `eduksx:geteilt:breite`), wie die Breite der Seitenleiste (2.17), ohne Personendaten.
- **Scrollbalken:** Die Trennlinie hat eine eigene Spalte und liegt nie auf dem Balken. Balken schmal und ohne Hintergrund; der
  Balken der Liste erscheint bei offener Eingabe erst mit Maus oder Fokus in der Liste.
- **Ab 1000 px Platz** neben der Seitenleiste, sonst öffnet die Eingabe als `EditSheet`. In der Ansicht «Darstellungsoptimiert» reicht
  der Platz oft nicht: solche Seiten für Breit und Voll anbieten. Felder gesteuert halten, damit Eingaben beim Wechsel bleiben.

Die Grenze von 1000 px und die gemeinsame Breite sind seit dem 01.01.2027 bestätigt. Experimenteller Einstieg. Status: Erledigt.

**Befehlspalette** (#136 abgeglichen): `CommandPalette` (2.10, KONZEPT-OBERFLAECHE K1) erfüllt die Regeln des
INTRANET bereits – Ctrl+K (Mac: Cmd+K) oder Knopf, Tippen filtert, Gruppen nach Art, Pfeiltasten und Enter.

### 2.25 Knopfgruppe (aus dem INTRANET, #137) – `ButtonGroup`

Zusammengehörende Knöpfe ohne Abstand in einem gemeinsamen Rahmen: Aktionen (Export CSV / Excel mit Menü «Weitere»),
Auswahl der Ansicht (Liste / Kacheln, `aria-pressed`) und Ein/Aus-Knöpfe (Fett, Kursiv). Die Gruppe ist benannt
(`role="group"`), der Fokus liegt sichtbar über den Nachbarn. Höchstens drei bis vier Knöpfe, sonst Menü «Weitere».
Für eine Auswahl aus Optionen in der Kopfzeile gilt die Umschaltgruppe (2.22). `orientation="vertical"` (#381) stellt die
Knöpfe untereinander, z. B. Vergrössern und Verkleinern am Rand einer Zeichenfläche.

### 2.25a Knopfreihe (#445, GUIDELINE §3.1) – `ButtonRow`

Knöpfe nebeneinander, gleich breit und gleich hoch; auf dem Handy untereinander, die Hauptaktion (zuletzt im Code) oben. In
Tabellen `stack={false}` und `minWidth`, damit die Knöpfe über die Zeilen fluchten. Experimenteller Einstieg. Status: Erledigt.

### 2.26 Eingabegruppe (#137) – `InputGroup`, `SearchField`, `CopyField`

Feld mit Symbol, Text davor/danach oder Knopf in einem Rahmen: Suche mit Symbol und «Leeren» (auch Esc), Text davor
und danach («CHF», «@schule.example»; Bildschirmleser hören ihn mit), Knopf im Feld (Kopieren). «Kopiert»
erscheint nur, wenn es gelungen ist; sonst ist der Text markiert und ein Satz nennt Strg+C oder Cmd+C. Der
Rahmen zeigt Fokus und Fehler des Felds. Funktioniert in `Field` wie jedes Feld (2.3).

### 2.27 Dropdown und Optionsfelder (#137) – `NativeSelect`, `RadioGroup`

- **Dropdown:** das Auswahlfeld des Browsers (2.3) ohne Vorauswahl («Bitte wählen»), mit Vorauswahl, gesperrt, mit
  Fehler. Bis etwa 15 Einträge; länger: Auswahl mit Suche (2.30). Kurze Mehrfachauswahl: 2.31.
- **Optionsfelder:** genau eine Wahl aus 2–5 sichtbaren Möglichkeiten (Zielgruppe, Art der Abgabe). Native Radios in
  `fieldset`/`legend`: Pfeiltasten wechseln, Tab springt in die Gruppe und hinaus. Untereinander (Vorgabe) oder
  nebeneinander, Hinweis je Möglichkeit, gesperrte Möglichkeit sichtbar, Fehler für die ganze Gruppe.

### 2.28 Schalter (#137) – `Switch`

Ein/Aus für Einstellungen, die **sofort gelten** (Benachrichtigungen). In Formularen mit «Speichern» das
Kontrollkästchen verwenden. `role="switch"` mit `aria-checked`, Beschriftung und Hinweis rechts, gesperrt möglich; der
Zustand ist ohne Farbe erkennbar (Lage, optional «Ein»/«Aus»). Einstellungen als Zeile: `SettingRow` (2.3).

### 2.29 Schieberegler (#137) – `Slider`

Wert in einem Bereich (Anzahl Geräte, Prozent). Der Wert steht **immer daneben** mit Einheit und wird mit Einheit
vorgelesen. Natives `input type="range"`: Pfeile im Schritt, Bild auf/ab, Pos1/Ende. Für genaue Werte zusätzlich ein
Zahlenfeld. Gefüllter Teil in `primary-mark`, Rest in `input`, im Kontrastmodus leer mit Rand (#323); im Modus «Hoher Kontrast» des Betriebssystems zeichnet der Browser.

### 2.30 Auswahl mit Suche (#137) – `Combobox`

Auswahl aus langen Listen (eine Person aus 500, ein Gerät). Tippen filtert **ohne Akzente und Gross/Klein**
(`normalizeSearch`: «zurcher» findet «Zürcher»), mehrere Wörter grenzen ein. Zusatzangabe je Eintrag rechts (Klasse).
Pfeile, Enter wählt, Esc schliesst; die Anzahl Treffer wird angesagt. Höchstens 50 Treffer sichtbar.

**Treffer vom Server (#388):** `onSearch(suche, signal)` statt `options`, ab zwei Zeichen (`minChars`), nach 250 ms Pause.
Eine überholte Anfrage wird abgebrochen und ihre Antwort verworfen. Zustände mit Text: «Mindestens 2 Zeichen eingeben.»,
«Wird gesucht …», nichts gefunden, Fehler mit «Nochmals versuchen». Für Personen ist das die Vorgabe: Die ganze Liste
geht nie in den Browser (Datenminimierung). `selected` nennt den gespeicherten Eintrag, bevor gesucht wird. Status: Erledigt.

Listen und Kalender (2.30 bis 2.32) öffnen nach unten; fehlt dort der Platz und passen sie über das Feld, öffnen sie nach
oben (#320).

### 2.31 Mehrfachauswahl (#137) – `MultiSelect`

Mehrere Werte (Klassen, Zielgruppen): Knopf mit Anzahl, Liste mit Suche und Kontrollkästchen, **«Alle» / «Keine»**
(bei Suche nur für die Treffer), gewählte Werte als **Kennzeichen**, einzeln entfernbar (Knopf 24 px, WCAG 2.5.8).

**Im `Field` (#388):** Pflicht, Fehler, Hinweis und «gesperrt» wie bei den anderen Feldern; der Knopf hat die Rolle `combobox`.
`onSearch` lädt Treffer vom Server wie in 2.30; «Alle» entfällt dann, weil niemand sieht, was alles gewählt würde. Status: Erledigt.

### 2.32 Datumsauswahl (#137) – `DatePicker`

Datum **eintippen** (TT.MM.JJJJ, auch «15.3.27») oder im **Kalender** wählen. Woche beginnt am Montag, heute ist
markiert, frühestes/spätestes Datum gesperrt und beim Eintippen geprüft (Fehler sagt den erlaubten Bereich). Kalender:
Pfeile ±1 Tag/Woche, Bild auf/ab ±1 Monat (Shift: Jahr), Pos1/Ende, Enter, Esc. Werte als `JJJJ-MM-TT`.
**Monat und Jahr** sind Auswahlfelder (#381), damit ein Geburtsjahr mit einer Wahl erreicht ist. Ohne Grenzen reichen die
Jahre von 100 zurück bis 20 voraus, sonst von `min` bis `max`. Der Fokus bleibt beim gewählten Feld.
Eine ungültige oder nicht erlaubte Eingabe **sperrt das Absenden** des Formulars (`setCustomValidity`, #268); Formulare
mit `noValidate` erfahren davon über `onValidityChange`.

### 2.33 Datei hochladen (#137) – `FileDrop`, `Attachment`

Ablagefläche zum Hineinziehen oder Anklicken (Liste, Export aus einem Fremdsystem, Dokument, PDF). Eine oder mehrere
Dateien, erlaubte Typen und Höchstgrösse stehen auf der Fläche und werden **im Browser geprüft** (Fehler mit
Dateiname). Die Dateien bleiben im Browser, bis das Formular gesendet wird. Liste mit Entfernen; `Attachment` zeigt
Vorschaubild (Bilder), Grösse, Fortschritt und Fehler. Hilft ein zweiter Versuch (Verbindung unterbrochen), zeigt `onRetry`
«Nochmals versuchen» (#381); bei falschem Typ oder zu grosser Datei nicht.

### 2.34 Drag & Drop (#137) – `SortableList`, `AssignBoard`

Ziehen und Ablegen: Liste umsortieren, Zuordnen (Personen → Gruppen) und Kanban (Status von Tickets, Bestellungen).
Eigenbau ohne Bibliothek (B1, statt dnd-kit im INTRANET). **Alles geht auch ohne Ziehen:** Griff fokussieren,
Leertaste hebt an, Pfeile verschieben, Leertaste legt ab, Esc bricht ab; dazu Knöpfe «Nach oben/unten» bzw. «Nach …»
mit der Zielspalte. Jede Änderung wird angesagt. Dateien: 2.33; Tabellen-Spalten im Spaltenmenü (2.4).

**Zuordnen mit Regeln (#392), Status: Erledigt:**

- **Plätze:** `capacity` zeigt «2 von 12», «(voll)» oder «(1 zu viel)». Volle Spalten nehmen nichts an, ausser mit `overbook`.
- **Gesperrt:** `locked` an Spalte oder Karte ist der Grund als Text («Anmeldung geschlossen»). Er steht sichtbar dabei und im
  Menü «Nach …».
- **Bestätigung:** Gibt `onMove` ein Promise zurück, bleibt die Karte bis zur Antwort gesperrt. `{ error }` lässt sie am alten Ort
  und zeigt den Grund. Die Regeln prüft immer auch der Server.
- **Nur ansehen:** `readOnly`, ohne Griff und ohne «Nach …».

### 2.35 Fragebogen (#137) – `Questionnaire`

Umfrage in Schritten (Modul «Umfragen») mit Einfach-, Mehrfachauswahl und Freitext. Eine Frage pro Schritt mit
«Frage x von y» und Balken; Pflichtfragen melden einen Fehler, freiwillige haben «Überspringen». Am Schluss eine
**Übersicht mit «Ändern»** je Frage vor «Absenden». Beim Wechsel geht der Fokus auf die Überschrift der Frage.

**Abgeglichen (#137):** `Button` (2.1) erfüllt die Regeln bereits (Varianten, Grössen, mit Symbol, nur Symbol mit
Tooltip, lädt, gesperrt). Formularfelder (2.3) sind ergänzt um `FieldGroup` (Feldgruppe mit Überschrift) und
`SettingRow` (Einstellung als Zeile); Zahl und Datum nutzen `Input type="number"/"date"`.

### 2.36 Typografie (#138) – `Heading`, `Lead`, `Text`, `Blockquote`, `InlineCode`, `Kbd`, `KbdGroup`, `Separator`, `Prose`

Grundlage für Mitteilungen und Handbuch; Schriften, Grössen und Gewichte in KONZEPT-TOKENS §2 (Seite «Typografie»).
Überschriften H1–H4 nach der Gliederung (ein H1 je Seite, keine Ebene überspringen); `Lead` als Einleitung unter
dem Titel; Fliesstext höchstens etwa 70 Zeichen breit; Listen mit Punkten, Nummern nur bei Reihenfolge; Zitat mit
Linie und Quelle; leiser und kleiner Text für Hinweise. Code im Text und Tasten (`Kbd`, «Ctrl + K») werden nicht
übersetzt. Trennlinie dekorativ (für Bildschirmleser unsichtbar), ausser sie trennt Inhalte. Text aus Markdown in
`Prose`, dann gelten dieselben Regeln ohne eigene Klassen.

### 2.37 Eintrag (#138) – `Item`, `ItemList`, `ItemGroup`

Zeile mit Symbol oder Bild, Titel, Beschreibung, Zusatzangabe und Aktionen – für Personen, Dokumente, Plugins.
Beschreibung einzeilig gekürzt, Zusatzangabe erst ab Tablet. Mit `href` ist der ganze Eintrag das Klickziel, die
Aktionen bleiben eigene Ziele mit Namen («Aktionen für Anna»); mehr als zwei Aktionen ins Menü «…». Varianten: mit
Rahmen, ohne (in `ItemList` mit Trennlinien), gedämpft. **Status** (`status`, ein `Badge`) ist im Gegensatz zur Zusatzangabe auf
jedem Gerät sichtbar (#414, Status: Erledigt). Ein `Avatar` als Bild bleibt rund, ohne Fläche dahinter (#413, Status: Erledigt).

### 2.38 Karten & Seitenkopf (#138) – `PageHeader`, `Card`, `CardHeader`, `CardContent`, `CardFooter`, `Metric`, `EmptyState`

**Seitenkopf:** H1, Beschreibung in einem Satz, Hauptaktion rechts (Handy: darunter). Mit `inline` (#381)
stehen die Knöpfe auf der Titelzeile, auch auf dem Handy, und eine längere Beschreibung läuft über die ganze Breite. **Karte:** Kopf mit Titel,
Beschreibung und Aktion, Inhalt, Fuss mit Aktionen; Überschriftenebene passt zur Seite (`level`). **Kennzahl:**
Bezeichnung, Wert gross, Veränderung mit Vorzeichen und Text («+12 % seit Vormonat»); Farbe (Erfolg/Fehler) nur
zusätzlich, `higherIsBetter` legt fest, was gut ist. **Leerer Zustand:** sagt, warum nichts da ist, und bietet den
nächsten Schritt. **Kennzahl mit Ton und Ziel (#387, Status: Erledigt):** `tone` (orange, violett, blau, türkis) gliedert nur, ein
Status braucht Text; `href` macht die ganze Fläche zum Link auf die Liste dahinter. Kacheln der Startseite bleiben `Tile` (K2, 2.11).
**Grosses Symbol** (`symbol`, #414, Status: Erledigt): rechts über beide Zeilen, z. B. `ModuleSymbol` mit 40 bis 64 px, reiner Schmuck.
`icon` bleibt das kleine Zeichen neben der Bezeichnung. Der Wert steht in `text-3xl`, in jedem Stil in Inter (DS20).

**Kennzahl als Filter (#456, Status: Erledigt):** `Metric` mit `pressed` und `onPressedChange` ist ein Schalter für die Liste darunter: ein Klick filtert, ein
zweiter hebt auf. Gewählt zeigt sie Rand und Häkchen. `MetricGroup` (experimentell) fasst mehrere als benannte Gruppe zusammen, alle gleich
gross. Derselbe Filter steht in `FilterChips` (2.82) und lässt sich dort entfernen. Mit `href` bleibt sie ein Link.

### 2.38a Seitenkopf mit Bild (#444) – `PictureHeader`

Rücksprung, Überzeile, Titel, Kennzeichen, eine Aktion, Werkzeuge oben rechts. Jede Zeile hält ihren Platz frei, auch leer: Der
Kopf bleibt beim Seitenwechsel gleich hoch und der Titel an derselben Stelle; ein längerer Titel vergrössert ihn. Das Bild ist
Schmuck (leerer Alternativtext), läuft hinter dem Text aus und steht unter 1024 px darüber. Text liegt nie auf dem deckenden Teil
des Bilds. **Klassisch zeigt kein Bild** (Kachel vom 27.12.2026). Die Bilder liefert das Modul. Experimenteller Einstieg. Status: Erledigt.

### 2.39 Badges, Status & Avatar (#138) – `Badge`, `ValueBadge`, `CountBadge`, `Avatar`, `AvatarGroup`

Badge: ein bis zwei Wörter, Varianten Haupt, Neben, Umriss, Erfolg, Warnung, Hinweis, Fehler – Status immer mit
Text (WCAG 1.4.1). **Auswahlwerte im Farbkonzept:** `ValueBadge` mit den Farben brand, slate, sky, cyan, teal,
emerald, amber, orange, rose, violet, indigo sowie den CI-Farben ci-violet, ci-orange und ci-blue (#314; hell/dunkel mit Kontrast AA, Tokens `value-<farbe>`, `-soft`, `-border`,
`-foreground`, #193); welcher Wert welche Farbe hat, steht in
den Einstellungen des Moduls, nie fest im Code; `dot` für ruhige Listen. **Status** bleibt bei `Badge`; mit `colored`
sind auch Rand und Schrift farbig (Erfolg, Warnung, Hinweis, Fehler). **Erklärung:** `hint` an beiden zeigt einen
Tooltip mit Maus, Tastatur und Antippen, statt `title`, das auf dem Handy fehlt. **Zähler:** ab 100 «99+», Name mit Zahl und
Bezeichnung («3 ungelesen»). **Avatar:** Bild oder Initialen (erster und letzter Namensteil); nie Fotos von
Schülerinnen und Schülern. Gruppe überlappend mit «+n». Mit `colored` (#414, Status: Erledigt)
hat die Fläche eine von vier Farben, fest je Name; sie hilft beim Wiederfinden und bedeutet nichts. Kein Rot, das wirkt wie ein Fehler.
`ValueBadge` kennt `icon` für ein Symbol vor dem Text (#453).

### 2.39a Bearbeitungsstand (#453, GUIDELINE §2.1) – `StatusBadge`

Farbe und Symbol gibt die Bedeutung vor, den Text das Modul: `open` grau, `planned` gestrichelt, `active` blau, `done` grün, `due` orange, `overdue` rot.
Fachliche Stände werden der passenden Bedeutung zugeordnet und erhalten mit `icon` ein eigenes Symbol, «Mit Rückfrage» ist `active` mit
Fragezeichen (Kachel vom 27.12.2026). Jede Bedeutung hat ein anderes Symbol, damit sie auch in Graustufen erkennbar ist. Experimenteller Einstieg.
Status: Erledigt.

### 2.40 Akkordeon (#138) – `Accordion`

Mehrere aufklappbare Abschnitte (Fragen & Antworten im Handbuch, selten gebrauchte Angaben). Vorgabe: nur einer
offen; `multiple` für mehrere. Die Überschrift ist ein Knopf **in einer echten Überschrift** (`level`, Vorgabe h3),
mit `aria-expanded`/`aria-controls`; der Inhalt ist eine benannte Region. Pfeil auf/ab, Pos1, Ende springen zwischen
den Überschriften. Ein einzelner Bereich: `Collapsible` (2.22).

### 2.41 Fortschritt (#138) – `Progress`, `MeterBar`

Balken für Import, Versand oder Abgabe: **bestimmt** mit Prozent als Text (und optional «120 von 240 Zeilen»),
**unbestimmt** ohne Wert (Dauer unbekannt; ohne `aria-valuenow`, bei «Bewegung reduzieren» ruhig). **Kennzahl mit
Balken** (`MeterBar`, z. B. Lizenzen): «38 von 50» als Text, ab 90 % Warnfarbe, voll mit Fehlerfarbe und «(voll)»,
darüber «(1 zu viel)» (#386).
Ringe im Cockpit bleiben `ProgressRing`.

**Erledigtes (#454, Status: Erledigt):** `CountProgress` zeigt «180 von 240», wahlweise mit Prozent. Voll ist grün mit Häkchen (oder neutral mit `fullTone`), nie rot; 100 %
steht erst da, wenn alles erledigt ist. Bildschirmleser hören «180 von 240». `CountProgressList` richtet mehrere Zeilen in gleichen Spalten
aus, auf dem Handy steht der Balken darunter. Für Kontingente (Lizenzen, Speicher) bleibt `MeterBar`. Experimenteller Einstieg.

### 2.42 Diagramme (#138) – `BarChart`, `LineChart`, `DonutChart`

Eigenbau ohne Bibliothek (B1), Farben `chart-1…5`, höchstens fünf Reihen bzw. Teile. Jedes Diagramm hat einen
Titel und ist **immer auch als Tabelle** lesbar (Umschalter «Als Tabelle»; beim Ring ist die Legende die Tabelle mit
Wert, Anteil und Total). Werte stehen als Zahl daneben, nie nur Farbe; Zahlen im Schweizer Format, Einheit nach der
Zahl, Achse ab 0. Formen: einfache Balken, zwei Werte je Zeile (gekauft/zugewiesen), Verlauf als Linien, Anteile als
Ring (Prozent ergeben genau 100). Kleine Verläufe im Cockpit: `TrendLine`.

- **Grosse Beträge** (#278): Die y-Achse nimmt den Platz, den ihre Zahlen brauchen. Die Schrift bleibt auf dem Handy
  gleich gross; passen nicht alle Bezeichnungen der x-Achse, steht nur jede zweite, dritte …
- **Säulen** (`orientation="vertical"`, #415, Status: Erledigt): für wenige, kurze Bezeichnungen. Passen sie nicht in die Breite,
  erscheinen von selbst waagrechte Balken; es gibt keine schrägen oder gekürzten Bezeichnungen.
- **Obergrenze** (`capacity`, #415, Status: Erledigt): Der zweite Wert ist die Zahl der Plätze und liegt als ruhige Fläche dahinter.
  Darüber: gestrichelte Linie und Text «2 zu viel», nie nur Farbe.
- **Gruppen** (`groups` und `group`, #415, Status: Erledigt): höchstens fünf, immer mit Legende und eigener Spalte in der Tabelle.
  Ohne Gruppen hat ein Diagramm eine Farbe; jede Säule anders einzufärben ist nicht erlaubt.
- **Anteil in der Mitte** (`centerIndex` am Ring, #415, Status: Erledigt): der wichtigste Teil in Prozent mit Bezeichnung, sonst das Total.
- **Links** (`href` je Teil, #415, Status: Erledigt) liegen auf der Bezeichnung, mit Werten im Namen für Bildschirmleser; der Klick auf
  Säule oder Ringteil kommt nur dazu.
- **Farben** kommen direkt aus `--chart-n`, damit ein Theme an einem Bereich gilt (#413, Status: Erledigt).
- **Fehlende Werte** (`null`): Lücke in der Linie, «–» in der Tabelle, nie 0.
- **Balken** aller Zeilen liegen im selben Raster: Gleiche Werte sind gleich lang. Lange Bezeichnungen brechen um oder
  stehen mit `labelPosition="top"` über dem Balken.

### 2.43 Zeitleiste (#138) – `Timeline`

Verlauf mit Datum (Versionen, Änderungen, Status einer Bestellung), **neueste oben**. Eintrag mit Datum (`<time>`,
TT.MM.JJJJ HH:MM), Titel, Beschreibung; Punkt in der Farbe nach Art (Erfolg, Warnung, Hinweis, Fehler), die Art steht
zusätzlich für Bildschirmleser im Text. Änderungen an Datensätzen mit Feldern: `HistoryList`.

### 2.44 Scrollbereich (#138) – `ScrollArea`

Bereich mit fester Höhe oder Breite (lange Liste, Kacheln waagrecht) und schmaler Bildlaufleiste in der Farbe
`border`. Pflicht: Name (`label`), mit Tab erreichbar, Pfeiltasten scrollen, Fokusrahmen sichtbar (WCAG 2.1.1). Nie
ganze Seiten in einen Scrollbereich; auf dem Handy lieber die Seite scrollen lassen.

### 2.45 Codeblock (#138) – `CodeBlock`

Code, Konsolenausgabe und Vergleich (API-Tester, Plugins, Skripte) mit Kopfzeile (Titel oder Sprache) und
«Kopieren». JetBrains Mono, `translate="no"`, lange Zeilen scrollen im Block (nur dann mit Tab erreichbar, #501). Zeilennummern
optional und nicht kopiert. **Konsole** dunkel in beiden Modi (Tokens `console`, `console-foreground`, `console-muted`, `console-accent`,
`console-prompt`, #193), Eingaben mit «$». **Vergleich:** «+» neu (Erfolgsfläche),
«−/-» entfernt (Fehlerfläche, durchgestrichen) – auch ohne Farbe lesbar; «Kopieren» übernimmt den neuen Stand.

### 2.46 Begriff (#138) – `Term`, `TermText`, `GlossaryProvider`

Begriff aus dem Glossar (EduKSX-Glossary): fein gepunktet unterstrichen in `term-underline` (Theme, beim Darüberfahren
`term-underline-hover`). Tooltip beim Darüberfahren, beim Fokus und beim ersten Antippen mit Abkürzung, Bezeichnung
und Kurzbeschreibung; Klick bzw. zweites Antippen öffnet den Eintrag; Esc schliesst. **Mehrdeutige Abkürzungen**
(«SL») zeigen alle Bedeutungen: Knopf mit Liste, Pfeil ab/Enter führt hinein. Im Code `<Term id>` oder
`<Term match>`, **im Freitext automatisch** mit `<TermText>` (ganze Wörter, längste zuerst) – nur in Anzeigen, nie in
Eingabefeldern, Code oder Links; der gespeicherte Text bleibt unverändert. **Abschaltbar je Person** (Einstellung
«Begriffe hervorheben», `eduksx:begriffe`); dann, ohne Recht auf das Glossar oder bei unbekanntem Begriff normaler
Text. Die Begriffe liefert das Modul an `GlossaryProvider`.

### 2.47 Anmeldung (Wunsch Markus 07.12.2026) – `AuthLayout`, `LoginForm`

Aufbau aus der Anmeldeseite des INTRANET übernommen: **schmale Spalte (max. 384 px) in der Mitte**, Markenlinie oben
(4 px `brand-orange`), darüber die **Marke** (Wortmarke des Moduls oder Logo der Instanz, M3), Titel «Anmelden» als
`h1` mit einem Satz, wofür die Anmeldung gilt, darunter das Formular, ganz unten Hinweis bzw. Signatur. Keine
Kopfzeile, keine Navigation.

- **Felder:** Benutzername und Passwort mit sichtbarer Beschriftung, `autocomplete="username"` bzw.
  `"current-password"` (Passwort-Manager), Benutzername ohne automatische Grossschreibung und Rechtschreibprüfung.
- **Passwort anzeigen** per Symbol-Knopf im Feld (Auge, `aria-pressed`); Hinweis «Feststelltaste ist aktiv».
- **Anmelden** ist Hauptknopf über die ganze Breite, gesperrt, solange ein Feld leer ist, und zeigt «Lädt» während der
  Prüfung (kein zweites Absenden).
- **Fehler:** eine Meldung oben (`Alert` Fehler, angesagt), immer allgemein («Benutzername oder Passwort ist falsch.»),
  nie verraten, welches Feld falsch war; Passwort wird geleert, Fokus zurück ins Passwortfeld. Zu viele Fehlversuche:
  Meldung mit Wartezeit.
- **Nach der Anmeldung** zurück zur Seite, die aufgerufen wurde (nur Pfade derselben Seite, nie eine fremde Adresse).
- **Prüfen auf dem Server:** Passwort nur als Hash (scrypt o. ä.), Sitzung als Cookie `HttpOnly`, `Secure`,
  `SameSite=Lax`; Anmelden und Abmelden nur als JSON derselben Herkunft; Sperre nach Fehlversuchen.
- Abmelden steht in der Kopfzeile ganz rechts (Person, GUIDELINE §4).
- **Womit anmelden** (`identifier`, #374): Benutzername, E-Mail oder beides; bestimmt Beschriftung und Handy-Tastatur.
- **Reihenfolge** (#374): Passwort, «oder», Passkey, Anbieter. Mit Passkey-Pflicht (EduKSX-Architektur,
  KONZEPT-ANMELDUNG §3d) `password={false}`: Der Passkey ist dann der Hauptknopf, ohne Angabe eines Kontos.
- **Passkey** (`onPasskey`): Den Ablauf liefert `signInWithPasskey` (§2.101). Bricht die Person ab, erscheint damit keine Meldung, in
  einem eigenen Ablauf des Moduls ein deutscher Satz statt der Meldung des Browsers. Kann der Browser keine Passkeys, fehlt der Knopf; ist er der einzige Weg, steht ein Hinweis.
- **Anbieter** (`providers`): nur die eingeschalteten, in der Reihenfolge des Moduls. Ident, Microsoft, Google und Edulog
  bringen ihren Text mit, weitere brauchen `label`. Jeder Knopf ist ein Link im Modul (volle Navigation, kein `fetch`).
- **Logos der Anbieter** (Kachel vom 26.12.2026): Ident, Microsoft und Google bringen ihr Logo mit, unverändert aus der
  offiziellen Quelle. Das «G» steht immer auf weissem Grund, auch dunkel und beim Überfahren, wie Google es verlangt. Kein
  Anbieter ist auffälliger als ein anderer. Status: Erledigt.
- **Edulog ohne Logo:** Das Handbuch «Edulog: Die Marke» erlaubt es nur Teilnehmenden der Föderation; das Recht kommt mit
  dem Teilnahmevertrag (Art. 17). Bis dahin steht nur der Text, danach nimmt `icon` die Datei auf. Status: Offen.
- **Schritt 2** (`OneTimeCodeForm`, experimentell): erst nach geprüftem Passwort. Zeigt das Konto, das Feld Einmalcode
  (§2.80) und den Wechsel zum Wiederherstellungscode. `recovery={false}` bei Konten unter der Passkey-Pflicht, dort meldet
  ein solcher Code nicht an (KONZEPT-ANMELDUNG §3d PP3). Meldungen bleiben allgemein.
- Auf DEV ersetzt diese Anmeldung Basic Auth (gui-tester/README.md › Anmeldung).
### 2.48 Neue Version (#162, DS30) – `NewVersionNotice`, `NewVersionBanner`, `useNewVersion`

**Gilt für alle Module.** Wird eine neue Version ausgerollt, merkt das die geöffnete App und zeigt oben über der
Kopfzeile das Banner «Neue Version verfügbar: Version X ist bereit. Vor dem Neuladen nicht gespeicherte Eingaben
sichern.» mit **«Neu laden»** (Hauptaktion) und **«Später»**. **Nie automatisch neu laden** (Entscheid Markus
07.12.2026), damit keine Eingaben verloren gehen. «Später» gilt für diese Version und diese Sitzung
(`sessionStorage` `eduksx:neue-version-spaeter`); bei der nächsten neueren Version erscheint das Banner wieder.
Bildschirmleser hören den Hinweis einmal (höfliche Live-Region). Das Banner hat Vorrang vor anderen Bannern
(höchstens eines je Seite, §2.12).

- **`version.json`:** Jedes Modul legt beim Bauen neben die Startseite eine Datei
  `{ "version": "0.8.0", "stage": "beta", "build": "abc1234" }` (Version ohne «v», Stufe wie der Beta-Stempel, Build =
  kurzer Commit) und gibt dieselben Werte der App mit (`current`). Server liefern sie ohne Cache aus; die App hängt
  zusätzlich einen Zeitstempel an (CDN wie GitHub Pages).
- **Vergleich:** Mit Build auf beiden Seiten zählt der Build (DEV rollt dieselbe Version mehrfach aus), sonst die
  Version. Auch ein Zurückrollen gilt als neu.
- **Abfrage:** beim Start, alle 5 Minuten (nur bei sichtbarem Tab), beim Zurückkehren in den Tab und wieder online.
  Fehlt die Datei oder ist die App offline, passiert nichts. Im Entwicklungsserver ausgeschaltet (`enabled`).
- Module ohne React (z. B. PHP) folgen derselben Regel mit derselben Datei und denselben Texten.

### 2.49 Assistent (#148) – `Wizard`

Ablauf in Schritten für das Seitenmuster Assistent (KONZEPT-OBERFLAECHE 3.12): `Stepper` oben, Überschrift des Schritts
(bekommt beim Wechsel den Fokus), Inhalt, unten «Zurück» links und «Weiter» bzw. die Abschluss-Aktion rechts. Jeder
Schritt prüft sich mit `validate` (Fehlermeldung oder nichts). Mit `summary` folgt eine Übersicht mit «Ändern» je Schritt
(`goTo`). `onFinish` darf ein Promise liefern: Knopf zeigt «lädt», ein Fehler bleibt als Hinweisbox im Assistenten.

### 2.50 Fehlerübersicht (#148) – `ErrorSummary`

Über dem Formular nach «Speichern» mit Fehlern (KONZEPT-OBERFLAECHE 3.11): rote Hinweisbox mit Symbol, «Bitte n Angaben
korrigieren» und je Fehler ein Link aufs Feld (`field` = id des Felds); Klick setzt den Fokus ins Feld. Bekommt beim
Erscheinen und bei jedem neuen Versuch (`attempt`) den Fokus, `role="alert"`.

### 2.51 Speichern-Leiste (#148) – `FormActions`, `SaveButton`, `useUnsavedChanges`

«Speichern» rechts als Hauptknopf, «Abbrechen» daneben, links Platz für weitere Knöpfe; Hinweis «Ungespeicherte
Änderungen» mit Punkt und Text (`dirty`). `sticky` heftet die Leiste für lange Formulare unten an. `useUnsavedChanges(dirty)`
lässt den Browser beim Schliessen oder Neuladen warnen; innerhalb des Moduls fragt das Modul mit `AlertDialog`.

**«Speichern» erst bei Änderungen (#440, Kachel vom 27.12.2026, Status: Erledigt):** Sobald ein Modul `dirty` übergibt, ist «Speichern» bei
`dirty={false}` inaktiv und «Keine Änderungen zum Speichern» steht daneben; ohne `dirty` bleibt der Knopf aktiv. `aria-disabled`
statt `disabled`: Der Fokus bleibt nach dem Speichern, die Eingabetaste sendet nichts. `SaveButton` (experimentell) ist derselbe
Knopf für Dialoge und Seitenpanels. `dirty` mit dem vergleichen, was gesendet wurde, nicht mit dem Stand beim Antworten.

**Leisten unten (#448, Status: Erledigt):** Jede Leiste, die unten klebt (`FormActions`, `SelectionBar`, `WorklistBar`, eigene im Modul), setzt über der Fusszeile auf:
`bottom: var(--app-footer-height, 0px)`. `AppFooter` misst ihre Höhe selbst und setzt den Wert nur, solange sie klebt; sonst liegt die Leiste ganz unten.
`Dialog` und `Sheet` setzen den Wert auf 0. Ein eigener Scrollbereich im Modul, der nicht bis zur Fusszeile reicht, setzt `--app-footer-height: 0px` selbst.

### 2.52 Spaltenzuordnung (#149) – `ColumnMapping`, `parseCsv`, `guessMapping`

Für den Import (KONZEPT-OBERFLAECHE 3.15): Tabelle «Feld – Spalte der Datei – Beispiel», je Zielfeld eine Auswahl;
Pflichtfelder mit `*`, fehlende Zuordnung als Text «Pflichtfeld: Spalte wählen». `guessMapping` schlägt nach Name,
Bezeichnung und `aliases` vor (ohne Akzente, Gross/Klein, Satzzeichen), jede Spalte höchstens einmal. `parseCsv` liest
CSV mit Semikolon, Tabulator oder Komma (erkennt das Trennzeichen an der ersten Zeile), Anführungszeichen und BOM.
`missingTargets` liefert die Pflichtfelder ohne Zuordnung.

### 2.52a CSV lesen und schreiben (#503) – `readTextFile`, `csvText`, `downloadCsv`

Experimentell. Status: Erledigt. `DataTable` («Exportieren», `toCsv`), «Liste einladen» (2.76) und «Liste importieren» (2.102) nutzen denselben Code.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | `readTextFile` liest UTF-8, UTF-16 mit Kennung und sonst Windows-1252, so speichert Excel «CSV» | Erledigt |
| 2 | `downloadCsv(name, zeilen)`: Semikolon, Zeilenende CRLF, mit BOM für die Umlaute | Erledigt |
| 3 | Beginnt ein Feld mit `=`, `+`, `-`, `@`, Tabulator oder Wagenrücklauf, auch nach Leerzeichen, steht «'» davor: Excel rechnet es nicht als Formel, sofern Semikolon das Trennzeichen ist (Vorgabe in der Schweiz). Gleiche Regel wie im Core, nur reine Zahlen wie `-5` bleiben Zahlen. Gilt auch für Titel | Erledigt |
| 4 | `ListInput` entfernt dieses Zeichen beim Einlesen wieder, sonst bekäme das Modul `'+41 …` | Erledigt |

Alles geschieht im Browser. Dateien mit Personendaten, die der Server erzeugt, kommen weiterhin aus dem Core (Rechte, Protokoll).

### 2.53 Kalenderansichten (#150, DS29) – `CalendarView`, `MiniCalendar`, `Agenda`

Für EduKSX-Planner «Jahresplanung» und jedes Modul mit Terminen. **Jahr** zeigt das **Schuljahr** (Stichtag nach DS18,
Vorgabe 1. August, umschaltbar aufs Kalenderjahr), **Monat** ein Raster mit Kalenderwoche, **Woche** und **Tag** ein
Zeitraster (Vorgabe 7–18 Uhr) mit Jetzt-Linie; sich überschneidende Termine stehen nebeneinander. Leiste: «Heute»,
zurück/vor, Titel (höfliche Live-Region), Umschalter Jahr/Monat/Woche/Tag, Platz für «Neuer Termin».

- **Woche ab Montag**, Kalenderwoche nach ISO 8601. Wochenende ruhiger (Fläche `muted`).
- **Ferien, Feiertage, schulfreie Tage** (`DayMark`) immer mit Fläche **und** Text (Name im Feld, «Feiertag: …» für
  Bildschirmleser, Legende unter dem Kalender). Die Daten liefert das Modul (Einstellung des Admins, Import .ics); das
  Paket kennt keine kantonalen Feiertage.
- Termine in der Farbe aus dem Farbkonzept (`ValueColor`, je Kategorie), provisorische gestrichelt mit Text,
  Wiederholung mit Symbol. Mehrtägige Termine laufen im Monat als Balken, in Woche, Tag und Agenda stehen sie an jedem Tag.
- **Tastatur** im Monat und im Mini-Kalender wie in der Datumsauswahl (2.32): Pfeile ±1 Tag/Woche, Bild auf/ab ±1 Monat
  (Shift ±1 Jahr), Pos1/Ende, Enter öffnet den Tag. Termine im Monat öffnen sich per Maus oder über die Tagesansicht.
- **Heute** hat in allen Ansichten die Fläche `primary`, in der `Agenda` das Wort «heute» (#273). Der Name von Terminen
  und Tagen beginnt mit dem sichtbaren Text (WCAG 2.5.3).
- **Schmal** (unter `md`): «Woche» zeigt die `Agenda` (Liste nach Tagen); Monat scrollt waagrecht.
- `Agenda`: Liste nach Tagen, leere Tage fallen weg, Feiertage und schulfreie Tage bleiben («Keine Termine.»).
- Datumshilfen ohne Abhängigkeit in `src/lib/calendar.ts` (`addDays`, `isoWeek`, `monthWeeks`, `formatDayLong` …).
- **Planen in Woche und Tag** (#451, Status: Erledigt): `onSlotSelect` meldet Tag und Uhrzeit einer freien Stelle, eingerastet auf `slotMinutes` (Vorgabe 15).
  Termine mit `draggable` lassen sich ziehen (`onEventMove`), Einträge von ausserhalb mit `calendarDragProps` (experimentell, `onExternalDrop`);
  ein gestrichelter Rahmen zeigt die neue Zeit. Ob sie passt, prüft das Modul, auch bei belegten Zeiten.
- **Ohne Ziehen** (Pflicht, WCAG 2.5.7): «+» je Tag, auf dem Handy «Termin hinzufügen», und ein Klick auf den Termin öffnen das Formular des Moduls. Ziehen
  gibt es auf Touchgeräten nicht. Wer `onEventMove` nutzt, muss darum auch `onEventSelect` anbieten. Mehrtägige Termine sind nicht ziehbar.
  Ein abgelegter Termin endet spätestens um 23:59, weil Zeitfelder «24:00» nicht kennen.
- **Belegte Zeiten** (`busy`): schraffiert, ohne Grund, für Bildschirmleser «Belegt, 08:00–11:45». Der Server liefert den Grund gar nicht erst mit
  (Datenminimierung).
- **Stunden:** Liegt ein Termin ausserhalb von `hours`, erweitert sich das Raster.
- **Kategorien** (`categories`, #452, Status: Erledigt): Farbe, Symbol und Name, auch in der Legende. Die Reihenfolge bestimmt das Modul (Kachel vom 27.12.2026): Die erste ist
  die wichtigste und färbt in der Jahresansicht den Tag; der Text nennt alle.
- **Balken im Monat** (#452): durchgehend über die Woche, Pfeile zeigen die Fortsetzung. Balken und Termine eines Tages teilen sich drei Plätze, der Rest
  steht als «+2 weitere».
- **Eigene Umgebung** (#483, Status: Erledigt): `views` begrenzt die Ansichten, `header={false}` lässt die Leiste weg, wenn das Modul eine eigene hat,
  `hourHeight` bestimmt die Höhe einer Stunde, `weekend="auto"` blendet Samstag und Sonntag aus, wenn dort nichts steht, `monthEvents` bestimmt die Zahl der Plätze je Tag im Monat (`all` = alle).
- **Nur ansehen** (#483, Status: Erledigt): Ohne `onEventSelect` sind Termine Text und nicht mit Tab erreichbar. Ein Knopf ohne Wirkung ist nicht erlaubt.
- **Nebeneinander** stehen nur Termine, die sich überschneiden; alle anderen nutzen die ganze Breite des Tages (#483, Status: Erledigt).

### 2.54 Termine bearbeiten (#151) – `EventCard`, `EventEditor`, `RecurrenceEditor`, `SlotPicker`, `Availability`

- **Terminkarte:** Farbstreifen links, Titel, Tag und Zeit, Ort, Wiederholung in Worten, «provisorisch»; Aktionen unten.
- **Termin bearbeiten:** Titel (Pflicht), Tag (`DatePicker`), ganztägig, Von/Bis (5-Minuten-Schritte, «Bis» folgt «Von»
  mit gleicher Dauer), Ort, Wiederholung, provisorisch, Notiz; «Löschen» links (Rückfrage im Modul), «Abbrechen» und
  «Speichern» rechts. Fehler erst nach «Speichern», am Feld (`validateEvent`).
- **Wiederholung** als **iCalendar-Regel** (RFC 5545, Teilmenge, Entscheid B7): täglich, wöchentlich an Tagen, alle n
  Wochen, monatlich, jährlich; Ende nie, am Datum oder nach Anzahl; Ausnahmen (`exdates`, z. B. Ferien). Vorlagen im
  Auswahlfeld, «Eigene …» für Intervall und Tage; darunter immer die Regel in Worten («Alle 2 Wochen am Montag, bis
  30.06.2028»). `toRRule`/`parseRRule` für Speicher und .ics, `expandRecurrence` für die Anzeige. Monatlich am 31.
  fällt in kürzeren Monaten aus (wie RFC 5545).
- **Zeitfenster** (`SlotPicker`): Optionsfelder als Kacheln mit Zeit und Status **frei / teilweise frei (n von m) /
  besetzt** als Text; besetzte sichtbar, aber nicht wählbar. `commonFreeSlots` rechnet die gemeinsamen Fenster aus der
  Belegung.
- **Verfügbarkeit** (`Availability`): je Person, Raum oder Gerät ein Balken, besetzt schraffiert mit Bezeichnung,
  frei grün; jede Zeile nennt die belegten Zeiten als Text für Bildschirmleser.

### 2.55 Zeitstrahl, Meilensteine, Ressourcen (#152, KONZEPT-OBERFLAECHE 3.3) – `PlannerTimeline`, `ResourcePlan`

- **Zeitstrahl** nach den Regeln von KONZEPT-OBERFLAECHE 3.3 (DS24): Bahnen je Fach, Modul oder Thema, Tage als Spalten,
  Jetzt-Linie, Wochenende schraffiert, Zoom Woche / 2 Wochen / Monat, Bahnen ein-/ausblenden. Aufgaben als Balken mit
  Fortschritt in %, **Meilensteine** als Raute mit Titel. Klick öffnet die Detailspalte des Moduls (3.6).
- **Abhängigkeiten** (`dependsOn`): Linie vom Ende des Vorgängers zum Anfang des Nachfolgers und Text «nach …». Beginnt
  ein Nachfolger vor dem Ende des Vorgängers, wird die Linie gestrichelt, der Balken bekommt ein Warnsymbol und oben
  steht die Warnung als Text (`brokenDependencies`). Kein automatisches Verschieben.
- **Schmal** (unter `md`): senkrechte Liste nach Datum mit Bahn, Zeitraum, Vorgänger und Fortschritt.
- **Name des Balkens** (#356, WCAG 2.5.3): zuerst Titel und Fortschritt wie sichtbar, dann Zeitraum, Vorgänger, Warnung.
- **Ressourcen und Kapazität** (`ResourcePlan`): Tabelle Ressource × Tag (Raum, Gerät, Person mit Kapazität und
  Einheit); Zelle «belegt/Kapazität» mit Balken, ab 90 % «fast voll», darüber «überbucht» (rot, Text).
  Der Name der Zelle nennt Ressource, Tag, den sichtbaren Wert und ihn ausgeschrieben (#356).

### 2.56 Stundenplan (#153) – `Timetable`

- Raster **Lektionen × Tage** (Montag bis Freitag, optional Samstag), Lektion mit Nummer und Zeit, **Pausen** als eigene
  Zeile, **Doppellektionen** über mehrere Zeilen (auch über eine Pause).
- **Drei Sichten** aus denselben Daten: Klasse, Lehrperson, Raum (`timetableFor`, Auswahl mit `timetableKeys`). Jede
  Zelle nennt die beiden anderen Angaben (Klassensicht: Lehrperson · Raum).
- **Konflikt** (zwei Lektionen im selben Feld, `timetableConflicts`): Symbol, Text «Konflikt» und Hinweis oben.
  **Ausfall** durchgestrichen mit «fällt aus»; Bemerkung («nur gerade Wochen») kursiv.
- **Druck** nach KONZEPT-TOKENS §5b, **A4 quer**, mit `PrintHeader` (Wortmarke, Titel mit Sicht und Schuljahr); Auswahl
  und Knöpfe mit `data-print="hide"`.
- **Schmal** (unter `md`): je Tag eine Liste mit Zeit und Lektion.
- **Name der Lektion** (#356, WCAG 2.5.3): zuerst der sichtbare Text in derselben Reihenfolge, dann Tag und Zeit.

### 2.57 KI-Unterhaltung (#154) – `ChatThread`, `ChatMessage`, `ChatComposer`, `ChatResponseActions`, `aiMenuItems`

Gilt auch für Unterhaltungen zwischen Personen (Chat-Blase, Nachrichtenverlauf, UEBERNAHME-INTRANET-GUI «Später»).

- **Verlauf** (`role="log"`): KI links mit Funken-Symbol und Name «KI» (bzw. Name des Assistenten), eigene Nachrichten
  rechts in der Hauptfarbe; Zeit sichtbar; Systemhinweise klein in der Mitte. Folgt der neuesten Nachricht nur, wenn
  man schon unten ist; wer weiter oben liest, bleibt dort und sieht «Zur neuesten Nachricht» (#386).
- **Schrittweise Antwort:** Text erscheint fortlaufend mit Schreibmarke; der Verlauf ist währenddessen `aria-busy`,
  damit Bildschirmleser die fertige Antwort **einmal** vorlesen. «Abbrechen» als Knopf unter der Antwort, in der Eingabe
  und mit Esc; eine abgebrochene Antwort bleibt mit «Abgebrochen.» stehen.
- **Nach der Antwort:** Kopieren, Neu erzeugen, Daumen hoch/runter (`aria-pressed`). Bei «runter» kurzes Formular mit
  Grund (Falsch oder erfunden, Unvollständig, Nicht hilfreich, Unpassend für Schule, Anderes) und Bemerkung **ohne
  Personendaten**.
- **Eingabe:** wächst mit dem Text, Enter sendet, Shift+Enter neue Zeile; **Vorschläge** als Knöpfe darüber füllen das
  Feld (senden nicht); darunter die Anzeige, wo die KI rechnet (2.59).
- **KI-Seitenleiste:** `Sheet` rechts (Grösse `lg`) mit Verlauf und Eingabe, Beschreibung «Antworten prüfen, bevor sie
  verwendet werden».
- **KI-Aktionen im Kontextmenü** (`aiMenuItems`): eigene Gruppe nach den normalen Aktionen und vor gefährlichen, mit
  Trennlinie und Funken-Symbol; der Name endet für Bildschirmleser auf «(KI)».

### 2.58 KI-Nachvollziehbarkeit (#155) – `SourceList`, `Citation`, `AiTrace`, `AiDiff`

- **Quellen:** nummerierte Liste unter der Antwort (Titel, Art, Datum, Auszug); im Text hochgestellt «[n]», Klick setzt
  den Fokus auf die Quelle. Ohne Quelle steht «Ohne Quelle: … Bitte selbst prüfen.»
- **Ablauf (Trace):** zugeklappt «Ablauf anzeigen · n Schritte · Dauer · Fehler»; aufgeklappt je Schritt Art
  (Überlegen, Suchen, Werkzeug, Antwort), Status als Symbol **und** Text (erledigt, läuft, Fehler, wartet), Dauer, bei
  Werkzeugaufrufen Eingabe und Ergebnis. Keine Personendaten im Ablauf anzeigen, die die Person nicht ohnehin sehen darf.
- **Änderungen vergleichen** (`AiDiff`, `diffWords`): nach Wörtern oder Zeilen, «Markiert» (eingefügt grün
  unterstrichen, entfernt rot durchgestrichen, für Bildschirmleser «[eingefügt: …]») oder «Nebeneinander» (vorher /
  nachher); Zähler «n eingefügt, m entfernt»; «Verwerfen» und «Übernehmen» (Übernehmen = Freigabe, 2.59).

### 2.59 KI: Datenschutz und Freigabe (#156) – `ProcessingBadge`, `AnonymizationPreview`, `AiApproval`, `AiLabel`

**Gilt für alle Module mit KI.**

- **Wo die KI rechnet** (`ProcessingBadge`, Entscheid B6): **Lokal verarbeitet** (Schulserver oder Gerät, grün),
  **In der Schweiz verarbeitet** (blau), **Im Ausland verarbeitet (Land)** (Warnung, Land Pflicht). Immer Symbol und
  Text, Anbieter im Tooltip. Steht an jeder Eingabe einer KI-Funktion.
- **Was an die KI geht** (`pseudonymize`, `AnonymizationPreview`): bekannte Namen aus den Daten des Moduls (Personen,
  Klassen, Orte) und erkannte E-Mail-Adressen, Telefonnummern und AHV-Nummern werden durch Platzhalter ersetzt
  («[Person 1]», nummeriert in der Reihenfolge im Text, gleicher Wert → gleicher Platzhalter). Die Zuordnung bleibt im
  Modul; `restorePseudonyms` setzt die Originale in der Antwort wieder ein. Vorschau: links Original (bleibt hier),
  rechts gesendeter Text mit markierten Platzhaltern, darunter die Liste der Ersetzungen.
- **Freigabe durch eine Person** (`AiApproval`, Entscheid B8): Jede KI-Aktion **mit Wirkung** (speichern, senden,
  löschen, ändern, eintragen) erscheint zuerst als **Vorschlag** mit Titel, «Betrifft: …» und Liste der Änderungen.
  «Freigeben und ausführen» erst nach dem Häkchen «Ich habe den Vorschlag geprüft.», daneben «Bearbeiten» und
  «Ablehnen». Danach «Freigegeben/Abgelehnt von … am …». Nur Lesen und Antworten brauchen keine Freigabe.
- **Kennzeichnung** (`AiLabel`, Entscheid B9): KI-erzeugte Inhalte tragen **dauerhaft** «Mit KI erstellt»
  (Funken-Symbol); vor der Prüfung «· nicht geprüft» (gestrichelt), danach «· geprüft von … am …». Modell im Tooltip.

### 2.60 Rechtsverweis und Gesetzesansicht (#183, DS32) – `LegalRef`, `LawViewer`, `legalAnchor`

**Gilt für alle Module, die Regeln aus Gesetzen ableiten** (Herkunft: Prototypen EduKSX-Staffing «Hilfe und Gesetze»,
EduKSX-Flow «Quelle je Schritt», EduKSX-Codex).

- **Verweis** im Text kurz und einheitlich: «§ 12 LPVO», «§ 12 Abs. 2 LPVO», Bundesrecht «Art. 19 BV» (`kind="art"`).
  Waage-Symbol davor, Titel der Bestimmung im Tooltip und für Bildschirmleser.
- Ziel: eigene Gesetzesansicht über die feste Sprungmarke `legalAnchor(gesetz, nr)` («#lpvo-12»), sonst die amtliche
  Quelle (ZH-Lex, Fedlex) in neuem Tab mit Hinweis. Mit `onOpen` kann das Modul die Bestimmung im Seitenpanel öffnen.
- **Gesetzesansicht:** Titel mit Abkürzung, Systematische Nummer und Stand; Abschnitte, Paragrafen, nummerierte
  Absätze; Suche über Nummer, Titel und Text mit Trefferzahl (angesagt). **Aufgehobene** Bestimmungen bleiben sichtbar,
  gedämpft, mit Text «aufgehoben». Zusatzzeile je Paragraf erlaubt («In EduKSX-Staffing: Pensen»).
- Texte der Erlasse liefert das Modul (EduKSX-Codex als Quelle), nie das Paket. Stand immer angeben.

### 2.61 Prüfergebnis (#183, DS32) – `CheckResults`, `canRelease`

Fachliche Prüfung über ganze Datenbestände **vor einer Freigabe oder einem Versand** (Staffing: Pensen, Klassen;
Flow: Vorlage; Sign: Prüfliste). Unterschied zu `ErrorSummary` (2.50): dort Eingabefehler eines Formulars.

- Drei Stufen: **Fehler** sperrt Freigabe/Senden (`canRelease`), **Warnung** muss bewusst bestätigt werden,
  **Hinweis** informiert. Immer Symbol und Text, Farbe nur zusätzlich.
- Kopf mit Zähler je Stufe, Zeitpunkt «Geprüft am …» und «Erneut prüfen». Befunde: Fehler zuerst, je mit Ort
  («Klasse 2b»), Text, optional Rechtsgrundlage (`LegalRef`) und «Zur Stelle».
- Ohne Befund: «Keine Befunde» mit Häkchen. Die Regeln selbst prüft das Modul (oder das Backend).

### 2.62 Freigabeweg (#184, DS32) – `ApprovalFlow`, `stageState`

**Gilt für jede Freigabe mit mehr als einer Person** (Staffing Freigaben und Sammelfreigabe, Flow Vier-Augen und
Mehrfachgenehmigung, Sign Unterzeichnende, Time Visum). Einzelne Prüfung eines KI-Vorschlags: `AiApproval` (2.59).

- Stufen **nacheinander** (Vorgabe, nummeriert) oder **gleichzeitig**. Eine Stufe hat eine oder mehrere Personen und
  braucht `required` Zustimmungen; zwei von zwei heisst sichtbar «Vier-Augen-Prinzip».
- Zustand je Person und Stufe: offen, ist dran, freigegeben, abgelehnt, übersprungen – Symbol und Text, Zeit, Bemerkung.
- **Stellvertretung** sichtbar: «Cora Test (in Vertretung für Dan Probe)».
- Entscheiden: «Freigeben» und «Ablehnen»; **Ablehnen nur mit Begründung**. Wer selbst eingereicht hat, darf nicht
  freigeben (`canDecide` setzt das Modul). Kopf zeigt Gesamtzustand und «Eingereicht von … am …».

### 2.63 Aufgaben und Mitteilungen (#184, DS32) – `TaskInbox`, `NotificationBell`

- **Eingang «Für Sie»** (`TaskInbox`): alle offenen Aufgaben der angemeldeten Person aus allen Modulen, je mit
  Modul-Icon (EduKSX-UI/icons), Art (**Zu unterschreiben, Zu genehmigen, Zu erledigen, Zu prüfen**), Titel, Herkunft
  und Frist. Sortiert nach Frist, ohne Frist zuletzt; **überfällig** mit Symbol und Text. Filter nach Art. Leer:
  «Nichts zu tun.» «Öffnen» springt ins Modul. Gehört auf die Startseite (Cockpit/Kacheln, 2.11).
- **Glocke** (`NotificationBell`) rechts in der Kopfzeile: Zähler ungelesener Mitteilungen (ab 100 «99+», Zahl auch im
  Namen des Knopfs), Liste im Popover mit ungelesen fett und Punkt, «Alle als gelesen markieren», «Alle Mitteilungen».
  Mitteilungen informieren; was jemand **tun** muss, ist eine Aufgabe und gehört in den Eingang.

### 2.64 Soll, Ist, Saldo (#185, DS32) – `TargetActual`, `formatHours`

Für Zeit (Time), Pensen und Budget (Staffing), Last (Flow).

- Reihenfolge immer **Soll · Ist · Saldo**, Einheit immer dabei (h, %, VZE, CHF, Lektionen). Beschriftung übersteuerbar
  (Budget · Verbrauch · Saldo).
- **Saldo = Ist − Soll** mit Vorzeichen (+, typografisches −, ±0) und Wort «Überschuss», «fehlt» oder «im Rahmen»
  (innerhalb `tolerance`). `higherIs`: `bad` (Budget überzogen rot), `good`, `neutral` (Abweichung als Warnung).
- Stunden in **h:mm** (`formatHours(8.4)` → «8:24»), sonst Dezimal de-CH. Balken mit Marke bei 100 %; kompakte Form
  für Tabellenzellen.

### 2.65 Funktionendiagramm (#185, DS32) – `ResponsibilityMatrix`

Zuständigkeiten Aufgaben × Rollen/Gremien (Flow, Codex, Staffing). Kürzel nach Verwaltungspraxis, Vorgabe **A** Antrag,
**E** Entscheid, **V** Vollzug, **M** Mitsprache (übersteuerbar). Legende über der Tabelle ist Pflicht. Kürzel als Text,
leere Zelle «–». Bearbeiten: Zelle schaltet A → E → V → M → leer. Kopfzeile und erste Spalte bleiben stehen, Gruppen
als Zwischenzeilen. Regel «genau ein E je Aufgabe» prüft das Modul (z. B. mit `CheckResults`). Der Name der Zelle nennt
Rolle, Kürzel und ausgeschriebene Zuständigkeit (#356, WCAG 2.5.3).

### 2.66 Ablage (#186, DS32) – `FolderTree`, `FileList`, `formatFileSize`

Persönliche Ablage (Sign) und Dokumente je Thema (Codex). **Ordnerbaum** nach ARIA-Muster «Tree View» (↑/↓, → öffnet,
← schliesst bzw. springt zum Elternordner, Pos1/Ende, Enter wählt), Zahl der Dateien, Dateien auf Ordner ziehen.
**Dateiliste** als Tabelle mit Name, Typ, Grösse (B/kB/MB de-CH), Geändert (DD.MM.YYYY), Kennzeichen («signiert») und
Aktionen (`MoreMenu`, Löschen am Ende). Leerer Ordner mit Hinweis aufs Hochladen (`FileDrop`, 2.33). Dateivorschau
(PDF, Word) bleibt im Modul.

### 2.67 Abgleich und App installieren (#186, DS32) – `SyncStatus`, `InstallAppButton`

- **Abgleich**: genau ein Zustand sichtbar, Symbol und Text: **Gespeichert (um 10:20)**, **Wird gespeichert …**,
  **Offline – n Änderungen warten**, **Konflikt beim Abgleich** («Lösen»), **Speichern fehlgeschlagen** («Erneut
  versuchen»). Wechsel höflich angesagt, Fehler und Konflikt sofort. Offline Erfasstes bleibt sichtbar bis zum
  Abgleich, nie still verworfen. Kompakt nur Symbol (Handy-Kopfzeile).
- **App installieren** (PWA, z. B. Time): Knopf nur, wenn der Browser es anbietet oder auf iPhone/iPad (dort Anleitung
  «Teilen › Zum Home-Bildschirm»); installiert → kein Knopf.

### 2.68 Markdown (aus dem INTRANET, #187, DS32) – `Markdown`

Markdown **sicher** anzeigen (Changelog, Neuigkeiten, KI-Antworten, Hilfetexte): Überschriften (# → h2,
`headingOffset`), Absätze, Listen, Zitate, fett/kursiv, `Code`, Links. **Kein HTML**: es erscheint als Text. Links nur
`https:` und `mailto:`, extern in neuem Tab mit Hinweis. Glossar-Begriffe über `renderText` (`TermText`).

### 2.69 Löschen (aus dem INTRANET, #187, DS32) – `DeleteButton`

Löschen **immer mit Rückfrage** (`AlertDialog`, 2.6): Titel nennt Art und Namen («Dokument «Elternbrief März» löschen?»),
Text die Folgen und ob es rückgängig geht. Fokus zuerst auf «Abbrechen». Als Symbolknopf (Papierkorb) in
Tabellenzeilen mit Namen im Tooltip. Promise: Knopf lädt, Dialog bleibt bei Fehler offen.

### 2.70 Kurzbezeichnung (aus dem INTRANET, #187, DS32) – `FitLabel`

Bezeichnung schaltet bei zu wenig Platz (Breite des Elternelements) auf die **Kurzform**: «Schulleitung» → «SL»,
«Schuljahr 2027/28» → «SJ 27/28» (DS18). Langform im Tooltip und für Bildschirmleser. Kurzformen aus Daten bzw.
EduKSX-Glossary, nie geraten.

### 2.71 Schnittstelle (#187, DS32) – `ApiEndpoint`

Für das Seitenmuster «Entwickler» (KONZEPT-OBERFLAECHE §3.16): Aufruf mit **Methode als Text** (GET, POST, PUT, PATCH,
DELETE; Farbe zusätzlich), Pfad in Mono, Zusammenfassung; aufklappbar Berechtigung, Parameter (Pflicht mit *),
Beispiel-Anfrage und -Antwort (CodeBlock mit Kopieren). Nur erfundene Beispieldaten. `level` setzt die Stufe der
Überschrift (Vorgabe 4, #273).

### 2.72 Sitemap (#206) – `Sitemap`, `buildSitemap`, `countSitemap`, `filterSitemap`

Kennung `EDX-UI:sitemap`. Jedes Modul mit Oberfläche hat die Seite `/sitemap` (Pflicht, EduKSX-Architektur
KONZEPT-MODULVORLAGE §4.5, Regeln S1–S7) und baut sie mit diesem Baustein, ohne die Seitenliste von Hand zu pflegen.

- **Daten** (`src/lib/sitemap.ts`): `buildSitemap(groups, pages)` nimmt die Menüdaten (`NavGroup[]`, schon nach Rechten
  gefiltert) und je Menü-ID die Seiten ohne eigenen Menüpunkt (`SitemapPage`: `path` mit Platzhaltern wie in der Route,
  `label`, `reach` = `link` über eine Seite / `flow` Ablauf / `mail` Mail oder Brief / `menu` echte Adresse des
  Menüpunkts hinter einer festen Weiterleitung, `via` Weg als Text, `hidden` bei strengerem Recht). Reihenfolge wie das
  Menü; Untereinträge rekursiv; `planned` bleibt sichtbar mit «geplant», ohne Link. Seiten unter einem nicht sichtbaren
  Menüpunkt fallen weg (S3). Adressen mit `{…}` werden nie zu Links. `countSitemap` zählt Seiten und Seiten ohne
  Menüpunkt (ohne geplante und reine Untermenüs), `filterSitemap` sucht in Name, Adresse und Weg (ohne Akzente und
  Gross/Klein) und filtert «nur ohne Menüpunkt»; Menüpunkte über einem Treffer bleiben gedämpft als Weg stehen.
- **Baustein** `Sitemap` (`sections`, `showPaths` Vorgabe an, `labels`, `linkComponent` für Inertia-Links,
  `defaultFilter`): Kopf mit zwei Kennzahlen («Seiten», «ohne Menüpunkt», `StatCount`), Suchfeld (`SearchField`),
  Umschalter «Alle Seiten» / «Nur ohne Menüpunkt» (`ToggleGroup`) und Sprungleiste zu den Abschnitten. Je Menügruppe ein
  Abschnitt mit `h2` und Farbbalken links aus `NavGroup.color` (Token), darunter eine verschachtelte Liste (`ul`/`li`,
  keine Tabelle): Name als Link bzw. Text, rechts die Adresse in Mono (`translate="no"`, bricht um), darunter gedämpft
  der Weg. Eigene Abschnitte (z. B. «Öffentliche Seiten») gibt das Modul zusätzlich mit.
- **Seiten ohne Menüpunkt** tragen ein `Badge` mit Text («über Seite», «Ablauf», «Mail/Brief») und eine Randmarkierung
  links in `destructive` – nie nur Farbe (WCAG 1.4.1). Menüpunkte tragen kein Kennzeichen.
- Leere Suche: «Keine Treffer.»; die Trefferzahl wird angesagt (`aria-live="polite"`). Hell, dunkel, hoher Kontrast;
  ganz mit Tastatur; Handy ohne waagrechtes Scrollen. `data-slot="sitemap"`, `sitemap-section`, `sitemap-node`. Texte
  Deutsch (`SITEMAP_LABELS`), alle übersteuerbar.
- **Einstieg bei Adressen mit Platzhalter** (#465, Status: Erledigt): Der Name führt auf den letzten Menüpunkt davor, der sich direkt
  öffnen lässt, und nennt ihn («öffnet «Klassen»»). `entry` je Seite wählt einen anderen Menüpunkt, `entry: false` lässt den Link weg,
  `entryLinks: false` gilt für alle. Nicht sichtbare und geplante Menüpunkte werden nie zum Einstieg.
- **Nicht im Paket:** `sitemap.xml` und `robots.txt` entstehen auf dem Server des Moduls (Architektur S5/S6); UI liefert
  nur die Seite für Menschen.

```tsx
// EDX-UI:sitemap
const sections = buildSitemap(sekNav(auth.can), SITEMAP_PAGES);
<Sitemap sections={[...sections, publicSection]} linkComponent={InertiaLink} />
```

### 2.73 Rechteübersicht der Person (#262) – `RightsOverview`

Kennung `EDX-UI:rechteuebersicht`. Jedes Modul mit Anmeldung zeigt der angemeldeten Person im eigenen Konto ihre Rollen
(Pflicht, EduKSX-Architektur KONZEPT-ROLLEN §8l, RO29, RU1–RU8). Der Baustein liegt im experimentellen Einstieg
`@eduksx/ui/experimental`, bis ein Modul ihn produktiv nutzt.

- **Daten** (`RightsOverviewData`): unverändert aus dem Baustein im EduKSX-Core (Issue #506, «Form der Daten»). Module
  rechnen nichts nach und ergänzen nichts. Fehlt ein Block in den Daten, erscheint er nicht, auch kein Hinweis darauf.
- **Eigene Rollen:** Bezeichnung, Kurzbeschreibung, Herkunft (aus Ident oder im Modul vergeben), Gültigkeit, aufklappbar
  die wirksamen Rechte. Ohne Rolle ein Satz. Danach die Grundrechte und, wo vorhanden, die Zugangsrolle.
- **Nicht wirksame Rollen:** eigener Block mit Zustand («ruht», «abgelaufen», «noch nicht gültig»), Datum und Grund aus
  der festen Liste, ohne einzelne Rechte.
- **Weitere Rollen (ausgegraut):** je Rolle «nicht zugewiesen» und die Stelle, die sie vergibt, bei im Modul
  vergebbaren Rollen (`in_module`, RU6, #267) zusätzlich «auch durch die Verwaltung dieses Moduls»; darüber der Weg zur Rolle
  und die Kontaktangabe der Stelle (nur `mailto:` und `https:`). Kein Name einer Person, keine Anzahl, kein Antrag (RU8).
- **Nie nur Farbe:** Zustand immer als Symbol und Text; ausgegraut heisst `muted-foreground` und gestrichelter Rand, nie
  Transparenz (Kontrast AA bleibt). Ausgegraute Rollen sind Text, keine gesperrten Bedienelemente.
- **Lokale Sitzung eines verknüpften Kontos** (`session: 'local_linked'`): nur Hinweis und Grundrechte, mit
  `identLoginHref` ein Link zur Anmeldung über Ident.
- Unbekannte Werte zeigen einen allgemeinen Text, nie den technischen Schlüssel. Texte Deutsch
  (`RIGHTS_OVERVIEW_LABELS`), übersteuerbar; `level` setzt die Überschriftenebene.

```tsx
// EDX-UI:rechteuebersicht
import { RightsOverview } from '@eduksx/ui/experimental';

<RightsOverview data={rechte} identLoginHref="/anmelden/ident" />
```

**Ergänzung #264 (KONZEPT-ROLLEN §8m, VM12):** `origin: 'module'` zeigt «Im Modul vergeben, gespeichert in Ident».
Die freiwillige Liste `suspended` (`name`, `description`, `since`, `until`) erscheint im Block der nicht wirksamen Rollen
mit «im Modul ausgesetzt», Beginn, Ende und der Rechteverwaltung der Schule als Stelle, ohne Grund und ohne Namen. Fehlt
die Liste, ändert sich nichts.

### 2.74 Rollen im Modul vergeben (#264) – `RoleAssignments`

Kennung `EDX-UI:rollenvergabe`. Seite für Personen, die ein Modul für die Schule verwalten, in Organisationen, die Ident
führt (EduKSX-Architektur KONZEPT-ROLLEN §8m, RO30, VM1–VM21). Experimenteller Einstieg `@eduksx/ui/experimental`.

- **Der Baustein entscheidet nichts:** Vergebbare Rollen (`assignable`), mögliche Schritte (`actions`) und Fristen
  (`limits`) stehen in den Daten, Ident prüft jeden Schritt selbst (VM7). Zusätzlich zeigt er nie Schritte an der
  eigenen Person und nie «Entziehen» bei einer Rolle, die nur aus einer Funktion stammt.
- **Je Person:** Rollen mit Zustand (Symbol und Text), Herkunft (Funktion oder Modul, nie die Funktionsrolle) und
  Gültigkeit. Ein offener Antrag (`pending`) steht neben dem Zustand, weil die Rolle bis zur Bestätigung unverändert
  gilt: Vergabe wartet auf die zweite Person, längere oder wiederholte Aussetzung auf die Rechteverwaltung der Schule.
  Rollen aus einer Funktion ändert die Rechteverwaltung der Schule; der Hinweis steht über der Liste.
- **Schritte:** «Rolle geben» (Rolle, Ende), «Entziehen», «Aussetzen» (Ende, Grund aus der Liste VM10, kein Freitext),
  «Aussetzung aufheben». Jeder Dialog endet mit «Weiter zu Ident»; vorher ändert sich nichts. Bei weitreichenden
  Rechten sagt der Dialog, dass eine zweite Person bestätigt.
- **Rückkehr:** `result` zeigt den Ausgang (auch «Antrag gestellt» und «abgebrochen») und erhält den Fokus.
- **Abgewiesen:** Der Dialog bleibt offen und nennt den Ausweg, nie den technischen Grund. Unbekannte Werte zeigen den
  allgemeinen Text.
- **Ladefehler:** keine Liste, auch keine alte. **Sichtung ausstehend** (`review_pending`): kein Vergeben und Aussetzen,
  Entziehen und Aufheben bleiben (VM13).
- **Nichts speichern:** Das Modul reicht die Daten im Durchlauf weiter (VM8). Suche und Seitenwechsel gibt es als
  `toolbar` und `footer` herein.

| Offener Punkt | Status |
| --- | --- |
| Form der Daten mit EduKSX-Core #509 abgleichen, sobald dort gebaut wird | Offen |
| Wahl des Geltungsbereichs bei der Vergabe (VM20, im Konzept ZU PRÜFEN): im Baustein nicht enthalten | Offen |
| Prüfung mit einem echten Screenreader | Offen |

```tsx
// EDX-UI:rollenvergabe
import { RoleAssignments } from '@eduksx/ui/experimental';

<RoleAssignments data={vergabe} loadProblem={fehler} onRetry={neuLaden} result={ausgang} onAction={zuIdent} />
```

### 2.75 Entwicklermodus (#281, DS39) – `DeveloperMode`

Kennung `EDX-UI:entwicklermodus`. Zeigt in einem Modul, welche Bausteine aus `@eduksx/ui` eine Seite nutzt, auf Basis der
Kennung im HTML (§6.9). Experimenteller Einstieg `@eduksx/ui/experimental`.

- **Freigabe:** Der Server des Moduls entscheidet: nur in DEV und TEST und nur mit dem Recht `system.develop`
  (EduKSX-Architektur KONZEPT-ROLLEN §4). Ohne `allowed` fehlt der Befehl, und die Anzeige wird nicht geladen.
- **Einschalten** über die Suche (Ctrl/⌘ K), Befehl «UI-Bausteine anzeigen oder ausblenden»; beenden mit demselben Befehl
  oder «Beenden» in der Leiste. Der Zustand gilt nur im Tab (`sessionStorage`).
- **Hover** (Vorgabe): Rahmen und Schild mit Kennung, Name, Teil und Variante unter Maus oder Tastaturfokus.
- **Rahmen:** alle sichtbaren Bausteine mit der Kennung oben links. Hat ein Schild keinen Platz, entfällt es; der Name
  steht dann beim Überfahren. Verdecktes und Weggescrolltes bleibt ohne Rahmen, Teile desselben Bausteins ebenso.
- **Liste:** Bausteine der Seite mit Anzahl, «Zeigen» und «Kopieren»; der Weg für Tastatur und Handy.
- **Alt+Klick** kopiert die Kennung und löst im Modul nichts aus. Ein normaler Klick bedient das Modul wie immer.
- **Bausteine des Moduls** (`data-slot` ohne `data-edx`) sind gestrichelt, Schild «Modul: <Teil>».
- **Ohne Nebenwirkung:** eigene oberste Ebene, auch über einem offenen Dialog, kein Einfluss auf das Layout, fehlt im
  Druck. Gelesen werden nur Kennung, Teil und Variante, nie Texte oder Werte; gesendet wird nichts.

| Offener Punkt | Status |
| --- | --- |
| Übernahme je Modul mit eigenem Issue, nach dem Release | Offen |

```tsx
// EDX-UI:entwicklermodus
import { DeveloperMode, developerModeCommands } from '@eduksx/ui/experimental';

<CommandPaletteButton items={[...befehle, ...developerModeCommands(darfEntwickeln)]} />
<DeveloperMode allowed={darfEntwickeln} />
```

### 2.76 Rechteverwaltung für EduKSX-Ident (#255) – `Memberships` und Bestand

Welche Komponenten das Portal der Schule braucht (EduKSX-Architektur KONZEPT-IDENT §3b, VS2, VS7–VS9, EL1–EL13) und was
heute bereitsteht. Stand 25.12.2026.

| Komponente | Regel | Bestand | Status |
| --- | --- | --- | --- |
| Rollen je Person: vergeben, entziehen, aussetzen | VS8 | `RoleAssignments` (§2.74, experimentell). Texte gehen vom Modul aus («Weiter zu Ident») und lassen sich über `labels` ersetzen | Erledigt |
| Eigene Rollen und Rechte der Person | VS15 | `RightsOverview` (§2.73, experimentell) | Erledigt |
| Stand einer Freigabe mit zweiter Person | VS8 | `AccessRequests` (Etappe 2, freigegeben 25.12.2026, experimentell); `ApprovalFlow` zeigt weiterhin nur Stufen | Erledigt |
| Überprüfung der Zuweisungen (bestätigen, nicht bestätigen, Frist) | VS9 | `AccessReview` (Etappe 2, freigegeben 25.12.2026, experimentell). Die Sichtung nach VM13 ist nicht enthalten | Erledigt |
| Rollen und Zuordnung (welche Rolle woraus folgt) | VS2 | `RoleMapping` (Etappe 3, freigegeben 25.12.2026, experimentell); `ResponsibilityMatrix` bleibt ein Funktionendiagramm, keine Rollenverwaltung | Erledigt |
| Zugehörigkeiten bestätigen, ablehnen, entziehen | VS7 | `Memberships` (Etappe 1, freigegeben 24.12.2026, experimentell) | Erledigt |
| Übersicht der Organisation (Zugehörigkeit, Rollen, seit, bis, durch wen) | VS9, VS10 | `Memberships`, Teil «Personen der Schule», ohne Export | Erledigt |
| Einladungen (aussprechen, widerrufen, Stand) | EL1–EL13 | `Invitations` (Etappe 4, freigegeben 25.12.2026, experimentell) | Erledigt |
| Ganze Liste einladen | SL1–SL3, SL5 | `Invitations` mit `data.list` und `onCheckList` (#293, freigegeben 25.12.2026, experimentell); die Grenzen liefert Ident | Erledigt |
| Mit einer neuen Liste vergleichen | SL4 | `MembershipComparison` (#293, experimentell) | Erledigt |

Einbau in EduKSX-Ident ist nicht geprüft. Jede Etappe des Portals braucht im Konzept eine eigene Freigabe.

`Memberships` (Kennung `EDX-UI:zugehoerigkeiten`, Einstieg `@eduksx/ui/experimental`):

- **Der Baustein entscheidet nichts:** Mögliche Schritte stehen in den Daten (`actions`), Ident prüft jeden Schritt
  selbst. Zusätzlich zeigt er nie Schritte an der eigenen Person.
- **Bestätigen:** «Mitglied» ist immer vorgewählt, auch wenn Edulog «Admin» vorschlägt. «Admin» wird ein Antrag mit
  zweiter Person (VS8). **Ablehnen** löscht den Vorschlag, **Entziehen** nennt die Folge für Zugang und Konto.
- **Übersicht:** je Person Rolle in der Schule, Anmeldeweg, Funktionsrollen mit Stand, seit, bis und durch wen (VS9).
- **Datenminimierung (VS10):** Die Typen kennen weder Kennung des Anbieters noch Anmeldezeit noch andere Schulen;
  E-Mail nur, wenn sie gleichnamige Personen unterscheidet. Kein Export, nichts wird im Browser gespeichert.
- **Abgewiesen, Ladefehler, Ausgang** wie bei `RoleAssignments` (§2.74).

`AccessRequests` (Kennung `EDX-UI:antraege`), Anträge mit zweiter Person (VS8, KONZEPT-ROLLEN VM5, VM10, HI4):

- **Arten:** Rolle geben, Rolle «Admin» in der Schule, längere oder wiederholte Aussetzung, weitreichende Zuordnung
  einer Funktion (`mapping`, ohne Person und ohne Zeitraum).
- **Nie selbst:** Wer den Antrag gestellt hat, kann ihn nur zurückziehen; wen er betrifft, hat keinen Knopf, auch wenn
  die Daten einen Schritt nennen. Ohne zweite Person (`second_person_available`) bleibt der Antrag offen, mit Hinweis.
- **Wartefrist** (`approve_from`): Das Datum steht da, wo sonst «Bestätigen» ist.
- **Zwei Konten derselben Person** (HI4): Nennen die Daten `holders`, zeigt der Dialog, wer das Recht schon hat, und
  verlangt die ausdrückliche Bestätigung (`different_person`).
- **Ohne Begründung:** kein Freitext; die Person erfährt nur den Ausgang (VS11).

`AccessReview` (Kennung `EDX-UI:ueberpruefung`), Überprüfung der Zuweisungen (VS9, KONZEPT-ROLLEN §8):

- **Je Zuweisung** «Bestätigen» oder «Nicht bestätigen». Nichts ist vorgewählt, und es gibt bewusst kein «Alle
  bestätigen», damit die Überprüfung nicht zum Durchwinken wird.
- **Gemeinsam speichern:** Ein Dialog nennt jede Person und Zuweisung, nicht bestätigte zuerst. So genügt eine frische
  Anmeldung. Es gelten alle Entscheide oder keiner; bei einer Ablehnung bleibt die Auswahl.
- **Fristen** stehen in den Daten (`due_at`, `blocked_from`, `extends_to`). Nicht Bestätigtes sperrt Ident nach der
  Frist, nie wird still verlängert. Für ein sofortiges Ende verweist der Text auf das Entziehen.
- **Eigene Zuweisungen** überprüft eine andere Person. Die Auswahl gilt nur für die gezeigten Personen.

`RoleMapping` (Kennung `EDX-UI:rollenzuordnung`), Rollen und Zuordnung (VS2, KONZEPT-ROLLEN GR2, GR3, GR6–GR8, FS4, EA1):

- **Darstellung wählt das Modul** (`variant`, Entscheid 25.12.2026): `detailed` (Vorgabe) zeigt Rechte und Folgen gleich.
  `compact` zeigt eine Zeile je Funktion, alle Einzelheiten zugeklappt, auch bei neuen Rechten; das Abzeichen «neue
  Rechte» weist darauf hin. Regeln, Auswahl und Dialog sind in beiden gleich.
- **Je Funktion** «Zuordnen» oder «Weglassen». Vorschläge und neue Rechte sind nie vorgewählt, es gibt kein «Alle
  zuordnen».
- **Vor der Freigabe** nennt der Dialog zuerst, was wegfällt, dann die Zuordnungen mit ihren Rechten, die Aufgabe und die
  Angaben an das Modul. Pflicht ist die Bestätigung, dass die Mitarbeitenden informiert sind; bei Zugangsrollen auch, dass
  Lernende die Funktion nicht haben.
- **Ohne Datenschutzhinweis** (`notice_ready`) lässt sich nur weglassen.
- **Weitreichendes** (`needs_approval`) wird ein Antrag und erscheint in `AccessRequests`.
- **Speichern je Modul:** Es gelten alle Entscheide oder keiner; bei einer Ablehnung bleibt die Auswahl.

`Invitations` (Kennung `EDX-UI:einladungen`), Einladungen der Schule (EL1–EL13):

- **Einladen:** Adresse, Personengruppe und die Bestätigung, dass es keine Lernenden sind (EL7). Lernende und
  Erziehungsberechtigte zeigt der Baustein nie, auch wenn die Daten sie nennen. Es entsteht immer «Mitglied».
- **Rollen vormerken** (EL2): nur, was Ident in `roles` anbietet. Weitreichendes folgt nach der Annahme als Antrag.
- **Datenminimierung** (EL8, EL9): kein Name, kein Freitext. Abgeschlossene Einladungen haben im Typ keine Adresse, nur
  Ausgang, Daten und einladende Person.
- **Keine Aufzählung** (EL10): Der Baustein meldet nur, ob jemand zur eigenen Schule gehört oder schon eingeladen ist, nie
  ob die Adresse ein Konto in Ident hat. Es gibt keine Erinnerung und kein Verlängern.
- **Ganze Liste** (SL1–SL3, #293), zwei Schritte im Dialog:
  1. CSV- oder Textdatei wählen, eine Gruppe für alle (Entscheid 25.12.2026), einmal bestätigen, dass keine Lernenden darin
     stehen. Eine neue Datei verlangt eine neue Bestätigung. Vorher verlässt keine Adresse das Gerät.
  2. Ident prüft die Adressen (`onCheckList`). Die Übersicht nennt, wie viele eingeladen werden, wer schon zur Schule gehört
     und wer schon eine offene Einladung hat. Erst dann wird gesendet.
- **Datei im Browser:** Heraus kommen nur Adressen; andere Spalten und die Datei werden nie übertragen oder gespeichert.
  Doppelte und ungültige Zeilen stehen mit ihrer Zeilennummer wie in Excel da. Enthalten mehrere Spalten Adressen, wählt die
  Person die richtige. Excel-Dateien (XLSX) liest der Baustein nicht, er nennt den Weg über CSV.
- **Grenzen aus Ident** (`data.list`): Höchstzahl je Liste und die Zahl, ab der eine zweite Person nötig ist. Der Baustein
  kennt keine eigenen Zahlen, weil SL3 sie noch als ZU PRÜFEN führt. Der Antrag erscheint in `AccessRequests`.
- **Keine Rollen für Listen:** Vormerken geht nur bei einzelnen Personen.
- **Nicht enthalten:** die Seite, auf der die eingeladene Person annimmt (EL4).

`MembershipComparison` (Kennung `EDX-UI:listenvergleich`), Vergleich mit einer neuen Liste (SL4):

- **Nur ein Vorschlag:** Niemand ist vorgewählt, es gibt kein «Alle wählen». Entzogen wird nach der Auswahl und einer
  Bestätigung, die alle Betroffenen nennt.
- **Nicht wählbar:** das eigene Konto und die letzte Admin-Person (`blocked`, E48), mit Grund.
- **Nicht vergleichbar:** Personen ohne bestätigte Adresse, über Edulog oder aus der Personalgruppe stehen getrennt.
- **Zweite Person:** über der Grenze `approval_above` aus Ident wird der Entzug ein Antrag.
- **Nach dem Entzug** sind Datei und Ergebnis weg.

| Offener Punkt | Status |
| --- | --- |
| Form der Daten ist ein Vorschlag; mit EduKSX-Ident abgleichen, sobald dort gebaut wird | Offen |
| Regeln des Core-Konzepts zu Freigabe und Überprüfung (E26, E28, E43, E55) liegen in EduKSX-Core und sind hier nur über das Architektur-Repository belegt; vor dem Einbau abgleichen | Offen |
| Frist bis zur Löschung eines Kontos ohne Zugehörigkeit (VS7, 30 Tage ZU PRÜFEN): Text nennt darum keine Zahl | Offen |
| Prüfung mit einem echten Screenreader | Offen |

### 2.77 Modul-Symbol und Startbild (#287, DS20) – `ModuleSymbol`, `PublicHero`

Regeln in `KONZEPT-OBERFLAECHE.md` §2.1a. Experimenteller Einstieg `@eduksx/ui/experimental`. Status: Erledigt.

- `ModuleSymbol` (`name`, `size`, `set`, `title`): Symbol eines Moduls im gewählten Set. Bis das Campus-Set geladen ist
  oder wenn es nicht geladen werden kann, steht das klare Symbol in derselben Grösse da. Ohne `title` dekorativ.
  `AppHeader`, `SideNavHeader` (`module`) und der Modulwechsel nutzen es von selbst (#361).
- `PublicHero` (`eyebrow`, `title`, `highlight`, `description`, `actions`, `modules`, `level`, `stil`): Kopfbereich einer
  öffentlichen Seite. Das Bild ist in Campus, Bühne, Clay und Glas reiner Schmuck; Inhalte stehen immer auch als Text auf der Seite.

### 2.78 Wartungsseite (#324) – `@eduksx/ui/wartungsseite.html`

Seite «Im Moment nicht erreichbar» für alle Module. Sie erscheint, wenn ein Modul gewartet wird oder nicht antwortet, und
kommt darum als **fertige HTML-Datei** statt als React-Baustein. Aussehen: Entscheid Markus 25.12.2026. Status: Erledigt.

- **Erzeugt aus den Tokens:** `scripts/build-wartungsseite.mjs` (Teil von `npm run tokens`) schreibt `dist/wartungsseite.html`
  aus `tokens/tokens.json` und `tokens/kontrast.json`. Die Datei wird nie von Hand geändert.
- **Ohne JavaScript, Bilder, Schriftdateien und fremde Quellen.** Sie läuft unter
  `default-src 'none'; style-src 'unsafe-inline'`. Ist Inter nicht installiert, erscheint die Systemschrift.
- **Hell, dunkel und Kontrast erhöht** folgen dem Gerät, die Einstellung im Modul ist hier nicht bekannt.
- **Text** auf Deutsch, kurz auf Englisch. Keine Angaben zu Modul, Server oder Fehlerursache, keine Personendaten.
- **Neu laden:** jede Minute (WCAG 2.2.1: keine Eingaben, nichts geht verloren).
- **Ausliefern** mit Status 503, `Retry-After` und `Cache-Control: no-store`, damit Suchmaschinen und Zwischenspeicher sie
  nicht als Inhalt übernehmen. Das macht der Proxy bzw. das Modul.

### 2.79 Gerätevorschau (#365) – `DevicePreview`

Kennung `EDX-UI:geraetevorschau`. Zeigt Entwicklern die aktuelle Seite eines Moduls als Handy oder Tablet, direkt im
Browser. Experimenteller Einstieg `@eduksx/ui/experimental`. Status: Erledigt.

- **Ort:** Kopfzeile, direkt neben dem Modulnamen (`brandActions` von `AppHeader`): Desktop, Handy, Tablet, dazu
  «Querformat». Auf dem Handy selbst fehlt der Umschalter.
- **Schmales Fenster:** Unter «desk» (640 px) blendet sich die Vorschau mit dem Umschalter aus, die Wahl bleibt gemerkt und
  gilt beim Verbreitern wieder (#433).
- **Tastatur:** Alles, was die Vorschau überdeckt, ist gesperrt (`inert`): Inhalt, Fusszeile, Seitenleiste und Kopfleiste
  von `SidebarLayout`. Kopfzeile und Vorschau bleiben bedienbar (#432).
- **Freigabe** wie beim Entwicklermodus (§2.75): Der Server entscheidet, nur DEV und TEST, nur mit `system.develop`.
- **Echte Umbrüche:** Die Seite läuft ein zweites Mal in einem `iframe` in Gerätegrösse (Handy 390 × 844, Tablet
  820 × 1180), mit derselben Sitzung. Passt das Gerät nicht ins Fenster, wird es verkleinert (Angabe in Prozent).
- **Seite wechseln:** Wechselt das Modul über Kopfzeile oder Suche die Seite, folgt die Vorschau. «Desktop» öffnet die
  Seite, die in der Vorschau zuletzt offen war.
- **Nicht übernommen** werden ungespeicherte Eingaben; die Vorschau lädt die Seite neu.
- **Grenzen:** kein Ersatz für ein echtes Gerät. Maus statt Touch, darum gilt «Handy quer» hier als Desktop-Bedienung
  (`desk:`). Anmeldeseiten anderer Dienste lassen sich nicht einbetten: zuerst auf dem Desktop anmelden.
- **Voraussetzung:** Das Modul darf sich selbst einbetten (`frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`,
  `frame-src 'self'`); das setzt EduKSX-Core so.

```tsx
// EDX-UI:geraetevorschau
import { DevicePreview } from '@eduksx/ui/experimental';

<AppHeader product="Glossary" brandActions={darfEntwickeln && <DevicePreview allowed />} />
```

### 2.80 Einmalcode (#374) – `OneTimeCodeInput`

Kennung `EDX-UI:einmalcode`. Feld für Codes aus Ziffern (Input OTP), Vorgabe sechs Stellen. Experimenteller Einstieg
`@eduksx/ui/experimental`. Auftrag vom 26.12.2026. Status: Erledigt.

- **Ein echtes Eingabefeld**, die Kästchen sind nur Anzeige. Bildschirmleser lesen ein Feld, nicht sechs.
- **Einfügen** geht auch mit Leerzeichen («123 456»); alles ausser Ziffern entfällt.
- `autocomplete="one-time-code"` und Zifferntastatur auf dem Handy: Der Passwort-Tresor schlägt den Code vor.
- **Kein Absenden von selbst** nach der letzten Ziffer (WCAG 3.2.2); Enter genügt.
- Beschriftung, Hinweis und Fehler kommen vom `Field` darum herum.

### 2.81 Zweiten Faktor einrichten (#374) – `TwoFactorSetup`, `RecoveryCodes`, `QrCode`

Kennung `EDX-UI:zweiter-faktor`. Ein Ablauf für alle Module, nach EduKSX-Architektur KONZEPT-ANMELDUNG §3, §3a und §3d.
Experimenteller Einstieg `@eduksx/ui/experimental`. Auftrag vom 26.12.2026. Status: Erledigt.

1. **Passkey anbieten** (`onPasskey`), als empfohlenen Weg zuoberst. **Vor dem Knopf** steht als Hinweisbox: auf
   geteilten Geräten keinen Passkey speichern, stattdessen eigenes Telefon oder Sicherheitsschlüssel (PP4, #510). Ein
   Modul erkennt geteilte Geräte nicht, darum erscheint er immer; Vorleseprogramme lesen ihn auch am Knopf vor. Dazu:
   synchronisierte Passkeys liegen beim Anbieter, biometrische Daten bleiben auf dem Gerät (PK3). Status #510: Erledigt.
2. **Einmalcode:** immer mit QR-Code, dazu der Schlüssel als Text (Gruppen zu vier Zeichen, kopiert ohne Leerzeichen) und
   der Link «Im Tresor öffnen» (`otpauth://`, öffnet den eingerichteten Tresor oder die App des Geräts).
3. **Bestätigen** mit einem Einmalcode. Erst dann schaltet der Server den zweiten Faktor ein.
4. **Wiederherstellungscodes:** «Alle Codes kopieren» legt je Zeile einen Code in die Zwischenablage, passend für eine Notiz im
   Passwort-Tresor. «Fertig» wird frei, wenn die Person bestätigt, dass sie gespeichert sind. Der Server gibt sie einmal aus und
   speichert nur den Hash.

- **Geheimnisse bleiben im Modul:** Der QR-Code entsteht im Browser (`src/lib/qr.ts`), nie über einen fremden Dienst. Der
  Baustein speichert und protokolliert nichts. Das Modul liefert die Seite mit `Cache-Control: no-store` aus.
- **«Kopiert»** steht nur, wenn es gelungen ist; sonst wird der Text markiert und die Tastenkombination genannt.
- **QR-Code immer Schwarz auf Weiss** mit Ruhezone, auch dunkel und in jedem Theme: Ausnahme von DS34, weil viele Kameras
  umgekehrte Codes nicht lesen.
- **Neue Codes später** (z. B. in den Kontoeinstellungen): `RecoveryCodes` allein.
- **Nicht im Baustein:** Prüfung und Begrenzung der Versuche. Der Ablauf im Browser und die Liste der Passkeys stehen in §2.101 (#498).

```tsx
// EDX-UI:zweiter-faktor
import { TwoFactorSetup } from '@eduksx/ui/experimental';

<TwoFactorSetup uri={uri} secret={schluessel} onConfirm={bestaetigen} onPasskey={passkeyEinrichten} onDone={weiter} />
```

### 2.82 Aktive Filter (#390) – `FilterChips`

Kennung `EDX-UI:aktive-filter`. Zeigt, was eine Liste gerade einschränkt («Standort: Schulhaus Nord»), auch wenn die
Filterfelder zugeklappt sind. Experimenteller Einstieg. Auftrag vom 26.12.2026 (UI-Review, A10). Status: Erledigt.

- Jedes Kennzeichen nennt Feld und Wert und hat einen Knopf zum Entfernen; ab zwei zusätzlich «Alle Filter entfernen».
- Beim Entfernen geht der Fokus zum Nachbarn; die Änderung wird angesagt.
- Ersetzt die Filterfelder nicht. Die `DataTable` hat eigene Filter je Spalte.

### 2.83 Leiste für die Auswahl (#390) – `SelectionBar`

Kennung `EDX-UI:auswahlleiste`. Sammelaktionen für Karten, Listen und Dateien. Experimenteller Einstieg. Auftrag vom
26.12.2026 (UI-Review, A11). Status: Erledigt.

- Erscheint mit der ersten Auswahl und nennt «3 von 12 ausgewählt»; mit `sticky` klebt sie über der Fusszeile.
- «Alle 12 auswählen» meint alle Treffer, auch auf anderen Seiten. Gefährliches zuletzt, mit Rückfrage und Anzahl.
- Passt auch zur `DataTable`: Auswahl über `selected` und `onSelectedChange` übergeben, die Leiste steht darunter.

### 2.84 Export-Menü (#390) – `ExportMenu`

Kennung `EDX-UI:export-menue`, aus EduKSX-Glossary. Ein Knopf «Export», jeder Eintrag nennt Format und Umfang («Excel – 24
sichtbare Zeilen»). Experimenteller Einstieg. Auftrag vom 26.12.2026 (UI-Review, A20). Status: Erledigt.

- Während des Exports gesperrt mit «Export läuft …»; ein Fehler erscheint als Text ohne technische Angaben.
- Einträge, die zuerst einen Dialog öffnen, melden nicht «Export bereit» (`opensDialog`, Vorgabe bei «…» am Ende, #429). Status: Erledigt.
- Ohne Recht bleibt der Knopf sichtbar und gesperrt, der Grund steht daneben (`unavailable`).
- **Datenschutz:** Der Server prüft das Recht und protokolliert Exporte mit Personendaten. Vorgabe ist der kleinere Umfang
  (sichtbare Zeilen und Spalten), «alle Daten» steht getrennt darunter.

### 2.85 Datensatz-Reiter (#391) – `RecordTabs`, `RecordSections`

Kennung `EDX-UI:datensatz-reiter`. Setzt KONZEPT-OBERFLAECHE §3.5 um. Experimenteller Einstieg. Auftrag vom 26.12.2026
(UI-Review, A7). Status: Erledigt.

- **Links statt ARIA-Tabs:** Jeder Datensatz hat eine eigene Adresse; `aria-current="page"` zeigt den gewählten.
- **Höchstens acht:** Der neunte schiebt den ältesten nach «Zuletzt geöffnet». Angeheftete und ungespeicherte bleiben; sind
  alle geschützt, bleibt lieber einer zu viel offen, als dass Eingaben verloren gehen.
- **Schliessen** mit ×, mittlerer Maustaste, «Delete» oder über «…»; `onBeforeClose` für die Rückfrage.
- **Tasten:** Alt+1 (Start) bis Alt+9, nicht in Eingabefeldern; Pfeile, Pos1 und Ende in der Leiste.
- **Schmal:** Auswahlliste «Geöffnet / Zuletzt geöffnet».
- **Zustand beim Modul:** reine Funktionen (`openRecordTab`, `closeRecordTab`, `pinRecordTab`, `closeOtherRecordTabs`). Das Modul
  führt die Adresse nach. In die Adresse gehören nur Kennungen, nie Namen.
- **Abschnitte** (`RecordSections`): Menü mit Zählern, ab `lg` als Spalte.

### 2.86 Geschützter Wert (#391) – `ProtectedValue`

Kennung `EDX-UI:geschuetzter-wert`. Heikle Angaben erst nach «Anzeigen» (KONZEPT-OBERFLAECHE §3.5). Experimenteller Einstieg.
Auftrag vom 26.12.2026 (UI-Review, A9). Status: Erledigt.

- **Der Wert ist vorher nicht in der Seite.** Er kommt erst mit `onReveal` vom Server, der das Recht prüft und protokolliert
  (wer, was, wann). Ein nur optisch verdeckter Wert wäre kein Schutz.
- Nach 60 Sekunden (`hideAfter`) wieder verborgen; erneutes Anzeigen fragt den Server neu.
- Ohne Recht: «Keine Berechtigung» mit Grund, kein Knopf.
- Bildschirmleser hören den Zustand, nicht den Wert.
- Welche Angaben welche Rolle sieht und wie lange das Protokoll bleibt, legt das Modul mit dem Datenschutz fest. Status: Offen.

### 2.87 A–Z-Leiste (#393) – `AlphabetBar`

Kennung `EDX-UI:alphabet-leiste`, aus EduKSX-Glossary. Experimenteller Einstieg. Auftrag vom 26.12.2026 (UI-Review, A12).
Status: Erledigt.

- `row` als Zeile über der Liste, `rail` als schmale Leiste am Rand (Handy), auch mit dem Finger zum Fahren.
- Buchstaben ohne Einträge bleiben sichtbar und gesperrt. Umlaute stehen beim Grundbuchstaben (`letterOf`).
- Springt mit `targetId` zum Abschnitt und markiert beim Scrollen den aktuellen, oder filtert mit `current` und `onSelect`.
- `rail` ist unter 24 px je Buchstabe und darum nur zusätzlich: Suche oder Zeile bieten dasselbe (WCAG 2.5.8, gleichwertiges Ziel).

### 2.88 Fehlerseiten (#395) – `ErrorPage`, `@eduksx/ui/fehlerseiten/*.html`

Kennung `EDX-UI:fehlerseiten`. Kein Zugriff (403), nicht gefunden (404), Sitzung abgelaufen (419), Serverfehler (500).
Experimenteller Einstieg. Auftrag vom 26.12.2026 (UI-Review, A19). Status: Erledigt.

- **Zwei Formen, dieselben Texte** (`src/lib/error-pages.json`): `ErrorPage` im Modul mit Kopf- und Fusszeile, fertige
  HTML-Dateien ohne JavaScript für den Fall, dass das Modul nicht antwortet (gleiches Gerüst wie 2.78).
- Titel sagt, was los ist, der Text, was man tun kann; ein Hauptknopf.
- **Keine technischen Angaben**, höchstens eine Kennung für den Support. Fehlt das Recht auf einen Inhalt, dessen Existenz
  schon heikel ist, antwortet das Modul mit 404 statt 403.

```tsx
// EDX-UI:fehlerseiten
import { ErrorPage, errorPageKind } from '@eduksx/ui/experimental';

<ErrorPage kind={errorPageKind(status)} reference={kennung} actions={<Button onClick={neuLaden}>Nochmals versuchen</Button>} />
```

### 2.89 Sprache der Bausteine (#400) – `setUiLanguage`, `useUiLanguage`, `@eduksx/ui/languages/*`

Kennung `EDX-UI:sprache`. Experimenteller Einstieg. Sprachen: Deutsch (Vorgabe), Englisch, Züritüütsch (Entscheid
Projektverantwortung 26.12.2026). Übersetzungen aus dem INTRANET inhaltlich übernommen, der Rest neu. Status: Erledigt.

- **Deutscher Text ist der Schlüssel.** Im Code der Bausteine stehen nur deutsche Texte (`tr('Zeile')`, `texts({ … })`). Fehlt eine
  Übersetzung, steht der deutsche Text da.
- **Übersetzt wird alles, was der Baustein mitbringt**, auch Tooltips, Platzhalter, `aria-label`, Ansagen und die exportierten
  `XXX_LABELS`. Texte, die das Modul übergibt (Titel, Spalten, `labels`), gehen vor und bleiben unverändert.
- **Daten werden nie übersetzt** (Namen, Zelleninhalte, Titel von Terminen). Das Modul schützt sie mit `translate="no"` auch vor
  Übersetzern im Browser.
- **Wechsel ohne Neuladen**, auch zurück auf Deutsch. Eine Seite hat genau eine Sprache. Das Modul lädt den Katalog vor dem
  ersten Zeichnen, damit kein deutscher Text aufblitzt, und setzt `lang` am `<html>`.
- **Sprachwahl** in den Einstellungen und kompakt unten in der Seitenleiste (`SideNavLanguage`), Sprachnamen in der eigenen
  Sprache. Die Wahl gilt je Browser.
- **Schreibweise:** Englisch britisch mit schulnahen Begriffen; Züritüütsch nach Dieth, Fachbegriffe bleiben. «ss» statt «ß» in jeder Sprache.
  Datum TT.MM.JJJJ und Zahlen wie in der Schweiz (`de-CH`) bleiben in jeder Sprache gleich, ebenso die Schreibweise «SJ 27/28» (DS18).
- **Zahlen und Namen als Platzhalter** (`{0}`), damit die Wortstellung je Sprache stimmt; nie Satzteile zusammenkleben.
- **Weitere Sprachen** sind ein weiterer Katalog; ein Modul kann auch einen eigenen übergeben.
- **Pflege:** neuer Text auf Deutsch im Code und im selben Commit in alle Kataloge. `tests/sprachen.test.tsx` meldet fehlende,
  überzählige und falsch gesetzte Einträge.
- **Nicht übersetzt:** Entwicklermodus (nur für Entwickler), Wartungsseite und Fehlerseiten als HTML-Dateien (Deutsch und Englisch auf
  derselben Seite, 2.78 und 2.88), Beschreibungen der Modul-Icons.

```tsx
// EDX-UI:sprache
import { setUiLanguage } from '@eduksx/ui/experimental';

if (sprache === 'en') setUiLanguage((await import('@eduksx/ui/languages/en')).en);
else if (sprache.startsWith('gsw')) setUiLanguage((await import('@eduksx/ui/languages/gsw')).gsw);
else setUiLanguage(null); // Deutsch
document.documentElement.lang = sprache;
```

Ruft ein Modul Hilfsfunktionen mit Text selbst auf (z. B. `formatDayLong`, `describeRecurrence`), zeichnet `useUiLanguage()` die
Komponente beim Wechsel neu. `XXX_LABELS` erst beim Zeichnen lesen, nicht beim Laden der Datei kopieren.

### 2.90 Liste abarbeiten (#457) – `WorklistBar`, `WorklistItem`, `useWorklist`, `worklistStep`

Kennung `EDX-UI:abarbeiten`. Einträge nacheinander prüfen, ohne zurück zur Liste. Gebaut nach der Beschreibung im Issue. Experimenteller Einstieg.
Status: Erledigt.

- **Leiste:** «Noch 12 zu prüfen», «Zur Liste», «Überspringen» und die Hauptaktion «Bestätigen und nächster Eintrag», beim letzten «… und zur Liste». Sie
  klebt über der Fusszeile (2.51). Auf dem Handy stehen die Knöpfe untereinander, die Hauptaktion oben.
- **Reihenfolge** nach Filter und Sortierung beim Start (`start(ids)`), danach fest: Erledigte fallen oft aus dem Filter. Übersprungene zählen
  weiter als offen. Hat jeder Eintrag eine eigene Adresse, merkt sich das Modul die Reihenfolge und rechnet mit `worklistStep`.
- **Doppelklick:** Nach Klick und Wechsel sind Hauptaktion und «Überspringen» 0,9 Sekunden gesperrt; gibt `onDone` ein Promise zurück, bis es fertig ist.
- **Fehler:** Lehnt das Promise ab, steht «Speichern fehlgeschlagen» in der Leiste und der Eintrag bleibt offen. `onError` meldet ihn dem Modul.
- **Eingaben wandern nicht mit:** `WorklistItem` baut den Inhalt je Eintrag neu auf und setzt den Fokus auf den Titel, auch beim ersten Eintrag. Was das Modul ausserhalb hält,
  setzt es selbst zurück.

### 2.91 Systemzustand (#479) – `SystemStatus`, `systemStatusOf`

Kennung `EDX-UI:core-system`. Seite S1 aus EduKSX-Architektur KONZEPT-ADMINSEITEN, Daten aus EduKSX-Core (#603). Experimenteller Einstieg. Status: Erledigt.

- **Inhalt:** Version des Moduls und des Core, Umgebung (PHP nur, wenn der Server sie liefert), die Prüfungen je Bereich und auf Wunsch der Hinweis auf eine neue Version. Zuoberst
  steht der schlechteste Zustand. Zustand immer mit Text und Symbol; ein unbekannter Zustand gilt als Warnung.
- **Nur lesen:** Einzige Aktion ist «Erneut prüfen». Der Baustein fragt nichts selbst ab.
- **Keine Werte der Umgebung (ADS8):** Der Hinweis einer bestandenen Prüfung erscheint nicht. Den Hinweis bei Warnung und Fehler zeigt der Baustein
  ungeprüft als reinen Text; der Server liefert dort nur feste Texte.
- **Pflicht für das Modul:** nur die Felder von `SystemStatusData` an den Browser geben, im Core `SystemOverview::page()` (kommt mit 0.16.0), nie `toArray()`. Die
  Seite hat ein eigenes Recht, `administration.access` genügt nicht (ADS1).
- **Einsatz in Modulen erst,** wenn EduKSX-Core die Daten ohne Werte der Umgebung liefert (EduKSX-Core#603). Status: Offen.

### 2.92 Links ohne Neuladen (#474) – `RouterLinks`, `routerLinkUrl`

Kennung `EDX-UI:links-ohne-neuladen`. Experimenteller Einstieg, wie alle Bausteine bis 2.99. Status: Erledigt.

- Einmal um den App-Rahmen legen: `<RouterLinks visit={(href) => router.visit(href)}>`. Danach öffnet der Router alle Links auf die
  eigene Adresse, auch in Bausteinen, Fenstern und Seitenpanels. Einzelne Bausteine brauchen kein `linkComponent` mehr.
- **Der Browser öffnet selbst:** neuer Tab (Ctrl, Cmd, Umschalt, mittlere Taste, `target`), Download, `rel="external"`, fremde Adressen
  und was `ignore` nennt, z. B. `/api/docs`. **Pflicht im Modul:** Adressen, die nach aussen weiterleiten (Anmeldung über Ident), tragen
  `rel="external"`; die Bausteine für Anmeldung und Rechte setzen es selbst.
- **Offene Eingaben:** Vor dem Wechsel erscheint die Rückfrage der Seite (2.93).
- **Sprung auf derselben Seite** (`#…`): scrollt, setzt den Fokus auf das Ziel und legt keinen neuen Eintrag im Verlauf an.

### 2.93 Rückfrage bei «Zurück» (#477) – `installBackGuard`, `useBackGuard`, `useLeaveGuard`, `leavePage`

Kennung `EDX-UI:zurueck-rueckfrage`. Status: Erledigt.

- **Pflicht im Modul:** `installBackGuard()` einmal **vor** dem Start des Routers aufrufen (bei Inertia vor `createInertiaApp`). Fehlt der Aufruf,
  fragt der Browser nur beim Schliessen und Neuladen.
- `EditSheet` und `SplitEditView` fragen danach von selbst. Formularseiten nutzen `useLeaveGuard({ dirty, saving, onDiscard })`: `leave(schritt)` für
  eigene Links und «Abbrechen», `question` einmal in die Seite legen.
- `RouterLinks` und die Suche von `HeaderTools` fragen von selbst. Ruft das Modul den Router direkt auf, dann über
  `leavePage(() => router.visit(…))`. Der eigene Link des Frameworks (`Link` von Inertia) fragt nicht.
- «Verwerfen» führt dorthin, wohin die Person wollte. Ohne Änderungen erscheint keine Rückfrage.
- Ältere Browser ohne Navigation API: ein Schritt zurück geht richtig, grössere Sprünge gelten als ein Schritt zurück.

### 2.94 Eintrag wechseln (#478) – `EntrySwitch`, `neighbours`

Kennung `EDX-UI:eintrag-wechseln`. Status: Erledigt.

- Pfeile zum vorherigen und nächsten Eintrag, in der Mitte ein Knopf mit der Liste aller Einträge. Reihenfolge wie in der Liste, aus der man kommt.
- Am Rand bleibt der Pfeil sichtbar, gesperrt und mit Grund («Kein nächster Eintrag»). Mit weniger als zwei Einträgen erscheint nichts.
- **Abgrenzung:** `EntrySwitch` zum Blättern und Nachschlagen, `WorklistBar` (2.90) zum Abarbeiten mit Hauptaktion.

### 2.95 Erneute Bestätigung (#476) – `StepUpDialog`, `useStepUp`

Kennung `EDX-UI:erneute-bestaetigung`. Status: Erledigt. Datenschutz: Status Erledigt (geprüft 31.12.2026).

- Vor heiklen Aktionen (Rechte ändern, Export, Löschen) bestätigt die Person mit Einmalcode oder Passkey. Ob das nötig ist und ob der Code stimmt,
  entscheidet immer der Server.
- `run(aktion, needsStepUp)` führt die Aktion aus, fragt nur bei Bedarf und wiederholt sie danach genau einmal. `request()` fragt vorher; dann löst die
  Person die Aktion selbst nochmals aus. Das Fenster sagt, was von beidem geschieht.
- Esc, Klick daneben und Seite verlassen heissen abgebrochen: Es ändert sich nichts. Der Code wird nicht gespeichert.

**Bestätigung beim Anmeldedienst (#506)** – `useFreshness`, `FreshnessNotice`. Status: Erledigt. Datenschutz: am 02.01.2027 durch einen KI-Agenten
geprüft (keine Rechtsauskunft), Auflagen umgesetzt.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Die Restzeit rechnet mit der Uhr des Servers. Alte Angaben aus dem Verlauf des Browsers verlängern sie nicht | Erledigt |
| 2 | Hinweis zwei Minuten vor dem Ablauf und danach, mit Link zur Bestätigung. Er wird höflich angesagt, der Fokus bleibt | Erledigt |
| 3 | War die Bestätigung gültig oder sind Eingaben offen, öffnet der Link einen neuen Tab. Beim Zurückkehren fragt die Seite den Stand neu ab | Erledigt |
| 4 | `canChange` sagt Knöpfen, ob Ändern voraussichtlich geht. Der Server prüft jeden Schritt selbst | Erledigt |
| 5 | Verlinkt wird nur die eigene Herkunft oder `https`, ohne Zugangsdaten. Der Baustein hängt nichts an | Erledigt |

**Beim Modul bleibt:** `onRefresh` lädt nur die Angaben zur Anmeldung, sonst gehen Eingaben verloren. Rückkehrziel nur als Pfad, ohne
Abfragewerte. Status: Offen.

### 2.96 Werkzeuge der Kopfzeile (#475) – `HeaderTools`, `pagesFromNav`

Kennung `EDX-UI:kopfzeilen-werkzeuge`. Status: Erledigt.

- Ein Baustein für Suche, Ansicht, Ausrichtung, Farbschema, Kontrast, Erscheinungsbild und Entwicklermodus, in der Reihenfolge der GUIDELINE §4.
  Dieselben Umschalter stehen als Befehle in der Suche. `omit` lässt beides weg.
- Die Seiten der Suche kommen aus dem Menü (`pagesFromNav`), also nur, was die Person sehen darf.
- **Handy:** Suche und Erscheinungsbild als Symbole, der Rest im Fenster «Darstellung». Hat `AppHeader` ein `mobileMenu`, steht der
  Baustein zweimal: `show="desktop"` als Inhalt, `show="mobile"` in `mobileActions`.

### 2.97 Umgebungsvariablen (#480) – `EnvironmentVariables`

Kennung `EDX-UI:umgebungsvariablen`. Status: Erledigt. Datenschutz: Status Erledigt (geprüft 31.12.2026).

- **Geheim als Vorgabe:** Ohne Angabe zeigt der Baustein nur «gesetzt» oder «nicht gesetzt». Einen Wert nimmt er nur mit `visible: true` an, das
  Modul gibt das aus einer Positivliste auf dem Server. Der Typ verbietet `value` ohne `visible`.
- Geheime Werte verlassen den Server nie, auch nicht gekürzt oder mit Sternen. Nur für Personen mit Systemrecht.
- Gruppen, Suche, Filter «nicht gesetzt», Herkunft und Zweck je Variable.

### 2.98 Datenbankschema (#481) – `DatabaseSchema`

Kennung `EDX-UI:datenbankschema`. Status: Erledigt. Datenschutz: Status Erledigt (geprüft 31.12.2026).

- **Zwei Ansichten:** Diagramm mit Beziehungen und Tabellen als Liste; auf dem Handy zuerst die Liste. Eine Tabelle im Diagramm ist ein Knopf und
  hebt ihre Beziehungen hervor.
- **Ohne Mermaid:** Das Diagramm zeichnet der Baustein selbst. Mermaid wiegt rund 3 MB und seine Tabellen sind nicht mit der Tastatur bedienbar.
- Nur Struktur, nie Inhalte. Verweise auf Tabellen ohne Freigabe gibt der Server als `{ hidden: true }`, so bleibt auch der Name auf dem Server.
- Vollbild und Download als SVG oder PDF sind nicht enthalten. Status: Offen, bei Bedarf eigenes Issue.

### 2.99 Zugriff je Seite (#482) – `PageAccess`

Kennung `EDX-UI:zugriff-je-seite`. Status: Erledigt. Datenschutz: Status Erledigt (geprüft 31.12.2026).

- Tabelle mit Seite, Recht und Rollen, nach Bereich gruppiert, mit Filter nach Rolle. Die Daten liefert der Server aus Routen und Manifest,
  das Modul pflegt keine Liste von Hand.
- Rollen, nie Personen. Die Zahl der Personen je Rolle (`roleCounts`) nur mit dem Recht der Benutzerverwaltung.
- Seiten ohne eigenes Recht sagen, wer hineinkommt: «Ohne Anmeldung» oder «Alle Angemeldeten». `otherWays` nennt weitere Wege zu denselben Daten wie
  PDF oder Export.

### 2.100 Angaben zur Betreiberin (#497) – `OperatorDetails`

Kennung `EDX-UI:betreiberin`. Experimentell. Status: Erledigt.

- Name, Anschrift, Kontakt und Kontakt für den Datenschutz, für Impressum und Datenschutz (GUIDELINE W8). `fields` wählt aus, was auf
  der Seite nötig ist, `labels` ändert Bezeichnungen («Schule» statt «Betreiberin»).
- Was fehlt oder leer ist, nennt eine Warnung beim Namen; `missingHint` sagt, wo es erfasst wird.
- Alle Angaben kommen aus den Einstellungen des Moduls. Im Paket und auf der Testseite stehen nur erfundene. Als Kontakt möglichst eine
  Stelle statt einer Person nennen.
- Eine Zeile, die nur aus einer E-Mail-Adresse oder einer `https`-Adresse besteht, wird zum Link.

### 2.101 Passkeys (#498) – `signInWithPasskey`, `createPasskey`, `PasskeyList`

Kennung `EDX-UI:passkeys`. Experimentell. Status: Erledigt. Entscheid DS44 (02.01.2027, EduKSX-Architektur#534): Der Ablauf im Browser
kommt aus `@eduksx/ui`, nicht mehr aus dem Modul. Datenschutz: Plan und
Umsetzung am 02.01.2027 durch den `privacy-reviewer` (KI-Agent, keine Rechtsauskunft) geprüft, «mit Auflagen», unten eingearbeitet.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Das Modul nennt die Adresse der Optionen und schickt die Antwort selbst an seinen Server. Aufgabe, Prüfung, Begrenzung der Versuche und Rechte bleiben bei Core und Modul | Erledigt |
| 2 | Nur die eigene Herkunft, geprüft vor dem Lesen des XSRF-Cookies, ohne Weiterleitung. Optionen und Antwort laufen unverändert durch, nichts wird gespeichert oder protokolliert (PK2) | Erledigt |
| 3 | Ergebnis `ok`, `cancelled`, `step-up` oder `error` mit festem Text. Ein Abbruch ist kein Fehler und gilt nie als Bestätigung | Erledigt |
| 4 | Texte von Server und Browser werden nie gezeigt; beim Anmelden verrät keine Meldung, ob es Konto oder Passkey gibt (PK6) | Erledigt |
| 5 | Antwortet der Server beim Einrichten mit 423, meldet der Ablauf `step-up`. `PasskeyList` fragt dann mit `stepUp` nach dem zweiten Faktor (§2.95). Entfernen und Umbenennen laufen danach einmal von selbst weiter, zum Einrichten braucht es einen neuen Klick (Safari) | Erledigt |
| 6 | Vor dem Knopf stehen der Hinweis zu geteilten Geräten (PP4) und der zu synchronisierten Passkeys (PK3). Für Lernende `sharedDeviceHint` ersetzen und `recommendSecond` ausschalten: kein privates Gerät, kein Weg übers Telefon (PL3) | Erledigt |
| 7 | Die Liste sieht nur die Person selbst, mit Tag statt Zeit (PK4). Bezeichnung höchstens 40 Zeichen, keine Personendaten. `locked` sperrt mit Grund, z. B. den letzten Passkey (PK7); der Server entscheidet | Erledigt |

- **Beim Modul bleibt:** Information der Betroffenen (PK3, PP12), Protokoll (PP13), `Cache-Control: no-store`, Wiederherstellungscodes. Wer
  `createPasskey` ohne `PasskeyList` oder `TwoFactorSetup` nutzt, zeigt den Hinweis aus Nr. 6 selbst.
- **Browser ohne Passkeys** (oder ohne `parseRequestOptionsFromJSON`, z. B. Safari vor 18.4) erhalten einen Satz mit dem nächsten Schritt.
- **Aus dem Klick aufrufen:** Safari fragt das Gerät sonst nicht.

### 2.102 Liste importieren (#504) – `ListInput`, `ImportResult`

Kennung `EDX-UI:listenimport`. Experimentell. Status: Erledigt. Seitenmuster: KONZEPT-OBERFLAECHE §3.15. Datenschutz: am 02.01.2027
durch den `privacy-reviewer` (KI-Agent, keine Rechtsauskunft) geprüft, «mit Auflagen», unten eingearbeitet.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | `ListInput`: Datei wählen oder aus Excel einfügen, Titelzeile abwählbar, Spalten zuordnen (2.52). Die Zeilennummer ist die aus Excel, auch mit leeren Zeilen dazwischen; beim Einfügen zählt sie ab der ersten kopierten Zeile | Erledigt |
| 2 | Die Liste bleibt im Browser. Erst «Prüfen» gibt die Zeilen weiter, und nur die zugeordneten Spalten. Nichts wird gespeichert, beim Verlassen ist alles weg | Erledigt |
| 3 | Höchstens 500 Zeilen und 1 MB als Vorgabe, auch beim Einfügen. Das Feld ist ohne Rechtschreibprüfung, weil manche Browser den Text dafür an einen Dienst senden | Erledigt |
| 4 | `ImportResult` zeigt je Zeile Nummer, Status als Text (bereit, braucht Genehmigung, schon da, Fehler), Grund und die Spalten des Moduls, oben die Zusammenfassung, dazu «Nur Fehler» | Erledigt |
| 5 | Dieselbe Ansicht vor und nach dem Übernehmen (`applied`). Übernommen wird erst auf Knopfdruck, mit fehlerhaften Zeilen erst nach Rückfrage (O15) | Erledigt |
| 6 | «Fehler als CSV» enthält nur die Spalten des Moduls, Zeile und Grund. Ein Hinweis sagt, dass die Datei nach Gebrauch zu löschen ist | Erledigt |

- **Beim Modul bleibt:** nur nötige Felder verlangen, Prüfung auf dem Server auch beim Übernehmen, Rechte (auch was «schon da» verrät),
  Protokoll ohne Inhalte, und die Zeilen bei `onRestart` und beim Verlassen verwerfen.
- Der Fokus geht auf das Ergebnis, sobald es erscheint (`autoFocus`).

### 2.103 Seitenabschnitt und Kopfband (#502) – `PageSection`, `SectionNote`, `PageHeader` mit `variant="band"`

Kennung `EDX-UI:seitenabschnitt`, Kopfband bei `EDX-UI:karten`. `PageSection` experimentell. Status: Erledigt. Vorlage: Seitenstil D aus EduKSX-Ident.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | `PageHeader` kennt `back` (Rücksprung als Link), `badges` (Kennzeichen unter dem Titel) und `variant="band"` mit ruhiger Fläche. Ohne diese Angaben bleibt er unverändert | Erledigt |
| 2 | `PageSection`: Titel, wahlweise Nummer, Erklärung, Inhalt im Rahmen, ab «sm» zweispaltig oder mit `columns={1}` einspaltig | Erledigt |
| 3 | `SectionNote` in der Erklärung statt einer grossen Hinweisbox über der Seite | Erledigt |
| 4 | `framed={false}` für Inhalte mit eigenem Rahmen, z. B. Tabellen | Erledigt |
| 5 | Jeder Abschnitt ist nach seinem Titel benannt und mit `id` ein Sprungziel. Die Nummer wird nicht vorgelesen | Erledigt |

| Baustein | Wofür | Status |
| --- | --- | --- |
| `PageHeader` | Kopf jeder Seite; als Band über mehreren Abschnitten | Erledigt |
| `PictureHeader` (2.38a) | Kopf mit Bild, hält die Höhe beim Seitenwechsel | Erledigt |
| `PageSection` | Teil einer Seite, von oben nach unten gelesen | Erledigt |
| `Card` (2.38) | einzelnes Stück in einem Raster | Erledigt |
| `FieldGroup` (2.25) | Felder innerhalb eines Formulars, mit `legend` | Erledigt |

### 2.104 Mit Microsoft anmelden (#522) – `MailConnections`

Kennung `EDX-UI:core-mail`. Status: Erledigt. Grundlage: EduKSX-Core#695, auf `main`, mit Core 0.22.0. Die
neuen Typen stehen bis zum Einsatz in einem Modul im experimentellen Einstieg.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Je Verbindung mit Microsoft 365 wählbar: App mit Client-Secret (`app`, Vorgabe) oder Anmeldung mit dem Versandkonto (`account`). Die Auswahl erscheint nur, wenn Core sie kennt; ohne Route für die Rückkehr ist der zweite Weg gesperrt, mit Grund | Erledigt |
| 2 | Vor dem Wechsel zu Microsoft sagt ein Dialog, welches Konto zu wählen ist. Dort lässt sich die Zustimmung eines Microsoft-Admins voranstellen | Erledigt |
| 3 | Nach der Rückkehr liest der Baustein `?mail_sign_in=…&connection=…` und nimmt beides aus der Adresse. Gezeigt wird nur der feste Text zum Code, unbekannte Codes gelten als gescheitert. Erfolg nur, wenn Core ihn bestätigt | Erledigt |
| 4 | Die Tabelle zeigt «Konto angemeldet», «Konto nicht angemeldet» oder «Anmeldung abgelaufen». Betrifft es die Standard-Verbindung, warnt die Meldung oben | Erledigt |
| 5 | «Trennen» fragt nach. Es löscht nur das im Core gespeicherte Token; die App bleibt in Microsoft 365 eingetragen | Erledigt |
| 6 | Das Token bleibt im Core, die Oberfläche erfährt nur, ob es gesetzt ist. Gewechselt wird nur zu einer `https`-Adresse (`http` nur, wenn die Seite selbst so läuft) | Erledigt |

Datenschutz: am 02.01.2027 durch einen KI-Agenten geprüft (keine Rechtsauskunft), «mit Auflagen», in Anleitung und Rückfrage eingearbeitet.

- **Beim Modul bleibt:** Recht und zweiter Faktor auf Start und Rückkehr, `code` und `state` nicht im Zugriffsprotokoll des Webservers. Status: Offen.
- **Bei Schule und Betrieb bleibt:** Vertrag zu Microsoft 365, Löschfrist der gesendeten E-Mails; stellt der Betrieb die App, auch dessen
  Zugriff vertraglich regeln. Status: Offen.

### 2.105 Textfassungen vergleichen (#499) – `TextComparison`, `compareTexts`

Kennung `EDX-UI:textvergleich`. Status: Erledigt.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Absatz für Absatz: neu, gestrichen, geändert. Die Art steht als Wort am Absatz, dazu Balken und Strich | Erledigt |
| 2 | Geänderte Absätze zeigen die Wörter; unter 35 % gemeinsamer Wörter gilt ein Absatz als gestrichen und neu | Erledigt |
| 3 | «Nur Änderungen» blendet Gleiches aus und zeigt die Überschrift der Stelle | Erledigt |
| 4 | Fertige Änderungen vom Server (`changes`) im Format von EduKSX-Codex. Die Absätze zählt das Modul dann gleich wie der Server | Erledigt |
| 5 | Der Aufwand wächst mit der Zahl der Änderungen. Bei sehr vielen vergleicht `diffWords` zuerst Zeilen, darin Wörter | Erledigt |

`AiDiff` nutzt denselben Vergleich und dieselben Markierungen, Aussehen und Schnittstelle bleiben. Fussnoten, Tabellen und Anker zeichnet das
Modul mit `renderParagraph`.

### 2.106 Sicherungen (#508) – `BackupList`

Kennung `EDX-UI:core-sicherungen`. Status: Erledigt. Grundlage: KONZEPT-ADMINSEITEN S2, E3-1, E3-2; Daten `backups` aus EduKSX-Core ab 0.22.0.
Datenschutz: am 02.01.2027 durch einen KI-Agenten geprüft (keine Rechtsauskunft), Auflagen umgesetzt.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Erstellt, Zustand, Herkunft, Anlass, Grösse, aufbewahrt bis. Zustand immer als Text und Symbol | Erledigt |
| 2 | Nur ansehen: kein Download und kein Wiederherstellen (E3-1). Der Wunsch nach einem Download in #508 entfällt damit | Erledigt |
| 3 | Nie Dateiname, Pfad oder Kennung. Unbekannte Werte stehen als «unbekannt» | Erledigt |
| 4 | Eigene Meldung für: keine Ablage eingerichtet, Ablage nicht lesbar, keine Sicherung gefunden | Erledigt |
| 5 | Auf Wunsch Warnung, wenn die letzte brauchbare Sicherung zu alt ist (`warnAfterHours`) | Erledigt |

EduKSX-Core meldet heute nicht, ob die Ablage nicht lesbar ist. Status: Offen.

### 2.107 Mail-Protokoll (#509) – `MailLog`

Kennung `EDX-UI:core-mail-protokoll`. Status: Erledigt. Grundlage: KONZEPT-ADMINSEITEN S3, E3-3, E3-7; Daten `MailLog::overview()` aus EduKSX-Core.
Datenschutz: am 02.01.2027 durch einen KI-Agenten geprüft (keine Rechtsauskunft), Auflagen umgesetzt.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Drei Bereiche: gescheitert, wartend, versandt | Erledigt |
| 2 | Empfänger nur mit dem Recht `mail_recipients.read` und nur maskiert wie im Core, sonst «ausgeblendet» mit Begründung | Erledigt |
| 3 | Fehlerschlüssel stehen als Satz da, unbekannte als allgemeiner Satz. Eigene Sätze mit `errorTexts` | Erledigt |
| 4 | «Erneut senden» und «Verwerfen» nur, wenn das Modul sie übergibt; sie erhalten nur die Kennung. Verwerfen fragt nach | Erledigt |
| 5 | Hinweis: weder Inhalt noch Betreff im Protokoll, Löschung spätestens nach 90 Tagen | Erledigt |
| 6 | Zeiten ohne Zone gelten als Schweizer Zeit, ausser das Modul sagt `storedIn="UTC"` | Erledigt |

**Beim Modul bleibt:** Rechte auf Route und Aktionen, `no-store`, Bezeichnungen der Mails und Verbindungen ohne Personendaten. Status: Offen.

### 2.108 Administrationsseiten zum Core: gemeinsame Regeln (#495, #507, #514, #515, #516)

Status: Erledigt. Grundlage: KONZEPT-ADMINSEITEN (Architektur); Daten und Schritte aus EduKSX-Core ab 0.22.0. Jede Seite nimmt die Daten des
Core unverändert als `data` und meldet jeden Schritt mit `onStep({ step, … })`. Das Modul sendet ihn per POST an `<Seite>/<step>` und lädt
danach neu. Datenschutz: Plan und Umsetzung am 02.01.2027 durch einen KI-Agenten geprüft (keine Rechtsauskunft), Auflagen umgesetzt.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Was eine Person tun darf, steht in den Daten (`can`, `can_…`). Ohne Recht fehlt der Knopf. Massgebend ist immer der Server | Erledigt |
| 2 | `onStep` gibt `{ problem }` mit dem festen Text des Servers zurück oder `{ result }`. Nach dem Schliessen oder Verlassen zählt eine späte Antwort nicht mehr | Erledigt |
| 3 | Code und Token im Klartext erscheinen genau einmal. Wer ohne Kopieren schliesst, wird einmal gewarnt. Solange die Antwort aussteht, bleibt das Fenster offen | Erledigt |
| 4 | Personen sucht man ab drei Zeichen und auf Knopfdruck, höchstens 20 Treffer. Eine Liste aller Personen gibt es nicht | Erledigt |
| 5 | Kennungen von Personen stehen nirgends im Dokument. Ohne Namen heisst es «Konto ohne Namen» | Erledigt |
| 6 | «unbekannt» steht nur für Unbekanntes. Verborgenes steht als «–» da und verrät keine Sperre | Erledigt |
| 7 | Geschäftsnummern haben die Form des Core und nie einen Namen. Gründe kommen aus festen Listen, nie als Freitext | Erledigt |
| 8 | Die Tabellen haben weder Export noch Spaltenwahl | Erledigt |

**Beim Modul bleibt:** Rechte und Organisation auf jeder Route, erneute Bestätigung, Protokoll, `no-store`, keine Eingaben oder Kennungen in
Adresse und Verlauf (Inertia-Verlauf verschlüsseln), Dateien per POST laden und die Objekt-Adresse sofort freigeben, Antworten nie
protokollieren, Folgenabschätzung (E4-5, #22). Status: Offen.

### 2.109 Laufzeit (#515) – `RuntimeInfo`

Kennung `EDX-UI:core-laufzeit`. Nur ansehen: Versionen, Art der Treiber, Schalter und Migrationen, nie Hostnamen oder Pfade. Eine eingeschaltete
Fehleranzeige ausserhalb der Entwicklung und ausstehende Migrationen fallen auf. Status: Erledigt.

### 2.110 Aufträge (#515) – `JobQueue`

Kennung `EDX-UI:core-auftraege`. Nur Art und Fehlerklasse, nie der Inhalt. Wiederholen und Verwerfen fragen nach; Löschaufträge lassen sich
nicht verwerfen (`can_discard`). Verständliche Namen gibt das Modul mit `kindLabels`. Status: Erledigt.

### 2.111 Löschfristen (#516) – `RetentionPreview`

Kennung `EDX-UI:core-loeschvorschau`. Nur Anzahlen; kleine Werte kommen schon vom Server als «< 5». Der Browser rechnet, summiert und sortiert
nicht. Ausgeschalteter Löschlauf und unvollständige Zahlen stehen oben. Status: Erledigt.

### 2.112 Papierkorb (#516) – `TrashList`

Kennung `EDX-UI:core-papierkorb`. Ansehen und wiederherstellen, kein endgültiges Löschen von Hand. Ein gesperrter Eintrag sagt nur «zurzeit
nicht möglich». Titel gehören nicht in Adresse oder Protokoll. Status: Erledigt.

### 2.113 Archivangebote (#516) – `ArchiveOffers`

Kennung `EDX-UI:core-archiv`. Die Rückfrage nennt das Löschen und die Sicherungen. Kein Feld für Notizen. Ohne Entscheid wird nichts
gelöscht. Status: Erledigt.

### 2.114 Rollenanträge (#514) – `RoleRequests`

Kennung `EDX-UI:core-rollenantraege`. Eine zweite Person bestätigt (`can_approve`), offene Anträge verfallen spätestens nach 30 Tagen. Der Grund steht
nur da, solange der Antrag offen ist. Ohne `onFindAccount` fehlt «Rolle beantragen». `AccessRequests` (§2.97) bleibt für das Portal von
EduKSX-Ident. Status: Erledigt.

### 2.115 Einstellungen (#514) – `ModuleSettings`

Kennung `EDX-UI:core-einstellungen`. Jede Einstellung nennt ihre Herkunft. Legt die Umgebung den Wert fest, steht nur der Name der Variablen
da; bei Schaltern, Zahlen und Auswahl auch der Wert. Geheimnisse erscheinen nie. Der Verlauf zeigt alt und neu nur bei Schaltern, Zahlen und
Auswahl. Status: Erledigt.

### 2.116 Konten (#495) – `AccountManagement`

Kennung `EDX-UI:core-konten`. Name, E-Mail, Rollen, Zustand und zweiter Faktor. Nie letzte Anmeldung, Geräte, Rang oder Hinweise auf einen
Schutz, auch nicht in `extraColumns`. Sperren nur mit festem Grund. Das eigene Konto hat keine Knöpfe, den eigenen Antrag bestätigt niemand
selbst. Status: Erledigt.

### 2.117 Servicekonten (#507) – `ServiceAccounts`

Kennung `EDX-UI:core-servicekonten`.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Name, Zweck und Name des Tokens nennen nie eine Person; der Hinweis steht am Feld | Erledigt |
| 2 | Ein Token erscheint genau einmal, danach nur sein Anfang. Dauer höchstens `max_days` | Erledigt |
| 3 | 30 Tage vor dem Ablauf warnt das Token in Worten (`warnDays`) | Erledigt |
| 4 | Erneuern lässt das alte Token kurz weiter gelten. Bei Verdacht auf Missbrauch widerrufen | Erledigt |
| 5 | Verantwortung und Stellvertretung nimmt die Person selbst an. Vorher steht da, was mit den Token geschieht | Erledigt |

### 2.118 Sicherheitsprotokoll (#515) – `SecurityLogView`

Kennung `EDX-UI:core-sicherheitsprotokoll`.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Ohne Zweck und Geschäftsnummer keine Einträge. Beides geht mit jedem Schritt mit und ist mit «Abfrage beenden» weg | Erledigt |
| 2 | Personen stehen als «Person 1», «Person 2» da, nur für diese Abfrage. Gekürzte Kennungen sind untersagt: Ihr Anfang ist ein Zeitstempel | Erledigt |
| 3 | Auskunft zu einer Person hängt nicht am Recht zum Export und warnt, wenn sie unvollständig sein kann | Erledigt |
| 4 | Export nur mit eigenem Recht und Begründung ohne Namen, mit dem gezeigten Filter. An- und Abmeldungen sind nicht vorgewählt | Erledigt |
| 5 | Verständliche Namen der Aktionen gibt das Modul mit `actionLabels` | Erledigt |

### 2.119 Auskunft (#516) – `DisclosureRequests`

Kennung `EDX-UI:core-auskunft`.

| Nr. | Regel | Status |
| --- | --- | --- |
| 1 | Gesuch erst nach geprüfter Identität, mit Geschäftsnummer. Die Anleitung des Core (`hints`) steht oben | Erledigt |
| 2 | Ohne `can_export_withheld` steht nirgends etwas von zurückgehaltenen Angaben, auch nicht in der Auswahl der Entscheide | Erledigt |
| 3 | Mit diesem Recht braucht die Ausgabe eine eigene Bestätigung | Erledigt |
| 4 | Ein verborgener Entscheid steht als «–» da | Erledigt |
| 5 | Übergabe persönlich, eingeschrieben oder verschlüsselt. Danach erinnert die Seite an das Löschen der Kopie | Erledigt |

## 3. Technik und Tokens

- **Keine neue Abhängigkeit:** Die Bausteine bauen auf HTML (`<dialog>`, `<select>`, `<input type="checkbox">`) und
  React auf. Die zehn festen Symbole (Schliessen, Pfeile, Hinweis, Erfolg, Warnung, Fehler, Laden) sind als Pfade aus
  Lucide kopiert (`src/components/symbols.tsx`, ISC-Hinweis bleibt im Build erhalten, `docs/third-party.json`).
- **Neue Farb-Tokens** (mit Prüfpaaren 4,5 : 1):
  - `destructive-contrast` – Schrift auf der roten Fläche `destructive` (weiss, 5,6 : 1 hell, 6,6 : 1 dunkel). Löst
    #11; `destructive-foreground` bleibt «Fehlertext auf Hintergrund».
  - `destructive-soft` – Fläche der Fehler-Hinweisbox (`#fdecea` / `#3a1616`), passend zu `info-soft`,
    `success-soft`, `warning-soft`.
  - Prüfpaare `foreground` auf allen `*-soft`-Flächen.
- **Glossary:** nutzt für den Gefahr-Knopf heute `text-white`; beim Umstieg (#16) auf `text-destructive-contrast`.
- **Tests:** `tests/bausteine.test.tsx` (Rollen, Namen, Tastatur, Fokus, Esc, Ansagen) und
  `tests/zustaende-kontrast.test.ts` (Kontrast der Knopf-Zustände hell/dunkel, keine festen Farben in den
  Bausteinen). jsdom kennt `showModal()` nicht; das Verhalten im echten Browser wurde am 22.11.2026 in Chromium
  geprüft (Fokus im Dialog gefangen, Esc, Klick daneben, Fokus zurück, Rückfrage bleibt bei Klick daneben offen,
  keine waagrechte Scrollleiste bei 320 px). Zusätzlich prüft axe-core jede Seite der Testseite (`tests/barrierefreiheit.test.tsx`, #14, DS7).

## 4. Entscheide

| Nr. | Frage | Optionen | Entscheid | Status |
| --- | --- | --- | --- | --- |
| B1 | Technische Grundlage | Eigenbau auf HTML-Basis / Radix UI wie INTRANET | Eigenbau auf HTML-Basis, keine neue Abhängigkeit | BESCHLOSSEN 22.11.2026 |
| B2 | Namen und Varianten im Code | wie shadcn/ui / eigene deutsche Namen | wie shadcn/ui, deutsche Begriffe in der Doku | BESCHLOSSEN 22.11.2026 |
| B3 | Umfang Meldungen | Hinweisbox, Rückfrage, Tooltip / zusätzlich Toast | Hinweisbox, Rückfrage, Tooltip; Toast als eigenes Issue | BESCHLOSSEN 22.11.2026 |
| B4 | Token für Schrift auf `destructive` (#11) | `destructive-contrast` / `on-destructive` / vorerst `text-white` | `destructive-contrast` | BESCHLOSSEN 22.11.2026 |
| B5 | Kleinzahl in Statistiken (#73) | eigener Baustein, Pflicht / nur Baustein / verwerfen; Anzeige sekundär; Schwelle; Null | Baustein `StatCount`, **Pflicht** für Personen-Statistiken (DS17); «< 5» und «–»; Schwelle je Modul, Vorgabe 5; 0 sichtbar | BESCHLOSSEN 06.12.2026 |
| B6 | Stufen «Wo rechnet die KI» (#156) | Lokal / Schweiz / Ausland · Lokal / Extern · Lokal / CH / EU / übriges Ausland | Lokal / Schweiz / Ausland (mit Land) | BESCHLOSSEN 08.12.2026 |
| B7 | Speicherformat Wiederholung (#151) | iCalendar-Regel (RRULE) / eigenes JSON | iCalendar-Regel, Teilmenge RFC 5545 | BESCHLOSSEN 08.12.2026 |
| B8 | Freigabe von KI-Aktionen (#156) | alle mit Wirkung / nur mit Personendaten / je Modul einstellbar | alle mit Wirkung; Lesen und Antworten ohne Freigabe | BESCHLOSSEN 08.12.2026 |
| B9 | Kennzeichnung KI-Inhalte (#156) | bleibt mit «geprüft» / bis zur Prüfung / nur im Verlauf | bleibt dauerhaft, nach Prüfung «geprüft von …» | BESCHLOSSEN 08.12.2026 |
| B10 | Fachbausteine aus den Prototypen und Rest INTRANET (#183–#187) | jetzt bauen / nur Lückenliste | alle 14 jetzt bauen, Meilenstein 0.10.0 (DS32) | BESCHLOSSEN 08.12.2026 |

## 5. Issues

| Issue | Inhalt | Status |
| --- | --- | --- |
| #27 | Grundbausteine Button, Formularfelder, Tabelle, Dialog, Meldungen | `_3 Beta-Test` (PR #34) |
| #11 | Token für Schrift auf Fehlerfläche | `_3 Beta-Test` (B4, PR #34) |
| #14 | axe-core in der CI | umgesetzt (DS7) |
| #15 | Musterseite der Bausteine | eigener Thread |
| #73 | Kleinzahl «< 5» für Statistiken | `_3 Beta-Test` |
| #131–#135 | GUI-Prototypen live auf DEV (Konzept, SQLite, Abgleich, Verwendet in, Docker) | Meilenstein 0.6.0 |
| #136–#139 | 41 Bausteine aus dem INTRANET je Bereich | Meilenstein 0.7.0 |
| #150–#153 | Planner: Kalender, Termine, Zeitstrahl/Ressourcen, Stundenplan (2.53–2.56) | Meilenstein 0.9.0 |
| #154–#156 | KI: Unterhaltung, Nachvollziehbarkeit, Datenschutz und Freigabe (2.57–2.59) | Meilenstein 0.9.0 |
| #183–#187 | Fachbausteine aus den Prototypen und Rest INTRANET (2.60–2.71) | Meilenstein 0.10.0 |
| #206 | Sitemap aus den Menüdaten (2.72) | Meilenstein 0.14.0 |
| #262 | Rechteübersicht der Person (2.73) | Erledigt |
| #264 | Rollen im Modul vergeben (2.74), Ergänzung der Rechteübersicht (2.73) | Erledigt |
| #386–#388 | UI-Review: Fehler, Campus und Kennzahl, Treffer vom Server und Feldzustände (2.30, 2.31, 2.38, 2.41, 2.57) | Erledigt |
| #390 | Aktive Filter, Leiste für die Auswahl, Export-Menü (2.82–2.84) | Erledigt |
| #479 | Systemzustand (2.91) | Erledigt |
| #391 | Datensatz-Reiter und geschützter Wert (2.85, 2.86) | Erledigt |
| #392 | Zuordnen mit Plätzen, Sperren und Bestätigung (2.34) | Erledigt |
| #393 | A–Z-Leiste (2.87) | Erledigt |
| #395 | Fehlerseiten (2.88) | Erledigt |
| #359 | Tabelle: Suche, Gruppen und Export von aussen, Umbruch in der Zelle (2.4a) | Erledigt |
| #400 | Sprache der Bausteine: Englisch und Züritüütsch (2.89) | Erledigt |
| #413–#416 | Registry-Cockpit: Fehler, Eintrag, Kennzahl, Avatar, Diagramme, Menü oben (2.17b, 2.37–2.39, 2.42) | Erledigt |
| #465 | Sitemap: Einstieg bei Adressen mit Platzhalter (2.72) | Erledigt |
| #474–#478 | Links ohne Neuladen, Kopfzeile, erneute Bestätigung, Rückfrage bei «Zurück», Eintrag wechseln (2.92–2.96) | Erledigt |
| #480–#482 | Umgebungsvariablen, Datenbankschema, Zugriff je Seite (2.97–2.99) | Erledigt |
| #483 | Kalender in der eigenen Umgebung (2.53) | Erledigt |

## 6. Lebenszyklus der Bausteine (GUI-Prototypen, DS13, DS25)

Stufe: **BESCHLOSSEN 07.12.2026** (Markus, #131). Übernommen aus den GUI-Prototypen des INTRANET (DS13) und
erweitert um den Betrieb auf einem DEV-Server. Die Regeln stehen hier vollständig; es gibt keine Verweise ins INTRANET.

### 6.1 Ziel

Alle Module sehen am Ende gleich aus. Jeder Baustein von `@eduksx/ui` hat **eine verbindliche Vorlage**.
Verbesserungen werden am Baustein entwickelt, geprüft und freigegeben; danach werden alle Modulseiten angepasst, die
ihn verwenden.

### 6.2 Seite je Baustein

Jede Baustein-Seite der App (Testseite, GUI-Tester, Prüfseiten) hat die Reiter:

| Reiter | Inhalt |
| --- | --- |
| **Beispiele** | Beispiele in der Vorschau-Leiste (hell, dunkel, Kontrast, Theme, Ansichten, Geräte), Beispielcode, «Zum Prüfen» |
| **Status & Verlauf** | verbindlicher und offener Stand («Stand vom …», Art der Änderung), «Geändert in» aus dem CHANGELOG, je Stand Änderungen, Issues und Verlauf (Datum, Person, Status, Bemerkung) |
| **Überarbeitung** | Änderungen mit «Übernahme nötig», die ein Modul betreffen, je Modul ein Punkt mit Abhaken (§6.4, #420) |
| **Verwendet in** | Modulseiten, die den Baustein heute importieren, unabhängig von einer Freigabe; `site/src/verwendung.json`, wöchentlich per Workflow aus den Modul-Repos (#134) |
| **Wünsche** | Verbesserungswünsche mit Text, Person, Datum und Version, in die sie eingeflossen sind |

Die Seite «Freigaben & Status» (Werkzeuge & Prüfung, #372) zeigt je Baustein verbindliche Version, Version in Arbeit, offene
Überarbeitungen und offene Wünsche. Sie ist nach Bereich gruppiert, trägt dieselben Nummern wie das Inhaltsverzeichnis und
lässt sich nach jeder Spalte sortieren (#375).

### 6.3 Status und Versionen

| Status | Bedeutung |
| --- | --- |
| Entwicklung | Baustein wird gebaut oder geändert |
| Prüfung | Beispiele, Barrierefreiheit, Farben werden kontrolliert (GUI-Tester, Beta-Test) |
| Freigegeben | verbindliche Vorlage |
| Abgelöst | früher freigegeben, durch eine neuere Freigabe ersetzt |

- **Keine eigene Versionsnummer je Baustein** (DS36, ersetzt «SemVer je Baustein» aus DS25): Module beziehen immer
  das ganze Paket, darum zählt nur die **Paketversion** von `@eduksx/ui`; in welcher sie erscheint, zeigt «Geändert in
  X.Y.Z» aus dem CHANGELOG (§6.10). Die Art der Änderung (Korrektur, Erweiterung,
  Übernahme nötig) bestimmt, welche Stelle der Paketversion steigt. Ein Stand heisst «Stand vom <Datum>» (erster
  Schritt im Verlauf); intern hat er nur einen Schlüssel (`stand-<n>`, ältere Einträge `1.0.0`).
- Es ist immer **höchstens ein Stand offen** (Entwicklung oder Prüfung). Einen neuen Stand gibt es erst nach der
  Freigabe des offenen.
- Die Prüfung kann **zurück an die Entwicklung** gehen; die Bemerkung ist dann Pflicht.
- Jeder Schritt hält Datum, Person und Bemerkung im Verlauf fest.
- **Sammelfreigabe (#351):** In «Freigaben & Status» lassen sich mehrere Bausteine mit offenem Stand wählen und nach einer
  Rückfrage gemeinsam freigeben. Es gelten dieselben Schritte: Wer noch in Entwicklung ist, geht zuerst zur Prüfung, beides
  steht mit derselben Bemerkung im Verlauf. Der Stand geht danach einmal nach GitHub (§6.6). Die Prüfung der Bausteine
  selbst ersetzt sie nicht.
- Bis zur nächsten Freigabe bleibt der zuletzt freigegebene Stand verbindlich; bei einer Freigabe wird der vorherige
  «abgelöst».
- Ausgangslage eines Bausteins ohne Eintrag: ein Stand in Entwicklung (der bestehende Baustein).

### 6.4 Überarbeitung in den Modulen (#420)

Entscheid vom 26.12.2026 (Kachel «Nur bei Übernahme nötig»). Status: Erledigt.

- **Wann ein Punkt entsteht:** wenn ein veröffentlichter Eintrag im CHANGELOG **«Übernahme nötig»** sagt (§6.10) und einen
  Baustein nennt, den das Modul laut «Verwendet in» importiert. Es gibt **einen Punkt je Modul und Änderung**, nicht je
  Datei; die betroffenen Dateien klappen darunter auf. Die Freigabe eines Bausteins merkt nichts mehr vor.
- **Korrekturen und Erweiterungen** ergeben keinen Punkt: Das Modul erhält sie mit der neuen Paketversion.
- **Abhaken** einzeln oder unter «Freigaben & Status» für ein ganzes Modul, nach einer Rückfrage. Datum und Person werden
  festgehalten; Abgehaktes lässt sich wieder öffnen.
- **Nichts erledigt sich von selbst:** Die Seite zeigt, ob das Modul die nötige Paketversion schon hat. Das beweist aber
  nicht, dass es angepasst ist.
- **Später dazugekommene Bausteine:** `site/src/modul-stand.json` hält je Modul die Paketversion fest und, seit welcher
  Version es einen neu verwendeten Baustein einsetzt. Ältere Änderungen betreffen das Modul dort nicht. Die Datei führt
  derselbe wöchentliche Lauf wie «Verwendet in».
- Die Anpassung im Modul läuft über ein Issue im Modul-Repo.

### 6.5 Wünsche

Wünsche werden beim Baustein erfasst (Text, Person, Datum) und sind «offen». Beim Anlegen der nächsten Version werden
die gewählten Wünsche ihr zugeordnet («in v1.1.0»). So bleibt nachvollziehbar, woher eine Änderung kommt. Ein Wunsch
ist kein Entwicklungsauftrag.

### 6.6 Speicher und Abgleich

| Ort | Rolle |
| --- | --- |
| **SQLite-Datei** des Servers der App (auf DEV im Volume) | führender Arbeitsstand: Knöpfe für Version, Prüfung, Freigabe, Wünsche, abgehakte Übernahmen |
| **`site/src/stand.json`** im Repo | Ausgangslage und freigegebener Stand; GitHub Pages und Module lesen nur diesen |

- Ohne Server (GitHub Pages) zeigt die App den Stand aus `stand.json`, ohne Knöpfe.
- Auf dem eigenen Rechner (lokaler Docker, `start.ps1`, `start.sh`, #406) gibt es keine Datenbank: Die App zeigt den Stand
  aus `stand.json`, ohne Knöpfe. Freigegeben wird auf dem DEV-Server. Zum Entwickeln der Freigabe-Funktion:
  `start.ps1 -MitDatenbank` (`gui-tester/daten/`). Status: Erledigt.
- GitHub kann die Datenbank auf dem DEV-Server nicht lesen: Der Server schickt den Stand. Bei einer Freigabe (und
  per Knopf «Stand nach GitHub») schreibt er `stand.json` auf den Branch `gui-prototypen/stand` und öffnet einen PR
  (oder ergänzt den offenen, #133). Der Merge ist der Nachweis.
- Ein leerer Server übernimmt beim ersten Start die Ausgangslage aus `stand.json`.
- Das GitHub-Token liegt nur auf dem DEV-Server, fein eingeschränkt auf dieses Repo, nie im Repo oder im Chat.

### 6.7 Betrieb auf DEV

- Ein Docker-Abbild mit App und Server, auf dem **Hostinger-VPS der DEV-Umgebungen** hinter dem vorhandenen Traefik
  (`ui-dev.markussx.ch`, neben Intranet, Glossary und Registry; kein eigener Server). Nach jedem Merge
  auf `main` baut GitHub das Abbild mit Herkunftsnachweis, Komodo holt es selbst (alle 10 Minuten, #135, #254,
  gui-tester/README.md). Aus dem Repository gibt es keinen Zugang zum Server. Nie auf PROD oder TEST; der Server startet nur lokal oder mit einem Host, der «dev» im Namen trägt.
- Die ganze App liegt auf DEV hinter der Anmeldung der App (Login-Seite `/anmelden`, §2.47, statt Basic Auth). Schreiben
  (Knöpfe) nur mit Anfragen derselben Herkunft.
- Datenbank und Berichte liegen im Volume und werden täglich gesichert.

### 6.8 Rollen und Benachrichtigungen

Heute eine Person (Markus) in allen Rollen. Das INTRANET unterschied Entwicklung (Version anlegen, zur Prüfung geben,
Überarbeitung abhaken), Prüfende (zurück an Entwicklung, freigeben) und alle Nutzenden (Wünsche); die auslösende
Person erhielt keine Meldung. Benachrichtigungen ersetzt bei EduKSX GitHub (PR und Issues). Rollen kommen erst dazu,
wenn mehrere Personen prüfen (**OFFEN**).

### 6.9 Kennung und KI-Anweisung (#191, DS33)

Jeder Baustein soll sich aus der Testseite in ein Modul-Projekt übertragen lassen, ohne dass die KI dort nachfragen
oder raten muss.

- **Kennung** je Seite `EDX-UI:<seite>`, je beschriftetem Beispiel `EDX-UI:<seite>/<beispiel>`. `<seite>` ist die
  Adresse der Testseite (`#/<seite>`, Feld `id` in `site/src/registry.ts`), `<beispiel>` die Beschriftung des
  Beispiels (`<Example label>`) in Kleinbuchstaben, Umlaute ausgeschrieben, sonst nur `a–z`, `0–9` und Bindestrich.
  Beispiele: `EDX-UI:button`, `EDX-UI:button/varianten`, `EDX-UI:menue`, `EDX-UI:guideline/so-hauptaktion`.
- Die Kennung ist **stabil**: Sie hängt nicht an der Nummerierung dieses Konzepts. Eine Seite oder ein Beispiel wird
  nicht umbenannt, solange Module die Kennung verwenden; sonst bleibt die alte Kennung als Hinweis im Verlauf stehen.
- Kennungen sind je Seite eindeutig (Test `tests/ki-kennung.test.tsx`). Zwei Beispiele einer Seite brauchen daher
  verschiedene Beschriftungen.
- **«Für KI kopieren»** im Seitenkopf und an jedem beschrifteten Beispiel kopiert eine fertige Anweisung;
  «Anweisung ansehen» zeigt sie vorher. Inhalt: Kennung, Baustein und Zweck, Paket `@eduksx/ui` mit Mindestversion,
  die verwendeten Namen aus `@eduksx/ui`, das Muster aus «Verwendung», der Konzept-Abschnitt mit voller Adresse, die
  Adresse auf der Testseite und das Vorgehen:
  1. nur aus `@eduksx/ui` importieren – nicht nachbauen, keinen Quellcode kopieren, kein eigenes CSS, keine festen
     Farben; fehlt der Baustein, `@eduksx/ui` aktualisieren;
  2. Varianten und Props wie im Muster, Texte und Daten des Moduls;
  3. Abweichung erst gegen das UI-Konzept prüfen, sonst im Modul begründen (KONZEPT-MARKE §1);
  4. prüfen hell/dunkel, Handy/Tablet/Desktop, nur Tastatur;
  5. **im Modul-Code die Kennung als Kommentar** setzen (`// EDX-UI:button/varianten`), damit sich die Stelle
     wiederfinden lässt (Ergänzung zu «Verwendet in», §6.4).
- Die Anweisung ist auch ohne Testseite verständlich; Grundlagen-Seiten ohne Baustein (z. B. Farben) verweisen auf
  Tokens und Klassen aus `eduksx.css`.
- **Kennung im HTML** (#280, DS39): Jeder sichtbare Baustein und jeder Teil mit `data-slot` trägt `data-edx="<seite>"`,
  ohne `/<beispiel>`. Setzt sich ein Baustein aus einem anderen zusammen, gilt die äussere Kennung (z. B. `loeschen` statt
  `button`). Ausnahmen stehen mit Grund im Test `tests/entwicklermodus.test.tsx`; die Zuordnung Datei → Seite steht in
  `scripts/verwendung.mjs`. Ein neuer Baustein ohne Kennung lässt den Test scheitern. Das Attribut enthält keine
  Personendaten und steht in allen Umgebungen, damit TEST und PROD denselben Build nutzen.

### 6.10 Änderungen an die Module melden (#197, DS36)

Module binden das ganze Paket `@eduksx/ui` ein (Version in `package.json` und Lockfile des Moduls). Sie müssen
erfahren, wenn sich ein Baustein ändert, und ob sie etwas anpassen müssen.

- **Eine Version: die Paketversion.** Status je Baustein (Beschlossen, Beta-Test, In Entwicklung, Offen) zeigt, was
  abgenommen ist; eine Nummer je Baustein gibt es nicht (§6.3).
- **SemVer streng:** Korrektur = Patch (x.x.+1), neue Bausteine, Varianten oder Props = Minor (x.+1.0), Änderung, die
  ein Modul anpassen muss = Major (+1.0.0). Vor 1.0.0 gilt ein Minor als Bruch. Ein Test (`tests/aenderungen.test.tsx`)
  lässt die CI scheitern, wenn eine Version mit «Übernahme nötig» die Regel verletzt.
- **CHANGELOG je Baustein:** Jeder Eintrag unter «Unveröffentlicht» nennt die Kennung der betroffenen Bausteine
  (`EDX-UI:<seite>`, auch mehrere; sonst `EDX-UI:allgemein`). Muss ein Modul etwas anpassen, beginnt der Eintrag mit
  `**Übernahme nötig:**` und sagt, was zu tun ist (alter → neuer Name, neue Pflicht-Prop …). Der Test prüft, dass jede
  Kennung zu einer Seite gehört.
- **«Geändert in X.Y.Z» automatisch:** Die Testseite liest `CHANGELOG.md` beim Bau. Steht ein Eintrag unter
  «Unveröffentlicht», zeigt der Seitenkopf «noch nicht veröffentlicht»; `release.py set X.Y.Z` macht daraus den
  Abschnitt `[X.Y.Z]`, danach zeigt er «Geändert in X.Y.Z» mit Link zum Release. Niemand trägt eine Nummer von Hand
  ein. Darunter klappt die Liste aller Änderungen des Bausteins auf.
- **Werkzeuge › «Änderungen für Module»** zeigt alle Einträge je Version, filterbar nach «Übernahme nötig».
- **Hinweis an die Module** (Schritt 2, **OFFEN**): Bei einem neuen Release erhält jedes Modul aus
  `scripts/verwendung-module.json` einen PR, der die Adresse des Pakets (tgz aus dem GitHub-Release) erhöht und die
  Einträge auflistet, die Bausteine betreffen, die das Modul laut «Verwendet in» nutzt; «Übernahme nötig» steht oben.
  Die CI des Moduls zeigt, ob etwas bricht. Dependabot erkennt Pakete aus einer tgz-Adresse nicht, darum ein eigener
  Ablauf. Änderungen in Modul-Repos erst nach Rückfrage bei Markus.

## 7. Verlauf

- 2026-11-22: Konzept angelegt, Bausteine umgesetzt (PR #34 gemergt); B1–B4 von Markus mit dem Merge bestätigt.
- 2026-12-06: 2.8 Kleinzahl in Statistiken (`StatCount`, B5, DS17), Vorschlag Registry U33 (#73).
- 2026-12-07: §6 Lebenszyklus der Bausteine (GUI-Prototypen live auf DEV, DS25, #131).
- 2026-12-07: 2.12–2.16 Banner, Ladezustände, Popover, Vorschaukarte, kurze Meldungen (#139, aus dem INTRANET).
- 2026-12-07: 2.48 Neue Version mit «Neu laden» für alle Module (#162, DS30).
- 2026-12-08: 2.53–2.59 Planner- und KI-Bausteine (#150–#156, DS29, Meilenstein 0.9.0); Entscheide B6–B9 als Karten.
- 2026-12-08: 2.17a Seitenleiste im Detail aus dem Menü des INTRANET: Varianten Fläche/Balken, Steuerung, drei
  Ebenen, Symbolleiste, Breite, überlagernd, Wischen, Kopf und Fuss (#174, DS31).
- 2026-12-08: 2.17a umgesetzt: `SideNav` mit Varianten, `SidebarLayout`, Kopf- und Fussbausteine (#174).
- 2026-12-08: 2.60–2.71 Fachbausteine aus EduKSX-Prototyp (Rechtsverweis, Prüfergebnis, Freigabeweg, Aufgaben und
  Mitteilungen, Soll/Ist, Funktionendiagramm, Ablage, Abgleich) und Rest aus dem INTRANET (Markdown, Löschen,
  Kurzbezeichnung, Schnittstelle) (#183–#187, DS32, B10).
- 2026-12-08: 2.17 Breadcrumbs bleiben immer stehen (klebende Pfad-Leiste, Vorgabe Markus, #181).
- 2026-12-08: §6.9 Kennung `EDX-UI:<seite>/<beispiel>` und «Für KI kopieren» auf der Testseite (#191, DS33).
- 2026-12-09: §6.10 Änderungen an die Module melden, «geändert in» aus dem CHANGELOG; §6.3 keine Version je Baustein
  mehr (#197, DS36).
- 2026-12-23: 2.73 Rechteübersicht der Person (#262, EduKSX-Architektur RO29).
- 2026-12-23: 2.74 Rollen im Modul vergeben, Ergänzung in 2.73 (#264, EduKSX-Architektur RO30).
- 2026-12-24: 2.75 Entwicklermodus und §6.9 Kennung im HTML (#280, #281, DS39).
- 2026-12-25: 2.77 Modul-Symbol und Startbild (#287, DS20).
- 2026-12-25: 2.78 Wartungsseite als HTML-Datei (#324).
- 2026-12-25: 2.79 Gerätevorschau (#365).
- 2026-12-25: 2.76 ganze Liste einladen und mit einer Liste vergleichen (#293).
- 2026-12-25: 2.17a dritte Variante «Schlicht» der Seitenleiste, Vorgabe der Testseite statt der Liste; eingeklappt ein
  Eintrag je Hauptmenü, mit Kurzwort oder nur Symbole (#362).
- 2026-12-26: 2.82–2.88 aus dem UI-Review (#390, #391, #393, #395); 2.30, 2.31, 2.34, 2.38, 2.41 und 2.57 ergänzt (#386–#388, #392).
- 2026-12-26: 2.89 Sprache der Bausteine (#400); 2.4a Tabelle von aussen steuern (#359); 2.26 Kopierfeld meldet nur Erfolg.
- 2026-12-26: §6.2 «Freigaben & Status» als eigene Seite der Testseite (#372), gruppiert und sortierbar (#375).
- 2026-12-26: §6.6 eigener Rechner ohne Datenbank, Stand nur zum Ansehen (#406).
- 2026-12-26: 2.17b Menü oben oder Seitenleiste; 2.37, 2.38, 2.39 und 2.42 aus dem Registry-Cockpit ergänzt (#413–#416).
- 2026-12-26: §6.4 Überarbeitung nur bei «Übernahme nötig», je Modul gesammelt abhaken (#420).
- 2026-12-27: 2.79 schmales Fenster und gesperrte Seitenleiste ergänzt (#432, #433).
- 2026-12-27: 2.1, 2.17, 2.17a, 2.19, 2.51 und 2.84 ergänzt, neu 2.1a, 2.18a, 2.25a und 2.38a (#429, #436–#446).
- 2026-12-28: 2.18 Ort von Eingabefenstern auf grossen Bildschirmen (#468), neu 2.24a Liste mit einfahrender Eingabe (#469).
- 2026-12-31: neu 2.92–2.99 Bausteine für die Module (#474–#478, #480–#482); 2.53 und 2.72 ergänzt (#483, #465).
