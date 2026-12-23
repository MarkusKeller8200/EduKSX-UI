# Registry · Experience Switcher

Designstudie 0.1 im ChatGPT-Designlabor, #260. Öffne [index.html](index.html) direkt. Für eine portable Kopie im Projektstamm `node designlabor/chatgpt/prototypes/experience/pack.mjs Registry.html` ausführen. Kein Server, keine externen Abfragen. Die Einzeldatei enthält die vorhandenen EduKSX-Originale, Campus-V4-Varianten und die lokale Schrift Space Grotesk mit OFL. Die Quelle verweist auf die gemeinsamen Dateien.

## Ausprobieren

1. «Vergleichen» öffnet B. Wähle etwa Campus 3D mit Cockpit und Enterprise mit Tabelle. Design und Einstieg sind separat wählbar. Die Fachnavigation führt in beiden Ansichten zum gleichen Arbeitsbereich. Die Layout-Schalter führen zurück zum jeweiligen Einstieg.
2. Unter Lernende nach Keller suchen. Im Dossier Übertritt bestätigen, A1 und eine fiktive Notiz wählen. Design wechseln. Beide Seiten zeigen den Entwurf. Erst Speichern ändert Belegung und Statistik. Verwerfen entfernt nur den aktuellen Entwurf.
3. Unter Klassen bestätigte Lernende innerhalb der Abteilung ziehen. Alternativ stehen Dossier und Tabellen-Auswahl mit Tastatur zur Verfügung. Eine direkte Zuteilung wirkt sofort. Rückgängig bezieht sich auf die letzte gespeicherte Änderung in dieser Sitzung.
4. Schulleitung liest alle Dossiers, die Klassenlehrperson liest nur die Primarschule Sonnenrain. Vor einem Rollenwechsel Entwürfe abschliessen. Das sind Demo-Perspektiven, keine produktiven Rechte.
5. Über die Regler das Erscheinungsbild ändern. «Vererbung testen» zeigt sieben Ebenen samt Herkunft. Der Test übernimmt nur das aufgelöste Ergebnis für A. Die simulierte Sperre ist keine Systemrichtlinie.

## Modell und Controller

`model.js` kennt weder DOM noch CSS. Das Modell verwaltet 36 rein fiktive Fälle mit stabilen IDs, Klassen, Entwürfen je ID und der letzten Änderung. Die Ansichten erhalten die gleiche gefilterte Menge, keine separaten Datenkopien. Ein bestätigter Übertritt, passende Abteilung und ein verfügbarer Platz sind Voraussetzungen für eine Klassenzuteilung. Die Grenze von zehn ist eine kleine Demokapazität. Der Ablauf ist bewusst vereinfacht und bildet kein vollständiges Übertrittsverfahren ab.

`controller.js` übersetzt Aktionen beider Ansichten in Modelloperationen. Auswahl, Filter, Tabs und Eingaben gehören zur Arbeitssitzung. Die Seiten A und B haben getrennte Layout- und Designwerte. Im Vergleich ist eine Änderung aus B in A sichtbar. Die Statistik liest immer den gespeicherten Stand. Die Rollen sind simuliert. `experience.js` erzeugt die Ansichten mit gemeinsamen Bedienelementen, `experience.css` steuert Material, Navigation, Typografie, Abstand und responsive Darstellung.

Im Browser bleiben nur Darstellungspräferenzen unter `eduksx.experience.registry.v1` erhalten, sofern der Browser lokale Speicherung zulässt. Das Neuladen verwirft sämtliche Falldaten und Entwürfe. Keine echten Daten eingeben.

## Vor einer Produktintegration

- Rechte, erlaubte Felder und Aktionen durch den Server pro Datensatz ermitteln. In der Oberfläche nur erlaubte Projektionen anzeigen. Die lokale Rollenwahl entfällt.
- API-Adapter für Leseansichten und Befehle trennen. Beim Speichern Versionskonflikte prüfen, Entwurf bis zur Bestätigung behalten, Fehler am betroffenen Feld anzeigen.
- Dossier, Tabelle und Cockpit erhalten unterschiedliche Darstellungsmodelle. Gemeinsam bleiben IDs, Fachregeln, Validierung und Änderungsereignisse. Keine zweite Geschäftslogik je Design.
- Verbindliche Vorgaben serverseitig auflösen. Nutzerpräferenzen nach Mandant, Benutzer, Modul und Gerät trennen. Offene Entwürfe beim Kontextwechsel schützen.
- Keine Änderungen an EduKSX-Core, Registry oder der produktiven UI. Diese Studie ist lokal, nicht Teil des Pages-Builds.
