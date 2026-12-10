import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../site/src/app';
import { ENTRIES } from '../site/src/registry';
import { ABSCHNITTE, ALLGEMEIN, aenderungenVon, geaendertIn, leseChangelog, semverVerstoesse, UNVEROEFFENTLICHT } from '../site/src/aenderungen';

// Änderungen je Baustein aus dem CHANGELOG (#197, DS36, KONZEPT-BAUSTEINE §6.10)
const BEISPIEL = `# Changelog

## [Unveröffentlicht]

### Geändert

- **Tabelle** sortiert jetzt stabil. \`EDX-UI:tabelle\`
- **Übernahme nötig:** Knopf «gefährlich» heisst jetzt \`danger\`.
  \`EDX-UI:button/varianten\`

## [0.4.0] – 2026-12-01

### Hinzugefügt

- Neuer Baustein \`EDX-UI:tabelle\` mit Folgezeile
  und zweiter Zeile.

## [0.3.0] – 2026-11-30

### Behoben

- Etwas. \`EDX-UI:allgemein\`
`;

describe('Änderungen für Module', () => {
    beforeAll(() => {
        window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    });

    it('liest Versionen, Arten, Kennungen und «Übernahme nötig»', () => {
        const a = leseChangelog(BEISPIEL);
        expect(a.map((x) => x.version)).toEqual([UNVEROEFFENTLICHT, '0.4.0', '0.3.0']);
        expect(a[0].eintraege).toHaveLength(2);
        expect(a[0].eintraege[1]).toMatchObject({ art: 'Geändert', seiten: ['button'], uebernahme: true });
        expect(a[1].eintraege[0].text).toBe('Neuer Baustein `EDX-UI:tabelle` mit Folgezeile und zweiter Zeile.');
        expect(a[1].datum).toBe('2026-12-01');
        expect(aenderungenVon('tabelle', a).map((e) => e.version)).toEqual([UNVEROEFFENTLICHT, '0.4.0']);
        expect(geaendertIn('button', a)).toBe(UNVEROEFFENTLICHT);
        expect(geaendertIn('dialog', a)).toBeUndefined();
        // Erwähnung im Fliesstext zählt nicht
        expect(leseChangelog('## [Unveröffentlicht]\n\n### Geändert\n\n- Regel «Übernahme nötig» erklärt. `EDX-UI:allgemein`\n')[0].eintraege[0].uebernahme).toBe(false);
    });

    it('SemVer streng: «Übernahme nötig» braucht Major (vor 1.0.0 Minor)', () => {
        const mit = (neu: string, alt: string) =>
            leseChangelog(`## [${neu}] – 2026-12-10\n\n### Geändert\n\n- **Übernahme nötig:** X. \`EDX-UI:button\`\n\n## [${alt}] – 2026-12-01\n`);
        expect(semverVerstoesse(mit('0.12.0', '0.11.0'))).toEqual([]);
        expect(semverVerstoesse(mit('0.11.1', '0.11.0'))).toEqual(['0.11.1']);
        expect(semverVerstoesse(mit('2.0.0', '1.4.0'))).toEqual([]);
        expect(semverVerstoesse(mit('1.5.0', '1.4.0'))).toEqual(['1.5.0']);
    });

    it('CHANGELOG: jeder neue Eintrag nennt eine gültige Kennung', () => {
        const ids = new Set([...ENTRIES.map((e) => e.id), ALLGEMEIN]);
        const neu = ABSCHNITTE.find((a) => a.version === UNVEROEFFENTLICHT)?.eintraege ?? [];
        const ohne = neu.filter((e) => e.seiten.length === 0).map((e) => e.text.slice(0, 60));
        expect(ohne, 'Einträge unter «Unveröffentlicht» ohne `EDX-UI:<seite>` (oder `EDX-UI:allgemein`)').toEqual([]);
        const unbekannt = ABSCHNITTE.flatMap((a) => a.eintraege.flatMap((e) => e.seiten)).filter((s) => !ids.has(s));
        expect(unbekannt, 'Kennungen ohne Seite in site/src/registry.ts').toEqual([]);
    });

    it('CHANGELOG: SemVer passt zu «Übernahme nötig»', () => {
        expect(semverVerstoesse()).toEqual([]);
    });

    it('Seitenkopf zeigt «Geändert in» und die Änderungen, Werkzeuge-Seite filtert', async () => {
        window.location.hash = '#/badges';
        render(<App />);
        expect((await screen.findAllByText('Geändert in')).length).toBeGreaterThan(0);
        // nach «release.py set» ist «Unveröffentlicht» leer: dann steht die Version als Link da
        const stand = geaendertIn('badges');
        expect(screen.getAllByText(stand === UNVEROEFFENTLICHT ? 'noch nicht veröffentlicht' : stand!).length).toBeGreaterThan(0);
        expect(screen.getByText(/^Änderungen \(\d+\)/)).toBeInTheDocument();
    });

    it('Seite «Änderungen für Module» listet Einträge und filtert nach «Übernahme nötig»', async () => {
        window.location.hash = '#/aenderungen';
        render(<App />);
        const neueste = ABSCHNITTE.find((a) => a.eintraege.length > 0)!;
        const titel = neueste.version === UNVEROEFFENTLICHT ? 'Unveröffentlicht' : neueste.version;
        expect(await screen.findByRole('heading', { name: (n) => n.startsWith(titel) })).toBeInTheDocument();
        await userEvent.click(screen.getByRole('switch', { name: 'Nur «Übernahme nötig»' }));
        const keine = ABSCHNITTE.every((a) => a.eintraege.every((e) => !e.uebernahme));
        if (keine) expect(screen.getByText('Keine Einträge.')).toBeInTheDocument();
    });
});
