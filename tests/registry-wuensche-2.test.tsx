import { act, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarView, calendarDragProps, type CalendarEvent, type CalendarViewProps } from '../src/components/calendar';
import { Metric, MetricGroup } from '../src/components/card';
import { ChoiceButtons, type ChoiceOption } from '../src/components/choice-buttons';
import { DataTable } from '../src/components/data-table';
import { FormActions } from '../src/components/form-page';
import { HelpSheet } from '../src/components/help-sheet';
import { CountProgress, MeterBar } from '../src/components/progress';
import { StatusBadge } from '../src/components/status-badge';
import { Table, TableBody, TableEmpty } from '../src/components/table';
import { WorklistBar, WorklistItem } from '../src/components/worklist';
import { useTabParam } from '../src/lib/tab-param';
import { useWorklist, worklistStep } from '../src/lib/worklist';

/* Wünsche aus EduKSX-Registry, Runde 2 (#448–#458) */

describe('Angeheftete Leiste (#448)', () => {
    it('setzt über der Fusszeile auf', () => {
        const { container } = render(<FormActions sticky />);
        expect(container.querySelector('[data-slot="form-actions"]')).toHaveClass('bottom-[var(--app-footer-height,0px)]');
    });
});

describe('Reiter bleibt nach dem Speichern offen (#449)', () => {
    const TABS = [{ id: 'a' }, { id: 'b' }];
    function Seite() {
        const [v, setV] = useTabParam(TABS);
        return <button onClick={() => setV('b')}>{v}</button>;
    }
    afterEach(() => window.history.replaceState(null, '', '/'));

    it('Umleitung ohne Reiter, dieselbe Seite: bleibt offen und steht wieder in der Adresse', async () => {
        window.history.replaceState(null, '', '/klasse');
        const { rerender } = render(<Seite />);
        await userEvent.click(screen.getByRole('button'));
        window.history.pushState({ router: 2 }, '', '/klasse?seite=1');
        rerender(<Seite />);
        expect(screen.getByRole('button')).toHaveTextContent('b');
        expect(window.location.search).toBe('?seite=1&tab=b');
        expect(window.history.state).toEqual({ router: 2 });
    });

    it('auch wenn der Router die Seite neu aufbaut', async () => {
        window.history.replaceState(null, '', '/klasse');
        const { rerender } = render(<Seite key="1" />);
        await userEvent.click(screen.getByRole('button'));
        window.history.pushState(null, '', '/klasse');
        rerender(<Seite key="2" />);
        expect(screen.getByRole('button')).toHaveTextContent('b');
        await new Promise((r) => setTimeout(r, 5));
        window.history.pushState(null, '', '/klasse');
        rerender(<Seite key="3" />);
        expect(window.location.search).toBe('?tab=b');
    });

    it('andere Seite ohne Reiter, spätere Rückkehr beginnt beim ersten', async () => {
        window.history.replaceState(null, '', '/klasse');
        const { rerender, unmount } = render(<Seite />);
        await userEvent.click(screen.getByRole('button'));
        window.history.pushState(null, '', '/kind');
        rerender(<Seite />);
        expect(screen.getByRole('button')).toHaveTextContent('a');
        expect(window.location.search).toBe('');
        await new Promise((r) => setTimeout(r, 5));
        unmount();
        window.history.pushState(null, '', '/klasse');
        render(<Seite />);
        expect(screen.getByRole('button')).toHaveTextContent('a');
    });
});

describe('Zurück im Browser (#449)', () => {
    it('zeigt ohne Reiter in der Adresse wieder den ersten', async () => {
        function Seite() {
            return <p data-testid="wert">{useTabParam([{ id: 'a' }, { id: 'b' }])[0]}</p>;
        }
        window.history.replaceState(null, '', '/klasse');
        const { rerender } = render(<Seite />);
        window.history.pushState(null, '', '/klasse?tab=b');
        rerender(<Seite />);
        expect(screen.getByTestId('wert')).toHaveTextContent('b');
        await act(async () => {
            window.history.back();
            await new Promise((r) => window.addEventListener('popstate', r, { once: true }));
        });
        expect(screen.getByTestId('wert')).toHaveTextContent('a');
        expect(window.location.search).toBe('');
        window.history.replaceState(null, '', '/');
    });
});

