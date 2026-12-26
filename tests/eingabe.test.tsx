import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { acceptsFile, Attachment, checkFiles, Combobox, DatePicker, Field, filterOptions, formatBytes, formatDate, moveItem, MultiSelect, normalizeSearch, parseDate, Questionnaire, RadioGroup, SearchField, Slider, SortableList, Switch, type ComboboxOption, type SortableItem } from '../src';
import { expectAccessible } from './a11y';

describe('Eingabe aus dem INTRANET (#137)', () => {
    it('Suche ohne Akzente und Gross/Klein', () => {
        expect(normalizeSearch('  Zürich  Ost ')).toBe('zurich ost');
        expect(filterOptions([{ value: 'a', label: 'Hanna Zürcher', hint: '3a' }, { value: 'b', label: 'Ben' }], 'zurcher 3a').map((o) => o.value)).toEqual(['a']);
    });

    it('Combobox: Tippen filtert, Pfeile, Enter wählt, Esc schliesst', async () => {
        const user = userEvent.setup();
        const fn = vi.fn();
        render(<Combobox aria-label="Person" options={[{ value: 'a', label: 'Anna' }, { value: 'b', label: 'Ben' }, { value: 'c', label: 'Benno' }]} value={null} onChange={fn} />);
        const box = screen.getByRole('combobox');
        await user.type(box, 'ben');
        expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Ben', 'Benno']);
        await user.keyboard('{ArrowDown}{Enter}');
        expect(fn).toHaveBeenCalledWith('c');
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('Mehrfachauswahl: Alle, Kennzeichen entfernen', async () => {
        function T() {
            const [v, setV] = useState<string[]>([]);
            return <MultiSelect label="Klassen" options={[{ value: '1a', label: '1a' }, { value: '1b', label: '1b' }]} value={v} onChange={setV} />;
        }
        const user = userEvent.setup();
        render(<T />);
        await user.click(screen.getByRole('combobox', { name: 'Klassen' }));
        await user.click(screen.getByRole('button', { name: 'Alle' }));
        expect(screen.getByRole('list', { name: 'Gewählte Klassen' })).toHaveTextContent('1a1b');
        await user.click(screen.getByRole('button', { name: '1a entfernen' }));
        expect(screen.getByRole('list', { name: 'Gewählte Klassen' })).not.toHaveTextContent('1a');
    });

    it('Mehrfachauswahl im Field: Pflicht, Fehler, gesperrt (#388)', async () => {
        const feld = (p: { error?: string; disabled?: boolean }) => (
            <Field label="Klassen" hint="Mindestens eine" required {...p}>
                <MultiSelect label="Klassen" options={[{ value: '1a', label: '1a' }]} value={['1a']} onChange={() => undefined} />
            </Field>
        );
        const { container, rerender } = render(feld({ error: 'Wähle mindestens eine Klasse.' }));
        const knopf = screen.getByRole('combobox', { name: /Klassen/ });
        expect(knopf).toBeRequired();
        expect(knopf).toBeInvalid();
        expect(knopf).toHaveAccessibleDescription(/Mindestens eine.*Wähle mindestens eine Klasse/);
        await expectAccessible(container);
        rerender(feld({ disabled: true }));
        expect(screen.getByRole('combobox')).toBeDisabled();
        expect(screen.queryByRole('button', { name: '1a entfernen' })).toBeNull();
    });

    it('Treffer vom Server: ab zwei Zeichen, laden, Fehler mit neuem Versuch, überholte Antwort verfällt (#388)', async () => {
        const user = userEvent.setup();
        const alle = ['Anna', 'Anja', 'Ben'].map((n) => ({ value: n.toLowerCase(), label: n }));
        const offen: { q: string; ok: () => void; nein: () => void }[] = [];
        const suche = vi.fn((q: string) => new Promise<ComboboxOption[]>((ja, nein) => offen.push({ q, ok: () => ja(filterOptions(alle, q)), nein: () => nein(new Error('x')) })));
        function T() {
            const [v, setV] = useState<string | null>(null);
            return <Combobox aria-label="Person" onSearch={suche} value={v} onChange={setV} />;
        }
        const { container } = render(<T />);
        const box = screen.getByRole('combobox');
        await user.type(box, 'a');
        expect(screen.getByText('Mindestens 2 Zeichen eingeben.')).toBeInTheDocument();
        expect(suche).not.toHaveBeenCalled();
        await user.type(box, 'n');
        await waitFor(() => expect(offen).toHaveLength(1));
        expect(screen.getByText('Wird gesucht …')).toBeInTheDocument();
        await user.type(box, 'j');
        await waitFor(() => expect(offen).toHaveLength(2));
        offen[0].ok();
        offen[1].nein();
        await user.click(await screen.findByRole('button', { name: 'Nochmals versuchen' }));
        await waitFor(() => expect(offen).toHaveLength(3));
        offen[2].ok();
        expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual(['Anja']);
        await expectAccessible(container);
        await user.keyboard('{Enter}');
        expect(box).toHaveValue('Anja');
    });

    it('Mehrfachauswahl mit Treffern vom Server behält frühere Wahl und nennt sie (#388)', async () => {
        const user = userEvent.setup();
        function T() {
            const [v, setV] = useState<string[]>(['p1']);
            return <MultiSelect label="Personen" selected={[{ value: 'p1', label: 'Anna Muster' }]} onSearch={async () => [{ value: 'p2', label: 'Ben Beispiel' }]} value={v} onChange={setV} />;
        }
        render(<T />);
        await user.click(screen.getByRole('combobox', { name: 'Personen' }));
        expect(screen.queryByRole('button', { name: 'Alle' })).toBeNull();
        await user.type(screen.getByRole('searchbox'), 'be');
        await user.click(await screen.findByRole('checkbox', { name: 'Ben Beispiel' }));
        expect(screen.getByRole('list', { name: 'Gewählte Personen' })).toHaveTextContent('Anna MusterBen Beispiel');
    });

    it('Datum: eintippen, prüfen, Kalender mit Montag zuerst', async () => {
        expect(parseDate('15.3.27')).toBe('2027-03-15');
        expect(parseDate('31.02.2027')).toBeNull();
        expect(formatDate('2027-03-05')).toBe('05.03.2027');
        const user = userEvent.setup();
        const fn = vi.fn();
        render(<DatePicker aria-label="Datum" value="2027-03-15" onChange={fn} min="2027-03-01" />);
        const feld = screen.getByRole('textbox');
        await user.clear(feld);
        await user.type(feld, '15.02.2027{Enter}');
        expect(screen.getByText(/Datum ab 01.03.2027/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Kalender öffnen' }));
        expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('Mo');
        expect(screen.getByRole('button', { name: 'Montag, 15. März 2027' })).toHaveFocus();
        await user.keyboard('{ArrowRight}{Enter}');
        expect(fn).toHaveBeenLastCalledWith('2027-03-16');
    });

    it('Datum (#268): ungültige Eingabe sperrt das Absenden und wird gemeldet', async () => {
        const user = userEvent.setup();
        const senden = vi.fn((e: Event | { preventDefault: () => void }) => e.preventDefault());
        const gueltig = vi.fn();
        function Formular() {
            const [d, setD] = useState<string | null>(null);
            return (
                <form onSubmit={senden}>
                    <DatePicker aria-label="Ablauf" value={d} onChange={setD} min="2027-03-01" max="2027-06-30" onValidityChange={gueltig} />
                    <button type="submit">Speichern</button>
                </form>
            );
        }
        render(<Formular />);
        const feld = screen.getByRole<HTMLInputElement>('textbox');
        const speichern = screen.getByRole('button', { name: 'Speichern' });
        await user.type(feld, '31.02.2027');
        expect(feld.checkValidity()).toBe(false);
        await user.click(speichern);
        expect(senden).not.toHaveBeenCalled();
        expect(screen.getByText(/Datum als TT.MM.JJJJ/)).toBeInTheDocument();
        expect(gueltig).toHaveBeenLastCalledWith(expect.stringMatching(/TT.MM.JJJJ/));
        await user.clear(feld);
        await user.type(feld, '01.07.2027');
        await user.click(speichern);
        expect(senden).not.toHaveBeenCalled();
        expect(screen.getByText('Datum zwischen 01.03.2027 und 30.06.2027 wählen.')).toBeInTheDocument();
        await user.clear(feld);
        await user.type(feld, '15.03.2027');
        await user.click(speichern);
        expect(senden).toHaveBeenCalledTimes(1);
        expect(gueltig).toHaveBeenLastCalledWith(null);
        await user.clear(feld);
        await user.click(speichern);
        expect(senden).toHaveBeenCalledTimes(2);
    });

    it('Datei: Typ und Grösse', () => {
        const f = new File(['x'.repeat(10)], 'liste.CSV', { type: 'text/csv' });
        expect(acceptsFile(f, '.csv,.xlsx')).toBe(true);
        expect(acceptsFile(f, 'application/pdf')).toBe(false);
        expect(checkFiles([f], { maxSize: 5 })[0].error).toMatch(/zu gross/);
        expect(formatBytes(1_250_000)).toBe('1,2 MB');
    });

    it('Optionsfelder, Schalter, Schieberegler, Suche', async () => {
        const user = userEvent.setup();
        const r = vi.fn();
        const s = vi.fn();
        const q = vi.fn();
        render(
            <>
                <RadioGroup legend="Zielgruppe" value="a" onChange={r} error="Fehlt" options={[{ value: 'a', label: 'Alle' }, { value: 'b', label: 'Lehrpersonen' }]} />
                <Switch checked={false} onCheckedChange={s} label="E-Mail" />
                <Slider label="Anzahl" value={5} onValueChange={() => undefined} unit="Geräte" />
                <SearchField aria-label="Suche" value="abc" onValueChange={q} />
            </>,
        );
        expect(screen.getByRole('group', { name: 'Zielgruppe' })).toHaveAttribute('data-invalid', 'true');
        await user.click(screen.getByRole('radio', { name: 'Lehrpersonen' }));
        expect(r).toHaveBeenCalledWith('b');
        await user.click(screen.getByRole('switch', { name: 'E-Mail' }));
        expect(s).toHaveBeenCalledWith(true);
        expect(screen.getByRole('slider', { name: 'Anzahl' })).toHaveAttribute('aria-valuetext', '5 Geräte');
        await user.click(screen.getByRole('button', { name: 'Suche leeren' }));
        expect(q).toHaveBeenCalledWith('');
    });

    it('Liste umsortieren ohne Ziehen: Leertaste, Pfeil, Leertaste; Esc bricht ab', async () => {
        expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
        function T() {
            const [l, setL] = useState<SortableItem[]>([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }]);
            return <SortableList label="Liste" items={l} onReorder={setL} />;
        }
        const user = userEvent.setup();
        render(<T />);
        screen.getByRole('button', { name: 'A verschieben' }).focus();
        await user.keyboard(' {ArrowDown} ');
        const reihe = () => screen.getAllByRole('button', { name: / verschieben$/ }).map((b) => b.getAttribute('aria-label')?.charAt(0));
        expect(reihe()).toEqual(['B', 'A', 'C']);
        await user.click(screen.getByRole('button', { name: 'C nach oben' }));
        expect(reihe()).toEqual(['B', 'C', 'A']);
    });

    it('Fragebogen: Pflicht, Überspringen, Übersicht, Absenden', async () => {
        const user = userEvent.setup();
        const fn = vi.fn();
        render(
            <Questionnaire
                onSubmit={fn}
                questions={[
                    { id: 'a', type: 'single', title: 'Zufrieden?', required: true, options: [{ value: 'j', label: 'Ja' }, { value: 'n', label: 'Nein' }] },
                    { id: 'b', type: 'text', title: 'Wunsch?' },
                ]}
            />,
        );
        expect(screen.getByText('Frage 1 von 2')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Weiter' }));
        expect(screen.getByText(/Diese Frage ist Pflicht/)).toBeInTheDocument();
        await user.click(screen.getByRole('radio', { name: 'Ja' }));
        await user.click(screen.getByRole('button', { name: 'Weiter' }));
        await user.click(screen.getByRole('button', { name: 'Überspringen' }));
        expect(screen.getByRole('heading', { name: 'Ihre Antworten' })).toHaveFocus();
        expect(screen.getByText('Übersprungen')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Absenden' }));
        expect(fn).toHaveBeenCalledWith({ a: 'j', b: undefined });
    });

    it('Liste und Kalender öffnen nach oben, wenn unten der Platz fehlt und oben reicht (#320)', async () => {
        const user = userEvent.setup();
        const lage = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
        const setzen = (feldOben: number) =>
            lage.mockImplementation(function (this: HTMLElement) {
                const flaeche = this.matches('[role="listbox"], [role="dialog"], [role="group"]');
                const top = flaeche ? feldOben + 40 : feldOben;
                const height = flaeche ? 250 : 36;
                return { top, bottom: top + height, height, left: 0, right: 200, width: 200 } as DOMRect;
            });
        try {
            for (const [oben, seite] of [[700, 'top'], [100, undefined]] as const) {
                setzen(oben);
                const { unmount } = render(
                    <>
                        <Combobox aria-label="Person" options={[{ value: 'a', label: 'Anna' }]} value={null} onChange={() => undefined} />
                        <MultiSelect label="Klassen" options={[{ value: '1a', label: '1a' }]} value={[]} onChange={() => undefined} />
                        <DatePicker aria-label="Frist" value="2027-03-15" onChange={() => undefined} />
                    </>,
                );
                await user.click(screen.getByRole('combobox', { name: 'Person' }));
                expect(screen.getByRole('listbox').dataset.side).toBe(seite);
                await user.click(screen.getByRole('combobox', { name: 'Klassen' }));
                expect(screen.getByRole('dialog', { name: 'Klassen' }).dataset.side).toBe(seite);
                expect(screen.getByRole('searchbox', { name: 'Klassen durchsuchen' })).toHaveFocus();
                await user.click(screen.getByRole('button', { name: 'Kalender öffnen' }));
                expect(screen.getByRole('dialog').dataset.side).toBe(seite);
                unmount();
            }
        } finally {
            lage.mockRestore();
        }
    });

    it('Datumsauswahl: Monat und Jahr direkt wählen, Fokus bleibt, Grenzen gelten (#381)', async () => {
        const user = userEvent.setup();
        const fn = vi.fn();
        render(<DatePicker aria-label="Geburtstag" value="2027-03-15" onChange={fn} min="1950-06-01" max="2027-06-30" />);
        await user.click(screen.getByRole('button', { name: 'Kalender öffnen' }));
        const jahr = screen.getByRole('combobox', { name: 'Jahr' });
        await user.selectOptions(jahr, '1984');
        expect(jahr).toHaveFocus();
        await user.selectOptions(screen.getByRole('combobox', { name: 'Monat' }), 'Oktober');
        expect(screen.getByRole('heading', { name: 'Oktober 1984' })).toBeInTheDocument();
        await user.selectOptions(jahr, '2027');
        // begrenzt auf das späteste Datum; spätere Monate sind gesperrt
        expect(screen.getByRole('heading', { name: 'Juni 2027' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'Juli' })).toBeDisabled();
        await user.selectOptions(jahr, '1984');
        await user.click(screen.getByRole('button', { name: /, 5\. Juni 1984/ }));
        expect(fn).toHaveBeenLastCalledWith('1984-06-05');
    });

    it('Anhang: «Nochmals versuchen» nur bei einem Fehler (#381)', async () => {
        const nochmals = vi.fn();
        const datei = { name: 'Bericht.pdf', size: 1000 };
        const { rerender } = render(<Attachment file={datei} onRetry={nochmals} />);
        expect(screen.queryByRole('button')).toBeNull();
        rerender(<Attachment file={datei} error="Verbindung unterbrochen." onRetry={nochmals} />);
        await userEvent.click(screen.getByRole('button', { name: 'Nochmals versuchen: Bericht.pdf' }));
        expect(nochmals).toHaveBeenCalledOnce();
    });

    it('Fragebogen: Pflichtfrage zeigt sichtbar nur einen Stern (#322)', () => {
        const { container } = render(<Questionnaire title="Umfrage" questions={[{ id: 'a', type: 'single', title: 'Zufrieden?', required: true, options: [{ value: 'j', label: 'Ja' }] }]} onSubmit={() => undefined} />);
        const sterne = [...container.querySelectorAll('[aria-hidden="true"]')].filter((e) => e.textContent === '*' && !e.closest('.sr-only'));
        expect(sterne).toHaveLength(1);
        expect(screen.getByRole('group', { name: 'Zufrieden?' })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Ja' })).toBeRequired();
    });
});
