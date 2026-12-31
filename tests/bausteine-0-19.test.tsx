import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { Mock } from 'vitest';
import { AppearanceButton, CommandPaletteButton, SideNav, Sitemap, buildSitemap, colorSchemeInitScript, useViewAlign, useViewAlignInHeader, type NavGroup } from '../src';
import {
    DatabaseSchema,
    EditSheet,
    EntrySwitch,
    EnvironmentVariables,
    HeaderTools,
    LoginProviders,
    PageAccess,
    RouterLinks,
    StepUpDialog,
    installBackGuard,
    neighbours,
    pagesFromNav,
    useLeaveGuard,
    useStepUp,
    type EnvironmentVariable,
    type PageAccessEntry,
    type SchemaTable,
} from '../src/experimental';
import { CalendarView, type CalendarEvent } from '../src/components/calendar';
import { SCHEMA_BOX, schemaLayout } from '../src/lib/schema-layout';
import { expectAccessible } from './a11y';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

/** Tut so, als wäre der Bildschirm ein Handy bzw. ein Desktop. */
const handy = (ja: boolean) => {
    const vorher = window.matchMedia;
    vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ ...vorher(q), matches: ja && q.includes('40rem'), addEventListener: () => undefined, removeEventListener: () => undefined }));
};

describe('Tastendruck ohne Taste (#464)', () => {
    it('Suche und Seitenleiste vertragen ein keydown ohne `key` (Passwortmanager)', () => {
        const fehler = vi.fn();
        window.addEventListener('error', fehler);
        render(
            <>
                <CommandPaletteButton items={[]} />
                <SideNav groups={[{ id: 'a', label: 'Start', href: '/' }]} />
            </>,
        );
        const e = new Event('keydown');
        act(() => void window.dispatchEvent(e));
        window.removeEventListener('error', fehler);
        expect(fehler).not.toHaveBeenCalled();
    });
});

describe('Vorgabe der Schule gegen eigene Wahl (#467)', () => {
    it('eigene Wahl «an» hebt die Vorgabe «reduziert» schon beim Laden auf', () => {
        const h = document.documentElement;
        h.setAttribute('data-bewegung', 'reduziert');
        h.setAttribute('data-transparenz', 'aus');
        localStorage.setItem('eduksx:bewegung', 'an');
        localStorage.setItem('eduksx:transparenz', 'an');
        // eslint-disable-next-line no-new-func
        new Function(colorSchemeInitScript())();
        expect(h).not.toHaveAttribute('data-bewegung');
        expect(h).not.toHaveAttribute('data-transparenz');
    });
});

describe('Sitemap: Einstieg zu Seiten mit Platzhalter (#465)', () => {
    const MENUE: NavGroup[] = [{ id: 'p', label: 'Personen', items: [{ id: 'k', label: 'Klassen', href: '/klassen' }] }];
    const SEITEN = { k: [{ path: '/klassen/{klasse}', label: 'Klasse', reach: 'link' as const }] };
    it('verlinkt die letzte Seite davor und sagt, was sich öffnet', () => {
        render(<Sitemap sections={buildSitemap(MENUE, SEITEN)} />);
        const link = screen.getByRole('link', { name: 'Klasse' });
        expect(link).toHaveAttribute('href', '/klassen');
        expect(link).toHaveAccessibleDescription(expect.stringContaining('öffnet «Klassen»'));
    });
    it('lässt sich abschalten', () => {
        render(<Sitemap sections={buildSitemap(MENUE, SEITEN, { entryLinks: false })} />);
        expect(screen.queryByRole('link', { name: 'Klasse' })).toBeNull();
    });
});