describe('Ohne Treffer zurücksetzen (#450)', () => {
    const SPALTEN = [{ key: 'name', label: 'Name' }];
    const ZEILEN = [{ id: '1', name: 'Anna' }, { id: '2', name: 'Ben' }];
    const KNOPF = { name: 'Suche und Filter zurücksetzen' };

    it('Suche ohne Treffer: Knopf zeigt alles, Fokus im Suchfeld', async () => {
        render(<DataTable caption="Kinder" columns={SPALTEN} rows={ZEILEN} />);
        const feld = screen.getByRole('searchbox');
        await userEvent.type(feld, 'zzz');
        await userEvent.click(screen.getByRole('button', KNOPF));
        expect(screen.getByText('Anna')).toBeInTheDocument();
        expect(feld).toHaveFocus();
    });

    it('leere Tabelle ohne Filter: kein Knopf', () => {
        render(<DataTable caption="Kinder" columns={SPALTEN} rows={[]} />);
        expect(screen.getByText('Keine Einträge.')).toBeInTheDocument();
        expect(screen.queryByRole('button', KNOPF)).toBeNull();
    });

    it('Filter der Seite: eigene Funktion, ohne Suchfeld bleibt der Fokus in der Tabelle', async () => {
        const zurueck = vi.fn();
        const { container, rerender } = render(<DataTable caption="Kinder" columns={SPALTEN} rows={[]} searchable={false} filtered />);
        expect(screen.queryByRole('button', KNOPF)).toBeNull();
        rerender(<DataTable caption="Kinder" columns={SPALTEN} rows={[]} searchable={false} filtered onResetFilters={zurueck} />);
        await userEvent.click(screen.getByRole('button', KNOPF));
        expect(zurueck).toHaveBeenCalledOnce();
        expect(container.querySelector('[data-slot="data-table"]')).toHaveFocus();
    });

    it('einfache Tabelle', async () => {
        const zurueck = vi.fn();
        render(<Table><TableBody><TableEmpty colSpan={2} onReset={zurueck} /></TableBody></Table>);
        await userEvent.click(screen.getByRole('button', KNOPF));
        expect(zurueck).toHaveBeenCalledOnce();
    });
});

const TAG = '2027-03-16';
function Kalender(props: Partial<CalendarViewProps>) {
    return <CalendarView view="tag" onViewChange={() => undefined} date={TAG} onDateChange={() => undefined} events={[]} today={TAG} nowTime="10:00" {...props} />;
}
/** jsdom kennt bei Ziehereignissen weder `clientY` noch `dataTransfer` */
function ziehen(art: 'dragStart' | 'dragOver' | 'drop', el: HTMLElement, clientY = 0) {
    const e = createEvent[art](el);
    Object.defineProperties(e, { clientY: { value: clientY }, dataTransfer: { value: { setData: vi.fn(), effectAllowed: '', dropEffect: '' } } });
    fireEvent(el, e);
}

