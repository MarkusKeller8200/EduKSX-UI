import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { AssignBoard, type BoardItem } from '../src';
import { AlphabetBar, closeOtherRecordTabs, closeRecordTab, emptyRecordTabs, ExportMenu, FilterChips, letterOf, openRecordTab, pinRecordTab, ProtectedValue, RecordSections, RecordTabs, SelectionBar, type RecordTab, type RecordTabsState } from '../src/experimental';
import { expectAccessible } from './a11y';

const tab = (id: string, extra: Partial<RecordTab> = {}): RecordTab => ({ id, title: `Gerät ${id}`, short: id.toUpperCase(), href: `/geraete/${id}`, ...extra });

describe('Aktive Filter (#390)', () => {
    it('entfernt einzeln und alle, der Fokus geht nicht verloren', async () => {
        const user = userEvent.setup();
        function T() {
            const [f, setF] = useState([{ id: 'a', label: 'Ort', value: 'Nord' }, { id: 'b', label: 'Art', value: 'Laptop' }, { id: 'c', label: 'Zustand', value: 'defekt' }]);
            return <FilterChips filters={f} onRemove={(id) => setF((x) => x.filter((y) => y.id !== id))} onClear={() => setF([])} />;
        }
        const { container } = render(<T />);
        await expectAccessible(container);
        await user.click(screen.getByRole('button', { name: 'Filter Ort: Nord entfernen' }));
        expect(screen.getByRole('button', { name: 'Filter Art: Laptop entfernen' })).toHaveFocus();
        expect(screen.getByRole('status')).toHaveTextContent('Filter Ort: Nord entfernt');
        await user.click(screen.getByRole('button', { name: 'Alle Filter entfernen' }));
        expect(screen.queryByRole('listitem')).toBeNull();
        expect(screen.getByRole('group', { name: 'Aktive Filter' })).toHaveFocus();
    });
});

describe('Leiste für die Auswahl (#390)', () => {
    it('erst mit Auswahl sichtbar, Anzahl angesagt, «Alle» nur wenn nötig', async () => {
        const alle = vi.fn();
        const leiste = (count: number) => (
            <SelectionBar count={count} total={12} onSelectAll={alle} onClear={() => undefined}>
                <button type="button">Verschieben</button>
            </SelectionBar>
        );
        const { container, rerender } = render(leiste(0));
        expect(screen.queryByRole('button')).toBeNull();
        rerender(leiste(3));
        expect(screen.getByRole('status')).toHaveTextContent('3 von 12 ausgewählt');
        await userEvent.click(screen.getByRole('button', { name: 'Alle 12 auswählen' }));
        expect(alle).toHaveBeenCalledOnce();
        await expectAccessible(container);
        rerender(leiste(12));
        expect(screen.queryByRole('button', { name: /^Alle/ })).toBeNull();
    });
});

