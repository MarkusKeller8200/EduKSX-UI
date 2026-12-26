import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { leseChangelog } from '../site/src/aenderungen';
import { App } from '../site/src/app';
import { MODULE, uebernahmen } from '../site/src/uebernahmen';
import { _zuruecksetzen } from '../site/src/versionen';

const LOG = leseChangelog(`## [Unveröffentlicht]

- **Übernahme nötig:** kommt erst. \`EDX-UI:button\`

## [0.15.0] – 2026-12-25

- **Übernahme nötig:** eins. \`EDX-UI:button\` \`EDX-UI:dialog\`
- Nur neu. \`EDX-UI:button\`
- **Übernahme nötig:** zwei. \`EDX-UI:button\`

## [0.14.0] – 2026-12-24

- **Übernahme nötig:** drei. \`EDX-UI:dialog\`
`);
const verwendung = { button: [{ modul: 'A', seite: 'x.tsx' }, { modul: 'A', seite: 'y.tsx' }], dialog: [{ modul: 'A', seite: 'x.tsx' }, { modul: 'B', seite: 'z.tsx' }] };
const module = { A: { version: '0.14.0', seit: {} }, B: { version: null, seit: { dialog: '0.14.0' } } };

describe('Überarbeitung nur bei «Übernahme nötig» (#420, KONZEPT-BAUSTEINE §6.4)', () => {
    it('ein Punkt je Modul und veröffentlichte Änderung, nicht je Datei', () => {
        const stand = { button: { versionen: [], uebernahmen: [{ modul: 'A', aenderung: '0.15.0/button-2', erledigtAm: '26.12.2026' }] } };
        const p = uebernahmen({ stand, verwendung }, LOG, module);
        expect(p.map((x) => [x.modul, x.aenderung, x.erledigt, x.versionVorhanden])).toEqual([
            ['A', '0.15.0/button', false, false],
            ['B', '0.15.0/button', false, undefined],
            ['A', '0.15.0/button-2', true, false],
            ['A', '0.14.0/dialog', false, true], // B verwendet den Dialog erst seit 0.14.0
        ]);
        expect(p[0]).toMatchObject({ bausteine: ['button', 'dialog'], dateien: ['x.tsx', 'y.tsx'] });
        expect(p[1]).toMatchObject({ bausteine: ['dialog'], dateien: ['z.tsx'] });
    });

    it('hakt auf «Freigaben & Status» ein ganzes Modul nach einer Rückfrage ab und öffnet einzelne wieder', async () => {
        _zuruecksetzen();
        const nutzt = [{ modul: 'Registry', seite: 'start.tsx' }];
        const daten = { schreiben: true, person: 'Test', stand: {}, verwendung: { button: nutzt, 'app-footer': nutzt } };
        const erwartet = uebernahmen(daten).filter((p) => p.modul === 'Registry');
        expect(erwartet.length).toBeGreaterThan(1);
        expect(MODULE).toHaveProperty('Registry');
        const gesendet: { punkte: { key: string; modul: string; aenderung: string }[]; erledigt: boolean }[] = [];
        let kaputt = true;
        const original = globalThis.fetch;
        globalThis.fetch = vi.fn(async (url: RequestInfo | URL, opt?: RequestInit) => {
            const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });
            if (String(url) === '/api/prototypen') return json(daten);
            if (String(url) !== '/api/prototypen/uebernahmen') return json({}, 404);
            if (kaputt) return json({ fehler: 'Speicher voll.' }, 400);
            const body = JSON.parse(String(opt?.body)) as (typeof gesendet)[number];
            gesendet.push(body);
            const stand: Record<string, { versionen: never[]; uebernahmen: { modul: string; aenderung: string; erledigtAm: string }[] }> = {};
            for (const { key, ...u } of body.punkte) {
                const r = (stand[key] ??= { versionen: [], uebernahmen: [] });
                if (body.erledigt) r.uebernahmen.push({ ...u, erledigtAm: '26.12.2026' });
            }
            return json({ stand });
        }) as typeof fetch;
        try {
            const user = userEvent.setup();
            window.location.hash = '/freigaben';
            render(<App />);
            await user.click(await screen.findByRole('button', { name: 'Registry: alle abhaken' }));
            const dialog = screen.getByRole('alertdialog');
            expect(dialog).toHaveTextContent(`Registry: ${erwartet.length} Änderungen abhaken?`);
            await user.click(within(dialog).getByRole('button', { name: 'Abhaken' }));
            expect(await within(dialog).findByText('Speicher voll.')).toBeInTheDocument(); // Rückfrage bleibt offen
            kaputt = false;
            await user.click(within(dialog).getByRole('button', { name: 'Abhaken' }));
            const registry = screen.getByRole('region', { name: 'Registry' });
            expect(await within(registry).findByText(`Erledigt (${erwartet.length})`)).toBeInTheDocument();
            expect(gesendet[0]).toEqual({ punkte: erwartet.map(({ key, modul, aenderung }) => ({ key, modul, aenderung })), erledigt: true });
            expect(within(registry).queryByRole('button', { name: 'Registry: alle abhaken' })).toBeNull();
            await user.click(within(registry).getByText(`Erledigt (${erwartet.length})`));
            await user.click(within(registry).getAllByRole('checkbox')[0]!);
            await waitFor(() => expect(gesendet).toHaveLength(2));
            expect(gesendet[1]!.erledigt).toBe(false);
            expect(gesendet[1]!.punkte).toHaveLength(1);
            expect(await within(registry).findByRole('button', { name: 'Registry: alle abhaken' })).toBeInTheDocument();
        } finally {
            globalThis.fetch = original;
            _zuruecksetzen();
        }
    });
});