describe('Wochenkalender planen (#451)', () => {
    const T: CalendarEvent = { id: 't', title: 'Gespräch', date: TAG, start: '09:00', end: '09:45', draggable: true };
    const spalte = (c: HTMLElement) => c.querySelector<HTMLElement>('[data-slot="calendar-day"]')!;

    it('Klick in eine freie Stelle, auf 15 Minuten eingerastet; belegte Zeit und Termin melden nichts', () => {
        const neu = vi.fn();
        const { container } = render(<Kalender onSlotSelect={neu} busy={[{ date: TAG, start: '10:00', end: '11:00' }]} events={[T]} />);
        // 48 px je Stunde ab 7 Uhr: 160 px = 10:20
        fireEvent.click(spalte(container), { clientY: 160 });
        expect(neu).toHaveBeenCalledWith({ date: TAG, start: '10:15' });
        fireEvent.click(container.querySelector('[data-slot="calendar-busy"]')!);
        fireEvent.click(container.querySelector('[data-slot="calendar-event"]')!);
        expect(neu).toHaveBeenCalledOnce();
        expect(screen.getByText('Belegt, 10:00–11:00')).toBeInTheDocument();
    });

    it('ohne Maus: «+» am Tag', async () => {
        const neu = vi.fn();
        render(<Kalender onSlotSelect={neu} />);
        await userEvent.click(screen.getByRole('button', { name: /^Termin hinzufügen: Dienstag, 16. März 2027/ }));
        expect(neu).toHaveBeenCalledWith({ date: TAG });
    });

    it('Ziehen zeigt die Zeit und meldet den Termin', () => {
        const bewegt = vi.fn();
        const { container } = render(<Kalender events={[T]} onEventMove={bewegt} />);
        const termin = container.querySelector<HTMLElement>('[data-slot="calendar-event"]')!;
        ziehen('dragStart', termin);
        ziehen('dragOver', spalte(container), 240);
        expect(container.querySelector('[data-slot="calendar-preview"]')).toHaveTextContent('12:00–12:45');
        ziehen('drop', spalte(container), 240);
        expect(bewegt).toHaveBeenCalledWith({ event: T, from: TAG, date: TAG, start: '12:00', end: '12:45' });
        expect(container.querySelector('[data-slot="calendar-preview"]')).toBeNull();
    });

    it('Eintrag von ausserhalb', () => {
        const abgelegt = vi.fn();
        const { container } = render(<><div data-testid="aussen" {...calendarDragProps({ id: 'x', title: 'Offen', minutes: 60 })} /><Kalender onExternalDrop={abgelegt} /></>);
        ziehen('dragStart', screen.getByTestId('aussen'));
        ziehen('drop', spalte(container), 48);
        expect(abgelegt).toHaveBeenCalledWith({ id: 'x', date: TAG, start: '08:00', end: '09:00' });
    });

    it('ganz unten abgelegt endet spätestens um 23:59', () => {
        const bewegt = vi.fn();
        const spaet = { ...T, start: '23:00', end: '23:45' };
        const { container } = render(<Kalender events={[spaet]} onEventMove={bewegt} />);
        ziehen('dragStart', container.querySelector<HTMLElement>('[data-slot="calendar-event"]')!);
        ziehen('drop', spalte(container), 5000);
        expect(bewegt).toHaveBeenCalledWith(expect.objectContaining({ start: '23:15', end: '23:59' }));
    });

    it('Termin ausserhalb der Stunden erweitert das Raster', () => {
        const { container } = render(<Kalender events={[{ id: 'a', title: 'Elternabend', date: TAG, start: '19:00', end: '20:30' }]} />);
        expect(spalte(container).style.height).toBe(`${14 * 48}px`);
        expect(screen.getByText('20:00')).toBeInTheDocument();
    });

    it('ohne neue Angaben keine neuen Bedienelemente', () => {
        const { container } = render(<Kalender events={[T]} />);
        expect(screen.queryByRole('button', { name: /hinzufügen/ })).toBeNull();
        expect(container.querySelector('[draggable]')).toBeNull();
        expect(spalte(container).style.height).toBe(`${11 * 48}px`);
    });
});

