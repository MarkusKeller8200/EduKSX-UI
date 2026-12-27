# EduKSX · ChatGPT-Designlabor

Öffne [index.html](index.html) lokal aus dem ausgecheckten Repository. Für den vollständigen PNG-Export im Browser starte im Repository-Stamm einen lokalen Server.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

[Startseite lokal öffnen](http://127.0.0.1:8080/designlabor/chatgpt/). GitHub zeigt die HTML-Dateien als Quelltext. Für die neue Glossary-Studie ist einmalig ein lokaler Build erforderlich. Externe Links führen auf echte Angebote.

| Studie | Stand |
| --- | --- |
| [Glossary · UI 0.17.0](prototypes/glossary-campus/README.md) | Lokal bauen und mit Testrollen ausprobieren. |
| [Registry-Cockpit](prototypes/cockpit/README.md) | Original, Klassisch und Campus im [Onlinevergleich](https://markuskeller8200.github.io/EduKSX-UI/designlabor/chatgpt/prototypes/cockpit/Registry-Cockpit.html). Für eine lokale Kopie die Anleitung beachten. |
| [Registry Experience](prototypes/experience/index.html) | Lokaler Prototyp mit vier Designs, fünf Bedienkonzepten und Direktvergleich. [Anleitung](prototypes/experience/README.md) |
| [EduKSX](prototypes/eduksx/index.html) | Entwurf für die neue Homepage mit Campus V4 und Farbwechsel |
| [Landingpage](prototypes/landingpage/index.html) | Frühe Vergleichsversion mit Originalen |
| [Glossary](prototypes/glossary/index.html) | Lokale Designvorschau mit Campus Classic und Original |
| [Galerie](gallery/index.html) | Vergleich der 30 ausgearbeiteten Motive, SVG und PNG |
| [Campus](icons/campus/README.md) | Varianten und Archiv |
| [Wortmarke](branding/wordmark/) und [Signet](branding/logo/README.md) | Markenstudien |
| [Animationen](animations/) | Szene und vier Reliefs der neuen Homepage |
| [Ressourcen](assets/) | Space Grotesk mit [Lizenz](assets/OFL.txt) |

[Prüfung und mögliche Einführung](docs/abnahme.md) · [Regeln für Folgeaufträge](AGENTS.md)

## GitHub Pages

Unter Marke → Designlabor zeigt die Testseite die sechs ChatGPT-Seiten und die acht Claude-Seiten, die Wortmarken, die vier animierten Szenen und alle 30 Campus-V4-Motive in vier Varianten. Die EduKSX-Microsite und die Galerie teilen sich die im Browser gespeicherte Farbauswahl.

Der Build übernimmt die öffentlichen Seiten und zugehörigen Ressourcen. Interne Dokumente bleiben im Repository. Prüfen mit `npm run site:build` und `npm run site:preview`.
