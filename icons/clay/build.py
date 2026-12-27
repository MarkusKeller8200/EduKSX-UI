"""Modul-Symbole im Stil «Clay»: die flachen Bühne-Symbole mit weicher Kante, wie aus Knete.

Freigegeben am 27.12.2026 durch die projektverantwortliche Person. Motive und Farben kommen aus icons/buehne/flach.
Die Form bleibt scharf; darüber liegen nur Glanz oben links und Schatten unten rechts.
Aufruf: python3 icons/clay/build.py   (nach icons/buehne/build.py), danach `npm run tokens`.
"""
import pathlib, re

HIER = pathlib.Path(__file__).resolve().parent
QUELLE = HIER.parent / 'buehne'

# Werte im 24er-Raster. Glanz und Schatten sind je ein weicher Rand innerhalb der Form.
FILTER = (
    '<filter id="clay" x="0" y="0" width="24" height="24" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">'
    '<feOffset in="SourceAlpha" dx="-.56" dy="-.75"/><feGaussianBlur stdDeviation=".6" result="a"/>'
    '<feFlood flood-color="#2A2F66" flood-opacity=".5"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="a" operator="out" result="s"/>'
    '<feOffset in="SourceAlpha" dx=".5" dy=".62"/><feGaussianBlur stdDeviation=".5" result="b"/>'
    '<feFlood flood-color="#FFF" flood-opacity=".6"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="b" operator="out" result="g"/>'
    '<feMerge><feMergeNode in="s"/><feMergeNode in="g"/></feMerge></filter>'
)

if __name__ == '__main__':
    n = 0
    for ziel, quelle in (('2d', 'flach'), ('2d-dark', 'flach-dark')):
        (HIER / ziel).mkdir(exist_ok=True)
        for datei in sorted((QUELLE / quelle).glob('*-color.svg')):
            kopf, formen = re.fullmatch(r'(<svg [^>]*>(?:<title>[^<]*</title>)?)(.*)</svg>\s*', datei.read_text('utf-8'), re.S).groups()
            svg = f'{kopf}<defs>{FILTER}</defs><g id="form">{formen}</g><use href="#form" filter="url(#clay)"/></svg>\n'
            (HIER / ziel / datei.name).write_text(svg, 'utf-8')
            n += 1
    print(n, 'Symbole')
