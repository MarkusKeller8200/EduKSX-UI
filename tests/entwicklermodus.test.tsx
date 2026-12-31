import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
// @ts-expect-error – ohne @types/node
import { readdirSync, readFileSync } from 'node:fs';
// @ts-expect-error – .mjs ohne Typen
import { DATEI_ZU_BAUSTEIN } from '../scripts/verwendung.mjs';
import { ENTRIES, titelMitCode } from '../site/src/registry';
import { Button } from '../src/components/button';
import { Dialog } from '../src/components/dialog';
import { DEVELOPER_MODE_EVENT, DEVELOPER_MODE_KEY, DeveloperMode, developerModeCommands } from '../src/components/developer-mode';
import { BAUSTEIN_TITEL } from '../src/inspector-titel';

const ORDNER = 'src/components/';
const QUELLEN: [string, string][] = readdirSync(ORDNER)
    .filter((f: string) => f.endsWith('.tsx'))
    .map((f: string) => [f.replace('.tsx', ''), readFileSync(ORDNER + f, 'utf8')]);

/** Sichtbare Bausteine ohne eigenes `data-edx`, mit Grund. Neue Bausteine gehören nicht hierher, sondern erhalten eine Kennung. */
const OHNE_KENNUNG: Record<string, string> = {
    PendingBadge: 'ist ein Badge und trägt dessen Kennung',
    StatusBadge: 'ist ein ValueBadge und trägt dessen Kennung',
    SearchField: 'ist eine InputGroup und trägt deren Kennung',
    MoreMenu: 'ist ein DropdownMenu und trägt dessen Kennung',
    IconButton: 'ist ein Button mit Tooltip und trägt deren Kennungen',
    GlossaryProvider: 'zeichnet selbst nichts',
    TermText: 'zeichnet Text mit TermTrigger, der die Kennung trägt',
    LineChart: 'liegt in ChartFrame, der die Kennung trägt',
    Term: 'zeichnet TermTrigger, der die Kennung trägt',
    HeaderTools: 'reiht die Werkzeuge der Kopfzeile auf, jedes trägt seine eigene Kennung',
    DeveloperMode: 'Anzeige selbst, wird nie gemessen',
};

/** Zweite Seite einer Datei, die zwei Bausteine enthält. */
const ZWEITE_SEITE: Record<string, string> = { menu: 'kontextmenue', combobox: 'mehrfachauswahl' };

/** Exportierte Funktionen mit grossem Anfangsbuchstaben samt Quelltext bis zur nächsten Deklaration der obersten Ebene. */
function bausteine(quelle: string): [string, string][] {
    return quelle
        .split(/\n(?=(?:export |function |const |type |class |\/\*\*))/)
        .flatMap((teil) => {
            const m = /^export function ([A-Z]\w*)/.exec(teil);
            return m ? [[m[1], teil] as [string, string]] : [];
        });
}