describe('Export-Menü (#390)', () => {
    it('nennt Format und Umfang, sperrt während des Exports, meldet Fehler', async () => {
        const user = userEvent.setup();
        let fertig = () => undefined as void;
        const { container } = render(
            <ExportMenu
                scope="24 sichtbare Zeilen"
                formats={[
                    { id: 'x', label: 'Excel', onExport: () => new Promise<void>((r) => (fertig = r)) },
                    { id: 'p', label: 'PDF', scope: 'alle Daten', onExport: () => Promise.reject(new Error('intern: /var/www')) },
                ]}
            />,
        );
        const knopf = screen.getByRole('button', { name: 'Export' });
        await user.click(knopf);
        await user.click(screen.getByRole('menuitem', { name: 'Excel – 24 sichtbare Zeilen' }));
        expect(knopf).toHaveAttribute('aria-busy', 'true');
        await user.click(knopf);
        expect(screen.queryByRole('menu')).toBeNull();
        await act(async () => fertig());
        expect(screen.getByRole('status')).toHaveTextContent('Excel: Export bereit');
        await user.click(knopf);
        await user.click(screen.getByRole('menuitem', { name: 'PDF – alle Daten' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Der Export ist fehlgeschlagen. Bitte nochmals versuchen.');
        await expectAccessible(container);
    });

    it('ohne Recht gesperrt mit sichtbarem Grund', () => {
        render(<ExportMenu formats={[]} unavailable="Nur die Verwaltung" />);
        expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Export' })).toHaveAccessibleDescription('Nur die Verwaltung');
    });
});

describe('Datensatz-Reiter (#391)', () => {
    const acht = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].reduce((s, id) => openRecordTab(s, tab(id)), emptyRecordTabs);
    const ids = (t: RecordTab[]) => t.map((x) => x.id).join('');

    it('beim neunten rutscht der älteste nicht angeheftete weg, ungespeicherte nie', () => {
        const s = openRecordTab(pinRecordTab(acht, 'a', true), tab('i'));
        expect([ids(s.open), ids(s.recent), s.active]).toEqual(['acdefghi', 'b', 'i']);
        const u = openRecordTab({ ...acht, open: acht.open.map((t) => ({ ...t, unsaved: true })) }, tab('i'));
        expect(ids(u.open)).toBe('abcdefghi');
        expect(ids(openRecordTab(s, tab('b')).recent)).toBe('c');
    });

    it('schliessen wählt den Nachbarn, «Andere» behält angeheftete', () => {
        expect(closeRecordTab({ ...acht, active: 'c' }, 'c').active).toBe('d');
        expect(closeRecordTab(acht, 'h').active).toBe('g');
        expect(closeRecordTab(openRecordTab(emptyRecordTabs, tab('a')), 'a').active).toBeNull();
        expect(ids(closeOtherRecordTabs(pinRecordTab(acht, 'b', true), 'd').open)).toBe('bd');
    });

    function T({ start, vorher }: { start: RecordTabsState; vorher?: (t: RecordTab) => Promise<boolean> }) {
        const [s, setS] = useState(start);
        return <RecordTabs label="Offene Geräte" home={{ title: 'Alle', href: '/geraete' }} state={s} onChange={setS} onBeforeClose={vorher} />;
    }
    const aktuell = () => document.querySelector('a[aria-current="page"]')?.textContent;

    it('Links mit aktueller Seite, Tasten, mittlere Maustaste, Rückfrage', async () => {
        const user = userEvent.setup();
        const start = [tab('a'), tab('b'), tab('c', { unsaved: true })].reduce((s, t) => openRecordTab(s, t), emptyRecordTabs);
        const vorher = vi.fn(async (t: RecordTab) => !t.unsaved);
        const { container } = render(<T start={start} vorher={vorher} />);
        await expectAccessible(container);
        expect(aktuell()).toBe('Gerät c, nicht gespeichert');
        fireEvent.keyDown(window, { code: 'Digit2', altKey: true });
        expect(aktuell()).toBe('Gerät a');
        fireEvent.keyDown(screen.getByRole('combobox'), { code: 'Digit3', altKey: true });
        expect(aktuell()).toBe('Gerät a');
        screen.getByRole('link', { name: 'Gerät a' }).focus();
        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('link', { name: 'Gerät b' })).toHaveFocus();
        await user.keyboard('{Delete}');
        await waitFor(() => expect(screen.queryByRole('link', { name: 'Gerät b' })).toBeNull());
        fireEvent(screen.getByRole('link', { name: /Gerät c/ }), new MouseEvent('auxclick', { bubbles: true, button: 1, cancelable: true }));
        await waitFor(() => expect(vorher).toHaveBeenCalledTimes(2));
        expect(screen.getByRole('link', { name: /Gerät c/ })).toBeInTheDocument();
        await user.selectOptions(screen.getByRole('combobox'), 'b');
        expect(aktuell()).toBe('Gerät b');
    });

    it('Abschnitte mit Zählern', async () => {
        const wahl = vi.fn();
        render(<RecordSections active="a" onSelect={wahl} sections={[{ id: 'a', title: 'Angaben', href: '#a' }, { id: 'b', title: 'Ausleihen', href: '#b', count: 12 }]} />);
        await userEvent.click(screen.getByRole('link', { name: /Ausleihen.*12/ }));
        expect(wahl).toHaveBeenCalledWith('b');
    });
});

describe('Geschützter Wert (#391)', () => {
    afterEach(() => vi.useRealTimers());

    it('Wert erst nach «Anzeigen», nie angesagt, nach Frist wieder weg', async () => {
        vi.useFakeTimers();
        const holen = vi.fn(async () => '756.0000.0000.00');
        const { container } = render(<ProtectedValue label="AHV-Nummer" onReveal={holen} hideAfter={30} />);
        expect(container).not.toHaveTextContent('756');
        expect(holen).not.toHaveBeenCalled();
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Anzeigen: AHV-Nummer' })));
        expect(container).toHaveTextContent('756.0000.0000.00');
        expect(screen.getByRole('status')).toHaveTextContent(/^AHV-Nummer wird angezeigt$/);
        act(() => void vi.advanceTimersByTime(30_000));
        expect(container).not.toHaveTextContent('756');
        await act(async () => fireEvent.click(screen.getByRole('button')));
        expect(holen).toHaveBeenCalledTimes(2);
    });

    it('Fehler ohne technische Angaben; ohne Recht kein Knopf und kein Wert', async () => {
        const { container, rerender } = render(<ProtectedValue label="Adresse" onReveal={() => Promise.reject(new Error('SQL'))} />);
        await userEvent.click(screen.getByRole('button'));
        expect(await screen.findByRole('alert')).toHaveTextContent('Konnte nicht geladen werden');
        await expectAccessible(container);
        const holen = vi.fn(async () => 'geheim');
        rerender(<ProtectedValue label="Adresse" onReveal={holen} />);
        await userEvent.click(screen.getByRole('button'));
        expect(await screen.findByText('geheim')).toBeInTheDocument();
        rerender(<ProtectedValue label="Adresse" onReveal={holen} allowed={false} deniedHint="nur Schulleitung" />);
        expect(container).toHaveTextContent('Keine Berechtigung · nur Schulleitung');
        rerender(<ProtectedValue label="Adresse" onReveal={holen} />);
        expect(container).not.toHaveTextContent('geheim');
    });
});

describe('A–Z-Leiste (#393)', () => {
    it('Umlaute beim Grundbuchstaben, Ziffern unter #', () => {
        expect(['Übertritt', 'élan', ' zeugnis', '1. Klasse', ''].map(letterOf)).toEqual(['U', 'E', 'Z', '#', '#']);
    });

    it('springt zum Abschnitt, gesperrte übersprungen, eine Tab-Station', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <>
                <AlphabetBar current={null} available={['B', 'D']} targetId={(l) => `t-${l}`} />
                <section id="t-B">B</section>
                <section id="t-D">D</section>
            </>,
        );
        await expectAccessible(container);
        await user.tab();
        expect(screen.getByRole('button', { name: 'B' })).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('button', { name: 'D' })).toHaveFocus();
        await user.keyboard('{Enter}');
        expect(document.getElementById('t-D')).toHaveFocus();
        await user.click(screen.getByRole('button', { name: 'C, keine Einträge' }));
        expect(document.getElementById('t-D')).toBeInTheDocument();
    });
});