describe('Ausrichtung als Vorgabe der Schule (#466)', () => {
    it('gilt ohne eigene Wahl; eigene Wahl geht vor, `null` kehrt zur Vorgabe zurück', () => {
        const { result } = renderHook(() => useViewAlign(undefined, 'center'));
        expect(result.current[0]).toBe('center');
        act(() => result.current[1]('auto'));
        expect(result.current[0]).toBe('auto');
        act(() => result.current[1](null));
        expect(result.current[0]).toBe('center');
        expect(localStorage).toHaveLength(0);
    });
    it('«in der Kopfzeile zeigen» lässt sich gegen die Vorgabe ausschalten', () => {
        const { result } = renderHook(() => useViewAlignInHeader(undefined, true));
        expect(result.current[0]).toBe(true);
        act(() => result.current[1](false));
        expect(result.current[0]).toBe(false);
    });
    it('AppearanceButton zeigt die Vorgabe im Fenster', async () => {
        render(<AppearanceButton defaults={{ theme: 'eduksx', density: 'normal', reduceMotion: false, reduceTransparency: false, stil: 'klassisch', moduleSymbols: 'stil', align: 'start' }} />);
        await userEvent.click(screen.getByRole('button', { name: 'Erscheinungsbild' }));
        expect(within(screen.getByRole('dialog')).getByRole('radio', { name: /Links/ })).toBeChecked();
    });
});

describe('Kalender: Wünsche aus dem Planner (#483)', () => {
    const TAG = '2027-03-15';
    const termine: CalendarEvent[] = [1, 2, 3, 4, 5].map((n) => ({ id: String(n), title: `Termin ${n}`, date: TAG, start: `0${n + 3}:00`, end: `0${n + 3}:15` }));
    const basis = { date: TAG, onDateChange: () => undefined, onViewChange: () => undefined, events: termine, today: TAG };
    it('Monat zeigt auf Wunsch alle Termine des Tags', () => {
        const { rerender } = render(<CalendarView {...basis} view="monat" />);
        expect(screen.queryByText(/Termin 5/)).toBeNull();
        rerender(<CalendarView {...basis} view="monat" monthEvents="all" />);
        expect(screen.getAllByText(/Termin 5/)).not.toHaveLength(0);
    });
    it('Monat mit allen Terminen: umbrechende Titel stehen unter den Balken, nicht dazwischen', () => {
        const events: CalendarEvent[] = [
            { id: 'A', title: 'Balken A', date: '2026-12-07', endDate: '2026-12-08' },
            { id: 'B', title: 'Balken B', date: '2026-12-08', endDate: '2026-12-10' },
            { id: 'L', title: 'Ein langer Titel', date: '2026-12-09', start: '08:00', end: '09:00' },
        ];
        const plaetze = (monthEvents?: 'all') => {
            const { container, unmount } = render(<CalendarView {...basis} date="2026-12-09" view="monat" events={events} monthEvents={monthEvents} />);
            const zelle = [...container.querySelectorAll('td')].find((z) => z.textContent?.includes('Ein langer Titel'))!;
            const texte = [...zelle.querySelector('.space-y-0\\.5')!.children].map((x) => (x.textContent?.includes('langer') ? 'Termin' : x.textContent ? 'Balken' : 'leer'));
            unmount();
            return texte;
        };
        expect(plaetze()).toEqual(['Termin', 'Balken']);
        expect(plaetze('all')).toEqual(['leer', 'Balken', 'Termin']);
    });
    it('ohne `onEventSelect` sind Termine Text, keine Knöpfe', () => {
        render(<CalendarView {...basis} view="woche" />);
        expect(screen.queryByRole('button', { name: /Termin 1/ })).toBeNull();
        expect(screen.getAllByText(/Termin 1/)).not.toHaveLength(0);
    });
    it('nur Termine, die sich überschneiden, teilen sich die Breite', () => {
        const e = (id: string, start: string, end: string): CalendarEvent => ({ id, title: id, date: TAG, start, end });
        const { container } = render(<CalendarView {...basis} view="tag" events={[e('C', '14:00', '15:00'), e('A', '08:00', '09:00'), e('B', '13:30', '16:00')]} />);
        const breite = (t: string) => [...container.querySelectorAll<HTMLElement>('[style*="width"]')].find((x) => x.textContent?.includes(t))!.style.width;
        expect([breite('A'), breite('B'), breite('C')]).toEqual(['calc(100% - 4px)', 'calc(50% - 4px)', 'calc(50% - 4px)']);
    });
    it('bietet nur die gewählten Ansichten an und lässt den Kopf weg', () => {
        const { rerender } = render(<CalendarView {...basis} view="woche" views={['tag', 'woche']} />);
        expect(screen.queryByRole('button', { name: 'Jahr' })).toBeNull();
        rerender(<CalendarView {...basis} view="woche" header={false} />);
        expect(screen.queryByRole('button', { name: /Heute/ })).toBeNull();
    });
});