describe('Monat mit Balken und Kategorien (#452)', () => {
    const categories = [
        { id: 'wichtig', label: 'Übertritt', color: 'ci-violet' as const, icon: <svg /> },
        { id: 'team', label: 'Team', color: 'slate' as const },
    ];
    const lang: CalendarEvent = { id: 'l', title: 'Phase', date: '2027-03-11', endDate: '2027-03-16', category: 'wichtig' };

    it('zwei Wochen ergeben zwei Balken mit Fortsetzung, Kategorie und Zeitraum im Namen', () => {
        const { container } = render(<Kalender view="monat" events={[lang]} categories={categories} />);
        const balken = [...container.querySelectorAll<HTMLElement>('[data-slot="calendar-span"]')];
        expect(balken.map((b) => b.dataset.continues)).toEqual(['after', 'before']);
        expect(balken[0]!.style.width).toBe('calc(400% + 27px)');
        expect(balken[0]).toHaveAccessibleName('Phase, Donnerstag, 11. März 2027 bis Dienstag, 16. März 2027, Übertritt');
        expect(within(screen.getByRole('list', { name: 'Legende' })).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Übertritt', 'Team']);
    });

    it('Balken und Tagestermine teilen sich die Plätze, der Rest wird gezählt', () => {
        const tag = (id: string): CalendarEvent => ({ id, title: id, date: '2027-03-12', category: 'team' });
        const { container } = render(<Kalender view="monat" events={[lang, { ...lang, id: 'm', title: 'Zweite', date: '2027-03-12' }, tag('x'), tag('y'), tag('z')]} categories={categories} />);
        const zelle = screen.getByRole('button', { name: /^Freitag, 12. März 2027/ }).closest('td')!;
        expect(zelle.querySelectorAll('[data-slot="calendar-event"]')).toHaveLength(1);
        expect(within(zelle).getByText('+2 weitere')).toBeInTheDocument();
        expect(container.querySelectorAll('[data-slot="calendar-span"]')).toHaveLength(4);
    });

    it('Jahr: die erste Kategorie der Liste färbt den Tag, der Text nennt alle', () => {
        render(<Kalender view="jahr" categories={categories} events={[{ id: 'b', title: 'B', date: TAG, category: 'team' }, { id: 'a', title: 'A', date: TAG, category: 'wichtig' }]} today="2027-01-01" />);
        const zelle = screen.getByTitle(/16. März 2027.*: Übertritt, Team$/);
        expect(zelle.querySelector('span')!.className).toContain('ci-violet');
    });
});

describe('Stand, Fortschritt, Kennzahl (#453, #454, #456)', () => {
    it('Farbe aus der Bedeutung, Text und Symbol vom Modul', () => {
        const { container } = render(<><StatusBadge status="overdue" /><StatusBadge status="active" icon={<svg data-testid="frage" />}>Mit Rückfrage</StatusBadge></>);
        expect(screen.getByText('Überfällig').querySelector('svg')).not.toBeNull();
        expect(screen.getByText('Mit Rückfrage')).toHaveAttribute('data-variant', 'info');
        expect(screen.getByTestId('frage')).toBeInTheDocument();
        expect(container.querySelectorAll('[data-work-status]')).toHaveLength(2);
    });

    it('voll ist grün, Anzahl wird vorgelesen, 99,6 % sind nicht 100 %', () => {
        const { container, rerender } = render(<CountProgress label="Gespräche" value={239} max={240} showPercent />);
        const balken = screen.getByRole('progressbar', { name: 'Gespräche' });
        expect(balken).toHaveAttribute('aria-valuetext', '239 von 240');
        expect(container).toHaveTextContent('99 %');
        rerender(<CountProgress label="Gespräche" value={240} max={240} />);
        expect(balken.firstElementChild).toHaveClass('bg-success');
        rerender(<MeterBar label="Lizenzen" value={50} max={50} />);
        expect(screen.getByRole('meter').firstElementChild).toHaveClass('bg-destructive');
    });

    it('Kennzahl als Schalter', async () => {
        function Seite() {
            const [an, setAn] = useState(false);
            return <MetricGroup label="Filter"><Metric label="Offen" value={12} pressed={an} onPressedChange={setAn} /></MetricGroup>;
        }
        render(<Seite />);
        const knopf = within(screen.getByRole('group', { name: 'Filter' })).getByRole('button', { name: 'Offen 12', pressed: false });
        await userEvent.click(knopf);
        expect(knopf).toHaveAttribute('aria-pressed', 'true');
        await userEvent.click(knopf);
        expect(knopf).toHaveAttribute('aria-pressed', 'false');
    });
});

describe('Auswahl als Knöpfe (#455)', () => {
    const O: ChoiceOption<'A' | 'B' | 'C'>[] = [{ value: 'A', label: 'A' }, { value: 'B', label: 'B', disabledReason: 'Beurteilung fehlt' }, { value: 'C', label: 'C' }];
    function Liste({ advance }: { advance?: boolean }) {
        const [w, setW] = useState<Record<string, 'A' | 'B' | 'C' | null>>({});
        return <>{['Anna', 'Ben'].map((n) => <ChoiceButtons key={n} label={n} set="s" advance={advance} clearable options={O} value={w[n] ?? null} onChange={(v) => setW((x) => ({ ...x, [n]: v }))} />)}</>;
    }
    const radio = (g: string, n: string) => within(screen.getByRole('radiogroup', { name: g })).getByRole('radio', { name: n });
    // jsdom kennt keine Grössen; die Gruppen gelten sonst als ausgeblendet
    const sichtbar = () => vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    afterEach(() => vi.restoreAllMocks());

    it('Buchstabe, Entf, Pfeile und Zeilenwechsel', async () => {
        sichtbar();
        render(<Liste />);
        await userEvent.tab();
        await userEvent.keyboard('c');
        expect(radio('Anna', 'C')).toBeChecked();
        await userEvent.keyboard('{Delete}');
        expect(radio('Anna', 'C')).not.toBeChecked();
        await userEvent.keyboard('{ArrowRight}');
        expect(radio('Anna', 'A')).toBeChecked();
        await userEvent.keyboard('{ArrowDown}a');
        expect(radio('Ben', 'A')).toBeChecked();
        expect(radio('Anna', 'A')).toBeChecked();
        await userEvent.keyboard('{ArrowUp}');
        expect(radio('Anna', 'A')).toHaveFocus();
        await userEvent.tab();
        expect(radio('Ben', 'A')).toHaveFocus();
    });

    it('Gesperrtes erhält den Fokus und nennt den Grund, wird aber nicht gewählt', async () => {
        render(<Liste />);
        await userEvent.tab();
        await userEvent.keyboard('b');
        expect(radio('Anna', 'B')).toHaveFocus();
        expect(radio('Anna', 'B')).not.toBeChecked();
        expect(radio('Anna', 'B')).toHaveAccessibleDescription('Gesperrt: Beurteilung fehlt');
        await userEvent.click(radio('Anna', 'B'));
        expect(radio('Anna', 'B')).not.toBeChecked();
    });

    it('wird die Gruppe nach der Wahl gesperrt, bleibt der Fokus', async () => {
        function Zeile() {
            const [w, setW] = useState<'A' | 'B' | 'C' | null>(null);
            return <ChoiceButtons label="Anna" options={O} value={w} onChange={setW} disabledReason={w ? 'Abgeschlossen' : undefined} />;
        }
        render(<Zeile />);
        await userEvent.tab();
        await userEvent.keyboard('a');
        expect(radio('Anna', 'A')).toHaveAttribute('aria-disabled', 'true');
        expect(radio('Anna', 'A')).toHaveFocus();
    });

    it('advance springt nach der Taste zur nächsten Zeile', async () => {
        sichtbar();
        render(<Liste advance />);
        await userEvent.tab();
        await userEvent.keyboard('ac');
        expect(radio('Anna', 'A')).toBeChecked();
        expect(radio('Ben', 'C')).toBeChecked();
    });
});

describe('Liste abarbeiten (#457)', () => {
    it('Schritt überspringt Erledigte, beim letzten kein nächster', () => {
        expect(worklistStep(['a', 'b', 'c'], 'a', ['b'])).toEqual({ nextId: 'c', remaining: 2, position: 1, total: 3 });
        expect(worklistStep(['a', 'b'], 'b').nextId).toBeNull();
        expect(worklistStep(['a'], 'x').nextId).toBeNull();
    });

    function Seite({ gemeldet }: { gemeldet: (id: string) => void }) {
        const l = useWorklist();
        if (!l.currentId) return <button onClick={() => l.start(['a', 'b', 'c'])}>Start</button>;
        return (
            <>
                <WorklistItem itemId={l.currentId} title={`Kind ${l.currentId}`}><input aria-label="Bemerkung" /></WorklistItem>
                <WorklistBar itemId={l.currentId} remaining={l.remaining} last={l.nextId === null} onDone={() => { gemeldet(l.currentId!); l.complete(); }} onSkip={l.skip} onList={l.stop} />
            </>
        );
    }

    it('Doppelklick zählt einmal, Eingaben wandern nicht mit, Fokus auf dem neuen Eintrag, danach zur Liste', async () => {
        const jetzt = vi.spyOn(Date, 'now').mockReturnValue(100_000);
        const gemeldet = vi.fn();
        render(<Seite gemeldet={gemeldet} />);
        await userEvent.click(screen.getByText('Start'));
        expect(screen.getByRole('heading', { name: 'Kind a' })).toHaveFocus();
        await userEvent.type(screen.getByLabelText('Bemerkung'), 'nur für a');
        await userEvent.dblClick(screen.getByRole('button', { name: 'Erledigt und nächster Eintrag' }));
        expect(gemeldet.mock.calls).toEqual([['a']]);
        expect(screen.getByRole('heading', { name: 'Kind b' })).toHaveFocus();
        expect(screen.getByLabelText('Bemerkung')).toHaveValue('');
        expect(screen.getByText('Noch 2 zu prüfen')).toBeInTheDocument();
        jetzt.mockReturnValue(102_000);
        await userEvent.dblClick(screen.getByRole('button', { name: 'Überspringen' }));
        expect(screen.getByRole('heading', { name: 'Kind c' })).toHaveFocus();
        jetzt.mockReturnValue(104_000);
        await userEvent.click(screen.getByRole('button', { name: 'Erledigt und zur Liste' }));
        expect(gemeldet).toHaveBeenCalledTimes(2);
        expect(screen.getByText('Start')).toBeInTheDocument();
        jetzt.mockRestore();
    });

    it('Speichern fehlgeschlagen: Meldung in der Leiste, Eintrag bleibt', async () => {
        const gemeldet = vi.fn();
        render(<WorklistBar itemId="a" remaining={2} last={false} onDone={() => Promise.reject(new Error('500'))} onError={gemeldet} onSkip={() => undefined} onList={() => undefined} />);
        await userEvent.click(screen.getByRole('button', { name: /Erledigt/ }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Speichern fehlgeschlagen. Bitte nochmals versuchen.');
        expect(gemeldet).toHaveBeenCalledOnce();
    });

    it('gesperrt, bis das Speichern fertig ist', async () => {
        let fertig = () => undefined as void;
        const onDone = vi.fn(() => new Promise<void>((r) => (fertig = r)));
        render(<WorklistBar itemId="a" remaining={2} last={false} onDone={onDone} onSkip={() => undefined} onList={() => undefined} />);
        const knopf = screen.getByRole('button', { name: /Erledigt/ });
        await userEvent.click(knopf);
        expect(knopf).toHaveAttribute('aria-disabled', 'true');
        await act(async () => fertig());
        await waitFor(() => expect(knopf).not.toHaveAttribute('aria-disabled'));
        expect(onDone).toHaveBeenCalledOnce();
    });
});

describe('Hilfe im Seitenpanel (#458)', () => {
    it('Eingaben bleiben, Fokus kehrt zurück, Link nennt den neuen Tab', async () => {
        render(<><input aria-label="Text" /><HelpSheet label="Kriterien anzeigen" title="Kriterien" href="/anleitung">Kapitel</HelpSheet></>);
        await userEvent.type(screen.getByLabelText('Text'), 'bleibt');
        const knopf = screen.getByRole('button', { name: 'Kriterien anzeigen' });
        await userEvent.click(knopf);
        expect(screen.getByRole('dialog', { name: 'Kriterien' })).toHaveTextContent('Kapitel');
        expect(screen.getByRole('link', { name: 'Ganze Anleitung (neuer Tab)' })).toHaveAttribute('target', '_blank');
        await userEvent.click(screen.getByRole('button', { name: 'Schliessen' }));
        expect(knopf).toHaveFocus();
        expect(screen.getByLabelText('Text')).toHaveValue('bleibt');
    });
});