describe('Zuordnen mit Kapazität, Sperren und Bestätigung (#392)', () => {
    const spalten = [
        { id: 'offen', title: 'Offen' },
        { id: 'a', title: 'Gruppe A', capacity: 1 },
        { id: 'b', title: 'Gruppe B', locked: 'Anmeldung geschlossen' },
        { id: 'c', title: 'Gruppe C', capacity: 1, overbook: true },
    ];
    const karten: BoardItem[] = [
        { id: '1', column: 'offen', label: 'Anna' },
        { id: '2', column: 'a', label: 'Ben' },
        { id: '3', column: 'c', label: 'Chiara', locked: 'Fixiert' },
        { id: '4', column: 'c', label: 'Dario' },
    ];
    const ziehen = (ziel: string, id: string) => {
        const flaeche = screen.getByRole('list', { name: ziel }).parentElement!;
        const dataTransfer = { getData: () => id };
        const erlaubt = !fireEvent.dragOver(flaeche, { dataTransfer });
        fireEvent.drop(flaeche, { dataTransfer });
        return erlaubt;
    };

    it('volle und gesperrte Spalten nehmen nichts an, mit Grund', async () => {
        const onMove = vi.fn();
        const { container } = render(<AssignBoard label="Einteilung" columns={spalten} items={karten} onMove={onMove} />);
        await expectAccessible(container);
        expect(container).toHaveTextContent('1 von 1 (voll)');
        expect(container).toHaveTextContent('2 von 1 (1 zu viel)');
        expect(container).toHaveTextContent('Anmeldung geschlossen');
        await userEvent.click(within(screen.getByRole('list', { name: 'Offen' })).getByRole('button'));
        expect(screen.getAllByRole('menuitem').map((m) => [m.textContent, m.getAttribute('aria-disabled')])).toEqual([['Gruppe A (voll)', 'true'], ['Gruppe B (Anmeldung geschlossen)', 'true'], ['Gruppe C', null]]);
        expect([ziehen('Gruppe A', '1'), ziehen('Gruppe B', '1'), ziehen('Offen', '3')]).toEqual([false, false, true]);
        expect(onMove).not.toHaveBeenCalled();
        ziehen('Gruppe C', '1');
        expect(onMove).toHaveBeenCalledWith('1', 'c');
    });

    it('das Modul bestätigt: während des Speicherns gesperrt, Ablehnung mit Grund', async () => {
        let antwort: (v: { error: string } | void) => void = () => undefined;
        const onMove = vi.fn(() => new Promise<{ error: string } | void>((r) => (antwort = r)));
        render(<AssignBoard label="Einteilung" columns={spalten} items={karten} onMove={onMove} />);
        ziehen('Gruppe C', '1');
        const karte = within(screen.getByRole('list', { name: 'Offen' })).getByRole('listitem');
        expect(karte).toHaveAttribute('aria-busy', 'true');
        ziehen('Gruppe C', '1');
        expect(onMove).toHaveBeenCalledTimes(1);
        await act(async () => antwort({ error: 'Inzwischen voll.' }));
        expect(screen.getByRole('alert')).toHaveTextContent('Anna bleibt am bisherigen Ort. Inzwischen voll.');
        expect(karte).not.toHaveAttribute('aria-busy');
    });

    it('nur ansehen: kein Ziehen, keine Knöpfe', () => {
        render(<AssignBoard label="Einteilung" columns={spalten} items={karten} onMove={() => undefined} readOnly />);
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.getByText('Anna').closest('li')).toHaveAttribute('draggable', 'false');
    });
});
