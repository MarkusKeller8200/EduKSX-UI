# Registry · Cockpit im Vergleich (#403)

Referenz für R01 ist EduKSX-UI main 9339b76. Die Paketnummer ist dort noch 0.16.0. Der Build nutzt die Quellen des jeweiligen Checkouts. Die Designstudie verwendet erfundene Daten. [Online vergleichen](https://markuskeller8200.github.io/EduKSX-UI/designlabor/chatgpt/prototypes/cockpit/Registry-Cockpit.html).

## Start

Mit den installierten Projektabhängigkeiten im Stamm:

```sh
npm run tokens
node designlabor/chatgpt/prototypes/cockpit/build.mjs
```

Im selben Ordner die erzeugte Registry-Cockpit.html öffnen. Optional den Zielpfad als Argument übergeben. Das Ergebnis enthält React, Schriften, Symbole und Daten lokal. Der Pages-Build erzeugt die Datei separat aus den aktuellen Quellen. Ab 1100 px öffnet das Trio, auf kleineren Bildschirmen Campus.

## Vergleich

- Einzelansichten oder Duo mit beliebigem Paar, Trio für alle drei. Desktop einpassen skaliert die Dokumente auf dieselbe Ausgangsbreite. Responsive zeigt den tatsächlich verfügbaren Platz. Kleine Fenster stapeln den Vergleich.
- Original ist das bestehende Experience-Cockpit in Campus 3D. Der Build blendet Laborleisten aus, isoliert die Einstellungen und koppelt Hell/Dunkel an den Vergleich. Der bisherige Prototyp bleibt unverändert.
- Klassisch und Campus teilen Cockpit.jsx, Theme Violett und die 36 Fälle aus experience/model.js. Klassisch verwendet Klar, Campus ausdrücklich Campus 3D. Die beiden Nachbauten sind Leseansichten. Navigation und lokale Änderungen des Originals sind je Fenster unabhängig. Zurücksetzen setzt alle drei auf die Ausgangsdaten.
- Kontrolle am Start: 36 Lernende, 10 in Klärung, 4 ohne Zuteilung nach Bestätigung, 22 eingeteilt (61 %). Die sechs Klassen zeigen 3, 8, 4, 3, 1, 3 von je 10. Die ersten fünf offenen Fälle stimmen überein.

## Abgrenzung für das UI-Team

Alle sichtbaren Bedienelemente der Nachbauten kommen aus src/components im selben Repository. Die direkten Importe halten das Labor unabhängig von einer npm-Veröffentlichung. Die verwendeten Kennungen stehen im Dialog «Bausteine». Keine neue Kennung und kein eigener produktiver Baustein. Das Cockpit ist ein Ausschnitt mit Demo-Navigation, keine produktive Modulhülle.

| Kennung | Komponenten |
| --- | --- |
| EDX-UI:karten | PageHeader, Card, CardHeader, CardContent, Metric, EmptyState |
| EDX-UI:stil | ModuleSymbol mit den offiziellen Symbolsets |
| EDX-UI:diagramme, EDX-UI:fortschritt | DonutChart, BarChart, MeterBar |
| EDX-UI:eintrag, EDX-UI:badges | ItemList, Item, Avatar, Badge |
| EDX-UI:button, EDX-UI:eingabegruppe, EDX-UI:dialog | Button, SearchField, Dialog |
| EDX-UI:text, EDX-UI:umschalter | Text, Heading, ToggleGroup |

Eigenanteil im Labor: Compare.jsx (Funktion Preview) ist der ausführbare Vorschlag für die getrennten und skalierten Dokumente. Er verwendet native iframes als isolierte Vorschauflächen. Cockpit.jsx ordnet die vorhandenen Bausteine mit dem Layout-Raster an und steuert Auswahl, Suche und Dialog. lab.css sichert die direkt in SVG und Inline-Styles gelesenen Farbaliasse bei einem isolierten Tailwind-Build. Alle Werte stammen aus dem UI-System. Das Original hat eigene historische CSS- und SVG-Elemente, die nur dort geladen werden.

## Optionaler Codevorschlag für die Diagramme

[diagramme.patch](diagramme.patch) ist ein separater Änderungsvorschlag für src/components/charts.tsx. Er ist im Vergleich **nicht** aktiv. Der Ring zeigt im Bestand die Gesamtzahl, die Prozentzahl steht darunter. Die Belegung verwendet horizontale Balken mit Plätzen als Vergleichsreihe. Das Original zeigt den Anteil im Ring und vertikale Säulen. Die Diagramme der Studie sind ausserdem direkt anklickbar. In der UI-Fassung führen die Kennzahlen und die Klassenplanung zu den Listen.

Nach Prüfung des Patches könnten dieselben Bausteine so verwendet werden:

```tsx
<DonutChart title="Stand der Einteilung" data={status} centerIndex={0} />
<BarChart title="Klassenbelegung" data={occupancy} valueLabel="Belegt"
    secondaryLabel="Plätze" orientation="vertical" />
```

Der erste Status ist «Eingeteilt». Die Mitte verwendet denselben gerundeten Anteil wie die Legende. Ohne Index bleibt die Summe. Der horizontale Standard bleibt erhalten. Vor einer Übernahme Nullwerte, Überbelegung, lange Beschriftungen, Tabellenalternative, Kontrast und Mobilansicht mit dem UI-Team prüfen. Für diesen Vorschlag ist keine neue Kennung vorgesehen.
