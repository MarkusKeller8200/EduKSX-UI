# EduKSX · Claude-Designlabor

Studien, die Claude (Anthropic) im Chat entworfen hat. Sie dienen der Diskussion und dem Vergleich mit den
[ChatGPT-Studien](../chatgpt/README.md). Massgeblich bleiben die [Markenregeln](../../docs/KONZEPT-MARKE.md) und das
[freigegebene Icon-Set](../../icons/README.md).

Öffne [index.html](index.html) über einen lokalen Server im Repository-Stamm:

```sh
python -m http.server 8080 --bind 127.0.0.1
```

[Startseite lokal öffnen](http://127.0.0.1:8080/designlabor/claude/). GitHub zeigt die HTML-Dateien nur als Quelltext.
Die Studien brauchen weder Paketbau noch Anmeldung und laden nichts von fremden Servern. Externe Links führen auf echte
Angebote.

| Studie | Stand | Status |
| --- | --- | --- |
| [Microsite](microsite/index.html) | Sechs Seiten auf Basis der Landingpage: Start (Scroll-Story, Modulbühne), Module (Filter nach Bereich und Stand), Glossary, Codex, Prinzipien, Mitmachen. Gemeinsames CSS und JavaScript unter `microsite/assets/`. Auf GitHub Pages unter `designlabor/claude/microsite/` | Im Test (#247, #248) |
| [Landingpage](prototypes/landingpage/index.html) | Scroll-Story mit 3D-Würfel-Logo, isometrischer Modulbühne (16 Module), Projektkarten mit Neigung, Zielgruppen-Karussell | Erledigt (#243), Würfel nachgeführt (#247) |

## Herkunft und Ressourcen

- Entworfen am 20.12.2026 im Claude-Chat als Design-Artefakt, am 21.12.2026 in eigenständiges HTML, CSS und
  JavaScript überführt (#243). Keine Bibliotheken; 3D-Effekte mit CSS-Transformationen.
- Icons: Originale aus `icons/svg/*-tile-dark.svg`, per relativem Pfad, keine Kopien.
- Schriften: Inter und JetBrains Mono aus `site/public/fonts/` (selbst gehostet); Space Grotesk als
  [assets/space.css](assets/space.css) mit [Lizenz](assets/OFL.txt) (SIL OFL 1.1, Kopie aus dem ChatGPT-Labor, damit
  beide Bereiche unabhängig bleiben).
- Inhalte: Module und Status nach `markussx.ch/eduksx` (Stand 23.11.2026), Glossary 0.17.1.
- Bewegung: folgt der Einstellung «Bewegung reduzieren»; dann keine Animationen, alle Inhalte sichtbar. Ohne
  Unterstützung für `animation-timeline` (z. B. Safari, Firefox) entfällt nur das Einblenden beim Scrollen.

## Würfel-Logo (#247)

- Der vierte Würfel ist vollständig weiss (#F2F5F8), nicht mehr nur als Umriss.
- Ecken: Variante «leicht gerundet, geschlossen» – Flächen mit 8 px Radius, dazu ein innerer Kern, der die Lücken an
  den Kanten schliesst. Status: Im Test (Entscheid durch die projektverantwortliche Person offen).

## GitHub Pages (#248)

Gleicher Weg wie bei den ChatGPT-Studien (#245): Das Vite-Plugin `eduksx-designlabor` in `site/vite.config.ts` liefert
die Übersicht, die erste Landingpage und die sechs Seiten aus `microsite/` mit `microsite/assets/`, Space Grotesk, den selbst gehosteten Schriften
(`site/public/fonts/`) und den verwendeten Icons am selben Pfad wie im Repository aus – im Entwicklungsserver und im
statischen Build. README, AGENTS, und Prüfskript werden nicht ausgeliefert.
`scripts/check-site.mjs` prüft alle Verweise. Die Testseite verlinkt die Microsite unter «Marke › Designlabor».

## Prüfen

- `node designlabor/claude/check.mjs` im Repository-Stamm (Verweise, Skriptsyntax, keine externen Ressourcen).
- Handy und Desktop, Tastatur, reduzierte Bewegung. Weitere Schritte vor einer Übernahme:
  [../chatgpt/docs/abnahme.md](../chatgpt/docs/abnahme.md) sinngemäss.

[Regeln für Folgeaufträge](AGENTS.md)
