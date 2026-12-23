# EduKSX · ChatGPT-Designlabor

Öffne [index.html](index.html) lokal aus dem ausgecheckten Repository. Für den vollständigen PNG-Export im Browser starte im Repository-Stamm einen lokalen Server.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

[Startseite lokal öffnen](http://127.0.0.1:8080/designlabor/chatgpt/). GitHub zeigt die HTML-Dateien als Quelltext. Die Vorschauen brauchen weder einen Paketbau noch eine Anmeldung. Externe Links führen auf echte Angebote.

| Studie | Stand |
| --- | --- |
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

Im Hauptmenü der Testseite öffnet **Designlabor** die Auswahl zwischen [Microsite](prototypes/eduksx/index.html) und [Icon-Vergleich](gallery/index.html). Der Eintrag steht auch unter Marke. Die Auswahl Hell oder Dunkel gilt für beide Studien und bleibt im jeweiligen Browser gespeichert.

Der Vite-Build übernimmt diese beiden Seiten, ihre referenzierten SVG-Dateien, Animation, Schrift, Lizenz und Farbmodus mit relativen Pfaden. Weitere Entwürfe und Arbeitsdateien bleiben ausserhalb des Builds. Prüfen mit `npm run site:build` und `npm run site:preview`. Die Live-Veröffentlichung erfolgt erst mit dem nächsten Pages-Deployment der Testseite.
