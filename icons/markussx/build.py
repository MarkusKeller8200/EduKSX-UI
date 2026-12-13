#!/usr/bin/env python3
"""Icons der Admin-Seiten von MarKusSX-Operation (#208) – im Stil des EduKSX-Icon-Sets (KONZEPT-MARKE §6).

Nicht Teil des EduKSX-Sets und nicht im Paket: eigene Familie «markussx-*», nur für die Kacheln im Cloudflare App
Launcher und in Pocket ID. Motive freigegeben von Markus Keller am 13.12.2026; Änderungen brauchen eine neue Freigabe.

Aufruf: python3 icons/markussx/build.py   (SVG)   dann   node icons/markussx/raster.mjs   (PNG 512, 192, 64)
"""
import os

LIGHT = {"base": "#222222", "e": "#7952B3", "k": "#FF8A00", "sx": "#007EBB", "tile": "#F2F5F8"}
DARK = {"base": "#F2F5F8", "e": "#B59AFF", "k": "#FF8A00", "sx": "#32B8F2", "tile": "#222222"}
S='fill="none" stroke="{c}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"'
def st(c): return S.format(c=c)
ICONS = {
 "operation": ("MarKusSX-Operation", lambda c: [
   f'<rect x="3.5" y="3.5" width="17" height="5" rx="1.5" {st(c["base"])}/>',
   f'<rect x="3.5" y="9.5" width="17" height="5" rx="1.5" {st(c["base"])}/>',
   f'<rect x="3.5" y="15.5" width="17" height="5" rx="1.5" {st(c["base"])}/>',
   f'<circle cx="7" cy="6" r="1" fill="{c["e"]}"/>', f'<circle cx="7" cy="12" r="1" fill="{c["k"]}"/>', f'<circle cx="7" cy="18" r="1" fill="{c["sx"]}"/>',
   f'<path d="M11 6h6M11 12h6M11 18h6" {st(c["base"])}/>']),
 "komodo": ("Komodo – Stacks", lambda c: [
   f'<path d="M12 3.5 20 7.5 12 11.5 4 7.5Z" {st(c["k"])}/>',
   f'<path d="M4 12l8 4 8-4" {st(c["base"])}/>',
   f'<path d="M4 16.5l8 4 8-4" {st(c["base"])}/>',
   f'<circle cx="12" cy="7.5" r="0.9" fill="{c["sx"]}"/>']),
 "status": ("Status – Uptime Kuma", lambda c: [
   f'<circle cx="12" cy="12" r="8.5" {st(c["base"])}/>',
   f'<path d="M8.2 12.3l2.6 2.6 5-5.4" {st(c["k"])}/>',
   f'<circle cx="18.6" cy="5.4" r="1.2" fill="{c["sx"]}"/>']),
 "monitor": ("Monitor – Beszel", lambda c: [
   f'<path d="M3.5 16.5a8.5 8.5 0 0 1 17 0" {st(c["base"])}/>',
   f'<path d="M12 16.5l4.2-5.2" {st(c["k"])}/>',
   f'<circle cx="12" cy="16.5" r="1.4" fill="{c["k"]}"/>',
   f'<path d="M6.2 11.2l1 0.9M12 8v1.3M17.8 11.2l-1 0.9" {st(c["sx"])}/>',
   f'<path d="M4 20.5h16" {st(c["base"])}/>']),
 "logs": ("Logs – VictoriaLogs", lambda c: [
   f'<path d="M6 3.5h8l4 4v6" {st(c["base"])}/>',
   f'<path d="M6 3.5v17h6" {st(c["base"])}/>',
   f'<path d="M9 9h5M9 12.5h4M9 16h2" {st(c["sx"])}/>',
   f'<circle cx="16.5" cy="17" r="2.6" {st(c["k"])}/>',
   f'<path d="M18.4 18.9l1.9 1.9" {st(c["k"])}/>']),
}
def tile(els, c, title, border=False):
    b = ' stroke="#D5DCE4" stroke-width="1"' if border else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" role="img">\n  <title>{title}</title>\n  <rect x="0.5" y="0.5" width="47" height="47" rx="11" fill="{c["tile"]}"{b}/>\n  <g transform="translate(9.0 9.0) scale(1.25)">\n  ' + "\n  ".join(els) + '\n  </g>\n</svg>\n'
HIER = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HIER, "svg"), exist_ok=True)
for slug,(t,f) in ICONS.items():
    open(os.path.join(HIER, f"svg/markussx-{slug}-tile-dark.svg"),"w", encoding="utf-8").write(tile(f(DARK),DARK,t))
    open(os.path.join(HIER, f"svg/markussx-{slug}-tile-light.svg"),"w", encoding="utf-8").write(tile(f(LIGHT),LIGHT,t,True))
