# Changelog – EduKSX-UI

Format angelehnt an [Keep a Changelog](https://keepachangelog.com/de/), Versionen nach
[Semantic Versioning](https://semver.org/lang/de/) (MAJOR.MINOR.PATCH). Neue Einträge kommen laufend unter
**Unveröffentlicht**; `python3 .github/blueprint/release.py set X.Y.Z --commit` macht daraus eine Version.

Jeder Eintrag nennt die Kennung der betroffenen Bausteine (`EDX-UI:<seite>`, sonst `EDX-UI:allgemein`); muss ein Modul
etwas anpassen, beginnt er mit «**Übernahme nötig:**» und sagt, was zu tun ist. Daraus zeigt die Testseite «Geändert in X.Y.Z» (KONZEPT-BAUSTEINE §6.10).

## [Unveröffentlicht]

## [0.21.0] – 2027-01-02

**In Kürze:** Die Administrationsseiten zu EduKSX-Core gibt es jetzt fertig: Konten, Servicekonten, Rollenanträge, Einstellungen, Protokolle,
Sicherungen, Auskunft, Papierkorb, Archiv und Löschfristen. Jedes Modul zeigt sie gleich und mit denselben Regeln zum Datenschutz. Zwei
Fassungen eines Textes lassen sich nebeneinander lesen, und vor dem Ablauf einer Bestätigung erscheint ein Hinweis. Für Module ist beim
Umstieg nichts zwingend anzupassen.

### Hinzugefügt

- **Textfassungen vergleichen (#499):** `TextComparison` zeigt zwei Fassungen Absatz für Absatz, auf Wunsch nur die Änderungen, und nimmt
  fertige Änderungen vom Server. Experimenteller Einstieg. `EDX-UI:textvergleich`
- **Hinweis vor Ablauf der Bestätigung (#506):** `useFreshness` und `FreshnessNotice` warnen, bevor eine Bestätigung beim Anmeldedienst
  abläuft; Eingaben bleiben stehen. Experimenteller Einstieg. `EDX-UI:erneute-bestaetigung`
- **Sicherungen (#508):** `BackupList` zeigt die Sicherungen aus EduKSX-Core ab 0.22.0, nur zum Ansehen. Experimenteller Einstieg.
  `EDX-UI:core-sicherungen`
- **Mail-Protokoll (#509):** `MailLog` zeigt gescheiterte, wartende und versandte Mails mit verständlichem Grund, Empfänger nur mit eigenem
  Recht. Experimenteller Einstieg. `EDX-UI:core-mail-protokoll`
- **Konten verwalten (#495):** `AccountManagement` zeigt Konten, sperrt sie mit festem Grund und setzt den zweiten Faktor zurück, auch mit
  zweiter Person. Experimenteller Einstieg. `EDX-UI:core-konten`
- **Servicekonten (#507):** `ServiceAccounts` verwaltet Zugänge für Programme. Ein Token erscheint genau einmal. Experimenteller Einstieg.
  `EDX-UI:core-servicekonten`
- **Rollenanträge und Einstellungen (#514):** `RoleRequests` mit zweiter Person, `ModuleSettings` mit Herkunft und letzten Änderungen.
  Experimenteller Einstieg. `EDX-UI:core-rollenantraege`, `EDX-UI:core-einstellungen`
- **Laufzeit, Aufträge und Sicherheitsprotokoll (#515):** `RuntimeInfo`, `JobQueue` und `SecurityLogView`, das Protokoll erst nach Zweck und
  Geschäftsnummer. Experimenteller Einstieg. `EDX-UI:core-laufzeit`, `EDX-UI:core-auftraege`, `EDX-UI:core-sicherheitsprotokoll`
- **Auskunft, Papierkorb, Archiv und Löschfristen (#516):** `DisclosureRequests`, `TrashList`, `ArchiveOffers` und `RetentionPreview`.
  Experimenteller Einstieg. `EDX-UI:core-auskunft`, `EDX-UI:core-papierkorb`, `EDX-UI:core-archiv`, `EDX-UI:core-loeschvorschau`

### Geändert

- **Vergleich langer Texte (#499):** `diffWords` und `AiDiff` stocken bei langen Texten nicht mehr. `EDX-UI:ki-nachvollziehbarkeit`

## [0.20.0] – 2027-01-02

**In Kürze:** Listen lassen sich jetzt als Datei oder direkt aus Excel einlesen. Für jede Zeile steht da, was geschieht und was nicht
stimmt. Passkeys richtest du in jedem Modul gleich ein und verwaltest sie an einem Ort. Breite Tabellen und lange Protokolle sind
einfacher zu bedienen. Der E-Mail-Versand hat eine Anleitung, und das Versandkonto lässt sich direkt bei Microsoft anmelden. Für
Module ist beim Umstieg nichts zwingend anzupassen.

### Hinzugefügt

- **Liste importieren (#504):** `ListInput` liest eine Datei oder Zellen aus Excel und gibt nur die zugeordneten Spalten weiter,
  `ImportResult` zeigt Vorschau und Ergebnis je Zeile mit Status, Grund, «Nur Fehler» und CSV der fehlerhaften Zeilen. Experimenteller
  Einstieg. `EDX-UI:listenimport`, `EDX-UI:muster-import-export`
- **CSV lesen und schreiben (#503):** `readTextFile`, `csvText` und `downloadCsv`, mit Umlauten aus Excel und Schutz vor Formeln.
  Experimenteller Einstieg. `EDX-UI:listenimport`
- **Seitenabschnitte und Kopfband (#502):** `PageSection` und `SectionNote` gliedern eine Seite mit Titel, Nummer und Erklärung.
  `PageHeader` kennt Rücksprung, Kennzeichen und `variant="band"`. Abschnitte im experimentellen Einstieg. `EDX-UI:seitenabschnitt`,
  `EDX-UI:karten`
- **Mit Microsoft anmelden (#522):** `MailConnections` meldet das Versandkonto bei Microsoft 365 an, auf Wunsch zuerst mit der Zustimmung
  eines Microsoft-Admins, zeigt den Stand und trennt es wieder. Der Weg mit Client-Secret bleibt. Erscheint erst mit EduKSX-Core ab
  0.22; mit eigenem `MailClient` zusätzlich `microsoftSignIn` und `microsoftSignOut` anbieten. `MailSecret` kennt neu
  `refresh_token`. Ohne Anpassung im Modul, ausser `eduksx.mail.microsoft_return_path` in Core. `EDX-UI:core-mail`
- **Passkeys (#498):** `signInWithPasskey` und `createPasskey` fragen das Gerät und geben die Antwort zurück, `PasskeyList` zeigt die eigenen
  Passkeys mit Einrichten, Umbenennen und Entfernen. Ein Abbruch ist kein Fehler, verlangt der Server eine frische Bestätigung, erfährt
  es das Modul. Eigene Dateien der Module entfallen damit. Experimenteller Einstieg. `EDX-UI:passkeys`, `EDX-UI:anmeldung`
- **Angaben zur Betreiberin (#497):** `OperatorDetails` für Impressum und Datenschutz; was fehlt, steht als Warnung. Experimenteller
  Einstieg. `EDX-UI:betreiberin`
- **Blättern ohne Gesamtzahl (#505):** `MorePages` für Protokolle und Listen mit Zeiger, mit wählbarer Beschriftung. Experimenteller
  Einstieg. `EDX-UI:seitenweise`
- **Breite Inhalte (#501):** `WideContent` gibt Tabellen aus Markdown und anderem denselben Rahmen wie `Table`. Experimenteller Einstieg.
  `EDX-UI:tabelle`
- **Startskript als Datei (#496):** `@eduksx/ui/startskript.js` gegen das Aufblitzen, wenn die CSP kein Skript in der Seite erlaubt.
  Gleicher Inhalt wie `colorSchemeInitScript()`, der Text ist unverändert. `EDX-UI:farbschema`

### Geändert

- **CSV aus Tabellen (#503):** Was Excel als Formel rechnen würde, beginnt im Export von `DataTable` und in `toCsv` neu mit «'», z. B.
  Telefonnummern mit «+». Reine Zahlen bleiben Zahlen. Ohne Anpassung im Modul; Tests mit solchen Werten nachführen. `EDX-UI:tabellen`
- **CSV lesen (#503):** Ein Anführungszeichen mitten im Feld («24"») verschluckt in `parseCsv` keine weiteren Spalten mehr.
  `EDX-UI:muster-import-export`
- **Liste einladen (#503):** liest auch «Unicode-Text» aus Excel (UTF-16). Ohne Anpassung im Modul. `EDX-UI:einladungen`
- **Anleitung zum Mailversand (#518):** `MailConnections` erklärt das Einrichten über Microsoft 365 und Infomaniak direkt unter der
  Tabelle und im Formular, mit Befehlen zum Kopieren. Ohne Anpassung im Modul. `EDX-UI:core-mail`
- **Breite Tabellen (#501):** `Table` misst selbst und ist nur mit Tab erreichbar, wenn sie seitlich scrollt; ohne `scrollLabel` heisst der
  Bereich «Tabelle, seitlich verschiebbar». `CodeBlock` verhält sich gleich. Ohne Anpassung im Modul; Tests, die den Bereich als Region
  suchen, finden ihn nur noch bei Überlauf. `EDX-UI:tabelle`, `EDX-UI:codeblock`
- **Anmeldung mit Passkey (#498):** `onPasskey` nimmt Ergebnisse von `signInWithPasskey` bzw. `createPasskey` ohne Erfolg unverändert
  entgegen. `TwoFactorSetup` kennt `sharedDeviceHint`. `EDX-UI:anmeldung`, `EDX-UI:zweiter-faktor`, `EDX-UI:erneute-bestaetigung`
- **Passkey nicht auf geteilten Geräten (#510):** `TwoFactorSetup` zeigt den Hinweis neu als Hinweisbox vor dem Knopf «Passkey
  einrichten» und nennt die Alternativen: eigenes Telefon oder Sicherheitsschlüssel. Ohne Anpassung im Modul. `EDX-UI:zweiter-faktor`

## [0.19.0] – 2027-01-01

**In Kürze:** Neu ist der Stil «Glas» mit durchscheinenden Karten. Wer ein Formular mit offenen Eingaben verlässt, wird jetzt auch
bei der Zurück-Taste gefragt. Auf grossen Bildschirmen öffnet sich das Eingabefenster beim Knopf oder in der Mitte. Der
Kalender zeigt im Monat auf Wunsch alle Termine. Für Fachleute gibt es neue Seiten zu Systemzustand, Datenbank und Zugriff. In
einigen Modulen ist beim Umstieg etwas anzupassen, das steht bei «Übernahme nötig».

### Hinzugefügt

- **Icon EduKSX-Finance (#488):** Motiv «Tabelle mit Münze» in allen Varianten, dazu die Modul-Symbole für Campus, Bühne und Clay, Bundle
  `finance`; Set mit 31 Icons. `EDX-UI:icons`
- **Stil Glas (#463):** Fünfter Stil neben Klassisch, Campus, Bühne und Clay: durchscheinende Karten auf einem ruhigen Verlauf. Mit
  «Transparenz deaktivieren», im Kontrastmodus und im Druck sind die Flächen deckend (KONZEPT-OBERFLAECHE §2.1a). `EDX-UI:stil`
- **Links ohne Neuladen (#474):** `RouterLinks` einmal um den App-Rahmen legen, danach öffnet der Router alle eigenen Links darin.
  `EDX-UI:links-ohne-neuladen`
- **Rückfrage bei «Zurück» des Browsers (#477):** `installBackGuard()` vor dem Start des Routers und `useLeaveGuard` auf
  Formularseiten. `EditSheet` und `SplitEditView` fragen dann von selbst auch bei «Zurück» und «Vor». `EDX-UI:zurueck-rueckfrage`,
  `EDX-UI:seitenpanel`, `EDX-UI:geteilte-ansicht`
- **Eintrag wechseln (#478):** `EntrySwitch` mit Pfeilen und Liste im Kopf einer Detailseite. `EDX-UI:eintrag-wechseln`
- **Erneute Bestätigung (#476):** `StepUpDialog` und `useStepUp` fragen vor heiklen Aktionen den zweiten Faktor ab.
  `OneTimeCodeForm` kennt `submitIcon` und `passkeyLabel`. `EDX-UI:erneute-bestaetigung`, `EDX-UI:anmeldung`
- **Werkzeuge der Kopfzeile (#475):** `HeaderTools` bündelt Suche, Ansicht, Farbschema, Kontrast und Erscheinungsbild, auf dem Handy
  im Fenster «Darstellung». `EDX-UI:kopfzeilen-werkzeuge`
- **Umgebungsvariablen (#480):** `EnvironmentVariables` zeigt, ob Variablen gesetzt sind, Werte nur mit Freigabe des Servers.
  `EDX-UI:umgebungsvariablen`
- **Datenbankschema (#481):** `DatabaseSchema` zeigt Tabellen und Beziehungen als Diagramm und als Liste. `EDX-UI:datenbankschema`
- **Zugriff je Seite (#482):** `PageAccess` zeigt je Seite das Recht und die Rollen. `EDX-UI:zugriff-je-seite`
- **Kalender in der eigenen Umgebung (#483):** `CalendarView` kennt `monthEvents`, `views`, `header`, `hourHeight` und `weekend`.
  `EDX-UI:kalender`
- **Vorgaben zur Ausrichtung (#466):** `AppearanceButton` kennt `defaults.align` und `defaults.alignInHeader`. `EDX-UI:erscheinungsbild`,
  `EDX-UI:ansicht`
- **Systemzustand (#479):** `SystemStatus` zeigt Version, Umgebung und Prüfungen eines Moduls mit Zustand in Text und Farbe, dazu «Erneut
  prüfen». Er zeigt nur die übergebenen Felder, Hinweise bei Warnung und Fehler ungeprüft als Text.
  In Modulen erst einsetzen, wenn EduKSX-Core#603 umgesetzt ist. Experimenteller Einstieg. `EDX-UI:core-system`
- **Test-UI für den Core (#484):** Zwei neue Seiten in der Gruppe «Core» zum Bedienen mit Beispieldaten: «Systemzustand» und «Rechte und
  Rollen». Jede Core-Seite nennt, ob der Baustein für Module Pflicht ist. `EDX-UI:core-system`, `EDX-UI:core-rechte`
- **Vier weitere Core-Seiten zum Bedienen (#484):** «Ablauf der Anmeldung», «Konten», «Einstellungen und ihre Herkunft» und «Historie und
  Sicherheitsprotokoll», nur mit erfundenen Beispieldaten und ohne Felder für Zugangsdaten.
  `EDX-UI:core-anmeldung`, `EDX-UI:core-konten`, `EDX-UI:core-einstellungen`, `EDX-UI:core-protokoll`
- **Liste mit einfahrender Eingabe (#469):** `SplitEditView`: Die Eingabe fährt neben der Liste herein, die Breite bleibt im Browser
  gespeichert, der nächste Eintrag fragt bei ungespeicherten Änderungen nach. `EDX-UI:geteilte-ansicht`
- **Ort des Seitenpanels (#468):** `Sheet` kennt `placement="auto"` für eigene Formulare. `EDX-UI:seitenpanel`

### Geändert

- **Übernahme nötig:** `colorSchemeInitScript()` setzt neu auch den Stil Glas sowie ausdrücklich eingeschaltete Animationen und
  Transparenz (#463, #467). Wer das Skript als Kopie im HTML hält oder per Hash in der CSP freigibt, übernimmt Text und Hash neu.
  `EDX-UI:farbschema`, `EDX-UI:erscheinungsbild`
- **Sitemap mit Einstieg (#465):** Seiten mit Platzhalter in der Adresse führen auf den Menüpunkt davor, der Link sagt, was er öffnet.
  Je Seite mit `entry` anpassbar, ganz aus mit `buildSitemap(…, { entryLinks: false })`. `EDX-UI:sitemap`
- **Termine ohne `onEventSelect` (#483)** sind Text statt Knöpfe ohne Wirkung. Kurze Termine stehen auf einer Zeile, und Termine ohne
  Überschneidung nutzen die ganze Breite des Tages. `EDX-UI:kalender`
- **Lange Aktionsmenüs** scrollen, statt über den Bildschirm hinauszulaufen. `EDX-UI:menue`
- **Eingabefenster auf grossen Bildschirmen (#468):** `EditSheet` öffnet ab 1280 Pixel beim auslösenden Knopf oder in der Mitte statt am
  rechten Rand, «Speichern» steht direkt unter den Feldern. Ohne Anpassung im Modul. `EDX-UI:seitenpanel`

### Behoben

- **Fehler bei Tastenereignissen ohne Taste (#464):** Autovervollständigen des Browsers löst in Befehlspalette und Seitenleiste
  keinen Fehler mehr aus. `EDX-UI:suche`, `EDX-UI:menue`
- **Animationen und Transparenz beim Laden (#467):** Die eigene Wahl «an» gilt schon vor dem ersten Zeichnen, auch wenn das Modul «aus»
  vorgibt. `EDX-UI:erscheinungsbild`

## [0.18.0] – 2026-12-27

**In Kürze:** Im Wochenkalender lassen sich Termine jetzt planen und ziehen, im Monat laufen lange Termine als Balken. Beim
Bearbeiten gibt es neue Hilfen: Speichern erst bei Änderungen, eine Rückfrage vor dem Verwerfen und Hilfe neben dem Formular.
Listen lassen sich Eintrag für Eintrag abarbeiten. Neu ist der Stil «Clay» mit eigenen Symbolen. In einigen Modulen ist beim
Umstieg etwas anzupassen, das steht bei «Übernahme nötig».

### Hinzugefügt

- **Modul-Symbole für den Stil Bühne (#427, KONZEPT-MARKE §6):** 30 Motive aus vollen Flächen, hell und dunkel. «Wie Stil»
  zeigt sie im Stil Bühne. Dazu «Bühne Podest» für Internet- und Produktseiten, fest über `ModuleSymbol set="buehne-podest"`.
  `EDX-UI:stil`

- **Stil Clay mit eigenen Modul-Symbolen (#430):** Vierter Stil neben Klassisch, Campus und Bühne: Karten, Kacheln und Kennzahlen
  wirken plastisch statt mit Rand, Felder und Knöpfe bleiben ruhig. Dazu 30 Modul-Symbole «Clay», hell und dunkel; «Wie Stil»
  zeigt sie im Stil Clay (KONZEPT-OBERFLAECHE §2.1a). `EDX-UI:stil`
- **Grund bei gesperrten Menüeinträgen (#437):** `MenuItem` kennt `disabledReason`, sichtbar unter der Bezeichnung und mit der
  Tastatur erreichbar. `EDX-UI:menue`, `EDX-UI:kontextmenue`
- **Anzahl in der Seitenleiste (#446):** `NavLink` und `NavGroup` kennen `count` und `countLabel`; zugeklappt steht die Summe am
  Hauptmenü. `EDX-UI:menue`
- **Reiter einer Seite (#442):** `TabItem` kennt `hint`, `Tabs` kennt `size="lg"`, `useTabParam` hält die Wahl in der Adresse. `EDX-UI:reiter`
- **Speichern-Knopf (#440):** `SaveButton` für Dialoge und Seitenpanels, inaktiv ohne Änderungen und mit Grund. `EDX-UI:muster-formular`
- **Bearbeiten im Seitenpanel (#441):** `EditSheet` mit Fuss, Eingabetaste und Rückfrage bei ungespeicherten Änderungen.
  `EDX-UI:seitenpanel`
- **Textaktion und Knopfreihe (#443, #445):** `TextButton`, `textButtonClasses()` und `ButtonRow`. `EDX-UI:button`
- **Seitenkopf mit Bild (#444):** `PictureHeader`, auf jeder Seite gleich hoch, im Stil Klassisch ohne Bild. `EDX-UI:karten`
- **Vier Regeln in der Guideline (#445, GUIDELINE §3.1):** Knöpfe gleich gross, Gesperrtes mit Grund, Fehlendes direkt ergänzen,
  Stile nur in der Darstellung verschieden. `EDX-UI:allgemein`
- **Wochenkalender planen (#451):** `CalendarView` meldet freie Stellen (`onSlotSelect`), Termine und Einträge von ausserhalb lassen sich ziehen
  (`onEventMove`, `onExternalDrop`, `calendarDragProps`), belegte Zeiten sind schraffiert (`busy`). `EDX-UI:kalender`
- **Kategorien im Kalender (#452):** `categories` mit Farbe, Symbol und Name, auch in Legende und Jahresansicht. `EDX-UI:kalender`
- **Bearbeitungsstand (#453, GUIDELINE §2.1):** `StatusBadge` mit einheitlichen Farben und Symbolen; `ValueBadge` kennt `icon`. `EDX-UI:badges`
- **Fortschritt mit Anzahl (#454):** `CountProgress` und `CountProgressList`, voll ist grün statt rot. `EDX-UI:fortschritt`
- **Auswahl als Knöpfe (#455):** `ChoiceButtons` mit Tasten, Leeren und gesperrten Möglichkeiten mit Grund. `EDX-UI:umschalter`
- **Kennzahl als Filter (#456):** `Metric` kennt `pressed` und `onPressedChange`, `MetricGroup` fasst mehrere zusammen. `EDX-UI:karten`
- **Liste abarbeiten (#457):** `WorklistBar`, `WorklistItem`, `useWorklist` und `worklistStep`. `EDX-UI:abarbeiten`
- **Hilfe im Seitenpanel (#458):** `HelpSheet`. `EDX-UI:seitenpanel`
- **Ohne Treffer zurücksetzen (#450):** `DataTable` und `TableEmpty` bieten «Suche und Filter zurücksetzen» an; für Filter der Seite `filtered` und
  `onResetFilters`. `EDX-UI:tabellen`, `EDX-UI:tabelle`

### Geändert

- **Übernahme nötig:** Unter «Erscheinungsbild» ist je Stil nur noch ein Satz Modul-Symbole wählbar: Wie Stil, Klar, Campus 2D, Bühne, Clay
  (#427). Campus 3D bleibt für Internet- und Produktseiten; eine gespeicherte Wahl wird zu Campus 2D. Module mit
  einer Kopie von `colorSchemeInitScript()` im HTML übernehmen den neuen Text, und `defaults.moduleSymbols: 'campus-3d'`
  wird `'campus-2d'`. `EDX-UI:erscheinungsbild`
- **Übernahme nötig:** `FormActions` sperrt «Speichern» bei `dirty={false}` und nennt den Grund (#440). Formulare, die ohne
  Änderung gesendet werden dürfen, übergeben `dirty` nicht. `EDX-UI:muster-formular`
- **Mehrtägige Termine im Monat (#452):** laufen als durchgehender Balken statt an jedem Tag einzeln. `EDX-UI:kalender`
- **Stunden im Kalender (#451):** Termine ausserhalb von `hours` erweitern das Raster von Woche und Tag. `EDX-UI:kalender`
- **Leere Tabelle ohne Filter (#450):** zeigt «Keine Einträge.» statt des Hinweises auf Suche und Filter. `EDX-UI:tabellen`

### Behoben

- **Angeheftete Speichern-Leiste (#448):** `FormActions sticky` liegt über der Fusszeile statt darauf. `EDX-UI:muster-formular`
- **Reiter nach dem Speichern (#449):** `useTabParam` behält den Reiter, wenn der Server auf dieselbe Seite ohne Reiter umleitet. `EDX-UI:reiter`
- **`dark:` folgt dem Farbschema-Schalter (#436):** `theme.css` liefert die Variante mit, gebunden an `.dark`. Eine eigene Zeile
  `@custom-variant dark` im Modul kann entfallen. `EDX-UI:allgemein`
- **Symbolknopf mit Menü (#438):** `DropdownMenu` gibt einem Knopf ohne Text den Namen aus `label`; `chevron={false}` lässt den Pfeil
  weg. `EDX-UI:menue`
- **Export-Menü (#429):** Einträge, die zuerst einen Dialog öffnen, melden nicht mehr «Export bereit». `EDX-UI:export-menue`
- **`hidden` an Bausteinen (#439):** Ausblenden mit `className` wirkt zuverlässig, auch bei `IconButton`. `EDX-UI:allgemein`
- **Gerätevorschau, Tabulatortaste (#432):** Bei offener Vorschau führt Tab nicht mehr durch die verdeckte Seitenleiste und die
  Leiste mit den Breadcrumbs von `SidebarLayout`. `EDX-UI:geraetevorschau`
- **Gerätevorschau im schmalen Fenster (#433):** Unter 640 px blendet sich die Vorschau zusammen mit dem Umschalter aus und kommt
  beim Verbreitern zurück. Vorher liess sie sich dort nicht beenden. `EDX-UI:geraetevorschau`

## [0.17.0] – 2026-12-26

**In Kürze:** Tabellen lassen sich jetzt bearbeiten wie in Excel und laden grosse Listen vom Server. Für die Anmeldung gibt es
Passkey, Einmalcode und zweiten Faktor. Alle Bausteine sprechen neu auch Englisch und Züritüütsch. Dazu kommen viele neue
Bausteine, zum Beispiel aktive Filter, Datensatz-Reiter und Fehlerseiten, sowie eine ruhigere Seitenleiste. Oben links steht
das Icon des Moduls. In einigen Modulen ist beim Umstieg etwas anzupassen, das steht bei «Übernahme nötig».

### Hinzugefügt

- **Ganze Liste einladen (#293, KONZEPT-BAUSTEINE §2.76):** `Invitations` liest eine CSV- oder Textdatei im Browser, zeigt
  doppelte und ungültige Zeilen und wer schon zur Schule gehört; ab der Grenze aus Ident wird der Versand ein Antrag mit
  zweiter Person. **Übernahme nötig:** `InvitationRequest` kennt neu `invite_list`; der Knopf erscheint erst mit
  `data.list` und `onCheckList`. `EDX-UI:einladungen`
- **Mit Liste vergleichen (#293):** Baustein `MembershipComparison` in `@eduksx/ui/experimental` zeigt, wer zur Schule
  gehört und nicht auf einer neuen Liste steht. Entzogen wird nur, was ausgewählt und bestätigt ist.
  `EDX-UI:listenvergleich`
- **Anträge für ganze Listen (#293):** `AccessRequests` kennt die Arten `invite_list` und `revoke_list` und zeigt der zweiten
  Person vor dem Entscheid, wen es betrifft. `EDX-UI:antraege`
- **Gerätevorschau (#365, KONZEPT-BAUSTEINE §2.79):** `DevicePreview` in `@eduksx/ui/experimental` zeigt Entwicklern die aktuelle
  Seite eines Moduls als Handy oder Tablet, hoch und quer. Nur DEV und TEST, nur mit dem Recht `system.develop`.
  `EDX-UI:geraetevorschau`
- **Platz neben dem Modulnamen (#365):** `AppHeader` kennt `brandActions`. `EDX-UI:app-header`
- **Seitenleiste «Schlicht» (#362, KONZEPT-BAUSTEINE §2.17a):** `SideNav` kennt neu `variant="schlicht"`, ohne Farben je
  Hauptmenü und mit Untergruppen als Zwischentiteln. Die Vorgabe `balken` bleibt. `EDX-UI:menue`
- **Einheitlicher Einstieg für lokales Docker (#367):** `docker/lokal.sh` baut und startet den Container `eduksx-ui` über
  Compose, `--nur-bauen` baut nur das Abbild. `docker-lokal.ps1` und `aktualisieren.ps1` rufen ihn auf. Prototypen und
  Berichte bleiben erhalten. `EDX-UI:allgemein`
- **Lokal ohne Datenbank (#406, KONZEPT-BAUSTEINE §6.6):** Freigaben, Wünsche und Bemerkungen kommen im lokalen Docker und
  mit `start.ps1` aus `site/src/stand.json`, nur zum Ansehen. Freigegeben wird auf dem DEV-Server; `-MitDatenbank` nur zum
  Entwickeln. `EDX-UI:allgemein`
- **Seitenmuster «Versionen» (#380, KONZEPT-OBERFLAECHE §3.17):** installierte Version mit Stufe und Build, Fehler melden, Idee
  vorschlagen und die Neuerungen je Version. `EDX-UI:muster-versionen`
- **Benutzermenü (#379, KONZEPT-BAUSTEINE §2.17a):** `SideNavUser` zeigt mit `image` das Profilbild und beginnt das Menü mit
  Bild, Name, E-Mail und Rolle (`email`, `role`); `DropdownMenu` kennt dafür `header`. `EDX-UI:menue`
- **Avatar (#379):** `initials` ersetzt die Initialen aus dem Namen. `EDX-UI:badges`
- **Datumsauswahl (#381):** Monat und Jahr lassen sich direkt wählen. `EDX-UI:datumsauswahl`
- **Anhang (#381):** `Attachment` zeigt mit `onRetry` bei einem Fehler «Nochmals versuchen». `EDX-UI:datei-hochladen`
- **Seitenkopf (#381):** `PageHeader` mit `inline` stellt die Knöpfe auf die Titelzeile. `EDX-UI:karten`
- **Knopfgruppe (#381):** `ButtonGroup` mit `orientation="vertical"`. `EDX-UI:knopfgruppe`
- **Tabelle wie in Excel (#382, KONZEPT-BAUSTEINE §2.4a):** In jeder bearbeitbaren `DataTable` lassen sich Bereiche wählen,
  kopieren, einfügen, ausfüllen und leeren, auch von und nach Excel; Ctrl+Y wiederholt. Neue Spaltentypen `date` und
  `multi`. Nach Bedarf: `createRow`, `filterBuilder`, `reorderable`, `onViewsChange`, `rowMenu`. `EDX-UI:tabellen`
- **Tabelle lädt vom Server (#389, KONZEPT-BAUSTEINE §2.4a):** `DataTable` zeigt «Lädt» (`loading`) und Fehler (`error`,
  `onRetry`) und holt grosse Listen Seite für Seite (`server`). `EDX-UI:tabellen`
- **Anmeldung für alle Module (#374, KONZEPT-BAUSTEINE §2.47):** `LoginForm` kennt neu Passkey (`onPasskey`), eingeschaltete
  Anbieter (`providers`: Ident, Microsoft, Google, Edulog, weitere), `identifier` (Benutzername, E-Mail oder beides),
  «Passwort vergessen?» und «Konto erstellen». Ident, Microsoft und Google mit Logo; für Google muss die CSP des
  Moduls `img-src data:` erlauben. Ohne diese Angaben bleibt alles wie bisher. Der zweite Schritt
  `OneTimeCodeForm` steht in `@eduksx/ui/experimental`. `EDX-UI:anmeldung`
- **Einmalcode (#374, §2.80):** `OneTimeCodeInput` in `@eduksx/ui/experimental`, Feld mit sechs Stellen, Einfügen und
  Vorschlag aus dem Passwort-Tresor. `EDX-UI:einmalcode`
- **Zweiten Faktor einrichten (#374, §2.81):** `TwoFactorSetup` mit QR-Code, Schlüssel zum Kopieren, Link in den
  Passwort-Tresor und Passkey, dazu `RecoveryCodes` und `QrCode`, alle in `@eduksx/ui/experimental`. `EDX-UI:zweiter-faktor`
- **Aktive Filter, Leiste für die Auswahl, Export-Menü (#390, KONZEPT-BAUSTEINE §2.82–2.84):** `FilterChips`, `SelectionBar` und
  `ExportMenu` in `@eduksx/ui/experimental`. `EDX-UI:aktive-filter` `EDX-UI:auswahlleiste` `EDX-UI:export-menue`
- **Datensatz-Reiter (#391, §2.85):** `RecordTabs` hält bis zu acht Datensätze offen, mit Anheften und «Zuletzt geöffnet»;
  `RecordSections` zeigt Abschnitte mit Zählern. Beide in `@eduksx/ui/experimental`. `EDX-UI:datensatz-reiter`
- **Geschützter Wert (#391, §2.86):** `ProtectedValue` in `@eduksx/ui/experimental` holt eine heikle Angabe erst nach «Anzeigen»
  vom Server und verbirgt sie nach 60 Sekunden wieder. `EDX-UI:geschuetzter-wert`
- **A–Z-Leiste (#393, §2.87):** `AlphabetBar` in `@eduksx/ui/experimental`, als Zeile oder als Leiste am Rand.
  `EDX-UI:alphabet-leiste`
- **Fehlerseiten (#395, §2.88):** `ErrorPage` in `@eduksx/ui/experimental` und fertige Dateien `@eduksx/ui/fehlerseiten/403.html`,
  `404.html`, `419.html`, `500.html`. `EDX-UI:fehlerseiten`
- **Seitenmuster Cockpit und Öffentliche Startseite mit Suche (#394, KONZEPT-OBERFLAECHE §3.18, §3.19).**
  `EDX-UI:muster-cockpit` `EDX-UI:muster-oeffentlich`
- **Treffer vom Server (#388, §2.30, §2.31):** `Combobox` und `MultiSelect` kennen `onSearch`, mit «Wird gesucht …», Fehler und
  neuem Versuch. `EDX-UI:auswahl-suche` `EDX-UI:mehrfachauswahl`
- **Zuordnen mit Regeln (#392, §2.34):** `AssignBoard` kennt Plätze (`capacity`, `overbook`), Sperren mit Grund (`locked`),
  Bestätigung durch den Server und `readOnly`. `EDX-UI:drag-drop`
- **Kennzahl mit Ton und Ziel (#387, §2.38):** `Metric` kennt `tone` und `href`. `EDX-UI:karten`
- **Bausteine auf Englisch und Züritüütsch (#400, KONZEPT-BAUSTEINE §2.89):** `setUiLanguage` in `@eduksx/ui/experimental` schaltet
  alle Bausteintexte um, auch Tooltips, Platzhalter und Texte für Screenreader. Kataloge in `@eduksx/ui/languages/en` und
  `@eduksx/ui/languages/gsw`; ohne Aufruf bleibt alles deutsch. `EDX-UI:sprache` `EDX-UI:allgemein`
- **Tabelle von aussen steuern (#359, KONZEPT-BAUSTEINE §2.4a):** `DataTable` übernimmt Suche (`search`, `onSearchChange`) und Gruppen
  (`groups`) vom Modul, meldet die sichtbaren Zeilen (`onVisibleRowsChange`), blendet Suche, Filterzeile und Spaltenwahl aus
  (`searchable`, `filterable`, `columnPicker`) und bricht Text in der Zelle um (`wrap`). `EDX-UI:tabellen`
- **Menü oben (#416, KONZEPT-BAUSTEINE §2.17b):** `NavMenu` kennt Symbole (`icons`), den aktiven Punkt als Fläche
  (`variant="flaeche"`) und «Mehr» für alles, was nicht in eine Zeile passt (`overflow="more"`). Regel: höchstens sechs Hauptpunkte
  und eine Unterebene, sonst Seitenleiste. `EDX-UI:menue`
- **Diagramme (#415, §2.42):** `BarChart` mit Säulen (`orientation="vertical"`), Obergrenze (`capacity`) und Gruppen (`groups`);
  `DonutChart` mit einem Anteil in der Mitte (`centerIndex`); beide mit Links (`href`). `EDX-UI:diagramme`
- **Status im Eintrag (#414, §2.37):** `Item` zeigt `status` auf jedem Gerät. `EDX-UI:eintrag`
- **Grosses Symbol in der Kennzahl (#414, §2.38):** `Metric` kennt `symbol`. `EDX-UI:karten`
- **Avatar farbig (#414, §2.39):** `colored` gibt jeder Person eine feste Farbe. `EDX-UI:badges`

### Geändert

- **Überarbeitung nur bei «Übernahme nötig» (#420, KONZEPT-BAUSTEINE §6.4):** Auf der Testseite gibt es einen Punkt je Modul
  und Änderung statt je Datei, abhakbar einzeln oder für ein ganzes Modul. Eine Freigabe merkt nichts mehr vor, die alten
  Listen entfallen. `EDX-UI:freigaben`
- **Kennzahl und Diagrammtitel (#414, #415):** Der Wert der `Metric` ist grösser (30 statt 24 px), Diagrammtitel sehen aus wie
  Kartentitel. `EDX-UI:karten` `EDX-UI:diagramme`
- **Mehrfachauswahl im Feld (#388):** `MultiSelect` übernimmt Pflicht, Fehler, Hinweis und «gesperrt» vom `Field`. **Übernahme
  nötig:** Der Knopf hat neu die Rolle `combobox`; Tests, die ihn als `button` suchen, anpassen. `EDX-UI:mehrfachauswahl`
- **Campus (#387):** weichere Schatten für Menüs und Dialoge, Seitenverlauf mit mehr Farbe, hell und dunkel. `EDX-UI:stil`
- **Unterhaltung (#386):** `ChatThread` springt nicht mehr ans Ende, wenn jemand weiter oben liest; dafür erscheint «Zur neuesten
  Nachricht». `EDX-UI:ki-unterhaltung`
- **Fusszeile (#390):** Eine klebende `AppFooter` gibt ihre Höhe als `--app-footer-height` bekannt. `EDX-UI:app-footer`
- **Ansicht ohne «Mobil» (#365, KONZEPT-TOKENS §4.3):** `ViewWidthToggle` bietet Darstellungsoptimiert, Breit und Voll an; ein
  gespeichertes «Mobil» gilt als Darstellungsoptimiert. **Übernahme nötig:** Module mit eigenem Hook lesen `mobile` ebenso als
  Darstellungsoptimiert; Tests, die «Mobil» anklicken, anpassen. `EDX-UI:ansicht`
- **Testseite (#365):** Die Vorschau steht in der Kopfzeile direkt neben dem Modulnamen, die eigene Leiste entfällt.
  `EDX-UI:allgemein`
- **Modul-Icon links oben (#361, GUIDELINE §4):** `AppHeader` zeigt das Icon des Moduls von selbst, in der gewählten Fassung
  (Klar, Campus 2D, Campus 3D). **Übernahme nötig:** ein eigenes `icon` am `AppHeader` entfernen, sonst bleibt es bei
  «Klar»; `currentModule` setzen, wenn `product` nicht dem Modulschlüssel entspricht. `EDX-UI:app-header`
- **Modul-Icon in der Seitenleiste (#361):** `SideNavHeader` kennt `module` und zeigt das Icon vor der Wortmarke und in der
  eingeklappten Leiste. **Übernahme nötig:** `module` mit dem Modulschlüssel setzen. `EDX-UI:menue`
- **Bildvergleich (#349):** Fachbausteine und Seitenmuster sind dabei, 25 Seiten mehr. Fehlt der Browser, endet der Lauf mit
  einer Meldung, statt stehen zu bleiben. `EDX-UI:allgemein`
- **Seitenleiste eingeklappt (#362, KONZEPT-BAUSTEINE §2.17a):** `SideNav` zeigt nur noch einen Eintrag je Hauptmenü statt
  aller Seiten mit demselben Symbol; die Seiten öffnen sich daneben. Vorgabe ist Symbol mit Kurzwort (96 px), nur Symbole
  mit `collapsedText={false}` an `SidebarLayout`. **Übernahme nötig:** je Hauptmenü ein eigenes `icon` und ein Kurzwort
  `short` setzen, sonst wird der Name gekürzt. `EDX-UI:menue`
- **Seitenleiste im Druck (#362):** `SidebarLayout` blendet Seitenleiste und Pfad-Leiste beim Drucken aus. `EDX-UI:menue`
- **Seitenleiste beim Scrollen (#362):** Über den Klapp-Symbolen blitzt kein Menütext mehr durch. `EDX-UI:menue`
- **Seitenleiste bei «Kontrast erhöht» (#362):** Die aktuelle Seite ist wieder mit einem Balken links markiert.
  `EDX-UI:menue`
- **Testseite (#372):** Die Übersicht ist ein nummeriertes Inhaltsverzeichnis mit Sprungleiste und Erklärung je Bereich.
  Bausteine heissen deutsch, der Code-Name steht daneben, auch im Entwicklermodus. «Freigaben & Status» ist eine eigene
  Seite, Rollen und Rechte stehen unter Fachbausteine › Personen & Rechte. Kennungen bleiben. `EDX-UI:allgemein`
- **Testseite (#378):** Jede Seite hat ein eigenes Icon, im Menü links und im Inhaltsverzeichnis. `EDX-UI:allgemein`
- **Testseite (#375):** «Freigaben & Status» ist nach Bereich gruppiert, trägt die Nummern des Inhaltsverzeichnisses und lässt
  sich sortieren, filtern und durchsuchen (`DataTable`). `EDX-UI:allgemein`
- **Testseite (#362):** Die lange Menüliste ist durch die Seitenleiste «Schlicht» ersetzt. `EDX-UI:allgemein`

### Behoben

- **Eintrag (#413):** `ItemList` zeigt wieder Trennlinien, ein `Avatar` im `Item` hat kein Quadrat mehr dahinter. `EDX-UI:eintrag`
- **Modul-Symbol in der Kennzahl (#413):** Ein `ModuleSymbol` als `icon` behält auch in der Fassung «Klar» seine Grösse. `EDX-UI:karten`
- **Diagrammfarben an einem Bereich (#413):** Diagramme folgen `data-theme` auch, wenn es nur an einem Bereich steht. `EDX-UI:diagramme`
- **Menü oben bei «Kontrast erhöht» (#416):** Der aktive Punkt ist wieder markiert. `EDX-UI:menue`
- **Tabelle in Firefox (#398):** Kopieren und Einfügen von Zellen mit Ctrl+C und Ctrl+V geht auch in Firefox. `EDX-UI:tabellen`
- **Kopierfeld:** `CopyField` meldet «Kopiert» nur noch, wenn es geklappt hat; sonst ist der Text markiert und der Hinweis nennt die
  Tasten. `EDX-UI:eingabegruppe`
- **Diagrammfarben (#386):** In den Themes Blau und Violett hatten zwei Datenreihen dieselbe Farbe. `EDX-UI:diagramme`
- **Überbelegung (#386):** `MeterBar` zeigt über 100 % «(1 zu viel)» statt «(voll)». `EDX-UI:fortschritt`
- **Sichtbarer Text im Namen (#356, WCAG 2.5.3):** Knöpfe in `Timetable`, `PlannerTimeline`, `ResourcePlan` und
  `ResponsibilityMatrix` enthalten im Namen den sichtbaren Text am Stück, damit die Sprachsteuerung sie trifft; Tag, Zeit und die ausgeschriebene
  Zuständigkeit bleiben. Wer in Tests nach dem alten Namen sucht, passt die Suche an.
  `EDX-UI:stundenplan` `EDX-UI:zeitstrahl` `EDX-UI:funktionendiagramm`

## [0.16.0] – 2026-12-25

**In Kürze:** Neben dem Theme gibt es neu Stile: Klassisch, Campus und Bühne. Dazu kommen neue Symbole für die Module und
ein Startbild für öffentliche Seiten. Alle Bausteine sind geprüft und freigegeben, viele wurden dabei verbessert.
EduKSX-Ident erhält Bausteine für Rollen und Einladungen zum Ausprobieren.

### Hinzugefügt

- **Wartungsseite (#324, KONZEPT-BAUSTEINE §2.78):** fertige Datei `@eduksx/ui/wartungsseite.html` für Proxy und
  503-Seite, aus den Tokens erzeugt, hell, dunkel und Kontrast erhöht, ohne JavaScript und ohne fremde Quellen.
  `EDX-UI:wartungsseite`
- **Testseite (#351):** In «Freigaben & Status» lassen sich auf der Entwicklungsumgebung mehrere Bausteine auf einmal
  freigeben. `EDX-UI:allgemein`
- **Stil neben dem Theme (#287, DS20, KONZEPT-OBERFLAECHE §2.1a):** Im Fenster «Erscheinungsbild» wählt die Person
  Klassisch (wie bisher), Campus oder Bühne. Das Modul gibt mit `defaults.stil` vor und mit `styles` frei.
  **Übernahme nötig:** Space Grotesk selbst ausliefern (sonst erscheint Inter) und eine deckende Fläche über der ganzen
  Seite entfernen; wer die Stile noch nicht anbieten will, übergibt `styles` mit nur einem Eintrag.
  `EDX-UI:erscheinungsbild`
- **Modul-Symbole (#287):** Wahl zwischen Klar, Campus 2D und Campus 3D, auch im Modulwechsel; neuer Baustein
  `ModuleSymbol` in `@eduksx/ui/experimental`. **Übernahme nötig:** Die CSP des Moduls muss `img-src data:` erlauben.
  `EDX-UI:stil`
- **Startbild für öffentliche Seiten (#287):** `PublicHero` in `@eduksx/ui/experimental`, je Stil eine Darstellung.
  `EDX-UI:stil`
- **Tokens (#287):** `font-title`, `radius-button`, `shadow-card` und `shadow-flat`, im Stil Klassisch mit den bisherigen
  Werten. `EDX-UI:allgemein`
- **Rollen und Zuordnung (#255, KONZEPT-BAUSTEINE §2.76):** Baustein `RoleMapping` in `@eduksx/ui/experimental` für das
  Portal von EduKSX-Ident: je Modul festlegen, welche Funktion an der Schule welche Rolle ergibt. Das Modul wählt die
  Darstellung mit `variant`: `detailed` (Vorgabe) oder `compact`. `EDX-UI:rollenzuordnung`
- **Einladungen (#255, KONZEPT-BAUSTEINE §2.76):** Baustein `Invitations` in `@eduksx/ui/experimental` für das Portal von
  EduKSX-Ident: einzelne Personen einladen, offene Einladungen widerrufen, Ausgang sehen. `EDX-UI:einladungen`
- **Anträge (#255):** `AccessRequests` kennt die Art `mapping` für weitreichende Zuordnungen. `EDX-UI:antraege`
- **Tabelle auf dem Handy (#304):** `DataTable` zeigt jede Zeile als Karte, Werkzeuge liegen hinter «Anzeige».
  Lange Listen zeigen 25 Einträge und «Weitere anzeigen».
  **Übernahme nötig:** Tests und Seiten, die auf dem Handy die Tabelle erwarten, anpassen oder `mobileLayout="table"`
  setzen; bearbeitbare Tabellen bleiben Tabelle. `EDX-UI:tabellen`
- **Tabelle, Werkzeugleiste (#305):** eigene Filter mit `toolbarStart`, bei wenig Platz nur Symbole, `exportable={false}`
  ohne Export. `width` ist neu ein Richtwert, Spalten werden bei wenig Platz schmaler. `EDX-UI:tabellen`
- **Tabelle, Seite und Gruppen (#311):** `scroll="page"` ohne eigenen Scrollbereich, `groupsCollapsed`, `storageKey` merkt
  auch die Spalte der Gruppierung. `EDX-UI:tabellen`
- **Liste und Karten (#312):** `layout`, `renderCard`, `renderItem`, `card` je Spalte; Sortierung von aussen mit `sort` und
  `onSortChange`. `EDX-UI:tabellen`
- **Kopfzeile (#306, #313):** Menü auf dem Handy wie im Glossary mit Symbol und Schriftzug, festem Bereich unten
  (`mobileMenuFooter`) und `close` für Knöpfe; neu `icon` und `area`, z. B. «Administration». `EDX-UI:app-header`,
  `EDX-UI:seitenpanel`
- **Kennzeichen (#314):** `ValueBadge` mit CI-Farben, `Badge` mit `colored` für Status in Farbe, beide mit Erklärung (`hint`).
  `EDX-UI:badges`

### Behoben

- **Bildvergleich (#289):** meldet Farbänderungen auf Flächen, die unter der Schwelle für Kantenglättung liegen, etwa von
  #D97400 auf #FF8A00. Die Referenzbilder zeigen neu das CI-Orange. Module müssen nichts anpassen. `EDX-UI:allgemein`
- **Modulwechsel (#299):** Die Symbole bekannter Module sind auch im Dunkelmodus sichtbar, sie kommen aus dem Paket statt
  aus der Schnittstelle. Der Knopf «Module» hat einen Pfeil und die Knopfform des Stils. Tests, die das Bild aus S7 bei
  bekannten Modulen suchen, sind anzupassen. `EDX-UI:module-switcher`, `EDX-UI:app-header`
- **Banner und «Neue Version» (#300):** Auf dem Handy stehen die Knöpfe unter dem Text. `EDX-UI:banner`,
  `EDX-UI:neue-version`
- **Fusszeile (#301):** Eingeklappt passt sie bei 360 px Breite mit Stempel in eine Zeile (Version bis vier Ziffern). `EDX-UI:app-footer`
- **Titelgrösse im Stil Bühne (#303):** gilt nicht mehr in einem Bereich mit anderem Stil. `EDX-UI:stil`
- **«Löschen» im Menü (#307):** auch im Dunkelmodus gut lesbar, ebenso ungünstige Veränderungen in der Kennzahl-Karte;
  der Knopf des Aktionsmenüs folgt der Knopfform des Stils. `EDX-UI:menue`, `EDX-UI:kontextmenue`, `EDX-UI:karten`
- **Navigationsmenü oben (#308):** Die aufgeklappte Liste bleibt auf dem Handy im Fenster. `EDX-UI:menue`
- **Umschalter (#309):** Eine lange Auswahl bricht auf dem Handy um, statt aus dem Fenster zu ragen.
  `EDX-UI:umschalter`
- **Seitenweise Anzeige (#310):** «Seite x von y» steht auf dem Handy in einer Zeile. `EDX-UI:seitenweise`
- **Hinweisbox (#316):** Ein langes Wort bleibt auch in einer schmalen Spalte im Rahmen. `EDX-UI:hinweisbox`
- **Auswahllisten und Kalender (#320):** öffnen nach oben, wenn unten im Fenster kein Platz ist. `EDX-UI:auswahl-suche`,
  `EDX-UI:mehrfachauswahl`, `EDX-UI:datumsauswahl`
- **Datumsauswahl (#321):** Der Kalender passt in seinen Rahmen. `EDX-UI:datumsauswahl`
- **Fragebogen (#322):** Eine Pflichtfrage zeigt nur noch einen Stern. Neu blendet `hideLegend` bei `RadioGroup` die
  Legende für das Auge aus. `EDX-UI:fragebogen`, `EDX-UI:optionsfelder`
- **Schieberegler und Fortschrittsbalken (#323):** in den Farben des Themes statt des Browsers.
  `EDX-UI:schieberegler`, `EDX-UI:datei-hochladen`, `EDX-UI:fragebogen`
- **Popover und Vorschaukarte (#326):** bleiben auf dem Handy ganz im Fenster und öffnen auf der anderen Seite, wenn der
  Platz fehlt. Das gilt auch für Filter der Tabelle und Mitteilungen. `EDX-UI:popover`, `EDX-UI:vorschaukarte`
- **Avatar-Gruppe (#329):** Alle Initialen sind ganz lesbar. `EDX-UI:badges`
- **Kennzahl mit Balken (#330):** Der Wert bleibt in einer Zeile. `EDX-UI:fortschritt`
- **Tabelle (#331):** Kästchen zur Auswahl stehen auf der Höhe des Textes. `EDX-UI:tabellen`
- **Diagramme als Tabelle (#332):** Die erste Spalte hat einen Titel für Bildschirmleser, Wert und Einheit bleiben
  zusammen. `EDX-UI:diagramme`
- **Startseite (#335):** Titel der Kacheln stehen auf gleicher Höhe, mit und ohne Link. `EDX-UI:startseite`
- **Einladungen (#337):** «Widerrufen» in der Rückfrage ist rot. `EDX-UI:einladungen`
- **Hauptknopf (#340):** Beim Darüberfahren und Drücken bleibt die Schrift gut lesbar, auch im Kontrastmodus und in den
  Themes Blau und Violett. Neues Token `primary-shade`, Module müssen nichts anpassen. `EDX-UI:button`
- **Orange Schrift (#339):** Quellen der KI stehen in der Linkfarbe, «ist dran», «In Freigabe» und der heutige Tag in der
  Schriftfarbe; das Symbol bleibt orange. `EDX-UI:ki-nachvollziehbarkeit`, `EDX-UI:freigabeweg`, `EDX-UI:zeitstrahl`
- **Ablage und Funktionendiagramm (#341):** Auf dem Handy scrollt nur die Tabelle, nicht die Seite. In der Ablage brechen
  lange Dateinamen um, Grösse und Datum bleiben ganz. `EDX-UI:ablage`, `EDX-UI:funktionendiagramm`
- **Aufgabeneingang (#342):** Bei wenig Platz stehen Frist und Knopf unter dem Titel. `EDX-UI:aufgabeneingang`
- **Handy (#343):** «Abbrechen» und «Speichern» bleiben beim Termin zusammen, die Belegung zeigt nur ganze Beschriftungen,
  der Saldo steht wie Soll und Ist mit kleiner Einheit, der Titel eines Erlasses bricht um. `EDX-UI:termine`,
  `EDX-UI:soll-ist`, `EDX-UI:recht`
- **Menü (#346):** Auf dem Handy bleibt es seitlich im Bild, auch hinter «…». `EDX-UI:menue`, `EDX-UI:muster-detail`
- **Verlauf (#347):** Bei wenig Platz steht der Wert unter dem Feldnamen und bleibt in der Karte. `EDX-UI:history-list`,
  `EDX-UI:muster-liste-detail`
- **Import (#348):** `ColumnMapping` zeigt das Beispiel auf dem Handy unter der Auswahl, ohne seitliches Scrollen.
  `EDX-UI:muster-import-export`

## [0.15.0] – 2026-12-25

**In Kürze:** Das Orange ist näher am CI, und Kopfzeile, Fusszeile, Tabelle und Diagramme können mehr. Ein
Entwicklermodus zeigt in den Modulen, welche Bausteine sie verwenden. Für EduKSX-Ident gibt es erste Bausteine zum
Ausprobieren: Zugehörigkeiten, Anträge und Überprüfung.

### Behoben

- **Auswahl- und Dateifelder sind nicht mehr grau (#276):** nur noch gesperrte und schreibgeschützte Felder. Wer
  `FIELD_CONTROL_CLASSES` für eigene Felder mit `readOnly` verwendet, setzt dazu `data-readonly`. `EDX-UI:formularfelder`
- **Tooltips am Rand (#276):** bleiben ganz lesbar, machen die Seite nicht breiter und wechseln ohne Platz auf die
  andere Seite. `EDX-UI:tooltip`
- **Datumsfeld (#268):** ungültige oder nicht erlaubte Eingaben sperren das Absenden des Formulars; neu meldet
  `onValidityChange` den Zustand. `EDX-UI:datumsauswahl`
- **Kalender (#273):** «heute» ist auch in Ferien genügend kontrastreich; der Name von Terminen und Tagen beginnt mit dem
  sichtbaren Text. Tests, die Termine über den Namen suchen, sind anzupassen. `EDX-UI:kalender`
- **Wortmarke (#266):** Segmente erscheinen über `::before`, axe-core meldet den Kontrast des Logos nicht mehr. Tests, die
  den Text der Wortmarke lesen, prüfen neu den Namen (`aria-label`). `EDX-UI:brand-wordmark`
- **CI-Orange im Theme «EduKSX - Orange» (#286):** Knöpfe, Abzeichen, Zähler und gewählte Tage sind hell neu #FF8A00
  statt #D97400. Dünne Markierungen (Striche, Schalter, Balken, Auswahl) behalten #D97400 über das neue Token
  `primary-mark`. **Übernahme nötig:** Eigene Themes setzen `primary-mark` zusätzlich, in der Regel gleich wie
  `primary`; eigene Bausteine nutzen es für Markierungen ohne Schrift. `EDX-UI:button`
- **Fusszeile (#277):** Darstellung in allen Modulen im ruhigen Glossary-Stil: Links in Linkfarbe, unterstrichen beim
  Zeigen, ganze Linktexte ohne Trennung, «Developed by» rechts. Auf dem Handy öffnen die Links über der Zeile mit dem
  Knopf. Neu `linkComponent` für Links des Frameworks. Tests, die «Version x» als einen Text suchen, prüfen neu den Namen
  des Links. `EDX-UI:app-footer`
- **Kopfleiste der Seitenleiste (#273, #266):** `SidebarLayout` zeichnet sie als benannten Bereich aus, damit ihre Knöpfe
  in einer Landmarke liegen. `EDX-UI:menue`

### Hinzugefügt

- **Zugehörigkeiten der Schule (#255, KONZEPT-BAUSTEINE §2.76):** Baustein `Memberships` in `@eduksx/ui/experimental`
  für das Portal von EduKSX-Ident: Vorschläge bestätigen oder ablehnen, Zugehörigkeiten entziehen, Übersicht der Personen
  mit Rollen. `EDX-UI:zugehoerigkeiten`
- **Anträge mit zweiter Person (#255, KONZEPT-BAUSTEINE §2.76):** Baustein `AccessRequests` in
  `@eduksx/ui/experimental`: offene Anträge bestätigen, ablehnen oder zurückziehen, nie über den eigenen. `EDX-UI:antraege`
- **Überprüfung der Zuweisungen (#255, KONZEPT-BAUSTEINE §2.76):** Baustein `AccessReview` in
  `@eduksx/ui/experimental`: je Person und Rolle entscheiden, ob sie weiterhin nötig ist, mit Frist und ohne Vorauswahl.
  `EDX-UI:ueberpruefung`
- **Tabelle (#274):** `DataTable` mit Gruppen (`groupKeys`), einstellbaren Spaltenbreiten (`resizable`), Merken im Browser
  (`storageKey`), stehenden Spalten (`pin`), freiem Zellinhalt (`cell`, `sortValue`, `action`); lange Listen erscheinen
  in Schritten. Bisherige Aufrufe bleiben gleich. `EDX-UI:tabellen`
- **GUI-Tester im Docker (#271):** `docker-lokal.ps1 -LokaleModule` lässt den Container Module und den Core-Testhost auf
  dem eigenen Rechner erreichen; ohne die Angabe bleibt er für sich. `EDX-UI:gui-tester`
- **Alles in einem Schritt (#271):** `aktualisieren.ps1` holt den neuesten Stand von `main` in den lokalen Ordner, baut
  und rollt den Docker-Container «eduksx-ui» aus. `EDX-UI:gui-tester`
- **Kopfzeile (#275):** `AppHeader` mit `sticky` (setzt `--kopf-hoehe`), Menü und Symbolen auf dem Handy (`mobileMenu`,
  `mobileActions`), zweiter Zeile (`secondRow`), `linkComponent`, `widthClassName` und `alignClassName`. Bisherige
  Aufrufe bleiben gleich. `EDX-UI:app-header`
- **Fusszeile mit allen Pflichtlinks nach MV8 (#236, GUIDELINE §4.1):** `AppFooter` kennt neu `imprintHref`, `apiHref`,
  `developerHref`, `aiHref`, `dataLicense`, `dataLicenseUrl`, `pagesUrl` und `sponsorUrl`, in fester Reihenfolge.
  **Übernahme nötig:** Impressum, API, Entwickler, KI-Hinweise, Datenlizenz, GitHub Pages und Ko-fi über diese Angaben
  setzen statt über `links`. `EDX-UI:app-footer`
- **Modulwechsel nach S7 (#231):** `moduleLinks` übernimmt die Antwort von `GET /api/v1/me/modules`; `ModuleSwitcher`
  zeigt «lädt» (`loading`), «leer» (`showEmpty`) und «nur ein Modul». `EDX-UI:module-switcher`
- **Diagramme (#278):** `LineChart` mit Achse nach Bedarf, gleich grosser Schrift auf dem Handy und `null` für fehlende
  Werte («–» in der Tabelle); `BarChart` mit gleich langen Balken für gleiche Werte und `labelPosition="top"`.
  `EDX-UI:diagramme`
- **Rechteübersicht (#267, RU6):** freiwilliges Merkmal `in_module` je weitere Rolle, Text «auch durch die Verwaltung
  dieses Moduls». `EDX-UI:rechteuebersicht`
- **`FieldRow` (#276):** Felder nebeneinander, bündig auch mit nur einem Hinweis. `EDX-UI:formularfelder`
- **`ApiEndpoint` mit `level` (#273):** Stufe der Überschrift wählbar. `EDX-UI:muster-entwickler`
- **Entwicklermodus (#281, DS39, KONZEPT-BAUSTEINE §2.75):** `DeveloperMode` und `developerModeCommands` in
  `@eduksx/ui/experimental` zeigen in einem Modul die genutzten Bausteine beim Überfahren, als Rahmen oder als Liste;
  Alt+Klick kopiert die Kennung. Nur in DEV und TEST mit dem Recht `system.develop`; die Anzeige wird erst beim
  Einschalten geladen. `EDX-UI:entwicklermodus`
- **Kennung im HTML (#280, DS39, KONZEPT-BAUSTEINE §6.9):** Jeder sichtbare Baustein trägt `data-edx="<seite>"`. Am
  Aussehen ändert sich nichts; Momentaufnahmen von HTML in Modul-Tests können abweichen. «Verwendet in» erfasst dazu 30
  weitere Dateien. `EDX-UI:allgemein`
- **DEV-Abbild mit Herkunftsnachweis (#254):** Jedes veröffentlichte Abbild des DEV-Servers trägt eine Attestation.
  `EDX-UI:allgemein`

### Entfernt

- **Ausrollen auf dev per SSH (#254):** Job im Workflow «DEV-Abbild», `ui-deploy.sh` und die Einrichtung des Schlüssels.
  Komodo holt neue Stände selbst. `EDX-UI:allgemein`

## [0.14.0] – 2026-12-24

### Hinzugefügt

- **Lokal im Docker testen (#269):** `docker-lokal.ps1` holt den Stand aus GitHub, baut das Abbild und erzeugt den
  Container `eduksx-ui` neu; derselbe Aufruf aktualisiert. Erreichbar nur auf dem eigenen Rechner. `EDX-UI:allgemein`
- **Rollen im Modul vergeben (#264, KONZEPT-BAUSTEINE §2.74):** Baustein `RoleAssignments` in
  `@eduksx/ui/experimental`: je Person die Rollen mit Herkunft und Zustand, dazu «Rolle geben», «Entziehen»,
  «Aussetzen» (Ende und Grund aus fester Liste) und «Aussetzung aufheben». Bestätigt und gespeichert wird in Ident
  (EduKSX-Architektur RO30). Die Daten liefert der Core (EduKSX-Core #509). `EDX-UI:rollenvergabe`
- **Rechteübersicht (#264, KONZEPT-BAUSTEINE §2.73):** `RightsOverview` kennt die Herkunft `module` («Im Modul vergeben,
  gespeichert in Ident») und die freiwillige Liste `suspended` («im Modul ausgesetzt» mit Datum und Ende, ohne Grund und
  Namen). `EDX-UI:rechteuebersicht`
- **Rechteübersicht der Person (#262, KONZEPT-BAUSTEINE §2.73):** Baustein `RightsOverview` in
  `@eduksx/ui/experimental`: eigene Rollen mit Herkunft, Gültigkeit und Rechten, ruhende und abgelaufene Rollen getrennt
  mit Grund, übrige Rollen des Moduls ausgegraut mit der Stelle, die sie vergibt (EduKSX-Architektur RO29). Die Daten
  liefert der Core (EduKSX-Core #506), die Module übernehmen den Baustein danach. `EDX-UI:rechteuebersicht`
- **Designlabor: EduKSX-Microsite (#247):** Sechs Seiten unter `designlabor/claude/microsite/` auf Basis der
  Landingpage-Studie: Start mit Scroll-Story und 3D-Modulbühne, Module mit Filter nach Bereich und Stand, Glossary,
  Codex, Prinzipien, Mitmachen. Würfel-Logo: der vierte Würfel ist vollständig weiss, Ecken leicht gerundet und an den
  Kanten geschlossen. Studie ohne Freigabe von Motiven oder Homepage. `EDX-UI:allgemein`
- **Testseite: Claude-Microsite auf GitHub Pages (#248):** Gleicher Weg wie bei den ChatGPT-Studien (#245): das
  Vite-Plugin `eduksx-designlabor` liefert zusätzlich die sechs Seiten aus `designlabor/claude/microsite/` mit ihren
  Ressourcen aus, `check-site` prüft ihre Verweise, und die Seite «Designlabor» verlinkt sie. Der Workflow `testseite`
  reagiert auch auf `designlabor/**`. `EDX-UI:designlabor`
- `EDX-UI:designlabor` – EduKSX-Microsite und Icon-Vergleich mit gemeinsamem Farbmodus auf der Testseite (#245).
- **Designlabor: Claude-Studien (#243):** Neuer Bereich `designlabor/claude/` mit einer interaktiven Landingpage als
  Studie (Scroll-Story, 3D-Würfel-Logo, isometrische Modulbühne, Zielgruppen-Karussell). Eigenständiges HTML ohne
  Paketbau und ohne externe Ressourcen; Icons aus `icons/svg/`. Keine Änderung am Paket, keine Freigabe von Motiven
  oder Homepage. `EDX-UI:allgemein`
- **Paket auf npm (#223):** `@eduksx/ui` liegt öffentlich auf npm (`npm install @eduksx/ui`, ab 0.13.0). Der Workflow
  `npm-veroeffentlichen` legt nach jedem Release die Datei `eduksx-ui-X.Y.Z.tgz` vom GitHub-Release auf npm zur Freigabe
  vor (`npm stage publish`, geprüft gegen `SHA256SUMS.txt`, Anmeldung ohne Token über Trusted Publishing). Öffentlich
  wird eine Version erst, wenn die projektverantwortliche Person sie auf npmjs.com unter «Staged Packages» mit dem
  zweiten Faktor freigibt. Der Workflow bleibt ohne Wirkung, bis die Repository-Variable `NPM_VEROEFFENTLICHEN` auf
  `ja` steht. Die Datei am Release bleibt als zweiter Weg bestehen. `EDX-UI:allgemein`
- **Einstieg `@eduksx/ui/core` (#224):** `createCoreMailClient` kennt das Backend von Core und liegt neu in einem eigenen
  Einstieg. **Übernahme nötig:** Import auf `@eduksx/ui/core` umstellen; aus `@eduksx/ui` bleibt der Name noch ein Release
  lang verfügbar (`@deprecated`) und entfällt danach. `MailProblem`, Typen und Beschriftungen bleiben im Haupteinstieg.
  `EDX-UI:core-mail`
- **axe-core im echten Browser (#224):** Der Lauf «bildvergleich» prüft jede Baustein-Seite in allen vier Varianten
  zusätzlich mit axe-core in Chromium. Neue Funde der Stufen «serious» und «critical» lassen den Lauf scheitern; die
  heute bekannten Funde (Kontrast auf sieben Seiten, hell und mit erhöhtem Kontrast) stehen in
  `gui-tester/bildvergleich/axe-bekannt.json`. `EDX-UI:allgemein`
- **Stabile und experimentelle Exporte (#222):** neuer Einstieg `@eduksx/ui/experimental` für Bausteine, die sich noch
  ändern; er ist vorerst leer, alle bisherigen Exporte bleiben in `@eduksx/ui` und gelten als stabil. `npm run api:check`
  (Teil von `npm run check`) scheitert, wenn ein stabiler Export gegenüber dem letzten Release fehlt, und prüft das
  Grössenbudget von `dist/index.js` (130 000 Bytes gzip). README «Öffentliche Schnittstelle». `EDX-UI:allgemein`
- **Sitemap** (#206, KONZEPT-BAUSTEINE §2.72): Baustein `Sitemap` und `buildSitemap`, `countSitemap`,
  `filterSitemap` bauen die Pflichtseite `/sitemap` aus den Menüdaten (Architektur KONZEPT-MODULVORLAGE §4.5):
  Menübaum nach Rechten, Seiten ohne Menüpunkt mit Kennzeichen und Weg, Suche, Filter «Nur ohne Menüpunkt»,
  Kennzahlen; `linkComponent` für Inertia-Links. Im Menü der Person steht «Sitemap» zwischen «Hilfe» und «Abmelden».
  `EDX-UI:sitemap`
- **Seitenart für die Seitenbreite** (#215, KONZEPT-TOKENS 4.3): `viewWidthClass(view, kind)` mit
  `'info'` (bis Breit), `'work'` (bis Voll) oder `'narrow'` (immer Darstellungsoptimiert) bzw. direkt einer Höchststufe;
  dazu `limitViewWidth`, `PAGE_KINDS`, `PAGE_KIND_LABELS`, `PAGE_KIND_MAX_WIDTH`. Bisherige Aufrufe mit `true`/`false`
  bleiben gleich. Formulare und Detailseiten dürfen neu «Voll» (`'work'`). `EDX-UI:ansicht`
- **Passwort ändern auf DEV** (#219, `EDX-UI:allgemein`): Angemeldet zeigt die Kopfzeile der App auf dem DEV-Server
  «Passwort ändern» (Dialog mit aktuellem, neuem und wiederholtem Passwort). Der neue Hash liegt im Daten-Ordner und
  gilt vor `DEV_PASSWORT_HASH`; andere Sitzungen werden abgemeldet. `passwort.sh` bleibt für ein vergessenes Passwort.
  Nur App und Server, keine Übernahme in Modulen nötig.

### Behoben

- `EDX-UI:designlabor` – Die Connect-Animation scrollt mit dem Schultag aus dem Bild und verdeckt keine Modulkarten mehr (#250).

- **Breadcrumbs auf dem Handy** (#216): Mittlere Einträge tragen kein `inline-flex` mehr neben `hidden`; auf dem Handy
  stehen unabhängig von der CSS-Reihenfolge des Moduls nur erster Eintrag, «…» und letzter Eintrag. Module, die selbst
  kürzen (Registry), können das entfernen. `EDX-UI:menue`

### Doku

- `CLAUDE.md` mit Abschnitt «Arbeitsweise»: Grundsätze (Konzepte, Datenschutz, Bedienbarkeit, Geschwindigkeit,
  Wartbarkeit), Tokenkosten, Fragen und Entscheide als Kachel mit Empfehlung und «Eigener Text»
  (my-github-blueprint #176). `EDX-UI:allgemein`

## [0.13.0] – 2026-12-14

### Hinzugefügt

- **Ausrichtung der Seite** (#212, DS37, KONZEPT-TOKENS 4.3a): Zur Seitenbreite kommt die Ausrichtung Automatisch
  (Vorgabe) / Zentriert / Links, gespeichert als `eduksx:ausrichtung`. Automatisch = links mit Seitenleiste, sonst
  zentriert; wirkt nur, wenn die Seite schmaler als das Fenster ist. Neu `useViewAlign`, `viewAlignClass`,
  `resolveViewAlign`; `AppFooter` mit `alignClassName`; Fenster «Erscheinungsbild» mit Abschnitt «Ausrichtung der Seite»
  und Schalter «Ausrichtung in der Kopfzeile zeigen» (`eduksx:ausrichtung-kopfzeile`); dafür `ViewAlignToggle` neben
  `ViewWidthToggle` setzen, er erscheint erst nach dem Einschalten.
  Module ersetzen `mx-auto` am Seitenbereich durch `viewAlignClass(align, sideNav)` (ohne Umstellung bleibt alles
  zentriert). `EDX-UI:ansicht`
- **Icons MarKusSX-Operation** (#208): fünf Kachel-Icons (Operation, Komodo, Status, Monitor, Logs) für die Admin-Seiten
  von MarKusSX-Operation in `icons/markussx/`, im Stil des Icon-Sets; eigene Familie, nicht im Paket und nicht im
  Baustein. `EDX-UI:allgemein`
- **Icon EduKSX-Healthcare** (#202): Motiv «Schild mit Herz» für das geplante Modul `healthcare` (Gesundheitsangaben,
  Schularzt, Schulzahnarzt) in allen Varianten, Bundle `healthcare`; Set mit 30 Icons. `EDX-UI:icons`

## [0.12.0] – 2026-12-10

### Hinzugefügt

- **Übernahme nötig:** Importe `from 'lucide-react'` durch `from '@eduksx/ui/lucide'` ersetzen und `lucide-react` aus
  der eigenen `package.json` entfernen. **Lucide über `@eduksx/ui`** (#195, DS35, KONZEPT-MARKE §6.2): `lucide-react`
  ist jetzt Abhängigkeit des Pakets, neuer Einstieg `@eduksx/ui/lucide` reicht alle Symbole weiter.
  `scripts/verwendung.mjs` erfasst je Modul die genutzten Symbole und direkte Importe aus `lucide-react`
  (`site/src/lucide-verwendung.json`, Workflow «Verwendet in»); Testseite › Icons zeigt sie je Modul.
  `EDX-UI:icons`
- **Baustein-Kennung für KI** (#191, DS33, KONZEPT-BAUSTEINE §6.9): Jede Seite der Testseite zeigt ihre Kennung
  `EDX-UI:<seite>`, jedes beschriftete Beispiel `EDX-UI:<seite>/<beispiel>`. «Für KI kopieren» (Seitenkopf und je
  Beispiel) kopiert eine fertige Anweisung für die KI eines Modul-Projekts: Paket, Import, Muster, Konzept-Abschnitt,
  Testseite und Regeln (nichts nachbauen, Abweichung begründen, prüfen); «Anweisung ansehen» zeigt sie vorher.
  `EDX-UI:allgemein`
- **Änderungen für Module** (#197, DS36, KONZEPT-BAUSTEINE §6.10): Die Testseite liest diesen CHANGELOG. Der Seitenkopf
  jedes Bausteins zeigt «Geändert in X.Y.Z» (Link zum Release) und die Liste seiner Änderungen; neue Seite Werkzeuge ›
  «Änderungen für Module» mit Filter «Übernahme nötig». Jeder Eintrag hier nennt ab jetzt die Kennung des Bausteins
  (`EDX-UI:<seite>`, sonst `EDX-UI:allgemein`); ein Test prüft Kennungen und SemVer bei «Übernahme nötig».
  `EDX-UI:aenderungen`
- **GUI-Prototypen ohne Versionsnummer je Baustein** (#197, DS36, KONZEPT-BAUSTEINE §6.3): Reiter «Status & Verlauf»
  statt «Versionen & Status»; ein Stand heisst «Stand vom <Datum>», die Art der Änderung (Korrektur, Erweiterung,
  Übernahme nötig) sagt, welche Stelle der Paketversion steigt; «Geändert in» aus dem CHANGELOG. `EDX-UI:allgemein`
- **`MailConnections` für Module ohne eigene Verbindung** (#189, aus EduKSX-Registry): `fallback="server"` sagt
  in «Versand noch nicht eingerichtet», dass über die Server-Einstellung (MAIL_*) versendet wird (Vorgabe `none`
  unverändert), `notConfiguredText` ersetzt den Text ganz; `onChange(overview)` nach jeder erfolgreichen Änderung
  (Anlegen, Ändern, Löschen, Standard, aktiv/inaktiv, Testmail). `EDX-UI:core-mail`

### Geändert

- **Bausteine nur über Tokens** (#193, DS34, KONZEPT-TOKENS §2.3): neue Farb-Tokens für Auswahlwerte
  (`value-<farbe>`, `-soft`, `-border`, `-foreground`) und Konsole (`console*`) mit Kontrastpaaren; `ValueBadge`,
  Planner-Bahnen und `CodeBlock` nutzen sie statt Tailwind-Palette und fester Farben (optisch gleich, Themes und
  Kontrastmodus greifen). Neues Token `font.size.2xs` (`text-2xs`, 11 px, bei Dichte «komfortabel» 12 px) ersetzt
  `text-[10px]`/`text-[11px]` in Kalender, Stundenplan, Planner, KI-Protokoll, Badges, Tabelle und `Kbd`. Keyframes
  des Fortschrittsbalkens in `tokens.css`. Test `tests/nur-tokens.test.ts` prüft alle Bausteine.
  `EDX-UI:badges` `EDX-UI:codeblock` `EDX-UI:kalender` `EDX-UI:stundenplan` `EDX-UI:termine` `EDX-UI:zeitstrahl`
  `EDX-UI:ki-nachvollziehbarkeit` `EDX-UI:tabelle` `EDX-UI:text` `EDX-UI:fortschritt` `EDX-UI:typografie`
- Testseite: Beispiele mit Beschriftung zeigen diese jetzt sichtbar über der Fläche; die Beispiele «So» / «Nicht so»
  der Guideline tragen ihr Thema in der Beschriftung (eindeutige Kennungen). `EDX-UI:allgemein`

### Behoben

- `createCoreMailClient`: Übersicht und Anlegen ohne Schrägstrich am Ende (Apache/Laravel leitete mit 301 um, aus
  POST wurde GET); Ladeanzeige von `MailConnections` als Live-Region; CHANGELOG 0.7.0: Eintrag `MailConnections`
  steht jetzt unter «Hinzugefügt» (#189). `EDX-UI:core-mail`

## [0.10.0] – 2026-12-08

### Hinzugefügt

- **Seitenleiste** (#174, DS31, KONZEPT-BAUSTEINE 2.17a): `SideNav` mit Varianten `balken`/`flaeche`, Steuerung «Alle
  Menüs auf-/zuklappen» und «Nur ein Menü offen», Zustand je Browser (`eduksx:nav:<modul>`), drei Ebenen, Punkt an
  zugeklappter Gruppe mit der aktuellen Seite, Einträge «geplant», extern (Tab/Fenster) und Fachanwendung.
  `SidebarLayout` mit festem Kopf und Fuss, Symbolleiste (Ctrl/⌘ B), Breite 200–480 px, «überlagernd» und
  Seitenpanel mit Wischen auf dem Handy; `SidebarTrigger`, `SideNavHeader`, `SideNavVersion`, `SideNavLanguage`,
  `SideNavUser`. Fünf neue Bediensymbole aus Lucide. Testseite «Menü» mit beiden Varianten und dem Rahmen.
- Testseite: Umschalter «Menü» in der Vorschau-Leiste – heutige Liste oder Seitenleiste (`SidebarLayout` + `SideNav`)
  in der Variante Fläche oder Balken (#179). `SidebarLayout` mit `top` (klebt unter einer festen Kopfzeile) und
  sichtbarer aktueller Seite in der Leiste.
- **Fachbausteine aus EduKSX-Prototyp** (#183–#186, DS32, KONZEPT-BAUSTEINE 2.60–2.67): `LegalRef`, `LawViewer`
  (Rechtsverweis und Gesetzesansicht), `CheckResults`/`canRelease` (Prüfergebnis vor Freigabe), `ApprovalFlow`
  (Freigabeweg mit Vier-Augen und Stellvertretung), `TaskInbox` (Eingang «Für Sie»), `NotificationBell`,
  `TargetActual`/`formatHours` (Soll, Ist, Saldo), `ResponsibilityMatrix` (Funktionendiagramm A/E/V/M), `FolderTree`
  und `FileList` (Ablage), `SyncStatus` (Abgleich, offline), `InstallAppButton` (PWA).
- **Rest aus dem INTRANET** (#187, KONZEPT-BAUSTEINE 2.68–2.71): `Markdown` (sicher, ohne HTML), `DeleteButton`
  (Löschen mit Rückfrage), `FitLabel` (Kurzbezeichnung), `ApiEndpoint` und Seitenmuster «Entwickler»
  (KONZEPT-OBERFLAECHE §3.16). Sieben neue Bediensymbole aus Lucide.
- Testseite: Fachbausteine › Verwaltung und Ablage, dazu Markdown, Kurzbezeichnung, Löschen und Seitenmuster Entwickler.

### Geändert

- Testseite: Menü neu gegliedert in 11 Hauptmenüs mit Untergruppen (`site/src/menue.ts`, Entscheid Markus 08.12.2026,
  #179); gilt für Liste, Seitenleiste, Übersicht, Suche und den Pfad im Seitenkopf.
- **Breadcrumbs bleiben immer stehen** (#181, KONZEPT-BAUSTEINE 2.17): Die Leiste `topbar` von `SidebarLayout` klebt
  unter der Kopfzeile und scrollt nicht mit (im Druck normal). Testseite: klebende Pfad-Leiste auch im Menü «Liste»,
  `scroll-padding-top` für Sprungziele, kein doppelter Pfad mehr über dem Seitentitel.

### Behoben

- `Term`: Zeitgeber der Vorschaukarte wird beim Entfernen gestoppt (kein Zustandswechsel nach dem Abbau).

## [0.9.0] – 2026-12-08

### Hinzugefügt

- **Planner-Bausteine** (#150–#153, DS29, KONZEPT-BAUSTEINE 2.53–2.56): `CalendarView` (Jahr als Schuljahr, Monat,
  Woche, Tag), `MiniCalendar`, `Agenda`; `EventCard`, `EventEditor`, `RecurrenceEditor` (Wiederholung als
  iCalendar-Regel mit `toRRule`/`parseRRule`/`expandRecurrence`), `SlotPicker`, `Availability`, `commonFreeSlots`;
  `PlannerTimeline` mit Meilensteinen und Abhängigkeiten, `ResourcePlan`; `Timetable` mit Sicht Klasse/Lehrperson/Raum,
  Konflikten und Druck quer. Datumshilfen ohne Abhängigkeit in `src/lib/calendar.ts`.
- **KI-Bausteine** (#154–#156, DS29, KONZEPT-BAUSTEINE 2.57–2.59): `ChatThread`, `ChatMessage`, `ChatComposer`,
  `ChatResponseActions`, `aiMenuItems`, `useStreamedText`; `SourceList`, `Citation`, `AiTrace`, `AiDiff`, `diffWords`;
  `ProcessingBadge` (lokal / Schweiz / Ausland), `pseudonymize`/`restorePseudonyms`, `AnonymizationPreview`,
  `AiApproval` (Freigabe durch eine Person), `AiLabel` («Mit KI erstellt»). 16 neue Bediensymbole aus Lucide.
- Testseite: Gruppen «Planner» und «KI» mit sieben Seiten, Kacheln im Hauptmenü.

### Geändert

- **Seitenleiste aus dem Menü des INTRANET** (#174, DS31): Regeln in KONZEPT-BAUSTEINE 2.17a (Varianten Fläche und
  Balken, Steuerung, drei Ebenen, Symbolleiste, Breite, überlagernd, Wischen, Kopf und Fuss), GUIDELINE §4.1
  Version-Box zusätzlich erlaubt, §4.2 Module mit Seitenleiste; Abweichung A14 im Register. Umsetzung folgt.

## [0.8.0] – 2026-12-08

### Hinzugefügt

- **Seitenmuster** (#146–#149, DS28): Regeln für Liste, Detail, Liste mit Detail, Formular, Assistent, Einstellungen,
  Suchtreffer und Import/Export in KONZEPT-OBERFLAECHE §3.8–§3.15 (Entscheide O11–O15). Neue Bausteine `Wizard`
  (Assistent mit Prüfung je Schritt und Übersicht), `ErrorSummary` (Fehlerübersicht mit Links zu den Feldern),
  `FormActions` und `useUnsavedChanges` (Speichern-Leiste, ungespeicherte Änderungen), `ColumnMapping` mit `parseCsv`,
  `guessMapping`, `missingTargets` (Spaltenzuordnung beim Import). Testseite: neue Gruppe «Seitenmuster» mit acht
  Beispielseiten.
- **Neue Version mit «Neu laden»** (#162, DS30, KONZEPT-BAUSTEINE 2.48): `NewVersionNotice`, `NewVersionBanner`,
  `useNewVersion`, `fetchAppVersion`, `isNewVersion`. Die geöffnete App fragt `version.json` ab (alle 5 min und beim
  Zurückkehren in den Tab, ohne Cache) und zeigt «Neue Version verfügbar» mit «Neu laden» und «Später»; nie
  automatisch. Die Testseite legt `version.json` beim Bauen an und nutzt den Baustein (GitHub Pages und DEV); neue
  Seite «Neue Version».
- **Anmeldung statt Basic Auth auf DEV** (#166, KONZEPT-BAUSTEINE §2.47): Bausteine `AuthLayout` und `LoginForm`
  (Passwort anzeigen, Feststelltaste, allgemeine Fehlermeldung), Seite «Anmeldung» auf der Testseite, Anmeldeseite
  `/anmelden` der App. Der Server prüft gegen einen scrypt-Hash (`DEV_PASSWORT_HASH`), setzt ein signiertes Cookie und
  sperrt nach Fehlversuchen; `compose.yaml` ohne Basic Auth, neu `passwort.sh`.

### Geändert

- **Testseite mit Kopf- und Fusszeile der Module** (#163): `AppHeader` (Suche, Ansicht, Vollbild, Farbschema, Kontrast,
  Erscheinungsbild) und `AppFooter` (Version, Beta-Stempel, Hilfe, Quellcode, Fehler melden, Signatur) statt eigener
  Leiste und Fusszeile. Gerät, Ausrichtung und Vergleich stehen in einer Vorschau-Leiste darunter; die Theme-Auswahl
  ist im Fenster «Erscheinungsbild» und in der Suche.

### Behoben

- **Vorschaubild im Anhang** (#170, CodeQL `js/xss-through-dom`): `Attachment` zeichnet die Vorschau eines Bildes
  auf ein Canvas, statt die Datei als `blob:`-URL in ein `<img src>` zu schreiben. Aussehen unverändert.

## [0.7.0] – 2026-12-07

### Hinzugefügt

- **Zustände, Ebenen, Druck, Bildvergleich** (#141–#144, DS26/DS27): Ebenen-Tokens `layer.*` (`--layer-*`, kein
  fester `z-index` mehr in den Bausteinen, Test wacht darüber; Meldungen liegen auch über einem offenen Dialog).
  Druckregeln in `tokens.css` (`@media print`: hell, ohne Bedienung, Tabellenkopf je Seite, Links mit Adresse,
  Seitenzahl) und `PrintHeader`/`printDate` (Wortmarke und Titel oben, Druckdatum unten). Zustände mit festem Merkmal
  im Code: `data-state` (selected, checked, indeterminate, open/closed, pending), `data-readonly`, `data-loading`,
  `data-empty`, `data-status`, `data-offline`, `data-drop-target`; neu `PendingBadge` und `Banner variant="offline"`.
  Prüfseiten «Ebenen», «Zustände» und «Druck». Bildvergleichstests aller Baustein-Seiten
  (`gui-tester/bildvergleich.mjs`, Workflow `bildvergleich`, `bildvergleich.ps1`).
- **Regeln aus dem externen Komponentenkatalog** (DS26–DS29, #141–#145): weitere Zustände der Bausteine
  (KONZEPT-MARKE 5.4), Ebenen-Skala und Druckregeln (KONZEPT-TOKENS §5a/§5b), Bildvergleichstests (TESTSEITE §5d),
  Lückenliste `docs/KATALOG-LUECKEN.md`. Umsetzung im Code folgt mit den Issues.
- **Beta-Stempel hinter der Version** (Wunsch Markus 07.12.2026, GUIDELINE §4.1): `StageBadge`, `versionWithStage`
  und `AppFooter` mit `stage`/`build`. Die Testseite (GitHub Pages und DEV) zeigt «Beta» neben der Version, die
  Fusszeile `0.x.y-beta (Commit)`; Stufe beim Build über `EDUKSX_STUFE` (Vorgabe `beta`, `stabil` = ohne Stempel).
- **Daten anzeigen aus dem INTRANET** (#138, KONZEPT-BAUSTEINE §2.4a, §2.36–2.46): bearbeitbare Tabelle `DataTable`
  (Suche, Filter je Spalte, Sortierung in Stufen, Spalten, Ansichten, Auswahl, CSV-Export, Bearbeiten wie in Excel
  mit Rückgängig), Typografie (`Heading`, `Lead`, `Text`, `Blockquote`, `InlineCode`, `Kbd`, `Separator`, `Prose`),
  `Item`/`ItemList`, Karten & Seitenkopf (`PageHeader`, `Card`, `Metric`, `EmptyState`), `Badge`, `ValueBadge`
  (Farbkonzept), `CountBadge`, `Avatar`, `Accordion`, `Progress`/`MeterBar`, Diagramme (`BarChart`, `LineChart`,
  `DonutChart`, immer auch als Tabelle), `Timeline`, `ScrollArea`, `CodeBlock`, Begriff (`Term`, `TermText`,
  `GlossaryProvider`, abschaltbar mit `eduksx:begriffe`). Neue Symbole `Download`, `Columns`, `Undo`. Zwölf Seiten
  auf der Testseite.
- **GUI-Prototypen mit Speicher** (#131, #132, DS25, KONZEPT-BAUSTEINE §6): Der Server der App speichert Versionen,
  Status, Wünsche und Überarbeitungen je Baustein in SQLite (`gui-tester/daten/prototypen.sqlite`, auf DEV
  `/data/prototypen.sqlite`). In den Reitern «Versionen & Status», «Überarbeitung» und «Wünsche» gibt es Knöpfe: neue
  Version (Korrektur/Erweiterung/grundlegend neu, Wünsche übernehmen), zur Prüfung, zurück an Entwicklung (Bemerkung
  Pflicht), freigeben (vorherige wird «abgelöst»), Wunsch erfassen, Überarbeitung abhaken. Ausgangslage und
  freigegebener Stand neu in `site/src/stand.json`; ohne Server (GitHub Pages) nur Anzeige. Braucht **Node 22.13**.
- **Abgleich zu GitHub** (#133): Bei einer Freigabe und per Knopf «Stand nach GitHub» schreibt der Server
  `site/src/stand.json` auf den Branch `gui-prototypen/stand` und öffnet einen PR (Token `GUI_PROTOTYP_GITHUB_TOKEN`
  nur auf dem Server).
- **Reiter «Verwendet in»** (#134): `scripts/verwendung.mjs` sucht die Importe aus `@eduksx/ui` in den Modulen
  (`scripts/verwendung-module.json`: Glossary, Registry) und schreibt `site/src/verwendung.json`; Workflow
  «Verwendet in» schlägt montags einen PR vor. Nach einer Freigabe werden diese Seiten zur Überarbeitung vorgemerkt.
- **DEV-Server** (#135): Workflow «DEV-Abbild» stellt die App mit Server als `ghcr.io/markuskeller8200/eduksx-ui-dev`
  bereit und rollt nach jedem Merge auf den Hostinger-VPS der DEV-Umgebungen aus (`ui-dev.markussx.ch`, Traefik,
  Muster wie Glossary/Registry); `gui-tester/deploy/server/` mit `compose.yaml`, `.env.beispiel`, `ui-deploy.sh`
  (erzwungener Befehl), `sichern.sh` und `deploy-dev.ps1` (Ausweg).

- **Eingabe aus dem INTRANET** (#137, KONZEPT-BAUSTEINE 2.25–2.35): `ButtonGroup`, `InputGroup`/`SearchField`/`CopyField`,
  `RadioGroup`, `Switch`, `Slider`, `Combobox`, `MultiSelect`, `DatePicker`, `FileDrop`/`Attachment`,
  `SortableList`/`AssignBoard` (Drag & Drop ohne Bibliothek, alles auch per Tastatur), `Questionnaire`; `FieldGroup`
  und `SettingRow` bei den Formularfeldern; je Seite in der App.
- **Navigation & Aufbau aus dem INTRANET** (#136, KONZEPT-BAUSTEINE 2.17–2.24): `SideNav`, `DropdownMenu`, `MoreMenu`,
  `Breadcrumbs`, `NavMenu`, `Sheet` (Seitenpanel), `Tabs` (Reiter jetzt im Paket), `Pagination`, `Stepper`,
  `ToggleGroup`/`Toggle`/`Collapsible`, `ContextMenu`, `SplitView`, je mit Seite in der App; `CommandPalette` abgeglichen.
- **Rückmeldung aus dem INTRANET** (#139, KONZEPT-BAUSTEINE 2.12–2.16): `Banner`, `Spinner`/`Skeleton`/`SkeletonText`,
  `Popover`, `HoverCard` (Vorschaukarte), `ToastProvider`/`useToast` (kurze Meldungen), je mit Seite in der App.

- **Test-UI für EduKSX-Core, erster Baustein E-Mail-Versand** (#129, Core #85, #88–#92): gemeinsames Formular
  `MailConnections` (Liste mit Standard und aktiv/inaktiv, SMTP, Microsoft 365 über Graph, Google Workspace über die
  Gmail-API, Vorlagen, Signatur, Antwortadresse, Testmail; Zugangsdaten nur «gesetzt», leer = behalten) und Client
  `createCoreMailClient()` für die JSON-Endpunkte von Core mit Feldfehlern (`MailProblem`). Testseite, neue Gruppe
  «Core», Seite «E-Mail-Versand»: mit Beispieldaten im Browser oder gegen den Core-Testhost (Core #108). Der lokale
  Server leitet `/core/…` an `EDUKSX_CORE_URL` weiter (Vorgabe `http://127.0.0.1:8000`, nur lokal), `npm run site` ebenso.

### Entfernt

- Cloudflare-Weg des GUI-Testers (`gui-tester/deploy/cloudflare`, Einträge @cloudflare/containers und Wrangler):
  Entscheid Markus 07.12.2026 für den eigenen DEV-Server.

## [0.6.0] – 2026-12-07

### Hinzugefügt

- **Arbeitsfläche `Workspace`** (#111, DS24, KONZEPT-OBERFLAECHE §3.7): optionale Fläche mit verschiebbaren und
  vergrösserbaren Fenstern, Taskleiste (minimieren, zurückholen) und «Anordnen». Nur auf dem Desktop (`desk`) in den
  Ansichten Breit und Voll, sonst Ersatz (`fallback`: Tabs, Detailspalte). Ganz per Tastatur: Griffe mit Pfeiltasten,
  `Alt+Bild↓/↑` wechselt das Fenster; Fenster mit Titel und Rolle `dialog`, nicht modal. Dazu `useDesk()`,
  `workspaceAvailable()`, `arrangeWindows()` und vier Bediensymbole. Testseite «Workspace (Arbeitsfläche)».
- **Fusszeile für alle Module** (#123): `AppFooter`, `footerLinks()`, `FOOTER_LABELS`. Version, Pflichtlinks Hilfe ·
  Datenschutz · Rechtliches · (Modullinks) · Quellcode (AGPL-3.0) · Fehler melden, Signatur «Developed by MarKusSXCH»
  (abschaltbar, M4), sticky, Breite wie der Seiteninhalt; auf dem Handy eingeklappt mit Ausklapp-Knopf. Regeln in
  `docs/GUIDELINE.md` §4.1, Testseite: Seite «AppFooter».

## [0.5.1] – 2026-12-06

### Behoben

- **npm-Paket am Release:** Releases sind unveränderlich, `paket` konnte `eduksx-ui-X.Y.Z.tgz` nicht mehr nachträglich
  anhängen (HTTP 422; v0.3.0 und v0.5.0 haben darum kein Paket). Jetzt lädt `paket` das Paket bei jedem Push auf main
  als Artefakt `npm-paket` hoch, und `release` hängt es beim Anlegen an (`release_nach`, `[release_dateien]`).
  Module beziehen `@eduksx/ui` ab 0.5.1.
- **Blueprint:** `.github/blueprint/release_checks.py` ergänzt (nötig mit `[release_dateien]`, sonst bricht `release` ab).

## [0.5.0] – 2026-12-06

### Entfernt

- **Theme «Hoher Kontrast»** (DS11): geht im Kontrastmodus auf (DS19, Entscheid Markus 06.12.2026). Mitgeliefert bleiben
  je Wortmarkenfarbe ein Theme (#105); der Kontrastmodus wirkt in jedem Theme. `data-theme="hoher-kontrast"` fällt auf den Standard zurück.

### Hinzugefügt

- **Suchen und Befehle** (#108, DS23): `CommandPalette`, `CommandPaletteButton`, `filterCommands`,
  `useCommandPaletteShortcut` (`Ctrl/⌘ K`, `/`), Ereignisse `eduksx:suche-oeffnen` und
  `eduksx:erscheinungsbild-oeffnen`. Testseite: Suche in der Vorschau-Leiste (Seiten, Farbschema, Themes,
  Erscheinungsbild), Seite «CommandPalette».

- **Startseite: Kacheln und Cockpit** (#109, DS23): `Tile`, `TileGrid`, `Dock`, `ProgressRing`, `TrendLine`.
  Testseite: Seite «Startseite».

- **GUI-Tester:** zusätzliche Läufe mit Dichte Kompakt und Komfortabel (Desktop), Prüfungen «dichte» und «suche».

- **Fenster «Erscheinungsbild»** (#107, DS20–DS22): `AppearanceButton`, `AppearanceDialog`, `useAppearance` mit Theme
  (`eduksx:theme`), Dichte Kompakt / Normal / Komfortabel (`eduksx:dichte`, `data-dichte`, Kompakt nur mit Maus ab
  sm, `data-dichte-fest` für Leseseiten), «Animationen reduzieren» (`eduksx:bewegung`) und «Transparenz deaktivieren»
  (`eduksx:transparenz`); `colorSchemeInitScript()` setzt alles vor dem ersten Zeichnen. Tokens `size.density.*`.
  Testseite: Knopf in der Vorschau-Leiste (Theme-Auswahl nutzt jetzt `eduksx:theme`), Seite «AppearanceDialog».

- **KONZEPT-OBERFLAECHE.md** (#110, DS20–DS24): Erscheinungsbild (Dichte, Animationen, Transparenz, Fenster
  «Erscheinungsbild», keine Stile, Theme = Akzent) und Bedienmuster aus dem Prototyp GUI-EX (Suche `Ctrl/⌘ K`,
  Kacheln, Cockpit, Zeitstrahl, Tabelle, Dossier mit Tabs, Detailspalte, Arbeitsfläche) als Regeln.

- **Je Wortmarkenfarbe ein Theme (#105, DS11):** «EduKSX - Orange» (Standard, bisher «EduKSX»), neu «EduKSX - Blau»
  (`blau`, Primär hell `#007BB6`) und «EduKSX - Neutral» (`neutral`, `#222222` / `#F2F5F8`); «Violett» heisst jetzt
  «EduKSX - Violett» und folgt der Markenfarbe `#7952B3` / `#B59AFF`. Themes können in `kontrast` eigene Werte für den
  Kontrastmodus mitgeben; im Kontrastmodus behält jedes Theme seinen Farbton. Kontrastprüfung ohne und mit Kontrastmodus.

- **Kontrastmodus (DS19):** `ContrastToggle`, `useContrast()`, `tokens/kontrast.json`; Schlüssel `eduksx:kontrast`,
  Attribut `data-kontrast="an"` (auch im Init-Skript), Zusatzregeln ohne Schatten, 3-px-Fokus, unterstrichene Links.
- **Eine App (#97):** Hauptmenü (Startseite der Testseite mit Kacheln, lokal mit Stand und letzten Berichten),
  GUI-Tester als Seite `#/gui-tester` (Gruppe «Werkzeuge») und Prüfseite Schriftgewichte sind jetzt Teil der Testseite
  und mit den Bausteinen von `@eduksx/ui` gebaut. Der Server liefert die Testseite unter `/`; die eigene
  Tester-Oberfläche (`gui-tester/public/`) und `docs/pruefseiten/` entfallen, `/tester/` leitet weiter.
- **Ein Start für alles:** `start.ps1` / `start.sh` im Repo baut bei geändertem Stand (Commit, lokale Änderungen,
  `package-lock.json`) selbst neu und startet Testseite und GUI-Tester zusammen.
- `Button` Grösse `icon-xs` (28 px) und `TOGGLE_GROUP_CLASSES` für Umschalter-Leisten.

### Geändert

- **Primär hell `#D97400`** (UI-Orange) statt `#FF8A00`: Knöpfe und gewählte Optionen heben sich vom hellen Grund ab
  (WCAG 1.4.11). Marken-Orange bleibt für Wortmarke, Icons und dunkel. Neue Kontrastpaare in `contrast-pairs.json`.
- **Umschalter (Variante B):** Leiste auf `muted` mit Abstand, 36 px hoch wie alle Kopfzeilen-Knöpfe, gewählte Option
  ohne Ring.

## [0.3.0] – 2026-12-06

### Behoben

- **Testseite (#86, Funde des GUI-Testers):** kein waagrechtes Scrollen mehr bei 320 px (Tabellen-Bereich `relative`,
  die versteckte Beschriftung trieb die Seite auf 606 px), Vorschau-Leiste als `<header>` (Landmark), Versions-Link im
  Fuss mindestens 24 px hoch, Farbschema und Desktop-Ansicht unter `eduksx:farbschema` / `eduksx:ansicht` wie in jedem
  Modul (#72), damit «Voll» und «Breit» auch beim Prüfen greifen.

### Sicherheit

- **GUI-Tester (#89, CodeQL `js/stack-trace-exposure`):** Oberfläche und Bericht zeigen nur feste Meldungen;
  technische Fehler (Stack, Pfade) stehen nur im Fenster des Servers.
- `colorSchemeInitScript()` liefert einen festen Text ohne eingesetzten Schlüssel (CodeQL `js/bad-code-sanitization`,
  #77); der Parameter `storageKey` entfällt, der Schlüssel ist nach #72 überall `eduksx:farbschema`.

### Geändert

- Abhängigkeiten: `lucide-react` 1.79.0, `@types/react` 19.3.1 (Dependabot #68).
- KONZEPT-MARKE 6.1a: Logo 240 × 56 (#59) gilt als beschlossen.
- `BrandWordmark` trägt `data-wortmarke`: Logo nach WCAG 1.4.3, Prüfwerkzeuge nehmen es von der Kontrastprüfung aus
  (KONZEPT-MARKE 5.1, beschlossen 06.12.2026).
- **Ansicht verbindlich (#70, DS15):** Das Konzept der Seitenbreite aus EduKSX-Glossary (vier Stufen Mobil,
  Darstellungsoptimiert, Breit, Voll; darstellungsoptimierte Seiten bleiben schmal) ist für alle Module Pflicht
  (KONZEPT-TOKENS 4.3, Guideline §4).
- **Farbschema verbindlich (#71, DS16):** nur `localStorage`, kein Cookie, Skript gegen Aufblitzen, PDFs immer hell;
  Zugänge für Externe mit denselben Umschaltern (KONZEPT-TOKENS 4.4).
- **Gleicher Speicher (#72):** alle Module speichern Ansicht und Farbschema unter `eduksx:ansicht` bzw.
  `eduksx:farbschema`; alte Modul-Schlüssel werden einmalig übernommen.

### Neu

- **GUI-Tester (#82):** `gui-tester/` prüft Modul-Adressen und die Testseite gegen alle Regeln (automatisch in allen
  Pflicht-Ansichten hell/dunkel, Rest von Hand), Bericht mit Bildschirmfotos und Issue-Entwurf; Start lokal mit
  `start.ps1` / `start.sh`; DEV vorbereitet (Cloudflare Containers + Access, eigener Server mit Docker), nie PROD/TEST.

- **Icon EduKSX-Registry (#75):** Blatt mit drei Register-Reitern, alle Varianten (SVG, PNG, maskable, ico), Bundle
  `registry`; Set jetzt 29 Icons.
- **`StatCount`, `StatCountLegend` (#73, DS17):** Kleinzahlregel für Personen-Statistiken – «< 5» für 1–4, «–» für
  sekundär unterdrückte Zellen, 0 sichtbar, Schwelle je Modul (Vorgabe 5); Testseite › StatCount.
- **Schuljahr (#74, DS18):** `formatSchoolYear()` («SJ 27/28» / «Schuljahr 2027/28»), `schoolYearOf()` mit Stichtag
  je Modul (Vorgabe 1. August), `parseSchoolYear()`; Regel und PHP-Muster in Guideline §6.1, Testseite › Wortmarken
  und Schreibweisen.
- `colorSchemeInitScript()`: Inline-Skript gegen das Aufblitzen beim Laden.
- `viewWidthClass(view, optimizedPage)`: Breite des Seitenbereichs inkl. Regel für darstellungsoptimierte Seiten.
- `useViewWidth()` liest einen gespeicherten Glossary-Wert `narrow` als `optimized`.

## [0.2.1] – 2026-11-29

### Behoben

- **Paket-Datei automatisch am Release (#65):** `paket` läuft auch nach jedem erfolgreichen Lauf von `release` auf main
  und hängt `eduksx-ui-X.Y.Z.tgz` an, wenn das Release zur Version in `package.json` die Datei noch nicht hat. Bisher
  startete das Ereignis «release published» den Workflow nicht, weil `release` das Release mit dem `GITHUB_TOKEN` anlegt.

## [0.2.0] – 2026-11-29

### Neu

- **Paket als Release-Datei (#62):** Workflow `paket` hängt `eduksx-ui-X.Y.Z.tgz` an jedes Release; Module beziehen
  `@eduksx/ui` über die Release-URL statt als git-Abhängigkeit (npm 11 führt `prepare` mit `ignore-scripts` nicht aus).
- **EduKSX-Logo 240 × 56 (#59):** Icon und Wortmarke in Inter 700 als Pfade, Varianten hell (transparent), weiss und
  dunkel, je SVG und PNG 1× / 2× unter `@eduksx/ui/icons/logo/`; Generator `icons/logo/build_logo.py`, Testseite ›
  Icons › Logo. Ersetzt den Entwurf markussxch #14 (Space Grotesk).
- **Icon EduKSX-AI (#61):** drei Funken (Orange, Blau, Violett), alle Varianten (SVG, PNG, maskable, ico), Bundle
  `ai`; Set jetzt 28 Icons.

## [0.1.0] – 2026-11-22

### CI

- **Branch nach Merge automatisch löschen (22.11.2026):** neue Action `branch-aufraeumen.yml` löscht nach einem Merge in
  main den Branch des PR. main, gh-pages, Fork-Branches, geschützte Branches und Branches mit neuen Commits bleiben.

### Barrierefreiheit

- **Modulwechsel schliesst bei Fokusverlust (#12):** Verlässt der Fokus Knopf und Liste mit Tab oder Shift+Tab,
  schliesst die Liste. Muster bleibt «Disclosure» (kein ARIA-Menü, keine Pfeiltasten).
- **Verlauf für Bildschirmleser (#13):** alte und neue Werte erhalten unsichtbar «vorher:» und «nachher:», der
  Pfeil wird nicht vorgelesen; sichtbar bleibt `alt → neu`.
- **axe-core in der CI (#14, DS7):** jede Seite der Testseite wird in den Tests mit axe-core geprüft; «serious» und
  «critical» lassen `npm run check` und die CI scheitern, «moderate»/«minor» nur Warnung. Neue Entwicklungsabhängigkeit
  axe-core (MPL-2.0, nicht im Paket), eingetragen in `docs/third-party.json`.

### Neu

- **favicon.ico und Maskable-App-Icons (#55):** je Icon `svg/<name>-maskable-light|dark.svg`, PNG 192 und 512 sowie
  `ico/<name>.ico` (16–64 px). Erzeugt mit `node icons/raster.mjs`; Testseite › Icons zeigt sie. Das Intranet bezieht
  damit auch Favicon und Maskable-Icons aus `@eduksx/ui`.
- **Icon-Bundles je Modul (#54):** Module erstellen keine eigenen Icons mehr; alle kommen aus EduKSX-UI.
  `EDUKSX_ICON_BUNDLES` listet je Modul (sowie Website und Prototypen), welche Icons es benutzt, `EDUKSX_ICON_VORRAT`
  die noch nicht zugeordneten. Test und Testseite «Bundles je Modul»; Regel in `docs/KONZEPT-MARKE.md` §6.3.
- **Icon-Set auf 27 Icons (#52):** neu WebSnapshot, API, AIConverter, MCP, Bill, Ticket, Booking, Checklist, Absence
  (Motive aus dem Entwurf «Icon-Set v2», im Stil des freigegebenen Sets neu gezeichnet); Shop zeigt den Einkaufswagen
  statt der Tasche, Portal (Elternportal) Elternteil und Kind statt des Torbogens. Alle Varianten als SVG und PNG,
  Baustein `EduksxIcon`.
- **Planner-Icon (#49):** EduKSX-Planner erhält sein Icon (Zeitbalken auf einer Zeitachse), freigegeben 22.11.2026;
  alle Varianten als SVG und PNG, Baustein `EduksxIcon name="planner"`.
- **Modulnamen beschlossen (M1, #29):** alle Module heissen `EduKSX-<Begriff>` mit deutschem Untertitel, auch
  EduKSX-Intranet, EduKSX-Timetable und EduKSX-Staffing; neues Modul `planner` EduKSX-Planner «Jahresplanung»
  (`docs/KONZEPT-MARKE.md` §4, §9).
- **GUI-Tester auf der Testseite (#44, DS13):** Baustein-Seiten mit Reitern Beispiele, Versionen & Status,
  Überarbeitung und Wünsche; Übersicht «Freigaben & Status». Versionen, Verlauf und Überarbeitungen in
  `site/src/versionen.ts` (Regeln aus dem INTRANET: Status Entwicklung → Prüfung → Freigegeben, SemVer je Baustein),
  Wünsche als GitHub-Ideen je Baustein. Alle Bausteine starten mit v1.0.0 in Prüfung.
- **GUI-Guideline (#28, #43):** `docs/GUIDELINE.md` – wann welche Farbe, welcher Baustein, Seitenaufbau und Abstände,
  GUI-Profile nach Modulart und Ansicht (DS12), Texte und Tonalität (de-CH), Prüfen vor dem Merge. Testseite: Seite
  «Guideline» mit Beispielen «So» und «Nicht so».
- **Mitgelieferte Themes Hoher Kontrast und Violett (#42, DS11):** `tokens/themes.json` (nur Abweichungen, Werte aus
  den INTRANET-Vorlagen auf die EduKSX-Tokens angepasst); der Build schreibt sie als `[data-theme="…"]` hell und
  dunkel in `tokens.css`, jeweils mit vollem Farbset, dazu `[data-theme="eduksx"]` für den Standard. `BUILTIN_THEMES`
  im Paket; beide bestehen die Kontrastprüfung (`tests/themes.test.ts`). Testseite: Seite «Themes» und Auswahl
  «Theme» in der Vorschau-Leiste.
- **Farbschema-Umschalter `ColorSchemeToggle` (#17):** Hell / Dunkel / Wie System mit den Symbolen Sonne, Mond und
  Sonne-Mond (Pfade aus Lucide, ISC), `aria-pressed`, `aria-label` und Tooltip; Hook `useColorScheme()` speichert die
  Wahl je Browser (`eduksx:farbschema`), setzt `.dark` und folgt bei «Wie System» dem Betriebssystem. Pflicht in der
  Kopfzeile aller Module. Testseite: Seite «ColorSchemeToggle».
- **Ansicht-Umschalter `ViewWidthToggle` und `FullscreenButton` (#19):** Mobil, Darstellungsoptimiert, Breit, Voll
  mit eigenen Symbolen (Lucide, ISC), Hook `useViewWidth()` (`eduksx:ansicht`) und `VIEW_WIDTH_CLASSES`; Vollbild ein
  und aus. Testseite: Seite «ViewWidthToggle».
- **`AppHeader` bricht auf schmalen Bildschirmen um** statt seitlich überzulaufen.
- **Flow-Icon (#30):** EduKSX-Flow erhält sein Icon (Flussdiagramm mit Entscheidungs-Raute) aus dem
  Prototyp-Entwurf, freigegeben 22.11.2026; alle Varianten als SVG und PNG, Baustein `EduksxIcon name="flow"`.
- **Grundbausteine auf der Testseite (#27, #15):** eigene Seiten für Button, Tooltip, Formularfelder, Tabelle,
  Dialog und Rückfrage sowie Hinweisbox, mit allen Varianten und Zuständen, hell und dunkel und in allen Ansichten.
- **Testseite auf GitHub Pages (#15, Ideen #17, #19, #21):** eigene Vite-Seite unter `site/` (Entscheid 22.11.2026:
  keine Storybook-Abhängigkeit) als Einstieg zum visuellen Prüfen aller Entscheide: Farben mit Werten hell/dunkel,
  Kontrast nachgerechnet, Typografie, Abstände/Radien/Schatten, Breakpoints und Ansichten, Animation, Wortmarken, Icons,
  die Bausteine `BrandWordmark`, `EduksxIcon`, `AppHeader`, `ModuleSwitcher`, `HistoryList` und die Prüfseite
  Schriftgewichte. Vorschau-Leiste mit Farbschema Hell/Dunkel/System, Vergleich hell und dunkel nebeneinander und den
  Pflicht-Ansichten Handy und Tablet (hoch/quer, in Gerätegrösse), Darstellungsoptimiert, Breit, Voll und Vollbild.
  Schriften selbst gehostet (`site/public/fonts/`, auch für `docs/pruefseiten/schriftgewichte.html`, kein Google
  Fonts mehr). `npm run site` (lokal), `npm run site:build` (prüft auch auf fremde Schriftabrufe), Workflow
  `testseite.yml` baut bei PRs und rollt `main` auf GitHub Pages aus. Neue Bausteine ergänzen: `docs/TESTSEITE.md`.
- **Grundbausteine (#27, `docs/KONZEPT-BAUSTEINE.md`):** `Button` (Haupt-, Neben-, Umriss-, Text-, Gefahr-Knopf,
  Link; Grössen, mit Symbol, lädt, gesperrt), `IconButton` mit `aria-label` und Tooltip, `Tooltip` (WCAG 1.4.13),
  Formularfelder `Field`, `Input`, `Textarea`, `NativeSelect`, `Checkbox` mit Hinweis und Fehler, einfache `Table`
  mit Sortierknopf und `aria-sort`, `Dialog` und Rückfrage `AlertDialog` auf dem nativen `<dialog>`, Hinweisbox
  `Alert` (Info, Erfolg, Warnung, Fehler). Ohne neue Abhängigkeit; 10 Symbolpfade aus Lucide (ISC). Zustände Normal,
  Hover, Fokus, Gedrückt, Deaktiviert mit Kontrasttest hell/dunkel.
- **Tokens `destructive-contrast` und `destructive-soft` (#11, #27):** Schrift auf der roten Fläche und Fläche der
  Fehler-Hinweisbox, mit Prüfpaaren; `destructive-foreground` bleibt «Fehlertext auf Hintergrund».
- **Typografie- und Basis-Tokens (#25, #26, `docs/KONZEPT-TOKENS.md`):** Schriftgrössen 12–30 px in rem mit
  Zeilenhöhen, Gewichte 400/500/600/700, Textrollen `typo-h1` … `typo-small` (H1 30/mobil 24, H2 20, H3 18, H4 16;
  Bedienung 14 px, Fliesstext 16 px – T1, T2), Abstandsraster 4 px, Radien sm–full, Schatten xs–lg hell/dunkel,
  Breakpoints 640–1536 px mit Variante `desk:` aus dem Glossary (T3), Seitenbreiten der Ansichten, Dauern und Kurven
  mit `prefers-reduced-motion`. Ausgabe in `tokens.css`, `theme.css` und `eduksx.css`; `radius-lg/md/sm` jetzt
  feste Stufen statt `calc()`.
- **EduKSX-Icons (#31):** freigegebenes Icon-Set (16 Icons, SVG einfarbig/farbig/Kachel, PNG 512–32) und Generator
  `icons/build.py` aus markussxch übernommen – EduKSX-UI ist jetzt die Quelle; Baustein `EduksxIcon` (`color`, `mono`,
  `tile`), Token `icon-tile`, im Paket unter `icons/`.
- **Schrift für Code und IDs (#31, M6):** Token `font.mono` (JetBrains Mono, Rückfall `ui-monospace, monospace`) → `--font-mono`,
  Tailwind `font-mono`; Regel «keine plattformabhängigen Schriften», kein Aptos; Gewichte 400/500/600/700 ohne
  Zwischengewichte (M7).
- **KONZEPT-MARKE ergänzt (#31):** Schrift (3.4, M6), Zustände der Bedienelemente (5.4), Dateien
  und Baustein (6.1), Bediensymbole mit Lucide-Zuordnungen (6.2, Idee #20), Ton und Statusangaben (10.), Pflege und
  Abnahme-Checkliste (11.); Flow-Icon-Vermerk korrigiert. `UEBERNAHME-INTRANET-GUI.md` §1 an M3 angepasst.
- **Marke, Namen und Farben (`docs/KONZEPT-MARKE.md`):** Regeln aus CI MarKusSXCH, Produktfamilie, Icon-Set und allen
  EduKSX-Repos zusammengeführt; Gegenüberstellung je Repo, Abweichungsregister, offene Entscheide M1–M5; Regel
  «Module folgen dem UI-Konzept, Abweichungen nur mit Begründung» (auch in AGENTS.md).
- **Design-Tokens (#3):** `tokens/tokens.json` (DTCG) mit den Standardwerten «EduKSX» aus dem Glossary; Build erzeugt
  `tokens.css` (hell/dunkel), `theme.css` (Tailwind 4) und `eduksx.css` (`--eduksx-*` für Plugins).
- **Kontrastprüfung (#4):** `contrastRatio()`, `checkTheme()` mit den Paaren des Glossary (Text 4,5 : 1, Linien und
  Fokus 3 : 1); nur bekannte Tokens und `#rrggbb`.
- **BrandWordmark (#5):** Wortmarke nach CI-Komponentenkontrakt, übernommen aus dem Glossary.
- **Kopfzeile mit Modulwechsel (#6):** `AppHeader`, `ModuleSwitcher` (Plattform S7), Tastatur und `aria-current`.
- **Verlauf (#7):** `HistoryList` für `data_changes` (DB-Standard A7), Datum DD.MM.YYYY HH:MM:SS, keine Werte bei
  «changed».
- **Rahmen von Eingabefeldern (#4):** `input` dunkler (hell #8a94a6, dunkel #6b7a90), neues Prüfpaar
  `input`/`background` 3 : 1 (WCAG 1.4.11).
- **Markentokens (#3):** nur noch `brand-orange`, `brand-blue`, `brand-neutral` (und `brand-violet`); die doppelten
  `brand`, `brand-accent`, `brand-ink` entfallen – im Glossary nachziehen.
- README: Dunkelmodus über `.dark`, Rückfall von `eduksx.css` auf helle Werte, Inter selbst hosten.
- Grundgerüst: GitHub-Blueprint, Lizenz MIT, `npm run check`, Steckbrief bestätigt.
- **Ideen-Erfassung (#9):** Label `idee` und Issue-Vorlage «Idee festhalten» für lose Ideen ohne Meilenstein.
- **Übernahme aus dem INTRANET (#21):** `docs/UEBERNAHME-INTRANET-GUI.md` hält Erscheinungsbild, Themes,
  GUI-Prototypen mit allen 41 Bausteinen und den GUI-Teil des Sprachkonzepts fest (Entwurf, ohne Links ins INTRANET).