describe('Links ohne Neuladen (#474)', () => {
    const visit = vi.fn();
    beforeEach(() => visit.mockClear());
    const seite = () =>
        render(
            <RouterLinks visit={visit} ignore={(a) => a.pathname.startsWith('/api/')}>
                <a href="/klassen?s=2#liste">Klassen</a>
                <a href="/klassen" target="_blank">Neuer Tab</a>
                <a href="/liste.csv" download>Download</a>
                <a href="https://www.example.org/">Fremd</a>
                <a href="/api/docs">API</a>
                <a href="#ziel">Zum Inhalt</a>
                <h2 id="ziel">Ziel</h2>
            </RouterLinks>,
        );
    /** `true`: Der Browser öffnet selbst */
    const browser = (name: string, taste = {}) => {
        let offen = false;
        const stop = (e: Event) => {
            offen = !e.defaultPrevented;
            e.preventDefault();
        };
        window.addEventListener('click', stop, { once: true });
        fireEvent.click(screen.getByRole('link', { name }), taste);
        return offen;
    };
    it('öffnet eigene Seiten über den Router', () => {
        seite();
        expect(browser('Klassen')).toBe(false);
        expect(visit).toHaveBeenCalledExactlyOnceWith('/klassen?s=2#liste');
    });
    it.each([
        ['Neuer Tab', {}],
        ['Download', {}],
        ['Fremd', {}],
        ['API', {}],
        ['Klassen', { ctrlKey: true }],
        ['Klassen', { metaKey: true }],
        ['Klassen', { shiftKey: true }],
        ['Klassen', { button: 1 }],
    ])('%s %o bleibt beim Browser', (name, taste) => {
        seite();
        expect(browser(name, taste)).toBe(true);
        expect(visit).not.toHaveBeenCalled();
    });
    it('Anmeldung über Ident und andere Anbieter bleibt beim Browser, weil sie nach aussen weiterleitet', () => {
        render(
            <RouterLinks visit={visit}>
                <LoginProviders providers={[{ id: 'ident', label: 'Mit Ident anmelden', href: '/auth/ident' }]} />
            </RouterLinks>,
        );
        expect(browser('Mit Ident anmelden')).toBe(true);
        expect(visit).not.toHaveBeenCalled();
    });
    it('springt auf derselben Seite ohne Aufruf und ohne neuen Eintrag im Verlauf, mit Fokus am Ziel', () => {
        seite();
        const gehoert = vi.fn();
        window.addEventListener('hashchange', gehoert, { once: true });
        const laenge = history.length;
        expect(browser('Zum Inhalt')).toBe(false);
        expect(visit).not.toHaveBeenCalled();
        expect(location.hash).toBe('#ziel');
        expect(history.length).toBe(laenge);
        expect(gehoert).toHaveBeenCalledOnce();
        expect(screen.getByRole('heading', { name: 'Ziel' })).toHaveFocus();
        history.replaceState(null, '', location.pathname);
    });
});

