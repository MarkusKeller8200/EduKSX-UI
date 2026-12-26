import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ENTRIES, GROUPS, hatLebenszyklus } from '../site/src/registry';
import { alleSeiten, MENUE, verzeichnis } from '../site/src/menue';
import { SEITEN_ICONS } from '../site/src/seiten-icons';
import { setSetting } from '../site/src/settings';
import { App } from '../site/src/app';
import { _zuruecksetzen } from '../site/src/versionen';

// Testseite (#15): jede Seite des Inhaltsverzeichnisses lässt sich zeichnen, Ids sind eindeutig.
describe('Testseite', () => {
    beforeAll(() => {
        window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    });

    it('hat eindeutige Seiten in bekannten Gruppen', () => {
        const ids = ENTRIES.map((e) => e.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const e of ENTRIES) {
            expect(GROUPS).toContain(e.group);
            expect(e.id).toMatch(/^[a-z0-9-]+$/);
        }
    });

    it('Icon je Seite (#378): jede Seite hat genau eines, keines doppelt, im Menü und im Inhaltsverzeichnis', async () => {
        expect(Object.keys(SEITEN_ICONS).sort()).toEqual(ENTRIES.map((e) => e.id).sort());
        expect(new Set(Object.values(SEITEN_ICONS)).size).toBe(ENTRIES.length);
        window.location.hash = '';
        const { container } = render(<App />);
        const karten = [...container.querySelectorAll('main li')].filter((li) => li.querySelector('a.font-semibold'));
        expect(karten).toHaveLength(ENTRIES.length);
        karten.forEach((k) => expect(k.querySelector('svg.lucide')).not.toBeNull());
        window.location.hash = '/tooltip';
        act(() => void window.dispatchEvent(new HashChangeEvent('hashchange')));
        await userEvent.click(screen.getByRole('button', { name: 'Menü öffnen' }));
        const eintrag = within(screen.getByRole('navigation', { name: 'Inhalt' })).getByRole('link', { name: 'Tooltip' });
        expect(eintrag.querySelector('svg.lucide-message-square')).not.toBeNull();
    });

    it('Menüstruktur (#179): jede Seite genau einmal, höchstens 15 Einträge je Liste', () => {
        const ids = MENUE.flatMap((g) => alleSeiten(g).map((e) => e.id));
        expect([...ids].sort()).toEqual(ENTRIES.map((e) => e.id).sort());
        for (const g of MENUE) {
            expect((g.seiten?.length ?? 0) + (g.unter?.length ?? 0)).toBeLessThanOrEqual(15);
            for (const u of g.unter ?? []) expect(u.seiten.length).toBeLessThanOrEqual(15);
        }
    });

    it('Umschalter (#179, #362): Schlicht als Vorgabe, Wahl gemerkt', async () => {
        window.location.hash = '/tabelle';
        const { unmount } = render(<App />);
        expect(screen.getByRole('button', { name: 'Menü: Seitenleiste, Variante Schlicht' })).toHaveAttribute('aria-pressed', 'true');
        await userEvent.click(screen.getByRole('button', { name: 'Menü: Seitenleiste, Variante Fläche' }));
        // jsdom ohne matchMedia = Handy: Seitenleiste im Seitenpanel
        await userEvent.click(screen.getByRole('button', { name: 'Menü öffnen' }));
        const nav = screen.getByRole('navigation', { name: 'Inhalt' });
        expect(nav).toHaveAttribute('data-variant', 'flaeche');
        expect(screen.getAllByRole('link', { name: 'Tabelle' }).some((a) => a.getAttribute('aria-current') === 'page')).toBe(true);
        expect(window.localStorage.getItem('eduksx-testseite:menue')).toBe('flaeche');
        unmount();
        setSetting('menue', 'schlicht');
    });

    it('Breadcrumbs bleiben stehen (#181): klebende Pfad-Leiste', () => {
        window.location.hash = '/tabelle';
        const { container } = render(<App />);
        const leiste = container.querySelector<HTMLElement>('[data-slot="testseite-rahmen"] [data-slot="sidebar-topbar"]')!;
        expect(leiste).toHaveClass('sticky');
        const pfad = within(leiste).getByRole('navigation', { name: 'Pfad' });
        expect(within(pfad).getByText('Tabelle')).toHaveAttribute('aria-current', 'page');
    });

    it.each(ENTRIES.map((e) => [e.id, e] as const))('zeichnet die Seite %s', (_id, entry) => {
        window.location.hash = `/${entry.id}`;
        render(<App />);
        expect(screen.getByRole('heading', { level: 1, name: entry.title })).toBeInTheDocument();
        expect(screen.queryAllByRole('tab', { name: 'Status & Verlauf' })).toHaveLength(hatLebenszyklus(entry) ? 1 : 0);
    });

    it('zeigt die Übersicht mit allen Seiten und die Vorschau-Leiste', () => {
        window.location.hash = '';
        render(<App />);
        expect(screen.getByRole('heading', { level: 1, name: 'Inhaltsverzeichnis' })).toBeInTheDocument();
        for (const name of ['Hell', 'Dunkel', 'Wie System', 'Desktop', 'Handy', 'Tablet', 'Darstellungsoptimiert', 'Breit', 'Voll (ganze Breite)', 'Kontrast erhöht', 'Erscheinungsbild']) {
            expect(screen.getByRole('button', { name })).toBeInTheDocument();
        }
    });

    it('Inhaltsverzeichnis (#372): Bereiche nummeriert wie das Menü, jede Seite einmal, Sprung setzt den Fokus', async () => {
        const sprung = vi.fn();
        Element.prototype.scrollIntoView = sprung;
        window.location.hash = '';
        const { container } = render(<App />);
        const main = within(container.querySelector<HTMLElement>('#inhalt')!);
        MENUE.forEach((g, gi) => {
            const bereich = within(main.getByRole('region', { name: `${gi + 1}. ${g.titel}` }));
            const seiten = alleSeiten(g);
            const links = bereich.getAllByRole('link').map((a) => a.getAttribute('href'));
            expect(links).toEqual(seiten.map((e) => `#/${e.id}`)); // gezeigte Reihenfolge = Menü
            seiten.forEach((e, i) => expect(bereich.getByText(`${gi + 1}.${i + 1}`).closest('li')).toHaveTextContent(e.title));
            for (const u of g.unter ?? []) expect(bereich.getByRole('heading', { level: 3, name: u.titel })).toBeInTheDocument();
        });
        await userEvent.click(within(main.getByRole('navigation', { name: 'Bereiche' })).getByRole('button', { name: /Eingabe/ }));
        expect(sprung).toHaveBeenCalled();
        expect(main.getByRole('heading', { level: 2, name: '5. Eingabe' })).toHaveFocus();
        for (const a of main.getAllByRole('link', { name: 'Freigaben & Status' })) expect(a).toHaveAttribute('href', '#/freigaben');
    });

    it('Titel sind deutsch, der Code-Name steht daneben und ist nie Teil des Titels (#372)', () => {
        for (const e of ENTRIES) if (e.code) expect(e.title, e.id).not.toContain(e.code);
        expect(new Set(ENTRIES.map((e) => e.title)).size).toBe(ENTRIES.length);
        window.location.hash = '/farbschema';
        render(<App />);
        expect(within(screen.getByRole('heading', { level: 1, name: 'Farbschema' }).closest('header')!).getByText('ColorSchemeToggle')).toBeInTheDocument();
    });

    it('zeigt Baustein-Seiten als GUI-Tester mit fünf Reitern, per Pfeiltaste bedienbar (#44)', async () => {
        const user = userEvent.setup();
        window.location.hash = '/button';
        render(<App />);
        const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
        expect(tabs).toEqual(['Beispiele', 'Status & Verlauf', 'Überarbeitung', 'Verwendet in', 'Wünsche']);
        screen.getByRole('tab', { name: 'Beispiele' }).focus();
        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('tab', { name: 'Status & Verlauf' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('tabpanel')).toHaveTextContent(/Stand vom \d\d\.\d\d\.\d{4}|Ausgangslage/);
        await user.keyboard('{End}');
        expect(screen.getByRole('link', { name: 'Wunsch als Idee in GitHub erfassen' })).toHaveAttribute('href', expect.stringContaining('template=idee.yml'));
        expect(screen.queryByRole('button', { name: 'Wunsch erfassen' })).not.toBeInTheDocument();
    });

    it('zeigt mit Server die Knöpfe der GUI-Prototypen und gibt eine Version frei (#132)', async () => {
        _zuruecksetzen();
        const stand = { versionen: [{ version: '1.0.0', status: 'pruefung', issues: [], verlauf: [] }], wuensche: [], ueberarbeiten: [] };
        const freigegeben = { ...stand, versionen: [{ ...stand.versionen[0], status: 'freigegeben', verlauf: [{ datum: '07.12.2026', person: 'Markus Keller', status: 'freigegeben', bemerkung: 'passt' }] }] };
        const aufrufe: { url: string; body?: string }[] = [];
        const original = globalThis.fetch;
        globalThis.fetch = vi.fn(async (url: RequestInfo | URL, opt?: RequestInit) => {
            aufrufe.push({ url: String(url), body: opt?.body as string | undefined });
            const daten = String(url) === '/api/prototypen' ? { schreiben: true, person: 'Markus Keller', stand: { button: stand }, verwendung: {} } : String(url).endsWith('/status') ? { key: 'button', stand: freigegeben } : {};
            return new Response(JSON.stringify(daten), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }) as typeof fetch;
        try {
            const user = userEvent.setup();
            window.location.hash = '/button';
            render(<App />);
            const kopf = () => within(screen.getByRole('heading', { level: 1 }).closest('header')!);
            expect(await kopf().findByText('Prüfung')).toBeInTheDocument();
            await user.click(screen.getByRole('tab', { name: 'Status & Verlauf' }));
            await user.type(await screen.findByRole('textbox', { name: 'Bemerkung' }), 'passt');
            await user.click(screen.getByRole('button', { name: 'Freigeben' }));
            expect(await screen.findByText('Ausgangslage ist freigegeben und verbindlich.')).toBeInTheDocument();
            expect(kopf().getByText('Freigegeben')).toBeInTheDocument(); // Schild im Seitenkopf (#302)
            expect(kopf().queryByText('Prüfung')).toBeNull();
            expect(aufrufe.find((a) => a.url === '/api/prototypen/button/status')?.body).toBe(JSON.stringify({ aktion: 'freigeben', bemerkung: 'passt' }));
            expect(screen.getByRole('heading', { name: 'Neuer Stand' })).toBeInTheDocument();
            await user.click(screen.getByRole('tab', { name: 'Wünsche' }));
            expect(screen.getByRole('button', { name: 'Wunsch erfassen' })).toBeInTheDocument();
        } finally {
            globalThis.fetch = original;
            _zuruecksetzen();
        }
    });

    it('gibt unter «Freigaben & Status» mehrere Bausteine auf einmal frei (#351)', async () => {
        _zuruecksetzen();
        const frei = { versionen: [{ version: 'stand-1', status: 'freigegeben', issues: [], verlauf: [{ datum: '25.12.2026', person: 'Test', status: 'freigegeben', bemerkung: '' }] }] };
        const gesendet: { bausteine: string[]; bemerkung: string }[] = [];
        let kaputt = true;
        const original = globalThis.fetch;
        globalThis.fetch = vi.fn(async (url: RequestInfo | URL, opt?: RequestInit) => {
            const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });
            if (String(url) === '/api/prototypen') return json({ schreiben: true, person: 'Test', stand: { tooltip: frei }, verwendung: {} });
            if (String(url) !== '/api/prototypen/freigeben') return json({}, 404);
            if (kaputt) return json({ fehler: 'Speicher voll.' }, 400);
            const body = JSON.parse(String(opt?.body)) as { bausteine: string[]; bemerkung: string };
            gesendet.push(body);
            return json({ stand: Object.fromEntries(body.bausteine.map((k) => [k, frei])), fehler: [] });
        }) as typeof fetch;
        try {
            const user = userEvent.setup();
            window.location.hash = '/freigaben';
            render(<App />);
            const alle = await screen.findByRole('checkbox', { name: /^Alle auswählen/ });
            const knopf = screen.getByRole('button', { name: 'Auswahl freigeben' });
            expect(knopf).toBeDisabled();
            expect(screen.queryByRole('checkbox', { name: 'Tooltip auswählen' })).toBeNull(); // schon freigegeben
            await user.click(alle);
            await user.click(screen.getByRole('checkbox', { name: 'Button auswählen' }));
            expect(alle).toHaveProperty('indeterminate', true);
            await user.click(knopf);
            const dialog = screen.getByRole('alertdialog');
            await user.type(within(dialog).getByRole('textbox', { name: 'Bemerkung' }), 'Abnahme');
            await user.click(within(dialog).getByRole('button', { name: 'Freigeben' }));
            expect(await within(dialog).findByText('Speicher voll.')).toBeInTheDocument(); // Rückfrage bleibt offen
            kaputt = false;
            await user.click(within(dialog).getByRole('button', { name: 'Freigeben' }));
            expect(await screen.findByText(/^\d+ Bausteine freigegeben\.$/)).toBeInTheDocument();
            expect(gesendet).toHaveLength(1);
            expect(gesendet[0]!.bemerkung).toBe('Abnahme');
            expect(gesendet[0]!.bausteine).not.toContain('button');
            expect(gesendet[0]!.bausteine).not.toContain('tooltip');
            expect(gesendet[0]!.bausteine.length).toBeGreaterThan(50);
            expect(screen.getByRole('checkbox', { name: 'Alle auswählen (1 offen)' })).not.toBeChecked();
        } finally {
            globalThis.fetch = original;
            _zuruecksetzen();
        }
    });

    it('verlinkt die beiden statischen Studien mit relativen Pfaden (#245)', () => {
        window.location.hash = '/designlabor';
        render(<App />);
        const lab = screen.getByRole('region', { name: 'Campus V4' });
        expect(within(lab).getByRole('link', { name: /EduKSX entdecken/ })).toHaveAttribute('href', './designlabor/chatgpt/prototypes/eduksx/index.html');
        expect(within(lab).getByRole('link', { name: /Icons vergleichen/ })).toHaveAttribute('href', './designlabor/chatgpt/gallery/index.html');
        const claude = screen.getByRole('region', { name: 'Claude-Microsite' });
        expect(within(claude).getByRole('link', { name: /EduKSX-Microsite \(Claude\)/ })).toHaveAttribute('href', './designlabor/claude/microsite/index.html');
        expect(within(claude).getByRole('link', { name: /Alle Module \(Claude\)/ })).toHaveAttribute('href', './designlabor/claude/microsite/module.html');
    });

    it('zeigt Freigaben und Status aller Bausteine auf eigener Seite (#44, #372)', () => {
        window.location.hash = '/freigaben';
        render(<App />);
        expect(screen.getByRole('table', { name: 'Freigaben und Status der Bausteine' })).toBeInTheDocument();
    });

    it('«Freigaben & Status» (#375): nach Bereich gruppiert mit Nummern des Verzeichnisses, sortierbar, Suche mit Code-Namen', async () => {
        const user = userEvent.setup();
        window.location.hash = '/freigaben';
        const { container } = render(<App />);
        const tabelle = () => within(screen.getByRole('table', { name: 'Freigaben und Status der Bausteine' }));
        const gruppen = () => [...container.querySelectorAll('tr[data-slot="table-group"]')].map((g) => g.textContent ?? '');
        const bereiche = [...new Set(verzeichnis().filter((v) => hatLebenszyklus(v.entry)).map((v) => v.bereich))];
        expect(gruppen()).toHaveLength(bereiche.length);
        bereiche.forEach((b, i) => expect(gruppen()[i]).toContain(b));
        const farbschema = verzeichnis().find((v) => v.entry.id === 'farbschema')!;
        const zeile = tabelle().getByRole('link', { name: 'Farbschema' }).closest('tr')!;
        expect(within(zeile).getByText(farbschema.nummer)).toBeInTheDocument();

        await user.selectOptions(screen.getByRole('combobox', { name: 'Gruppieren' }), 'Untergruppe');
        expect(gruppen().slice(1, 4).map((g) => g.replace(/\s*\d+ Zeilen?$/, ''))).toEqual(['3.1–3.4 Kopf und Fuss', '3.5–3.9 Einstellungen', '3.10–3.14 Einstieg']);
        await user.selectOptions(screen.getByRole('combobox', { name: 'Gruppieren' }), 'Ohne');
        expect(gruppen()).toHaveLength(0);
        await user.click(tabelle().getByRole('button', { name: /^Überarbeitung/ }));
        await user.click(tabelle().getByRole('button', { name: /^Überarbeitung/ }));
        const zahlen = [...container.querySelectorAll('tbody tr')].map((r) => Number(/(\d+) offen/.exec(r.textContent ?? '')?.[1] ?? 0));
        expect(zahlen[0]).toBeGreaterThan(0);
        expect(zahlen).toEqual([...zahlen].sort((a, b) => b - a));

        await user.type(screen.getByRole('searchbox', { name: 'In der Tabelle suchen' }), 'ColorSchemeToggle');
        expect(tabelle().getAllByRole('link').map((a) => a.textContent)).toEqual(['Farbschema']);
        window.localStorage.removeItem('eduksx:tabelle:testseite-freigaben');
    });
});