describe('Kennung an den Bausteinen (#280, DS39)', () => {
    it('jeder sichtbare Baustein trägt data-edx oder steht begründet in der Ausnahmeliste', () => {
        const ohne = QUELLEN.flatMap(([, q]) => bausteine(q))
            .filter(([, teil]) => !teil.includes('data-edx='))
            .map(([name]) => name)
            .filter((name) => !name.endsWith('Symbol'));
        expect(ohne.sort()).toEqual(Object.keys(OHNE_KENNUNG).sort());
    });

    it('jeder Teil mit data-slot trägt auch data-edx (sonst gälte er als Baustein des Moduls)', () => {
        const fehlt = QUELLEN.flatMap(([datei, q]) =>
            [...q.matchAll(/<([a-z]\w*)(?=\s)((?:(?!<[a-zA-Z/]).)*?)data-slot="([^"]+)"/gs)].filter((m) => !m[2].includes('data-edx=')).map((m) => `${datei}: ${m[3]}`),
        );
        expect(fehlt).toEqual([]);
    });

    it('jede Kennung gehört zur Datei und zu einer Seite der Testseite', () => {
        const seiten = new Set(ENTRIES.map((e) => e.id));
        for (const [datei, q] of QUELLEN) {
            for (const [, id] of q.matchAll(/data-edx="([^"]*)"/g)) {
                expect(seiten, `${datei}: ${id}`).toContain(id);
                const erwartet = ZWEITE_SEITE[datei] === id ? id : DATEI_ZU_BAUSTEIN[datei];
                expect(id, datei).toBe(erwartet);
            }
        }
    });

    it('die Namen der Anzeige stimmen mit der Testseite überein und decken jede Kennung ab', () => {
        for (const [id, titel] of Object.entries(BAUSTEIN_TITEL)) {
            const e = ENTRIES.find((x) => x.id === id);
            expect(e && titelMitCode(e), id).toBe(titel);
        }
        const genutzt = new Set(QUELLEN.flatMap(([, q]) => [...q.matchAll(/data-edx="([^"]*)"/g)].map((m) => m[1])));
        expect([...genutzt].filter((id) => !(id in BAUSTEIN_TITEL))).toEqual([]);
    });

    it('ein Knopf hat die Kennung im HTML', () => {
        render(<Button>Speichern</Button>);
        expect(screen.getByRole('button', { name: 'Speichern' })).toHaveAttribute('data-edx', 'button');
    });
});

describe('Entwicklermodus (#281, DS39)', () => {
    const schreiben = vi.fn((_text: string) => Promise.resolve());
    const schalten = () => fireEvent(window, new Event(DEVELOPER_MODE_EVENT));
    const leiste = () => screen.findByRole('group', { name: 'UI-Bausteine anzeigen' });

    beforeEach(() => {
        window.sessionStorage.clear();
        schreiben.mockClear();
        // jsdom hat kein Layout: feste Fläche, damit Bausteine als sichtbar gelten
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 10, top: 100, width: 200, height: 40, right: 210, bottom: 140, x: 10, y: 100, toJSON: () => ({}) });
        Element.prototype.scrollIntoView = vi.fn();
    });
    afterEach(() => vi.restoreAllMocks());

    function Seite({ allowed = true, onKlick }: { allowed?: boolean; onKlick?: () => void }) {
        return (
            <>
                <Button onClick={onKlick}>Speichern</Button>
                <div data-slot="stundenkarte">Geheimer Inhalt</div>
                <DeveloperMode allowed={allowed} />
            </>
        );
    }

    it('ohne Freigabe: kein Befehl, keine Anzeige, auch nicht mit gemerktem Zustand', async () => {
        expect(developerModeCommands(false)).toEqual([]);
        window.sessionStorage.setItem(DEVELOPER_MODE_KEY, 'rahmen');
        render(<Seite allowed={false} />);
        schalten();
        await new Promise((r) => setTimeout(r, 50));
        expect(document.querySelector('[data-edx-inspector]')).toBeNull();
    });

    it('Befehl schaltet ein und aus; der Zustand gilt nur im Tab', async () => {
        render(<Seite />);
        expect(document.querySelector('[data-edx-inspector]')).toBeNull();
        developerModeCommands(true)[0].onSelect();
        await leiste();
        expect(window.sessionStorage.getItem(DEVELOPER_MODE_KEY)).toBe('hover');
        expect(window.localStorage.getItem(DEVELOPER_MODE_KEY)).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Beenden' }));
        expect(document.querySelector('[data-edx-inspector]')).toBeNull();
        expect(window.sessionStorage.getItem(DEVELOPER_MODE_KEY)).toBeNull();
    });

    it('Hover und Fokus zeigen Kennung, Name, Teil und Variante, aber keinen Inhalt', async () => {
        render(<Seite />);
        schalten();
        await leiste();
        fireEvent.pointerOver(screen.getByRole('button', { name: 'Speichern' }));
        const ebene = document.querySelector<HTMLElement>('[data-edx-inspector]')!;
        expect(await within(ebene).findByText('EDX-UI:button')).toBeInTheDocument();
        fireEvent.pointerOver(screen.getByText('Geheimer Inhalt'));
        expect(await within(ebene).findByText('Modul: stundenkarte')).toBeInTheDocument();
        expect(ebene).not.toHaveTextContent('Geheimer Inhalt');
        expect(ebene).toHaveClass('pointer-events-none');
        expect(ebene).toHaveAttribute('data-print', 'hide');
    });

    it('Rahmen: ausgezogen für @eduksx/ui, gestrichelt für das Modul', async () => {
        window.sessionStorage.setItem(DEVELOPER_MODE_KEY, 'rahmen');
        render(<Seite />);
        await leiste();
        const rahmen = [...document.querySelectorAll('[data-edx-rahmen]')];
        expect(rahmen).toHaveLength(2);
        expect(rahmen.filter((r) => r.classList.contains('border-dashed'))).toHaveLength(1);
    });

    it('Alt+Klick kopiert und bedient das Modul nicht; ein normaler Klick schon', async () => {
        const klick = vi.fn();
        const user = userEvent.setup();
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: schreiben } });
        render(<Seite onKlick={klick} />);
        schalten();
        await leiste();
        const knopf = screen.getByRole('button', { name: 'Speichern' });
        fireEvent.click(knopf, { altKey: true });
        expect(await screen.findByText('EDX-UI:button kopiert')).toBeInTheDocument();
        expect(schreiben).toHaveBeenCalledWith('EDX-UI:button');
        expect(klick).not.toHaveBeenCalled();
        await user.click(knopf);
        expect(klick).toHaveBeenCalledTimes(1);
    });

    it('Liste: mit der Tastatur bedienbar, mit Anzahl', async () => {
        render(<Seite />);
        schalten();
        const l = await leiste();
        const listenKnopf = within(l).getByRole('button', { name: 'Liste' });
        listenKnopf.focus();
        await userEvent.keyboard('{Enter}');
        const bereich = await screen.findByRole('region', { name: 'Bausteine dieser Seite' });
        expect(within(bereich).getByRole('heading')).toHaveTextContent('2 Bausteine auf dieser Seite, 2 verschiedene');
        within(bereich).getByRole('button', { name: 'EDX-UI:button zeigen' }).focus();
        await userEvent.keyboard('{Enter}');
        expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
        await waitFor(() => expect(document.querySelector('[data-edx-aktiv]')).not.toBeNull());
    });

    it('bleibt neben einem offenen Dialog bestehen', async () => {
        render(
            <>
                <Seite />
                <Dialog open onOpenChange={() => undefined} title="Raum">
                    Inhalt
                </Dialog>
            </>,
        );
        schalten();
        expect(await leiste()).toBeInTheDocument();
    });
});