describe('Rückfrage bei Zurück und Vor (#477)', () => {
    let weg: () => void;
    let router: Mock<(seite?: string) => void>;
    const lauschen = () => router(history.state?.seite);
    beforeEach(() => {
        weg = installBackGuard();
        router = vi.fn<(seite?: string) => void>();
        // wie der Router eines Moduls: nach der Sperre angemeldet
        window.addEventListener('popstate', lauschen);
        history.replaceState({ seite: 'Liste' }, '', '/liste');
        history.pushState({ seite: 'Formular' }, '', '/formular');
    });
    afterEach(() => {
        weg();
        window.removeEventListener('popstate', lauschen);
        history.replaceState(null, '', '/');
    });
    function Formular({ dirty, onDiscard }: { dirty: boolean; onDiscard?: () => void }) {
        const { leave, question } = useLeaveGuard({ dirty, onDiscard });
        return (
            <>
                <button onClick={() => leave(() => router('Link'))}>Übersicht</button>
                {question}
            </>
        );
    }
    it.each(['Link über RouterLinks', 'Suche der Kopfzeile'])('%s: fragt mit offenen Eingaben, danach geht es weiter', async (weg) => {
        const visit = vi.fn();
        const seite = (dirty: boolean) => (
            <RouterLinks visit={visit}>
                <a href="/klassen">Klassen</a>
                <HeaderTools pages={[{ label: 'Klassen', href: '/klassen' }]} onNavigate={visit} />
                <Formular dirty={dirty} />
            </RouterLinks>
        );
        const los = async () => {
            if (weg.startsWith('Link')) return userEvent.click(screen.getByRole('link', { name: 'Klassen' }));
            await userEvent.click(screen.getByRole('button', { name: /Suchen/ }));
            await userEvent.keyboard('klassen{Enter}');
        };
        const { rerender } = render(seite(true));
        await los();
        const frage = await screen.findByRole('alertdialog', { name: 'Änderungen verwerfen?' });
        expect(visit).not.toHaveBeenCalled();
        await userEvent.click(within(frage).getByRole('button', { name: 'Verwerfen' }));
        await waitFor(() => expect(visit).toHaveBeenCalledExactlyOnceWith('/klassen'));
        rerender(seite(false));
        await los();
        await waitFor(() => expect(visit).toHaveBeenCalledTimes(2));
        expect(screen.queryByRole('alertdialog')).toBeNull();
    });
    it('fragt mit offenen Eingaben und bleibt bis dahin auf der Seite', async () => {
        const verworfen = vi.fn();
        render(<Formular dirty onDiscard={verworfen} />);
        act(() => history.back());
        const frage = await screen.findByRole('alertdialog', { name: 'Änderungen verwerfen?' });
        expect(location.pathname).toBe('/formular');
        expect(router).not.toHaveBeenCalled();
        await userEvent.click(within(frage).getByRole('button', { name: 'Verwerfen' }));
        await waitFor(() => expect(router).toHaveBeenCalledExactlyOnceWith('Liste'));
        expect(location.pathname).toBe('/liste');
        expect(verworfen).toHaveBeenCalledOnce();
    });
    it('«Weiter bearbeiten» bleibt, das nächste «Zurück» fragt wieder', async () => {
        render(<Formular dirty />);
        for (let i = 0; i < 2; i++) {
            act(() => history.back());
            await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Weiter bearbeiten' }));
            expect(location.pathname).toBe('/formular');
        }
        expect(router).not.toHaveBeenCalled();
    });
    it('ohne Navigation API erkennt sie «Vor» am Ende des Verlaufs', async () => {
        history.back();
        await waitFor(() => expect(location.pathname).toBe('/liste'));
        router.mockClear();
        render(<Formular dirty />);
        act(() => history.forward());
        const frage = await screen.findByRole('alertdialog');
        expect(location.pathname).toBe('/liste');
        await userEvent.click(within(frage).getByRole('button', { name: 'Verwerfen' }));
        await waitFor(() => expect(router).toHaveBeenCalledExactlyOnceWith('Formular'));
    });
    it('ohne Änderungen keine Rückfrage', async () => {
        render(<Formular dirty={false} />);
        act(() => history.back());
        await waitFor(() => expect(router).toHaveBeenCalledWith('Liste'));
        expect(screen.queryByRole('alertdialog')).toBeNull();
    });
    it('gilt auch im Eingabefenster', async () => {
        render(
            <EditSheet open onOpenChange={() => undefined} title="Frist" dirty onSave={() => undefined}>
                <input aria-label="Neue Frist" />
            </EditSheet>,
        );
        act(() => history.back());
        expect(await screen.findByRole('alertdialog', { name: 'Änderungen verwerfen?' })).toBeInTheDocument();
        expect(location.pathname).toBe('/formular');
    });
});

