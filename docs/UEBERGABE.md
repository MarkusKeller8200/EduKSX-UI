# Übergabe an einen neuen Chat – EduKSX-UI

Stand: **06.12.2026 (13:15)**, Nachtrag 17.12.2026 (Blueprint 0.13.0) – siehe «Start nächster Chat» unten; ältere Abschnitte darunter sind Verlauf. Vorher: 22.11.2026 (03:50) – Grundgerüst `@eduksx/ui` 0.1 im PR (Meilenstein «0.1.0 – Grundgerüst»), noch kein Release.
[PROJEKTSTAND.md](PROJEKTSTAND.md) (aktuell), Konzepte: EduKSX-Architektur `docs/KONZEPT-DESIGN.md`. Bei jeder Übergabe
nachführen.


## Nachtrag 02.01.2027 – Mit Microsoft anmelden (#522)

- Auftrag vom 02.01.2027 aus EduKSX-Core: `MailConnections` meldet das Versandkonto bei Microsoft 365 an (KONZEPT-BAUSTEINE §2.104). PR #523 per Kachel
  gemergt, #522 per Kachel abgehakt und geschlossen, Meilenstein 0.20.0. Status: Erledigt.
- Per Kachel vom 02.01.2027 in Meilenstein 0.20.0. EduKSX-Core PR #697 ist gemergt (`b483247`), Core 0.22.0 noch nicht veröffentlicht. Status: Erledigt.
- Schnittstelle gegen EduKSX-Core `main` (`b483247`) verglichen, unverändert. Status: Erledigt.
- Ablauf mit einem echten Microsoft 365 prüfen: #525 (`triage`, Meilenstein 0.23.0), sobald Core 0.22.0 veröffentlicht ist. Status: Offen.
- Referenzbilder der Seite «E-Mail-Versand» in allen vier Varianten neu. Status: Erledigt.
- Übernahme zuerst in EduKSX-Registry (EduKSX-Registry#1071), mit beiden Wegen. Status: Offen.

## Nachtrag 02.01.2027 – Anleitung zum Mailversand im Formular (#518)

- Auftrag vom 02.01.2027: Die Anleitung für Microsoft 365 und Infomaniak steht direkt in den Modulen, über `MailConnections`. PR #519 gemergt, #518 per Kachel
  vom 02.01.2027 abgehakt und geschlossen, Meilenstein 0.20.0. Status: Erledigt.
- Befehle für Exchange Online in einem echten Microsoft 365 prüfen (erster Fall: Registry Test, MarKusSX-Operation#445). Status: Offen.
- Registry (EduKSX-Registry#1068) und Glossary (EduKSX-Glossary#972) erhalten die Anleitung mit dem Update auf 0.20.0, Issues mit `triage`.
  Status: Offen.

## Nachtrag 02.01.2027 – Version 0.20.0 und Versionsplan bis 0.25.0

- Auftrag vom 02.01.2027: Versionen planen, Vorrang hat, was andere Module benötigen. Meilensteine 0.20.0 bis 0.25.0 angelegt,
  am selben Tag auf 0.22.0 und 0.23.0 zusammengelegt (leere gelöscht). Status: Erledigt.
- 0.20.0 per Kachel freigegeben: #496, #497, #498, #501 und #505 in PR #517. Referenzbilder: zwei neue Seiten, dazu Tabelle, Seitenweise
  Anzeige und Zweiten Faktor einrichten neu. Gemergt, am 02.01.2027 auf Anweisung abgehakt und geschlossen. Status: Erledigt.
- #498: DS44 per Kachel entschieden («Ja, Ablauf und Liste»), Datenschutz geprüft. Eintrag in KONZEPT-DESIGN und
  KONZEPT-ANMELDUNG §3a: EduKSX-Architektur#534. Status: Erledigt.
- Den Stand von DS44 in EduKSX-Architektur nachführen (dort «In Arbeit»), 0.20.0 ist veröffentlicht. Status: Offen.
- Version 0.20.0 am 02.01.2027 veröffentlicht (PR #527, Release v0.20.0, Meilenstein zu). Status: Erledigt. Das Paket liegt auf npm unter
  «Staged Packages»; freigeben kann es nur die projektverantwortliche Person. Status: Offen.
- Passkey-Ablauf in Chromium mit einem simulierten Gerät geprüft (einrichten, anmelden, schon eingerichtet, abgelehnt), Startskript unter
  `script-src 'self'`. Status: Erledigt.
- Nicht geprüft: echter Passkey in einem Modul mit Core (Safari, Sicherheitsschlüssel), Screenreader. Status: Offen.
- Nach dem Release Übernahme je Modul: eigene Dateien für Passkey, Betreiberin, Tabellenrahmen, Blättern und Startskript ersetzen. Für
  Glossary und Registry bestehen Issues (Glossary#964, Registry#1050). Status: Offen.
- #502, #503 und #504 am 02.01.2027 freigegeben und aus 0.21.0 in 0.20.0 verschoben, PR #520 mit dem Fokus-Fix zu #498 (KONZEPT-BAUSTEINE §2.52a, §2.102, §2.103). Referenzbilder: zwei neue Seiten
  («Liste importieren», «Seitenabschnitt»), alle bisherigen Seiten unverändert. Gemergt, per Kachel abgehakt
  und geschlossen. Status: Erledigt.
- Nicht geprüft zu #502 bis #504: echtes Excel (mit #368 verbinden), Screenreader (#399), Übernahme in Ident. Status: Offen.
- #522 (Mit Microsoft anmelden) ist in 0.20.0 enthalten und geschlossen. Der Versuch mit einem echten Microsoft 365 steht in #525.
  Status: Offen.
- 0.21.0 «Bausteine aus den Modulen und Adminseiten»: Auftrag vom 02.01.2027, so viel wie möglich, zuerst Wünsche aus Modulen und
  kleine Issues. Alle neun Issues in einem PR: #499, #506, #508, #509, #495, #507, #514, #515, #516 (KONZEPT-BAUSTEINE §2.95, §2.105 bis
  §2.119), PR #528. Referenzbilder: zwölf neue Seiten, dazu Konten, Einstellungen, erneute Bestätigung und KI-Nachvollziehbarkeit neu.
  Per Kachel vom 02.01.2027 gemergt, abgehakt und geschlossen. Status: Erledigt. Release per Kachel vom
  02.01.2027 freigegeben. Status: Erledigt. Die Freigabe auf npm unter «Staged Packages» macht die projektverantwortliche Person. Status: Offen.
- Wartet eine Version auf npm auf die Freigabe, scheitert «npm-veroeffentlichen» nach jedem Merge mit «Cannot stage previously published
  version». Das ist harmlos und endet mit der Freigabe. Status: Offen.
- #508 Nr. 4: kein Download von Sicherungen, KONZEPT-ADMINSEITEN E3-1 gilt. Status: Erledigt.
- Nicht geprüft zu 0.21.0: in einem Modul mit echtem Core, Screenreader, Safari. Status: Offen.
- Lücken im Core, die sich beim Bauen zeigten: Sicherungen melden nicht, ob die Ablage lesbar ist; Zeiten bei Aufträgen und Mails ohne Zone;
  Namen bei den letzten Änderungen der Einstellungen; Personensuche für Servicekonten, Rollenanträge und Protokoll; Texte der Aktionen im
  Sicherheitsprotokoll; neutraler Text für den Entscheid «open» der Auskunft. Status: Offen.
- Danach: 0.22.0 Core-Testhost (#489) und Karte (#500), 0.23.0 echte Geräte und Microsoft 365 (#368, #398, #399, #525).
  Nicht freigegeben ausser #489. Status: Offen.

## Nachtrag 02.01.2027 – Hinweis zu geteilten Geräten beim Passkey (#510)

- Auftrag vom 02.01.2027: Issues, die keine Dritten brauchen, freigeben und umsetzen. Status: Erledigt.
- #510: Hinweis in `TwoFactorSetup` steht vor dem Knopf und nennt eigenes Telefon und Sicherheitsschlüssel (KONZEPT-BAUSTEINE §2.81). Status: Erledigt.
- PR #512. Referenzbilder der Seite «Zweiten Faktor einrichten» in allen vier Varianten neu. Gemergt, #510 per Kachel vom 02.01.2027 abgehakt und geschlossen. Status: Erledigt.
- Der gemeinsame Passkey-Ablauf (#498) übernimmt den Hinweis. Status: Erledigt.
- Nicht geprüft: echter Screenreader (#399). Status: Offen.

## Nachtrag 01.01.2027 – Abschluss von Version 0.19.0

- Auftrag vom 01.01.2027: Issues im Test abhaken und schliessen, danach die finale Version (PR #493). Status: Erledigt.
- #463–#467, #474–#478 und #480–#483 auf diese Anweisung abgehakt und geschlossen, Meilenstein 0.19.0. Status: Erledigt.
- #368, #398 und #399 brauchen echte Geräte bzw. Excel, per Kachel nach 0.20.0 verschoben. Status: Offen.
- #488: Icon EduKSX-Finance, Motiv H «Tabelle mit Münze» von Markus gewählt, in allen Varianten und Stilen. Status: Erledigt.
- #489: Der Core-Testhost liefert heute nur den E-Mail-Versand, zuerst braucht es Daten-Adressen in EduKSX-Core
  (EduKSX-Core#644, `triage`). Per Kachel nach 0.20.0 verschoben, freigegeben. Datenschutzprüfung vor dem Bau. Status: Offen.
- #492, Kachel «Jetzt umsetzen, dann Release»: Einstellungen von Hand als geprüft eingetragen, Projekt-Board als bewusste Abweichung.
  Status: Erledigt.
- Nach dem Release je Modul ein Issue zur Übernahme anlegen. Status: Offen.
- PR #472 (Blueprint 0.17.0), #473 (Stand der Module) und #486 sind gemergt. «Einstellungen anwenden» lief am 01.01.2027 ohne
  Änderung. Status: Erledigt.

## Nachtrag 31.12.2026 – Version 0.19.0 «Bausteine für die Module und Stil Glas»

- Auftrag vom 31.12.2026: Meilensteine einheitlich benannt, alle offenen Issues in 0.19.0 und freigegeben, alles in einem Pull Request. Status: Erledigt.
- #463 Glas, #464, #466 und #467 Korrekturen, #465 Sitemap, #474–#478 und #480–#483 Bausteine (KONZEPT-BAUSTEINE §2.53, §2.72, §2.92–2.99). Status: Erledigt.
- #479 (Systemzustand) und #484 (Core auf der Testseite) kamen in einem eigenen Pull Request (#485, Kachel 31.12.2026). Status: Erledigt.
- Datenschutz zu #476, #480, #481 und #482 unabhängig geprüft, nichts Blockierendes, drei Hinweise umgesetzt. Status: Erledigt.
- Selbst gewählt, mit dem Abhaken von #463, #465, #481 und #483 am 01.01.2027 übernommen. Status: Erledigt.
  - Glas nutzt die Symbole Campus 2D, Karten mit 65 % und Leisten mit 82 % Deckkraft.
  - Einstiegslinks in der Sitemap sind von selbst an.
  - Das Datenbankschema zeichnet der Baustein ohne Mermaid, ohne Vollbild und Download.
  - Termine ohne `onEventSelect` sind Text. Auf dem Handy stehen die Umschalter im Fenster «Darstellung».
- Übernahme in die Module nach dem Release: `colorSchemeInitScript()` (Kopie oder CSP-Hash) ist «Übernahme nötig», `installBackGuard()` vor
  dem Router aufrufen, eigene Lösungen durch §2.92–2.99 ersetzen. Status: Offen.
- #368: Excel-Dateien im Format von Windows (Windows-1252, UTF-8 mit BOM, Unicode-Text) in Chromium richtig gelesen. Echtes Excel mit Kopieren und
  Einfügen, Einbau in Ident. Status: Offen.
- #399: axe-core und Namen für die Sprachsteuerung in Chromium geprüft. Echter Screenreader, echtes Handy, Authenticator-App und
  Passwort-Tresor. Status: Offen.
- #398: Safari auf Mac und iPhone, dazu Firefox für die neuen Bausteine. Status: Offen.
- DS-Entscheid zu Glas, Rückfrage bei «Zurück» und erneuter Bestätigung: EduKSX-Architektur#503 (`triage`). Status: Offen.
- Code-Review vor dem Merge (Kachel 31.12.2026): sechs Fehler behoben. Suche in «Zugriff je Seite» und «Umgebungsvariablen», Glas in Safari und
  Firefox, Balken im Monat mit `monthEvents="all"`, Rückfrage bei Links und Suche (`leavePage`), Anmeldung über Ident mit `RouterLinks`,
  Menüs der Kopfzeile im Stil Glas. Status: Erledigt.
- PR #486. Referenzbilder: acht neue Seiten, dazu Kalender, Sitemap, Stil, Erscheinungsbild und Sprache neu (Termine beginnen oben im Kasten). Status: Erledigt.

## Nachtrag 31.12.2026 – Test-UI für den Core (#484, #479)

- Auftrag vom 31.12.2026 (Kachel «Freigeben, mit zwei Seiten beginnen»): zuerst «Systemzustand» und «Rechte und Rollen». Status: Erledigt.
- Neuer Baustein `SystemStatus` (KONZEPT-BAUSTEINE §2.91), experimentell. Status: Erledigt.
- Datenschutzprüfung vor dem Bau: unbedenklich mit Auflagen für die Testseite. Auflagen für die Oberfläche sind umgesetzt. Status: Erledigt.
- `SystemStatus` in Modulen erst ab EduKSX-Core 0.16.0 einsetzen: `SystemOverview::page()` liefert die Daten ohne Werte der Umgebung (EduKSX-Core#603). Status: Erledigt.
- Seiten Anmeldung, Konten, Einstellungen sowie Historie und Sicherheitsprotokoll (#484, Nr. 3 bis 6) per Kachel «Alle vier bauen» freigegeben, in einem gemeinsamen Pull Request. Status: Erledigt.
- Datenschutzprüfung dieser vier Seiten vor und nach dem Bau: unbedenklich, Auflagen umgesetzt. Status: Erledigt.
- Link von der Übersicht des Core auf diese Seiten (#484, Nr. 8), umgesetzt in EduKSX-Core (PR 629). Status: Erledigt.
- #484 und #479 per Kachel vom 31.12.2026 abgehakt und geschlossen. Status: Erledigt.
- Core-Seiten auch mit dem Core-Testhost bedienen (#489, 0.20.0). Status: Offen.
- Nicht geprüft: Screenreader, echtes Handy, Safari, Firefox. Status: Offen.

## Nachtrag 28.12.2026 – Eingabefenster und geteilte Ansicht (#468, #469)

- Auftrag vom 28.12.2026 (Kachel «Umsetzen, UI führt»): Regel und Bausteine entstehen hier für alle Module. Status: Erledigt.
- #468: `EditSheet` öffnet ab 1280 px beim auslösenden Knopf oder in der Mitte, ohne Anpassung im Modul. Status: Erledigt.
- #469: neuer Baustein `SplitEditView`, experimentell. Status: Erledigt.
- PR #471. Referenzbilder der Seiten «Seitenpanel» und «Geteilte Ansicht» neu, je mit einem zusätzlichen Beispiel. Status: Erledigt.
- DS-Entscheid für KONZEPT-DESIGN: EduKSX-Architektur#488 (`triage`). Status: Offen.
- Bestätigt am 01.01.2027: 1280 px und Ableitung aus der Grösse (#468), eine Breite für das ganze Modul und
  1000 px Platz (#469). Status: Erledigt.
- Registry ersetzt ihre eigene Lösung nach dem nächsten Release durch diese Bausteine, eigener Auftrag dort. Status: Offen.
- Nicht geprüft: Screenreader, echtes Handy, Safari, Firefox, Windows-Scrollbalken. Status: Offen.
- #468 und #469 am 01.01.2027 auf Anweisung im Chat abgehakt und geschlossen, Meilenstein 0.19.0. Status: Erledigt.

## Nachtrag 28.12.2026 – Version 0.18.0 «Kalender, Bearbeiten und Stil Clay»

- Auftrag vom 28.12.2026: alle 26 Issues im Test abgehakt und geschlossen, alle im Meilenstein 0.18.0 (vorher «Prüfung mit echten
  Geräten»). Status: Erledigt.
- Release 0.18.0 mit den Dependabot-Updates #460 und #461 (Kachel «Ja, mit Dependabot-Updates»), PR #462. Status: Erledigt.
- Paket auf npm freigegeben, `latest` ist 0.18.0. Status: Erledigt.
- Nächste Version «0.19.0 – Prüfung mit echten Geräten»: #368, #398, #399 (`triage`). Screenreader und echtes Handy für die neuen
  Bausteine aus Registry stehen neu in #399. Status: Offen.
- Idee Switch edu-ID (#384) verworfen, als «Nicht geplant» geschlossen. Status: Erledigt.
- Übernahme in Registry und Glossary (Glossary#942): `colorSchemeInitScript()`, `campus-3d` und `FormActions` sind «Übernahme
  nötig». Status: Offen.

## Nachtrag 27.12.2026 – Registry-Wünsche, Runde 2 (#448–#458)

- Auftrag vom 27.12.2026 (Kachel «Alle elf wie vorgeschlagen»), alles in einem PR. PR #459 gemergt. Status: Erledigt.
- Entschieden mit derselben Kachel: Reiter merkt sich der Hook (#449), das Modul ordnet die Kategorien (#452), fachliche Stände erhalten eine der sechs
  Bedeutungen (#453), links/rechts Wahl und auf/ab Zeile (#455), #457 nach der Beschreibung im Issue. Status: Erledigt.
- Neu, experimentell: `StatusBadge`, `CountProgress`, `ChoiceButtons`, `MetricGroup`, `WorklistBar`, `HelpSheet`, `calendarDragProps`. Status: Erledigt.
- Sichtbar ohne Anpassung im Modul: Balken im Monat, erweitertes Stundenraster, Knopf bei null Treffern. Status: Erledigt.
- #457 mit dem Stand in Registry vergleichen, dieses Repository sieht den Code dort nicht. Status: Offen.
- Nicht geprüft: Screenreader, echtes Handy, Safari, Firefox (#399). Status: Offen.

## Nachtrag 27.12.2026 – Fehler und Wünsche aus Registry (#429, #436–#446)

- Auftrag vom 27.12.2026 (Kachel «Fehler und alle Registry-Wünsche»), PR #447 gemergt (b3c4bf6). Status: Erledigt.
- Entschieden (Kacheln vom 27.12.2026): «Speichern» ist inaktiv, sobald ein Modul `dirty={false}` meldet (#440); zugeklappt steht die
  Summe am Hauptmenü (#446); der Seitenkopf mit Bild zeigt in Klassisch kein Bild (#444); eigene Knopfreihe `ButtonRow` (#445). Status: Erledigt.
- Selbst gewählt, weil technisch: `TextButton` als eigener Baustein statt Änderung an `variant="link"` (#443); `cn` lässt die Anzeigeart
  weg, wenn später `hidden` steht (#439). Regel 4 der Guideline gilt für alle vier Stile. Status: Erledigt.
- Referenzbilder erneuert: 28 Bilder auf sieben Seiten (Button, Karten, Menü, Reiter, Seitenpanel, Muster Einstellungen und Formular).
  In den zwei Mustern zeigt sich nur das gesperrte «Speichern» mit Grund. Status: Erledigt.
- Code-Review vor dem Merge: sechs Fehler behoben (Seitenpanel nach Schliessen durch den Browser und bei Eingabemethoden, Zahl der
  Untergruppe, `ButtonRow` mit `hidden` und `minWidth`, `useTabParam` bei Links des Routers). Status: Erledigt.
- Neue Bausteine im experimentellen Einstieg: `SaveButton`, `EditSheet`, `TextButton`, `ButtonRow`, `PictureHeader`, `useTabParam`.
- Übernahme in Registry und Glossary mit dem nächsten Release; `FormActions` ist «Übernahme nötig». Status: Offen.
- Nicht geprüft: Screenreader, echtes Handy, Safari, Firefox (#399). Status: Offen.

## Nachtrag 27.12.2026 – Gerätevorschau: zwei Fehler (#432, #433)

- Meldung aus EduKSX-Registry, Auftrag vom 27.12.2026 (Kachel «Beide jetzt für 0.18.0 beheben»). Tab führt nicht mehr durch die
  verdeckte Seitenleiste (#432). Status: Erledigt.
- Unter 640 px blendet sich die Vorschau mit dem Umschalter aus und kommt beim Verbreitern zurück (#433). Status: Erledigt.
- PR #434 gemergt, #432 und #433 am 27.12.2026 abgehakt und geschlossen. Die Module erhalten die Korrektur mit dem nächsten
  Release, ohne Anpassung. Status: Erledigt.

## Nachtrag 27.12.2026 – Stil Clay (#430)

- Auftrag vom 27.12.2026: Clay in der Variante «ruhiger» als vierter Stil, dazu Modul-Symbole aus «Bühne flach» mit Knet-Effekt.
  Status: Erledigt.
- Gegenüber den Ansichtsbildern: Seite hell etwas heller (Kontrastprüfung), dunkel dunklere Seite mit den Kartenfarben des
  Farbschemas, weil ein Stil keine Farb-Tokens setzt. Status: Erledigt.
- Glas ist nicht verworfen, umgesetzt in 0.19.0 (#463). Status: Erledigt.
- Übernahme in die Module mit dem nächsten Release, zusammen mit #427 (Text von `colorSchemeInitScript()`). Status: Offen.

## Nachtrag 27.12.2026 – Modul-Symbole: ein Satz je Stil (#427)

- Auftrag vom 27.12.2026: Unter «Erscheinungsbild» vier Kacheln (Wie Stil, Klar, Campus 2D, Bühne). Neue Symbole für den
  Stil Bühne, alle 30 Motive. Status: Erledigt.
- Campus 3D und Bühne Podest sind nicht mehr wählbar, nur fest für Internet- und Produktseiten. Status: Erledigt.
- Übernahme in die Module mit dem nächsten Release (Text von `colorSchemeInitScript()` hat sich geändert). Status: Offen.

## Nachtrag 26.12.2026 – Version 0.17.0 «Tabelle, Anmeldung und Sprachen»

- Auftrag vom 26.12.2026: Release 0.17.0, restliche Issues in die nächste Version. Die Nummer bleibt (neue Funktionen, vor 1.0
  auch mit «Übernahme nötig» eine Minor-Version), der Meilenstein hiess vorher «Einladungen per Liste». Status: Erledigt.
- #368, #398 und #399 (`triage`) sind seit dem 28.12.2026 im Meilenstein «0.19.0 – Prüfung mit echten Geräten». Status: Offen.
- Am 26.12.2026 veröffentlicht (PR #423, dazu die Freigaben vom DEV-Server, PR #411). Status: Erledigt.
- Paket auf npm freigegeben, `latest` ist 0.17.0. Status: Erledigt.
- Als Nächstes Übernahme in die Module, siehe «Übernahme nach dem Release 0.17.0» in den Abschnitten unten. Status: Offen.

## Nachtrag 26.12.2026 – Überarbeitung nur bei «Übernahme nötig» (#420)

- Auftrag vom 26.12.2026 (Kachel «Nur bei Übernahme nötig»): Ein Punkt entsteht nur noch bei einem veröffentlichten
  CHANGELOG-Eintrag mit «Übernahme nötig», je Modul und Änderung (KONZEPT-BAUSTEINE §6.4). Status: Erledigt.
- Beim ersten Start entfernt der DEV-Server die 461 alten Punkte aus seiner Datenbank. Status: Erledigt.
- Nach dem Merge den Workflow «Verwendet in» einmal starten: Er trägt die Paketversion von Registry in
  `site/src/modul-stand.json` ein und aktualisiert Glossary. Gelaufen, PR #422 gemergt. Status: Erledigt.

## Nachtrag 26.12.2026 – Registry-Cockpit des externen Designers (#413–#416)

- Auftrag vom 26.12.2026 (Kachel «Alle 14 wie empfohlen»): 14 Vorschläge aus der Beurteilung der Studie Registry-Cockpit umsetzen,
  Fehler zuerst. Bestehende Aufrufe gelten unverändert; das Original im Designlabor bleibt, wie es ist.
  PR #417 gemergt, Issues am 26.12.2026 abgehakt und geschlossen. Status: Erledigt.
  Referenzbilder neu; mitbetroffen sind die Seitenmuster mit Listen (Trennlinien) und die Kopfzeile bei «Kontrast erhöht».
- #413 Fehler: Trennlinien und runder Avatar im Eintrag, Modul-Symbol in der Kennzahl, Diagrammfarben an einem Bereich. Status: Erledigt.
- #414 Status im Eintrag, grosses Symbol und grösserer Wert in der Kennzahl, Avatar farbig. Status: Erledigt.
- #415 Diagramme: Säulen, Obergrenze, Gruppen, Anteil in der Mitte, Links. Status: Erledigt.
- #416 Menü oben mit Symbolen, Fläche und «Mehr»; Regel höchstens sechs Hauptpunkte (KONZEPT-BAUSTEINE §2.17b). Status: Erledigt.
- DS31 in EduKSX-Architektur um diese Regel ergänzen (EduKSX-Architektur#462, `triage`). Status: Offen.
- Nicht geprüft: Screenreader, echtes Handy, Safari, Firefox (#398, #399). Status: Offen.

## Nachtrag 26.12.2026 – Lokaler Docker ohne Datenbank (#406)

- Auftrag vom 26.12.2026: Der lokale Docker zeigt Freigaben, Wünsche und Bemerkungen bei jeder Aktualisierung aus
  `site/src/stand.json`, nur zum Ansehen (`GUI_PROTOTYP_NUR_LESEN=ja`, KONZEPT-BAUSTEINE §6.6). Der DEV-Server behält seine
  Datenbank und ist der einzige Ort zum Freigeben. PR #407 gemergt, auf dem Entwicklungsrechner mit `aktualisieren.ps1`
  geprüft, #406 am 26.12.2026 abgehakt und geschlossen. Status: Erledigt.
- `start.ps1` und `start.sh` (ohne Docker) gleich, zum Entwickeln mit `-MitDatenbank` bzw. `--mit-datenbank`. Bestehende
  lokale Datenbanken bleiben liegen. `start.ps1` unter Windows nur auf Syntax geprüft. Status: Erledigt.

## Nachtrag 26.12.2026 – Restliche Punkte (#359, #385, #398, #400)

- Auftrag vom 26.12.2026: alles Offene in EduKSX-UI erledigen, Punkte anderer Repositorys nur als Issue festhalten (PR #402).
  #359, #385 und #400 am 26.12.2026 abgehakt und geschlossen, ebenso der Vergleich im Designlabor (#403, #409). Status: Erledigt.
- Bausteine auf Englisch und Züritüütsch (#400, KONZEPT-BAUSTEINE §2.89), auf der Testseite umschaltbar. Neuer Text im Baustein:
  mit `tr('…')` und im selben Commit in beide Kataloge unter `src/languages/`. Status: Erledigt.
- Tabelle von aussen steuern (#359, §2.4a). Status: Erledigt. Kopierfeld meldet nur Erfolg. Status: Erledigt.
- Lizenzübersicht neu erzeugt (#385). Status: Erledigt.
- Firefox 162 geprüft (#398): alle Seiten ohne Fehler. Kopieren und Einfügen in der Tabelle ging dort nicht, ist behoben.
  Status: Erledigt.
- Nicht geprüft, braucht echte Geräte: Excel unter Windows, Safari, Screenreader, Handy, Authenticator-App (#368, #398, #399). Status: Offen.
- Docker-Skripte unter Windows (#370): `aktualisieren.ps1` lief am 26.12.2026 auf dem Entwicklungsrechner und baute und startete den
  Container über `docker-lokal.ps1 -LokaleModule`. Testseite öffnet sich von selbst, GUI-Tester prüft ein lokales Modul (Glossary).
  Am 26.12.2026 abgehakt und geschlossen. Status: Erledigt.
- Token auf dem DEV-Server eingetragen (#358), «Stand nach GitHub» getestet: PR #405 gemergt. Es gilt ein Jahr, bis
  26.12.2027; erneuern nach `gui-tester/README.md`. Status: Erledigt.

## Nachtrag 26.12.2026 – Externes UI-Review umgesetzt (#386–#388, #390–#396)

- Auftrag vom 26.12.2026: das Review-Papier vollständig umsetzen, Rückfragen gesammelt stellen.
  PR #397 gemergt (c32f858), Issues am 26.12.2026 abgehakt und geschlossen. Status: Erledigt.
- Fehler: doppelte Diagrammfarben in Blau und Violett, Überbelegung bei `MeterBar`, Springen im `ChatThread` (#386). Status: Erledigt.
- Campus: weichere Schatten für Menüs und Dialoge, kräftigerer Seitenverlauf, Kennzahlen mit Ton und Ziel (#387). Status: Erledigt.
- Neu: `FilterChips`, `SelectionBar`, `ExportMenu`, `RecordTabs`, `ProtectedValue`, `AlphabetBar`, `ErrorPage` und die
  Seitenmuster Cockpit und Öffentliche Startseite. Erweitert: `Combobox`, `MultiSelect`, `AssignBoard`. Status: Erledigt.
- Tabelle mit Daten vom Server (#389) kam mit PR #383. Status: Erledigt.
- Campus in einem echten Modul erproben: EduKSX-Glossary#915. Status: Offen.
- Rollen und Protokollfrist zu `ProtectedValue`: EduKSX-Architektur#461 (`triage`). Status: Offen.
- Nicht geprüft: Screenreader, echtes Handy (Fahren über die A–Z-Leiste), Einbau in einem Modul (#399, `triage`).
  Status: Offen.

## Nachtrag 26.12.2026 – Lücken aus dem Vergleich mit dem INTRANET (#379–#382)

- Auftrag vom 26.12.2026: Vor dem Ausbau der alten Prototypen-Übersicht im INTRANET Soll und Ist verglichen, alle 40
  Bausteine sind da, acht Lücken ergänzen (Kachel «Alles jetzt, auch die Tabelle»).
- #379 Benutzermenü mit Kopf und Profilbild, #380 Seitenmuster «Versionen», #381 Seitenkopf, Anhang, Datumsauswahl und
  Knopfgruppe: PR #383 gemergt (079d879), Referenzbilder der betroffenen Seiten neu. Status: Erledigt.
- #382 Tabelle bearbeiten wie in Excel und #389 Laden, Fehler, Seite für Seite (Review-Punkt A17), ebenfalls PR #383.
  Status: Erledigt.
- Nicht geprüft: Screenreader, Einfügen aus einem echten Excel unter Windows, Safari (#398,
  `triage`). Status: Offen. Firefox am 26.12.2026 geprüft. Status: Erledigt.
- Wünsche auf dem Server des INTRANET am 26.12.2026 durchgesehen: keine offen. Status: Erledigt.
- Ausbau im INTRANET als Issue 251 im dortigen Repository. Status: Erledigt.

## Nachtrag 26.12.2026 – Übersicht als Inhaltsverzeichnis (#372)

- Auftrag vom 26.12.2026 (Kachel «Ganzer Vorschlag», anhand von Bildern): nummeriertes Inhaltsverzeichnis, deutsche Namen
  mit Code-Name daneben, «Freigaben & Status» als eigene Seite, Untergruppe «Personen & Rechte» in den Fachbausteinen.
  PR #373 gemergt. Status: Erledigt.
- #375 (Auftrag vom 26.12.2026): «Freigaben & Status» gruppiert, nummeriert und sortierbar mit `DataTable`.
  PR #376 gemergt (04eb3d1). Status: Erledigt.
- #378 (Kachel vom 26.12.2026): Icon je Seite im Menü und im Inhaltsverzeichnis (`site/src/seiten-icons.ts`),
  ebenfalls PR #376. Status: Erledigt.
- Nicht geprüft: Screenreader (#398, `triage`). Status: Offen.

## Nachtrag 26.12.2026 – Anmeldung, Einmalcode und zweiter Faktor (#374)

- Auftrag vom 26.12.2026: eine Anmeldung für alle Module. `LoginForm` erweitert, neu `OneTimeCodeForm`,
  `OneTimeCodeInput`, `TwoFactorSetup`, `RecoveryCodes`, `QrCode` (experimenteller Einstieg). PR #377, 12 Referenzbilder
  neu (Anmeldung, Einmalcode, zweiter Faktor). Status: Erledigt.
- Logos (Kachel vom 26.12.2026): Microsoft und Google sind dabei. Status: Erledigt. Edulog erst mit Teilnahmevertrag und
  Logodatei der Geschäftsstelle. Status: Offen.
- Übernahme in die Module nach dem Release 0.17.0, je Modul ein Issue. Status: Offen.
- `CopyField` meldet «Kopiert» nur noch, wenn das Kopieren gelungen ist. Status: Erledigt.
- Nicht geprüft: Screenreader, echte Authenticator-App, echter Passwort-Tresor, Einbau in einem Modul (#399, `triage`).
  Status: Offen.

## Nachtrag 26.12.2026 – Einheitlicher Einstieg für lokales Docker (#367)

- `docker/lokal.sh` und `docker/compose.lokal.yaml` nach dem Vertrag des Blueprints (§6 «Lokal in Docker»), damit neue Stände
  auf dem Entwicklungsrechner von selbst laufen. Das Volume `eduksx-ui-daten` bleibt (`external`), der Container von vor
  Compose wird beim ersten Lauf abgelöst; Port und «lokale Module» übernimmt das Skript von ihm. PR #369
  gemergt, erster Build auf dem Entwicklungsrechner gelungen, Daten noch da, #367 geschlossen. Status: Erledigt.
- `docker-lokal.ps1` und `aktualisieren.ps1` unter Windows geprüft (#370), siehe «Restliche Punkte». Status: Erledigt.

## Nachtrag 25.12.2026 – Seitenleiste «Schlicht» (#362, PR #364)

- Auftrag vom 25.12.2026 (Kachel, anhand von Bildern): `SideNav` mit `variant="schlicht"` ersetzt die Menüliste der
  Testseite. Fläche und Balken bleiben wählbar, die Vorgabe der Module bleibt Balken. Status: Erledigt.
- Vertikalmenü als eigenes Menü nicht gewählt, sein Ansatz gilt aber eingeklappt in allen Varianten: ein Eintrag je
  Hauptmenü, Vorgabe mit Kurzwort, nur Symbole mit `collapsedText={false}` (Kachel vom 25.12.2026). Status: Erledigt.
- Übernahme nach dem Release 0.17.0: Module mit Seitenleiste setzen je Hauptmenü ein eigenes `icon` und ein Kurzwort
  `short`. Referenzbilder der Seite «Menü» neu (4 Bilder), alle anderen Seiten unverändert. Status: Offen.
- #362 am 26.12.2026 abgenommen und geschlossen. Status: Erledigt.
- Architektur DS31 nennt noch zwei Varianten, nachführen (EduKSX-Architektur#453). Status: Offen.
- Nicht geprüft: Screenreader. Status: Offen.

## Nachtrag 25.12.2026 – Version 0.17.0

- Auftrag vom 25.12.2026 («mit 0.17.0 weiter machen»): #293 und #349 umgesetzt, PR #357
  am 25.12.2026 gemergt, auf ui-dev. Status: Erledigt.
- #293: eine Gruppe für die ganze Liste (Kachel 25.12.2026). Die Grenzen aus SL3 liefert Ident, der Baustein kennt keine
  eigenen Zahlen (Kachel 25.12.2026: «Ident liefert die Grenzen»). Status: Erledigt.
- #293 nicht geprüft: Screenreader, Einbau in EduKSX-Ident, echte Excel-Dateien von Windows. Status: Offen.
- #349: 25 Seiten mehr im Bildvergleich, dazu «Mit Liste vergleichen»; die neuen Referenzbilder stammen aus
  der CI. Beispiele mit dem heutigen Datum brauchen keine Änderung, der Lauf stellt die Uhr fest. Status: Erledigt.
- #356 (Kachel 25.12.2026): Namen in Funktionendiagramm, Stundenplan und Zeitstrahl enthalten den sichtbaren Text;
  `gui-tester/bildvergleich/axe-bekannt.json` ist leer. Status: Erledigt.
- #358: GitHub-Token auf dem DEV-Server, damit Freigaben auf ui-dev als Pull Request ankommen. Am 26.12.2026
  eingetragen. Status: Erledigt.

## Nachtrag 25.12.2026 – Gerätevorschau in der Kopfzeile und in den Modulen (#365)

- Auftrag vom 25.12.2026: Vorschau direkt neben den Modulnamen, für Entwickler auch in den Modulen, «Mobil» entfällt.
  `DevicePreview`, `AppHeader` mit `brandActions`, `ViewWidthToggle` mit drei Stufen. Status: Erledigt.
- PR #366, 16 Referenzbilder neu (Ansicht, Arbeitsfläche, Suche, Gerätevorschau). PR #364 (Seitenleiste) ist
  eingearbeitet. Status: Erledigt.
- Übernahme nach dem Release 0.17.0 (alle `triage`): EduKSX-Glossary#922, EduKSX-Registry#550; DS15 nachführen:
  EduKSX-Architektur#458. Status: Offen.
- Nicht geprüft: Einbau in einem Modul, Screenreader. Status: Offen.

## Nachtrag 25.12.2026 – Modul-Icon links oben (#361)

- Auftrag vom 25.12.2026: Jedes Modul zeigt links oben sein Icon in der gewählten Fassung. `AppHeader` und
  `SideNavHeader` (`module`) angepasst. PR #363, 24 Referenzbilder neu (6 Seiten), #361 am
  26.12.2026 abgenommen und geschlossen. Status: Erledigt.
- Übernahme nach dem Release 0.17.0: Glossary entfernt sein eigenes `icon` (EduKSX-Glossary#919), Registry erhält das Icon
  mit dem Update von selbst, im Browser prüfen. Status: Offen.
- Nicht geprüft: Screenreader, Einbau in einem Modul. Status: Offen.

## Nachtrag 25.12.2026 – Wartungsseite (#324)

- `dist/wartungsseite.html` wird aus den Tokens erzeugt (KONZEPT-BAUSTEINE §2.78). Status: Erledigt.
- Übernahme nach dem nächsten Release: Glossary (503-Seite, EduKSX-Glossary#908) und die gemeinsame Seite im
  Betriebs-Repo (heute eigene Datei). Status: Offen.
- Testseite: keine `iframe` mit `srcDoc` in Beispielen, der Bildvergleich bleibt in der CI beim Wechsel zur nächsten Seite
  hängen (lokal nicht nachstellbar). Die Vorschau liegt darum in einem Shadow DOM. Status: Erledigt.
- Nicht geprüft: Screenreader. Status: Offen.

## Nachtrag 25.12.2026 – Wünsche aus dem Glossary (#304 bis #306, #311 bis #314)

- Auftrag vom 25.12.2026, herausgekommen beim Umstieg des Glossary (EduKSX-Glossary#866, PR 904 und 905). Umgesetzt:
  Tabelle auf dem Handy als Karten, Werkzeugleiste in einer Zeile, Liste und Karten, Kopfzeile mit Symbol, Bereich und
  Handy-Menü wie im Glossary, CI-Farben und Status in Farbe. Status: Erledigt.
- Gewählt: Bearbeitbare Tabellen bleiben auf dem Handy Tabelle; zugeklappte Gruppen werden nicht gemerkt (mögliche
  Personendaten); Status bleibt bei `Badge` (`colored`), `ValueBadge` ist für Auswahlwerte. Status: Erledigt.
- Nicht geprüft: Screenreader, Einbau im Glossary. Das Glossary stellt nach dem Release 0.16.0 um (dort #866). Status: Offen.
- Für die Abnahme (#295): Kopfzeile (Gruppe 1), Tabelle und Kennzeichen (Gruppe 6) erst nach dem Merge prüfen. Status: Erledigt.

## Nachtrag 25.12.2026 – Wählbare Stile (#287) und Designlabor (#260)

- #287 mit Kachel vom 25.12.2026 ganz freigegeben, umgesetzt mit PR #296 («Alles auf einmal»): Stile Klassisch, Campus, Bühne; Modul-Symbole
  Klar, Campus 2D, Campus 3D; Startbild `PublicHero`. Werte in `tokens/stile.json`. Status: Erledigt.
- Nicht geprüft: Screenreader, Einbau in einem Modul (Schrift, CSP `img-src data:`, eigene Seitenfläche). Status: Offen.
- Architektur DS20: Technik, Modul-Symbole und Vorgabe dort noch als «OFFEN» geführt, nachführen (Issue EduKSX-Architektur#450). Status: Offen.
- Clay: umgesetzt, siehe Nachtrag 27.12.2026. Status: Erledigt. Glas: umgesetzt, siehe Nachtrag 31.12.2026. Status: Erledigt.
- #260 (PR #261, Registry im Designlabor): Testliste im Browser durchgegangen, 20 Kombinationen hell und dunkel, Handy
  und Desktop, ohne Befund. Gemergt am 25.12.2026. Status: Erledigt.

## Nachtrag 25.12.2026 – Version 0.16.0, Ident Etappen 3 und 4

- Version 0.15.0 veröffentlicht am 25.12.2026 (PR #291), auf npm öffentlich. Status: Erledigt.
- #255 Etappe 3 (Entscheid 25.12.2026): `RoleMapping` mit zwei Darstellungen, ausführlich und kompakt mit zugeklappten
  Einzelheiten; das Modul wählt (`variant`). Weitreichende Zuordnungen in `AccessRequests`.
  PR #292. Nicht geprüft: Screenreader, Einbau in EduKSX-Ident. Status: Erledigt.
- #255 Etappe 4 (Kachel 25.12.2026): `Invitations` für einzelne Personen (PR #294). Nicht geprüft: Screenreader, Einbau in
  EduKSX-Ident. Status: Erledigt. Damit sind alle Bausteine aus #255 gebaut; das Einladen einer Liste ist #293 (triage). Status: Offen.
- #289 (Kachel 25.12.2026): Der Bildvergleich meldet Farbänderungen auf Flächen schon ab mehr als 3 je Kanal (TESTSEITE
  §5d), 47 Referenzbilder neu (PR #297): 39 wegen des CI-Orange, 8 wegen der weissen Auswahlfelder aus
  #276, die er damals ebenfalls übersah. Status: Erledigt.
- Liste einladen (#293): in die nächste Version verschoben, braucht eine Freigabe. Status: Offen.
- #255, #260, #287 und #289 auf Anweisung vom 25.12.2026 abgehakt und geschlossen. Status: Erledigt.
- #295 (Kachel 25.12.2026): Alle 9 Gruppen werden vor dem Release 0.16.0 abgenommen. Status: Erledigt.
  - Gruppe 1 vorgeprüft (8 Seiten, 3 Stile, hell, dunkel, Kontrast, Handy; ohne Screenreader): abnehmen Farbschema,
    Erscheinungsbild, Ansicht, Stil; Modulwechsel, Kopfzeile, Neue Version und Fusszeile nach #299 bis #301. Status: Erledigt.
  - #299 bis #303 (Kachel 25.12.2026) umgesetzt, PR #298, 27 Referenzbilder neu (Pfeil im Modulwechsel, Banner und
    Fusszeile auf dem Handy, Beispiel «Ausrichtung»), gemergt am 25.12.2026. Status: Erledigt.
  - Gruppe 2 vorgeprüft (9 Seiten, gleiche Ansichten): abnehmen Sitemap, Seitenpanel, Reiter, Schrittanzeige, Geteilte
    Ansicht; Menü, Kontextmenü, Umschalter und Seitenweise Anzeige nach #307 bis #310 (Kachel 25.12.2026), umgesetzt; 17 neue
    Referenzbilder.
  - PR #315 (Gruppe 2) am 25.12.2026 gemergt. Status: Erledigt.
  - Gruppe 3 vorgeprüft (16 Seiten, gleiche Ansichten), per Kachel vom 25.12.2026 abgenommen: Guideline, Themes, Breakpoints und
    Ansichten, Ebenen, Zustände und Druck stehen neu auf «Beschlossen» (`site/src/registry.ts`, ohne Reiter «Status &
    Verlauf»). BrandWordmark und EduksxIcon haben den Reiter, dort setzt Projektverantwortliche:r «Freigegeben» auf der
    DEV-Seite. Das Designlabor bleibt «In Entwicklung». #316 und #317 umgesetzt, PR #319 am 25.12.2026 gemergt. Status: Erledigt.
  - Gruppe 4 vorgeprüft (15 Seiten, gleiche Ansichten, dazu offene Listen): abnehmen Button, Knopfgruppe, Löschen,
    Formularfelder, Eingabegruppe, Optionsfelder, Schalter, Drag & Drop; Dropdown, Auswahl mit Suche, Mehrfachauswahl,
    Datumsauswahl, Fragebogen, Schieberegler und Datei hochladen nach #320 bis #323 (Kachel 25.12.2026), umgesetzt, PR #325 am
    25.12.2026 gemergt; 12 neue Referenzbilder. Status: Erledigt.
  - Gruppe 5 vorgeprüft (8 Seiten, dazu offene Fenster): abnehmen Tooltip, Hinweisbox, Banner, Toast, Dialog und Rückfrage,
    Ladezustände; Popover und Vorschaukarte nach #326 (Kachel 25.12.2026), umgesetzt, PR #328 am
    25.12.2026 gemergt. Status: Erledigt.
  - Gruppe 6 vorgeprüft (17 Seiten, mit den Änderungen aus PR #318): abnehmen alle ausser Badges, Fortschritt,
    bearbeitbare Tabelle und Diagramme, diese nach #329 bis #332; Testseite #333 (Kachel 25.12.2026), umgesetzt,
    PR #334 am 25.12.2026 gemergt; 19 neue Referenzbilder. Status: Erledigt.
  - Gruppe 7 vorgeprüft (10 Seiten, dazu offene Fenster und die Kopfzeile nach PR #318): abnehmen alle ausser Startseite
    (#335) und Einladungen (#337); Testseite #336. Kachel 25.12.2026, umgesetzt, PR #338 am
    25.12.2026 gemergt; 8 neue Referenzbilder. Status: Erledigt.
  - Gruppe 8 vorgeprüft (16 Seiten, dazu offene Fenster): sechs Befunde, umgesetzt (Kachel 25.12.2026):
    orange Schrift (#339), Knopf im Kontrastmodus (#340), Ablage und Funktionendiagramm (#341), Aufgabeneingang
    (#342), Umbrüche auf dem Handy (#343), Testseite Abgleich (#344), PR #345. Ohne Referenzbilder: Der Bildvergleich
    deckt Fachbausteine und Seitenmuster nicht ab (#349, triage, 0.17.0).
    Am 25.12.2026 gemergt. Status: Erledigt.
  - Gruppe 9 vorgeprüft (9 Seitenmuster, dazu Fehler, spätere Schritte und Menüs): per Kachel vom
    25.12.2026 abgenommen: Alle Seitenmuster stehen auf «Beschlossen» (`site/src/registry.ts`). Menü auf dem Handy
    (#346), Liste mit Detail (#347) und Import auf dem Handy (#348) umgesetzt, PR #350 am
    25.12.2026 gemergt; 1 neues Referenzbild. Status: Erledigt.
  - Sammelfreigabe in «Freigaben & Status» (#351, Kachel 25.12.2026): mehrere Bausteine auf einmal freigeben. Status: Erledigt.
  - «Freigeben» der Bausteine und Fachbausteine setzt Projektverantwortliche:r damit auf der DEV-Seite. Am
    25.12.2026 als abgenommen gemeldet. Status: Erledigt.
  - Der Stand kam nicht als Pull Request auf GitHub (vermutlich kein `GUI_PROTOTYP_GITHUB_TOKEN` auf dem Server). Per Kachel vom
    25.12.2026 sind die 88 Freigaben in `site/src/stand.json` nachgetragen. Status: Erledigt.
  - GitHub-Token auf dem DEV-Server eintragen, damit Freigaben selbst einen Pull Request öffnen (#358). Status: Erledigt.
  - #299 bis #344 auf Anweisung vom 25.12.2026 abgehakt und geschlossen. Status: Erledigt.
- Version 0.16.0 «Stile und geprüfte Bausteine» (Titel per Kachel 25.12.2026): am 25.12.2026 veröffentlicht (PR #353).
  Status: Erledigt. Paket auf npm freigeben (Projektverantwortliche:r). Status: Erledigt.
- DEV-Abbild brach nach 0.16.0 ab, weil die Probe die längere Antwort mit `head` kürzte (#354, Kachel 25.12.2026,
  PR #355), geschlossen. Status: Erledigt.

## Nachtrag 25.12.2026 – Issues abgeschlossen, Ident Etappe 2

- Auf Anweisung vom 25.12.2026 abgehakt, 0.15.0 zugeordnet und geschlossen: #231, #236, #266, #267, #268, #271, #273 bis
  #278, #280, #281. Nicht durch Claude geprüft: lokales Modul im GUI-Tester (#271), Screenreader. Status: Erledigt.
- Version 0.14.0 ist seit 25.12.2026 auf npm öffentlich. Status: Erledigt.
- #255 Etappe 2 (Kachel 25.12.2026): `AccessRequests` und `AccessReview`, KONZEPT-BAUSTEINE §2.76. Status: Erledigt
  (PR #285). Danach offen: Rollenzuordnung und Einladungen, je mit eigener Freigabe. Status: Offen.
- 0.15.0 enthält nur noch #286 und #254 (Kachel 25.12.2026); der Rest von #255 und #260 sind in 0.16.0. Beide
  sind abgehakt und geschlossen, die Version ist veröffentlicht. Status: Erledigt.
- #289: Der Bildvergleich übersah kleinere Farbänderungen, die Referenzbilder zeigten noch das alte Orange. Behoben, siehe
  Nachtrag zu 0.16.0. Status: Erledigt.
- Entscheid 25.12.2026 (Kachel): Theme «EduKSX - Orange» hell mit CI-Orange #FF8A00 auf Flächen; #D97400 nur noch für
  dünne Markierungen (Striche, Schalter, Balken, Auswahl), neues Token `primary-mark` (#286). Status: Erledigt
  (PR #288). DS19 in EduKSX-Architektur nachgeführt (dort PR 447). Status: Erledigt.
- Entscheid 25.12.2026 (Kacheln, #287): Umschaltung «Stil» neben dem Theme, Start mit Klassisch, Campus und Bühne;
  später Clay und Glas. M6 ergänzt (Space Grotesk für Titel), DS20 ist in EduKSX-Architektur nachgeführt. Nichts gebaut,
  Umsetzung braucht eine Freigabe. Status: Offen.

## Nachtrag 24.12.2026 – Version 0.15.0, erster Teil

- Umgesetzt, nach dem Merge zum Testen: #231, #236, #266, #267, #268, #271, #273, #274, #275, #276, #277, #278.
  Status: Erledigt (PR #283, geschlossen 25.12.2026).
- Entscheide 24.12.2026 (Kacheln): Fusszeile im Glossary-Stil, kompakt, für alle Module (#277); GUI-Tester im
  Docker-Container prüft lokale Module nur mit `docker-lokal.ps1 -LokaleModule` (#271). Status: Erledigt.
- Nicht geprüft: `-LokaleModule` mit echtem Docker Desktop auf Windows; die Umleitung ist nur mit Chromium auf Linux
  nachgewiesen. Status: Offen, steht in der Testliste von #271.
- `aktualisieren.ps1` (Auftrag 24.12.2026): Ordner auf den Stand von `main` bringen, bauen, im Docker ausrollen. Status:
  Im Test.
- #255 Bausteine für EduKSX-Ident: Etappe 1 (`Memberships`) per Kachel freigegeben und gebaut. Status: Erledigt.
  Anträge mit zweiter Person, Überprüfung, Rollenzuordnung und Einladungen (§2.76). Status: Offen.
- Bildvergleich: Das Label `bildvergleich-aktualisieren` vor dem Push setzen. Danach gesetzt, bricht es den laufenden
  Vergleich ab, und der Lauf ohne Label meldet neue Seiten als Abweichung. Der Commit mit den Bildern startet keine
  Prüfungen, darum danach noch einen eigenen Commit pushen. Status: Erledigt.
- #254 alten SSH-Weg entfernt: Workflow «DEV-Abbild» baut nur noch (mit Herkunftsnachweis), Komodo holt das Abbild. Dev
  zeigt immer `main`, ein eigenes Tag `:dev` gibt es nicht. Status: Erledigt (PR #290). Schlüssel, Secrets und
  Variablen für den SSH-Weg entfernt die Betriebsplattform nach eigener Freigabe. Status: Offen.

## Nachtrag 24.12.2026 – Entwicklermodus (#280, #281)

- Kennung `data-edx` an allen Bausteinen, `DeveloperMode` in `@eduksx/ui/experimental`, Testseite
  `EDX-UI:entwicklermodus` (KONZEPT-BAUSTEINE §2.75 und §6.9, Architektur DS39). Status: Erledigt.
- Nach dem Release je Modul ein Issue: Recht `system.develop`, Freigabe nur DEV und TEST, Einbau in App-Rahmen und Suche.
  Status: Offen.

## Nachtrag 24.12.2026 – Issues im Test abgeschlossen

- Auf Anweisung der projektverantwortlichen Person Testlisten abgehakt, Meilenstein 0.14.0 gesetzt und geschlossen:
  #240, #243, #245, #247, #248, #250, #256, #258, #262, #264, #269. Status: Erledigt.
- Bereits geschlossene #222, #223, #224 aus der Sammlung «Stabile Schnittstelle und Verteilung» in den Meilenstein
  0.14.0 verschoben. Status: Erledigt.
- Version 0.14.0: veröffentlicht am 24.12.2026 (PR #279). Status: Erledigt.
- Meilenstein «0.15.0 – Fehler und Bausteine für die Module» angelegt; alle 15 offenen Issues (auch aus den Sammlungen)
  sind dort und zur Umsetzung freigegeben. Status: In Arbeit.

## Nachtrag 23.12.2026 – Lokal im Docker testen (#269)

- `docker-lokal.ps1`: Container `eduksx-ui` aus einer eigenen Kopie des Repos, gleiches Dockerfile wie DEV, Umgebung
  `local`. Anleitung in `gui-tester/README.md`. Status: Erledigt.
- PR #270 gemergt, #269 am 24.12.2026 abgehakt und geschlossen. Status: Erledigt.
- Andere lokale Module und den Core-Testhost aus dem Container prüfen: #271, siehe oben. Status: In Arbeit.

## Nachtrag 23.12.2026 – Rollen im Modul vergeben (#264)

- `RoleAssignments` und Ergänzung von `RightsOverview` nach EduKSX-Architektur KONZEPT-ROLLEN §8m. Status: Erledigt.
- Form der Daten (`RoleAssignmentsData`) ist ein Vorschlag an EduKSX-Core #509 (0.13.0); dort abgleichen. Status: Offen.
- Geltungsbereich bei der Vergabe (VM20, ZU PRÜFEN) fehlt bewusst. Status: Offen.
- Prüfung mit einem echten Screenreader bei der Übernahme im ersten Modul. Status: Offen.

## Nachtrag 23.12.2026 – Rechteübersicht der Person (#262)

- `RightsOverview` in `@eduksx/ui/experimental` nach EduKSX-Architektur KONZEPT-ROLLEN §8l (RU1–RU8). Status: Erledigt.
- Form der Daten steht in EduKSX-Core #506 als Entwurf; ändert sie sich dort, `RightsOverviewData` nachführen.
  Status: Offen.
- Übernahme in den Modulen mit eigenen Issues, nach dem Core-Baustein; danach Wechsel in den stabilen Einstieg.
  Status: Offen.

## Nachtrag 17.12.2026 (18:00) – Veröffentlichung auf npm (#223)

- npm-Organisation `eduksx` angelegt, `@eduksx/ui` 0.13.0 von Hand veröffentlicht (Datei vom GitHub-Release,
  Prüfsumme verglichen). Status: Erledigt.
- Entscheid 17.12.2026: Freigabe je Release. Beim Paket ist `npm-veroeffentlichen.yml` als vertrauenswürdiger
  Herausgeber eingetragen, erlaubt ist nur `npm stage publish`. Status: Erledigt. Die Verbindung gilt bei npm erst
  als bestätigt, wenn der Workflow einmal vorgelegt hat (Frist von npm: 19.12.2026). Status: Offen.
- Workflow `npm-veroeffentlichen.yml` (nach «release» und von Hand): nimmt die Datei vom GitHub-Release, prüft die
  Prüfsumme und legt sie zur Freigabe vor; er veröffentlicht nichts. Freigabe durch die projektverantwortliche Person
  auf npmjs.com, Paket `@eduksx/ui`, «Staged Packages». Liegt dieselbe Version schon vor, wird der Lauf rot.
  Status: Im Test.
- Variable `NPM_VEROEFFENTLICHEN` = `ja` setzen (projektverantwortliche Person). Status: Offen.
- README auf `npm install @eduksx/ui` umgestellt. Status: Erledigt. Module umstellen und Renovate-Regeln ergänzen.
  Status: Offen.

## Nachtrag 17.12.2026 (13:30) – Backend-Wissen und axe im Browser (#224)

- `@eduksx/ui/core` enthält `createCoreMailClient`; im Haupteinstieg ist der Name veraltet (`@deprecated`) und entfällt
  frühestens im Release nach 0.14 (dann Eintrag in `api/ausnahmen.json`). Registry stellt den Import um. Status: Im Test.
- Der Testpunkt «Kein Import mit Backend-Wissen im Haupteinstieg» ist erst erfüllt, wenn der veraltete Name entfernt
  ist. Status: Offen.
- axe-core läuft im Lauf «bildvergleich» in Chromium mit. Bekannte Funde: `color-contrast` auf sieben Seiten (ansicht,
  app-footer, app-header, erscheinungsbild, farbschema, menue, suche) in den Varianten hell, Kontrast und Handy; im
  dunklen Schema keine.
  Erhoben lokal, die CI kann abweichen. Status: Offen (Funde beheben, Liste leeren).

## Nachtrag 17.12.2026 (13:00) – Öffentliche Schnittstelle (#222)

- Zwei Einstiege: `@eduksx/ui` (stabil, 655 Exporte in `api/stabil.json`) und `@eduksx/ui/experimental` (leer).
  `scripts/schnittstelle.mjs` prüft gegen das letzte Release und das Grössenbudget (`api/budget.json`). Status: Im Test.
- Offen: Welche bestehenden Bausteine in den experimentellen Einstieg wechseln, ist nicht entschieden; ein Wechsel ist
  für Module ein Bruch und braucht einen Eintrag in `api/ausnahmen.json`. Status: Offen.
- Nicht geprüft werden die Eigenschaften der Bausteine (Vergleich der Typdateien); TypeScript 7 bietet dafür keine
  Schnittstelle für Skripte mehr. Status: Offen.

## Nachtrag 17.12.2026 (10:00) – Blueprint 0.13.0

| Punkt | Status |
|---|---|
| Blueprint 0.11.1 → 0.13.0 (c65f8e9) über Workflow «Blueprint aktualisieren», PR #227 squash-gemergt (0437a02) | Erledigt |
| Entscheid Markus: PR-Vorlage mit Checkbox «Keine Abweichung vom Architekturkonzept» | Erledigt |
| Entscheid Markus: `docs/GITHUB-ABLAUF.md` neu aus der Vorlage 0.13.0 | Erledigt |
| Entscheid Markus: `[aktualisieren] workflows_als = "referenz"` – EduKSX-UI testet die Workflows als Aufruf auf den Blueprint-Commit (9 Workflows; `pruefungen.yml`, `blueprint-aktualisieren.yml` und eigene Workflows bleiben Kopien). Beim nächsten Release beobachten, ob `release.yml` (Paket-Artefakt) als Referenz sauber läuft | Im Test |
| Neu Skill `.claude/skills/github-ablauf/SKILL.md`; AGENTS.md enthält nur noch Leitplanken | Erledigt |
| Neue Einstellungen mit Vorgabe: `agenten.arbeitsweise`, `pages.einstellungen` (wirkt nicht, `[pages] aktiv = false`), `konformitaet.abweichungen = {}`, `[test_ausrollen]` und `[container]` aus | Erledigt |
| «Einstellungen anwenden» nach dem Merge grün; `von_hand.py`: keine neuen Pflichtpunkte (nur «nach Bedarf»); Konformität 40 bestanden, 0 nicht bestanden | Erledigt |
| Blueprint-Fehler: Update-Workflow kann gemeinsame Skills aus EduKSX-Registry nicht lesen (gh ohne Token im Unterprozess); harmlos, solange `skills_gemeinsam = []` | Offen (Blueprint) |

## Start nächster Chat (Übergabe 06.12.2026, 13:15 – Projekt «EduKSX-UI_Koordinator»)

Für den neuen Chat: Diese Datei zuerst lesen. Danach im Repo `MarkusKeller8200/EduKSX-UI` `CLAUDE.md` → `AGENTS.md` →
`docs/UEBERGABE.md` → `docs/PROJEKTSTAND.md` und die passende `docs/KONZEPT-*.md`. Antworten auf Deutsch.

### 1. Ziel und Repos

GUI-Richtlinie (Designsystem) für die Produktsuite EduKSX, Paket `@eduksx/ui`.

| Repo (GitHub MarkusKeller8200) | Rolle |
|---|---|
| **EduKSX-UI** | Hauptrepo: Tokens, Bausteine, Icons, Logo, Testseite (GitHub Pages), **GUI-Tester** |
| EduKSX-Architektur | `docs/KONZEPT-DESIGN.md` mit den DS-Entscheiden (DS1–DS18) |
| EduKSX-Glossary | Vorbild für viele Regeln (Ansicht, Wortmarke), Token-Glossar |
| EduKSX-Registry | zweites öffentliches Modul, eigenständig (ohne Plattform); eigener Team-Prozess mit Subagents |
| my-github-blueprint | GitHub-Blueprint (Einstellungen, Konformität, Workflows) für alle Repos |
| sek-intranet, EduKSX-Prototyp, markussxch | Quelle GUI-Regeln (fällt weg), Prototyp, Dachmarke (Lovable) |

### 2. Verbindliche Regeln (Arbeitsweise)

1. Alle EduKSX-Module folgen dem UI-Konzept. Abweichung: zuerst prüfen, ob die Regel ins UI-Konzept gehört; sonst im
   Modul mit Begründung. Marke/Farben: `docs/KONZEPT-MARKE.md`.
2. Inhalte aus sek-intranet nie nur verlinken, sondern ins UI-Konzept übernehmen.
3. **Icons:** `EduKSX-UI/icons` ist die einzige Quelle; kein Repo hält eigene Icons. Je Modul ein Bundle; Stil UI-Set
   (gefüllte Akzente). Neue Motive brauchen Freigabe von Markus (Entwürfe als Bild zur Wahl vorlegen).
4. Alle grafischen Entscheide visuell prüfbar (Testseite, GUI-Tester).
5. Issues erst schliessen, wenn Markus die Testliste abgehakt hat (Beta-Test); Testliste vorher an die Umsetzung
   anpassen; danach in den passenden Meilenstein.
6. Merge-Freigabe gibt Markus (oft pauschal: «alles mergen», «abhaken und schliessen» = auch mergen).
7. Ideen («Idee: …») → Issue mit Label `idee`, Vorlage idee.yml, ohne Meilenstein; Sichtung vor neuem Meilenstein.
8. Releases/Tags: PR «Version X.Y.Z» (`python3 .github/blueprint/release.py set X.Y.Z --commit`); Release dann von
   `release.yml` bzw. vorbefüllt, Markus klickt «Publish».
9. **PR-Texte nur mit «Refs #n»**, nie «Fixes/Closes #n»: «Auto-close issues» ist jetzt an und würde sonst vor dem Test
   schliessen (Ausnahme: automatische CodeQL-Issues).
10. **`main` ist geschützt** (Ruleset): nur per PR, Pflicht-Prüfung `pruefungen`, lineare Historie; Tags `v*`
    unveränderlich. Force-Push nur auf eigene PR-Branches.
11. Repository-Einstellungen nur über `.github/blueprint.toml` (PR); «Einstellungen anwenden» setzt sie (Secret
    `BLUEPRINT_ADMIN_TOKEN` ist eingetragen). Einstellungen ohne API: `python3 .github/blueprint/von_hand.py` – im
    eingebauten Browser nur mit Zustimmung; Passkey bestätigt Markus; Kennung danach in
    `[konformitaet] von_hand_erledigt`.
12. Markus arbeitet unter **Windows ohne WSL** → lokale Skripte als PowerShell (UTF-8 mit BOM). Mag klickbare
    Entscheidungskarten. In Texten «kostenlos» statt «gratis».

### 3. Entscheide (Auswahl, Details in den Konzepten)

- Schrift Inter + JetBrains Mono (selbst gehostet), Gewichte 400/500/600/700.
- Modulnamen: EduKSX-Englisch + deutscher Untertitel (z. B. EduKSX-Planner «Jahresplanung»).
- **DS15 Ansicht** (KONZEPT-TOKENS 4.3): vier Stufen Mobil 384 / Darstellungsoptimiert 1152 (Vorgabe) / Breit 1536 /
  Voll; Detail-, Konto-, Anmelde- und Formularseiten bleiben schmal; ohne Plattform lauffähig; **Externe** (Link ohne
  Konto) haben dieselben Umschalter.
- **DS16 Farbschema** (4.4): Hell / Dunkel / Wie System, nur `localStorage`, kein Cookie, Skript gegen Aufblitzen
  `colorSchemeInitScript()` (fester Text), PDFs immer hell.
- **#72 Gleicher Speicher:** `eduksx:ansicht` (mobile/optimized/wide/full) und `eduksx:farbschema` in allen Modulen.
- **DS17 Kleinzahl** (KONZEPT-BAUSTEINE 2.8): Baustein `StatCount`, 1–4 → «< 5», sekundär unterdrückt → «–», 0 sichtbar,
  Schwelle je Modul (Vorgabe 5), Unterdrückung im Backend, gilt für jede Ausgabe.
- **DS18 Schuljahr** (GUIDELINE §6.1): «SJ 27/28» kurz, «Schuljahr 2027/28» lang, gespeichert Startjahr; Stichtag je
  Modul (Vorgabe 1. August), Quelle einmalig vom Admin (eigene Einstellung oder zentrales Modul); TS in `@eduksx/ui`,
  PHP als Muster.
- **Wortmarke = Logo** (KONZEPT-MARKE 5.1, WCAG 1.4.3): keine Kontrastanforderung, `data-wortmarke`; Grenzen der
  Markenfarben gelten nur ausserhalb der Wortmarke.
- Icons: 29 im Set, u. a. EduKSX-AI «drei Funken», EduKSX-Registry «Ordner mit Reitern». Logo 240 × 56 in Inter
  (`icons/logo/`).

### 4. Stand

- **08.12.2026 (03:30):** Fachbausteine aus EduKSX-Prototyp und Rest INTRANET (#183–#187, DS32, B10) im PR, Meilenstein
  0.10.0 umbenannt in «Seitenleiste und Fachbausteine»; Version 0.10.0 ist für den 09.12. geplant.
- **07.12.2026 abends:** GUI-Prototypen live (DS25): Meilenstein 0.6.0 #131–#135 (Konzept, SQLite, Abgleich GitHub, Verwendet in, Docker auf eigenem DEV-Server), 0.7.0 #136–#139 (alle 41 Bausteine aus dem INTRANET). #131–#135 in UI PR #140 (Architektur PR #153).
- **07.12.2026:** Arbeitsfläche `Workspace` (#111) im PR, danach Beta-Test durch Markus (Testseite «Workspace (Arbeitsfläche)»).
- Releases veröffentlicht: 0.1.0, 0.2.0, 0.2.1, 0.3.0; 0.5.0 (ohne npm-Paket), 0.5.1 mit Paket am Release. Meilenstein 0.4.0 ohne
  eigenes Release geschlossen (Entscheid Markus 06.12.2026), Inhalt geht in 0.5.0 auf.
- **GUI-Tester** (`gui-tester/`, #82): prüft Modul-Adressen bzw. die Testseite gegen 35 Regeln in allen
  Pflicht-Ansichten hell/dunkel; Bericht + Issue-Entwurf; Start `.\gui-tester\start.ps1`. DEV: eigener Server
  per Docker hinter Traefik (**entschieden 07.12.2026**, #135, `deploy-dev.ps1`),
  nie PROD/TEST. Testseite besteht ihn mit 0 Fehlern.
- Konformität Blueprint: 29 bestanden, 0 nicht bestanden. Rulesets aktiv, Einstellungen angewendet, Einstellungen von
  Hand erledigt.
- Blueprint: neue Gruppen «Schutz» und «Von Hand», `von_hand.py`, Probelauf-Fix (PR #69, #70 gemergt).

### 5. Offen

| Wo | Was |
|---|---|
| EduKSX-UI | DEV-Server einrichten (`.env`, ghcr-Login, cron) und mit `deploy-dev.ps1` ausrollen (#135) |
| EduKSX-UI #104 | Glossary PR #625 und Registry PR #57 auf `@eduksx/ui` 0.5.0 nachziehen |
| EduKSX-Glossary #622 | Farbschema ohne Cookie, `eduksx:ansicht`/`eduksx:farbschema` (DS16, #72) |
| EduKSX-Registry #54 | Stufe «Breit», KLP-Zugang mit allen Umschaltern, Schlüssel `eduksx:ansicht` (DS15/16, #72) |
| EduKSX-Registry #55 | Statistik mit `StatCount` (DS17), AD17-Schwelle 5 |
| EduKSX-Registry #56 | Schuljahr einheitlich (DS18), Stichtag-Einstellung |
| markussxch | Branch `claude/eduksx-logo` (vom geschlossenen #14) – löschen nur nach Rückfrage; #22 macht Markus selbst |
| Andere Repos | Blueprint-Stand mit `apply.py --ziel ../projekt --aktualisieren --nur-dateien` nachziehen; Secret `BLUEPRINT_ADMIN_TOKEN` je Repo eintragen, sonst zeigt die Konformität «Schutz» als nicht bestanden |

### 6. Technisches

- `npm run check` (Typen, Tests, Build, Testseite) vor jedem PR; CI `pruefungen` ist Pflicht-Check.
- Icons: `icons/build.py` (Motive), `--ts` für die Daten, `node icons/raster.mjs --alle` (bestehende PNG danach mit
  `git checkout -- icons/png icons/ico` zurücksetzen, nur neue behalten).
- Prüf-Browser in der Cloud: Playwright aus `gui-tester/node_modules` (einmal `npx playwright install chromium`).
- Cloud-Grenzen: Repository-Einstellungen per API gesperrt → «Einstellungen anwenden» bzw. eingebauter Browser mit
  Zustimmung; Releases/Tags legt `release.yml` an.

## Nachtrag 23.11.2026 (11:30)

- Release **0.1.0** veröffentlicht (Tag `v0.1.0`); Meilenstein «0.2.0» offen.
- **#59 Logo 240 × 56** (Inter 700, hell/weiss/dunkel, `icons/logo/`) und **#61 Icon EduKSX-AI** (Motiv A «drei Funken»,
  gewählt von Markus) im PR #60, Status `_3 Beta-Test`. markussxch #14 geschlossen, Branch `claude/eduksx-logo` dort
  noch vorhanden (löschen nur nach Rückfrage).
- **Release 0.2.0** erst nach abgehakter Testliste von #59 und #61.
- Offen bei Markus: markussxch #22 (macht er selbst), Intranet PHP 8.5 (#210), npm-Updates mit roter CI (Glossary #477,
  Intranet #211), LinkedIn-Branch in markussxch.

## Start nächster Chat (Übergabe 22.11.2026, 03:50)

**Zuerst lesen:** CLAUDE.md → AGENTS.md → dieser Abschnitt → PROJEKTSTAND.md → KONZEPT-DESIGN in EduKSX-Architektur.

**Stand Code und CI**
- `main`: Blueprint angewendet; Grundgerüst im PR «Grundgerüst @eduksx/ui 0.1».
- Kein Release; `package.json` 0.1.0. Release nur auf ausdrückliche Freigabe.
- Prüfen: `npm ci && npm run check` (Tokens, Typen, 12 Tests, Build).

**Offene Issues und ihr Status**

| Issue | Meilenstein | Status | Inhalt |
|---|---|---|---|
| #3 | 0.1.0 – Grundgerüst | `_3 Beta-Test` | Design-Tokens und Build |
| #4 | 0.1.0 – Grundgerüst | `_3 Beta-Test` | Kontrastprüfung |
| #5 | 0.1.0 – Grundgerüst | `_3 Beta-Test` | BrandWordmark |
| #6 | 0.1.0 – Grundgerüst | `_3 Beta-Test` | Kopfzeile mit Modulwechsel |
| #7 | 0.1.0 – Grundgerüst | `_3 Beta-Test` | Verlauf |

**Hinweise für die Arbeit**
- Tokens nur in `tokens/tokens.json` ändern; `dist/` und `src/generated/` erzeugt `npm run tokens` bzw. der Build.
- Standardwerte stammen aus EduKSX-Glossary `resources/css/app.css`; Änderungen dort und hier gleich halten, bis das
  Glossary `@eduksx/ui` nutzt.
- Module installieren über Git (`github:MarkusKeller8200/EduKSX-UI#v0.1.0`, `prepare` baut); npm später.
- Repository-Einstellungen, Rulesets, Actions-Rechte und Dependabot-Sicherheitsupdates liessen sich aus der
  Cloud-Sitzung nicht setzen: lokal `python3 .github/blueprint/apply.py --ziel ../EduKSX-UI --nur-github` im Blueprint.
- DS7 entschieden (22.11.2026): axe-core «serious»/«critical» lassen die CI scheitern, Rest Warnung (#14);
  Musterseite für 0.2 (#15). In KONZEPT-DESIGN (EduKSX-Architektur) noch nachführen.
- Glossary an `input` und Markentokens anpassen (#16).
- Marke, Namen, Farben: `docs/KONZEPT-MARKE.md` (22.11.2026). M0, M2–M5 entschieden (M3: DS4 in Architektur anpassen), M1 offen; Abweichungsregister §8.
  Neue Regel: Module folgen dem UI-Konzept, Abweichungen nur mit Begründung im Modul.
- Icons (22.11.2026, #31): EduKSX-UI ist Quelle des Icon-Sets (`icons/`, `EduksxIcon`); in markussxch bleibt eine
  Kopie mit Vermerk «Quelle EduKSX-UI», nichts gelöscht. Flow-Icon (#30) am 22.11.2026 aus dem Prototyp-Entwurf übernommen. M6 entschieden: Inter + JetBrains Mono, keine plattformabhängigen Schriften. Idee #20 ist mit
  KONZEPT-MARKE 6.2 inhaltlich erledigt; Überführung nach Ideen-Ablauf (DS-Entscheid in Architektur) noch offen.
- Grundbausteine (#27, #11 im Beta-Test): `docs/KONZEPT-BAUSTEINE.md`, PR #34 gemergt 22.11.2026. B1–B4 BESCHLOSSEN
  (HTML-Basis ohne Abhängigkeit, shadcn-Namen, Toast später, Token
  `destructive-contrast` löst #11). Musterseite (#15) baut ein anderer Thread; Bausteine tragen `data-slot`.
- Typografie- und Basis-Tokens (#25, #26): `docs/KONZEPT-TOKENS.md`, T1–T3 entschieden 22.11.2026, PR offen
  (Merge nach Freigabe). Glossary H3 17 → 18 px beim Umstieg angleichen (#16).

**Arbeitsregeln** (siehe AGENTS.md)
- Jedes Thema aus dem Chat → Issue mit Testliste; Status `_1 bereit` → `_2 in Arbeit` → `_3 Beta-Test`.
- Verbesserungen aus dem Test nur als Issue anlegen; umsetzen erst nach Freigabe.

## Sitzungen

### Sitzung 22.11.2026 (15:45) – Testseite auf GitHub Pages (#15, Ideen #17, #19, #21)

- Auftrag Markus: Testseite als Einstieg auf GitHub Pages, alle grafischen/UI-Entscheide visuell prüfbar (Regel in
  AGENTS.md und `docs/TESTSEITE.md`). TS1 entschieden: eigene Vite-Seite statt Storybook.
- `site/` mit Vorschau-Leiste (Hell/Dunkel/System, Vergleich, Handy/Tablet hoch/quer, Darstellungsoptimiert/Breit/Voll,
  Vollbild), Seiten zu Tokens, Marke, Bausteinen und Prüfseite Schriftgewichte; Schriften selbst gehostet.
- Workflow `testseite.yml`; offen: Merge und Aktivierung von Pages (TS3) nach Freigabe. Neue Bausteine aus #27 nach
  `docs/TESTSEITE.md` §4 ergänzen.

### Sitzung 22.11.2026 (15:15) – Typografie- und Basis-Tokens (#25, #26)

- Skalen aus Intranet/Glossary (Tailwind-Standards) als Tokens übernommen, `docs/KONZEPT-TOKENS.md` angelegt.
- Entschieden mit Markus: T1 Bedienung 14 px / Fliesstext 16 px, T2 Titel wie Intranet 30/20/18/16, T3 Variante
  `desk` ins Paket. Offen: T4 dichtere Administration (Idee #23).
- Build erweitert (`tokens.css`, `theme.css`, `eduksx.css`), Tests `tests/basis-tokens.test.ts`; Merge erst nach Freigabe.

### Sitzung 22.11.2026 (14:00) – Review PR #8 mit Fragekatalog

- 16 Fragen mit Markus entschieden (Fragekatalog in den Projektdateien `pr8-review/fragekatalog.md`).
- In PR #8: `input` dunkler + Prüfpaar 3:1 (WCAG 1.4.11), Markentokens `brand`/`brand-accent`/`brand-ink` entfernt,
  README (Dunkelmodus, `eduksx.css`, Inter), Tests für alle vier Verlaufsaktionen und das neue Prüfpaar.
- Neue Issues (triage): #11 Schrift auf Fehlerfläche (0.2), #12 ModuleSwitcher Fokusverlust, #13 Verlauf für
  Bildschirmleser, #14 axe-core (DS7), #15 Musterseite (0.2), #16 Glossary nachziehen.
- Merge von PR #8 (Squash) erst nach eigener Freigabe.

### Sitzung 22.11.2026 (03:40) – Repo eingerichtet, Grundgerüst 0.1

- Auftrag im Chat: Arbeiten im neuen Repo EduKSX-UI nach KONZEPT-DESIGN (EduKSX-Architektur #75).
- Blueprint angewendet (Steckbrief bestätigt, Verteilung zuerst über Git), Labels und Meilensteine angelegt.
- Grundgerüst: Tokens (DTCG) mit Build, Kontrastprüfung, BrandWordmark, AppHeader/ModuleSwitcher, HistoryList; Tests.
