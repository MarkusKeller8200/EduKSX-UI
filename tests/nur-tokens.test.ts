// Alle Bausteine nur über Tokens formatieren (#193, DS34): keine festen Farben, keine Tailwind-Palette, keine
// Schriftgrösse in px, keine eigenen Style-Blöcke. Werte stehen in tokens/tokens.json → tokens.css/theme.css.
const dateien = import.meta.glob(['../src/components/*.tsx', '../src/components/*.ts', '../src/lib/*.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
}) as Record<string, string>;

/** Kommentare entfernen, damit Issue-Verweise wie «#193» nicht als Farbe zählen. */
const ohneKommentare = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

const REGELN: Record<string, RegExp> = {
    'feste Farbe (#rrggbb)': /#[0-9a-fA-F]{3,8}\b/g,
    'Tailwind-Palette statt Token': new RegExp(
        String.raw`\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|decoration|divide|accent|caret|shadow)-` +
            String.raw`(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}|white|black)\b`,
        'g',
    ),
    'Schriftgrösse in px statt text-2xs … text-3xl': /\btext-\[\d+(?:\.\d+)?px\]/g,
    'eigener Style-Block': /<style[\s>]/g,
};

/** Begründete Ausnahmen: @page lässt sich nicht an einen Baustein binden (Druckdatum dynamisch, Stundenplan quer). */
const AUSNAHMEN: Record<string, string[]> = {
    'eigener Style-Block': ['print.tsx', 'timetable.tsx'],
};

describe('Bausteine nur über Tokens (#193, DS34)', () => {
    it('prüft alle Bausteine', () => {
        expect(Object.keys(dateien).length).toBeGreaterThan(80);
    });

    for (const [regel, muster] of Object.entries(REGELN)) {
        it(regel, () => {
            const treffer = Object.entries(dateien)
                .filter(([f]) => !f.endsWith('.data.ts') && !(AUSNAHMEN[regel] ?? []).some((a) => f.endsWith('/' + a)))
                .flatMap(([f, text]) => [...new Set(ohneKommentare(text).match(muster) ?? [])].map((m) => `${f.split('/').pop()}: ${m}`));
            expect(treffer).toEqual([]);
        });
    }
});