describe('Eintrag wechseln (#478)', () => {
    const KLASSEN = ['1a', '1b', '2a'].map((n) => ({ id: n, name: `Klasse ${n}` }));
    function Wechsel() {
        const [jetzt, setJetzt] = useState('1b');
        return <EntrySwitch entries={KLASSEN} current={jetzt} onSelect={setJetzt} label="Klasse wechseln" listLabel="Klassen" />;
    }
    it('folgt der Reihenfolge der Liste und sperrt am Rand, ohne den Fokus zu verlieren', async () => {
        render(<Wechsel />);
        const weiter = screen.getByRole('button', { name: 'Nächster Eintrag: Klasse 2a' });
        weiter.focus();
        await userEvent.keyboard('{Enter}');
        expect(weiter).toHaveAccessibleName('Kein nächster Eintrag');
        expect(weiter).toHaveAttribute('aria-disabled', 'true');
        expect(weiter).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        expect(screen.getByRole('button', { name: 'Vorheriger Eintrag: Klasse 1b' })).toBeInTheDocument();
    });
    it('Auswahl aller Einträge mit der Tastatur', async () => {
        render(<Wechsel />);
        screen.getByRole('button', { name: 'Klasse wechseln' }).focus();
        await userEvent.keyboard('{Enter}');
        expect(within(screen.getByRole('menu', { name: 'Klassen' })).getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Klasse 1a', 'Klasse 1b (geöffnet)', 'Klasse 2a']);
        await userEvent.keyboard('{Enter}');
        expect(screen.getByRole('button', { name: 'Kein vorheriger Eintrag' })).toBeInTheDocument();
        await expectAccessible();
    });
    it('mit weniger als zwei Einträgen erscheint nichts; unbekannter Eintrag hat keine Nachbarn', () => {
        const { container } = render(<EntrySwitch entries={KLASSEN.slice(0, 1)} current="1a" onSelect={() => undefined} />);
        expect(container).toBeEmptyDOMElement();
        expect(neighbours(KLASSEN, 'x')).toEqual({ previous: null, next: null });
    });
});

describe('Erneute Bestätigung (#476)', () => {
    type Antwort = { stand: number };
    function Seite({ pruefen, senden, ergebnis }: { pruefen: (code: string) => string | void | Promise<string | void>; senden: () => Promise<Antwort>; ergebnis: (a: Antwort | null) => void }) {
        const stepUp = useStepUp();
        return (
            <>
                <input aria-label="Bemerkung" />
                <button onClick={async () => ergebnis(await stepUp.run(senden, (a) => a.stand === 423))}>Löschen</button>
                <StepUpDialog {...stepUp.dialog} onConfirm={({ code }) => pruefen(code)} />
            </>
        );
    }
    const oeffnen = async () => {
        await userEvent.type(screen.getByLabelText('Bemerkung'), 'bleibt stehen');
        await userEvent.click(screen.getByRole('button', { name: 'Löschen' }));
        return screen.findByRole('dialog', { name: 'Mit zweitem Faktor bestätigen' });
    };
    it('falscher Code: Meldung im Fenster, Feld leer; richtiger Code: Aktion genau einmal wiederholt, Eingaben und Fokus da', async () => {
        const speicher = vi.spyOn(Storage.prototype, 'setItem');
        const senden = vi.fn<() => Promise<Antwort>>().mockResolvedValueOnce({ stand: 423 }).mockResolvedValue({ stand: 204 });
        const ergebnis = vi.fn();
        render(<Seite pruefen={(c) => (c === '123456' ? undefined : 'Der Code stimmt nicht.')} senden={senden} ergebnis={ergebnis} />);
        const fenster = await oeffnen();
        expect(fenster).toHaveAccessibleDescription(/geht es von selbst weiter/);
        await userEvent.type(within(fenster).getByRole('textbox', { name: /Einmalcode/ }), '000000');
        await userEvent.click(within(fenster).getByRole('button', { name: 'Bestätigen' }));
        expect(await within(fenster).findByText('Der Code stimmt nicht.')).toBeInTheDocument();
        expect(within(fenster).getByRole('textbox', { name: /Einmalcode/ })).toHaveValue('');
        await expectAccessible(fenster);
        await userEvent.type(within(fenster).getByRole('textbox', { name: /Einmalcode/ }), '123456');
        await userEvent.click(within(fenster).getByRole('button', { name: 'Bestätigen' }));
        await waitFor(() => expect(ergebnis).toHaveBeenCalledExactlyOnceWith({ stand: 204 }));
        expect(senden).toHaveBeenCalledTimes(2);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByLabelText('Bemerkung')).toHaveValue('bleibt stehen');
        expect(screen.getByRole('button', { name: 'Löschen' })).toHaveFocus();
        expect(speicher).not.toHaveBeenCalled();
    });
    it('Abbrechen ändert nichts, auch wenn die Prüfung danach noch bestätigt', async () => {
        let bestaetigt: () => void = () => undefined;
        const senden = vi.fn<() => Promise<Antwort>>().mockResolvedValue({ stand: 423 });
        const ergebnis = vi.fn();
        render(<Seite pruefen={() => new Promise<void>((r) => (bestaetigt = r))} senden={senden} ergebnis={ergebnis} />);
        const fenster = await oeffnen();
        await userEvent.type(within(fenster).getByRole('textbox', { name: /Einmalcode/ }), '123456');
        await userEvent.click(within(fenster).getByRole('button', { name: 'Bestätigen' }));
        await userEvent.click(within(fenster).getByRole('button', { name: 'Abbrechen' }));
        await act(async () => bestaetigt());
        expect(ergebnis).toHaveBeenCalledExactlyOnceWith(null);
        expect(senden).toHaveBeenCalledOnce();
    });
    it('verlangt der Server nichts, erscheint kein Fenster', async () => {
        const ergebnis = vi.fn();
        render(<Seite pruefen={() => undefined} senden={async () => ({ stand: 204 })} ergebnis={ergebnis} />);
        await userEvent.click(screen.getByRole('button', { name: 'Löschen' }));
        await waitFor(() => expect(ergebnis).toHaveBeenCalledWith({ stand: 204 }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});

describe('Werkzeuge der Kopfzeile (#475)', () => {
    const namen = () => screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    const PAGES = pagesFromNav([
        { id: 'p', label: 'Personen', items: [{ id: 'k', label: 'Klassen', href: '/klassen', items: [{ id: 'a', label: 'Archiv', href: '/klassen/archiv' }] }, { id: 'g', label: 'Geplant', href: '/neu', planned: true }, { id: 'x', label: 'Extern', href: 'https://www.example.org', external: 'tab' }] },
        { id: 'd', label: 'Doppelt', href: '/klassen' },
    ]);
    it('Seiten aus dem Menü: alle Ebenen, ohne geplante, externe und doppelte', () => {
        expect(PAGES).toEqual([
            { label: 'Klassen', href: '/klassen', hint: 'Personen' },
            { label: 'Archiv', href: '/klassen/archiv', hint: 'Klassen' },
        ]);
    });
    it('feste Reihenfolge am Bildschirm; Weggelassenes hinterlässt nichts, auch nicht in der Suche', async () => {
        const oeffnen = vi.fn();
        const { rerender } = render(<HeaderTools pages={PAGES} onNavigate={oeffnen} view="optimized" onViewChange={() => undefined} />);
        expect(namen()).toEqual(['Suchen (Ctrl/⌘ K)', 'Darstellungsoptimiert', 'Breit', 'Voll (ganze Breite)', 'Hell', 'Dunkel', 'Wie System', 'Kontrast erhöht', 'Erscheinungsbild']);
        rerender(<HeaderTools pages={PAGES} onNavigate={oeffnen} omit={['view', 'contrast', 'colorScheme']} />);
        expect(namen()).toEqual(['Suchen (Ctrl/⌘ K)', 'Erscheinungsbild']);
        await userEvent.click(screen.getByRole('button', { name: /Suchen/ }));
        await userEvent.keyboard('kontrast');
        expect(screen.queryByRole('option')).toBeNull();
        await userEvent.clear(screen.getByRole('combobox'));
        await userEvent.keyboard('archiv{Enter}');
        await waitFor(() => expect(oeffnen).toHaveBeenCalledWith('/klassen/archiv'));
    });
    it('auf dem Handy bleiben Suche, Darstellung und Erscheinungsbild; nur eine der beiden Stellen ist eingehängt', async () => {
        handy(true);
        render(
            <>
                <HeaderTools show="desktop" view="wide" onViewChange={() => undefined} />
                <HeaderTools show="mobile" view="wide" onViewChange={() => undefined} />
            </>,
        );
        expect(namen()).toEqual(['Suchen (Ctrl/⌘ K)', 'Darstellung', 'Erscheinungsbild']);
        await userEvent.click(screen.getByRole('button', { name: 'Darstellung' }));
        const fenster = screen.getByRole('dialog', { name: 'Darstellung' });
        await userEvent.click(within(fenster).getByRole('button', { name: 'Dunkel' }));
        expect(document.documentElement).toHaveClass('dark');
        await userEvent.click(within(fenster).getByRole('button', { name: 'Hell' }));
        await expectAccessible(fenster);
    });
});

describe('Umgebungsvariablen (#480)', () => {
    const GEHEIM = 'sehr-geheim-4711';
    const gruppen = [
        {
            id: 'app',
            label: 'Anwendung',
            variables: [
                { name: 'APP_NAME', visible: true, value: 'Muster', description: 'Name des Moduls', origin: 'Datei .env' },
                { name: 'APP_KEY', set: true, description: 'Schlüssel' },
                // Fehler im Modul: Wert trotz «nicht sichtbar» mitgegeben
                { name: 'MAIL_PASSWORD', set: true, value: GEHEIM } as unknown as EnvironmentVariable,
            ] satisfies EnvironmentVariable[],
        },
        { id: 'mail', label: 'Mail', variables: [{ name: 'MAIL_HOST', visible: true as const, value: null }] },
    ];
    it('zeigt geheime Werte nie, auch wenn das Modul sie fälschlich mitgibt, und findet sie nicht', async () => {
        const { container } = render(<EnvironmentVariables groups={gruppen} />);
        expect(screen.getByText('Muster')).toBeInTheDocument();
        expect(container.innerHTML).not.toContain(GEHEIM);
        await userEvent.type(screen.getByRole('searchbox'), '4711');
        expect(screen.queryByText('MAIL_PASSWORD')).toBeNull();
        expect(localStorage).toHaveLength(0);
    });
    it('der Typ lässt für geheime Variablen keinen Wert zu', () => {
        // @ts-expect-error Wert nur mit `visible: true`
        const falsch: EnvironmentVariable = { name: 'X', set: true, value: 'geheim' };
        expect(falsch).toBeDefined();
    });
    it('Suche findet auch den Stand', async () => {
        render(<EnvironmentVariables groups={gruppen} />);
        await userEvent.type(screen.getByRole('searchbox'), 'nicht gesetzt');
        await waitFor(() => expect(screen.queryByText('APP_NAME')).toBeNull());
        expect(screen.getByText('MAIL_HOST')).toBeInTheDocument();
    });
    it('Filter nach Stand, kein Export, axe ohne Befund', async () => {
        render(<EnvironmentVariables groups={gruppen} />);
        await expectAccessible();
        expect(screen.queryByRole('button', { name: /CSV|Export/ })).toBeNull();
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Nach Stand filtern' }), 'Nur nicht gesetzte');
        expect(screen.getByText('MAIL_HOST')).toBeInTheDocument();
        expect(screen.queryByText('APP_NAME')).toBeNull();
    });
});

describe('Datenbankschema (#481)', () => {
    const TABELLEN: SchemaTable[] = [
        { name: 'klassen', columns: [{ name: 'id', type: 'bigint', key: 'primary' }, { name: 'schule_id', type: 'bigint', references: { table: 'schulen', column: 'id' } }, { name: 'name', type: 'varchar', nullable: true }] },
        { name: 'schulen', description: 'Eine Zeile je Schule', columns: [{ name: 'id', type: 'bigint', key: 'primary' }, { name: 'leitung_id', type: 'bigint', references: { table: 'konten' } }] },
        { name: 'orte', columns: [{ name: 'id', type: 'bigint', key: 'primary' }, { name: 'ober_id', type: 'bigint', references: { table: 'orte' } }, { name: 'konto_id', type: 'bigint', references: { hidden: true } }] },
    ];
    it('Anordnung: verweisende Tabelle rechts, nichts überlappt, Kreise halten nicht auf', () => {
        const { boxes } = schemaLayout([
            { name: 'a', references: ['b'], rows: 2 },
            { name: 'b', references: ['c'], rows: 1 },
            { name: 'c', references: ['a'], rows: 1 },
            ...Array.from({ length: 60 }, (_, i) => ({ name: `t${i}`, references: ['a'], rows: i % 9 })),
        ]);
        expect(boxes.size).toBe(63);
        expect(boxes.get('t0')!.x).toBeGreaterThan(boxes.get('a')!.x);
        const alle = [...boxes.values()];
        for (const p of alle) for (const q of alle) if (p !== q) expect(p.x === q.x && p.y < q.y + q.height && q.y < p.y + p.height).toBe(false);
        expect(Math.max(...alle.map((b) => b.y + b.height))).toBeLessThanOrEqual(1200 + SCHEMA_BOX.margin);
    });
    it('Diagramm mit Tastatur: Tabelle wählen zeigt dieselben Angaben als Tabelle', async () => {
        render(<DatabaseSchema tables={TABELLEN} />);
        const klassen = screen.getByRole('button', { name: 'klassen, 3 Spalten, verweist auf schulen' });
        // Verweis auf eine nicht freigegebene Tabelle steht nicht im Diagramm
        expect(screen.getByRole('button', { name: 'schulen, 2 Spalten' })).toBeInTheDocument();
        klassen.focus();
        await userEvent.keyboard('{Enter}');
        expect(klassen).toHaveAttribute('aria-pressed', 'true');
        expect(within(screen.getByRole('region', { name: 'klassen' })).getByText('schulen.id')).toBeInTheDocument();
        await expectAccessible();
    });
    it('Reiter «Tabellen» und Suche; auf dem Handy stehen die Tabellen zuerst', async () => {
        handy(true);
        render(<DatabaseSchema tables={TABELLEN} />);
        expect(screen.getByRole('tab', { name: 'Tabellen' })).toHaveAttribute('aria-selected', 'true');
        await userEvent.type(screen.getByRole('searchbox'), 'schule_id');
        expect(screen.getByRole('status')).toHaveTextContent('1 von 3 Tabellen');
        expect(screen.getByRole('heading', { name: 'klassen' })).toBeInTheDocument();
        await expectAccessible();
    });
    it('nennt Verweise auf nicht mitgegebene Tabellen nicht beim Namen (Auflage 55)', () => {
        const { container } = render(<DatabaseSchema tables={TABELLEN} defaultView="tables" />);
        expect(container).not.toHaveTextContent('konten');
        expect(screen.getAllByText('nicht gezeigte Tabelle')).toHaveLength(2);
    });
});

describe('Zugriff je Seite (#482)', () => {
    const SEITEN: PageAccessEntry[] = [
        { id: 'klassen', page: 'Klassen', href: '/klassen', area: 'Personen', permission: 'classes.view', permissionLabel: 'Klassen ansehen', roles: ['Schulleitung', 'Verwaltung'], otherWays: [{ label: 'Export CSV', permission: 'classes.export' }] },
        { id: 'system', page: 'System', area: 'Entwicklung', permission: 'system.develop', roles: [] },
        { id: 'hilfe', page: 'Hilfe', permission: null, openTo: 'public', roles: [] },
    ];
    it('Seite, Recht, Rollen und weitere Wege; Anzahl nur, wenn übergeben', async () => {
        const { rerender } = render(<PageAccess entries={SEITEN} />);
        for (const t of ['classes.view', 'Export CSV', 'classes.export', 'keine Rolle', 'Ohne Anmeldung']) expect(screen.getByText(t)).toBeInTheDocument();
        expect(screen.getByText('Verwaltung', { selector: '[data-slot=badge]' })).toBeInTheDocument();
        await expectAccessible();
        rerender(<PageAccess entries={SEITEN} roleCounts={{ Verwaltung: 4 }} />);
        expect(screen.getByText('Verwaltung (4)')).toBeInTheDocument();
    });
    it.each([
        ['ansehen', 'Klassen'],
        ['classes.view', 'Klassen'],
        ['classes.export', 'Klassen'],
        ['verwaltung', 'Klassen'],
        ['ohne anmeldung', 'Hilfe'],
        ['object', null],
    ])('Suche nach «%s» findet %s', async (suche, seite) => {
        render(<PageAccess entries={SEITEN} />);
        await userEvent.type(screen.getByRole('searchbox'), suche);
        await waitFor(() => expect(screen.queryByText('System')).toBeNull());
        for (const s of ['Klassen', 'Hilfe']) expect(screen.queryByText(s) !== null).toBe(s === seite);
    });
    it('Filter nach Rolle zeigt auch Seiten ohne eigenes Recht', async () => {
        render(<PageAccess entries={SEITEN} />);
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Nach Rolle filtern' }), 'Schulleitung');
        expect(screen.getByText('Klassen')).toBeInTheDocument();
        expect(screen.getByText('Hilfe')).toBeInTheDocument();
        expect(screen.queryByText('System')).toBeNull();
    });
});
