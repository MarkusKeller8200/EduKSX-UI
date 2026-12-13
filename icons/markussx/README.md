# Icons MarKusSX-Operation

Fünf Kachel-Icons für die Admin-Seiten von **MarKusSX-Operation** (Cloudflare App Launcher, Pocket ID «Meine Apps»),
#208. Gestaltet nach den Regeln des EduKSX-Icon-Sets (`docs/KONZEPT-MARKE.md` §6: 24er-Raster, Strich 1,75, runde
Enden, Kachel 48 × 48 mit Radius 11, Farben des CI MarKusSXCH). **Freigegeben** von Markus Keller am 13.12.2026.

Eigene Familie `markussx-*`: **nicht** Teil des EduKSX-Sets, nicht im npm-Paket (`package.json` › `files`) und nicht im
Baustein `EduksxIcon`. Der Ordner liegt hier, weil das Repo öffentlich ist und die Icons über eine feste Adresse
abrufbar sein müssen.

| Icon | Motiv | Seite |
| --- | --- | --- |
| `markussx-operation` | Rack mit drei Einschüben, Punkte violett · orange · blau | App Launcher, Pocket ID |
| `markussx-komodo` | Stapel, oberste Ebene orange | komodo.markussx.ch |
| `markussx-status` | Kreis mit Haken | status.markussx.ch (Uptime Kuma) |
| `markussx-monitor` | Tacho | monitor.markussx.ch (Beszel) |
| `markussx-logs` | Blatt mit Lupe | logs.markussx.ch (VictoriaLogs) |

Dateien: `svg/<name>-tile-dark.svg`, `-tile-light.svg`; `png/<512|192|64>/<name>-tile-*.png`.

Adresse für Fremdsysteme immer **fest auf einen Commit**, damit sich nichts unbemerkt ändert:
`https://raw.githubusercontent.com/MarkusKeller8200/EduKSX-UI/<commit>/icons/markussx/png/512/<name>-tile-dark.png`

Ändern: Motiv in `build.py`, dann `python3 icons/markussx/build.py` und `node icons/markussx/raster.mjs`. Jede Änderung
braucht eine neue Freigabe.
