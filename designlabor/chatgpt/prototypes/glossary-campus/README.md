# Glossary im Designlabor · UI 0.17.0

Für den lokalen Vergleich im Stammverzeichnis von EduKSX-UI ausführen.

```sh
npm ci
npm run tokens
node designlabor/chatgpt/prototypes/glossary-campus/pruefen.mjs
node designlabor/chatgpt/prototypes/glossary-campus/build.mjs
```

Öffne danach Glossary.html direkt oder über die lokale Laborstartseite. Die Datei enthält die Komponenten, Schriften und Symbole für den Offlinebetrieb. Sie wird nicht eingecheckt.

1. Vergleiche Klassisch, Campus und Bühne sowie Hell und Dunkel. Suche nach MFA, kombiniere A–Z und Kategorie, wechsle die Listenansicht und öffne das Detail.
2. Wähle Benutzer und reiche einen Änderungsvorschlag ein.
3. Wechsle zu Redaktion, öffne Vorschläge prüfen und stelle eine Rückfrage.
4. Überarbeite als Benutzer, gib als Redaktion frei und kontrolliere als Gast die neue Version.
5. Prüfe einen Satz mit MFA und LP21. Probiere auch Merkliste und Export als Benutzer aus.

Die Testrollen simulieren den Ablauf in einem Browserfenster. Alle Änderungen verfallen beim Neuladen. Nur Beispieldaten eingeben. Die [Serveranwendung](https://github.com/MarkusKeller8200/EduKSX-Glossary/pull/939) übernimmt Anmeldung, Berechtigungen, Organisationen, Datenbank, API und Versand.

Die Oberfläche kombiniert vorhandene UI-Komponenten wie SearchField, AlphabetBar, FilterChips, ExportMenu, Dialog, Table, Metric und ModuleSymbol. Das Labor ergänzt nur die Anwendungslogik und Anordnung. Keine neue Designsystem-Komponente erforderlich.

42 bearbeitete Beispiele aus der [bisherigen Studie](../glossary/index.html) nach [EduKSX-Glossary](https://glossary.eduksx.ch/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die Beispiele sind keine aktuelle Fachdatenbank.
