import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Badge, PageHeader, toCsv } from '../src';
import { csvText, downloadCsv, ImportResult, ListInput, PageSection, readTextFile, SectionNote, type ImportRow } from '../src/experimental';
import { withoutFormulaGuard } from '../src/lib/csv';
import { expectAccessible } from './a11y';

const bytes = (...n: number[]) => new Blob([new Uint8Array(n)]);

/** Fängt Dateien ab, die heruntergeladen würden */
function catchDownloads() {
    const files: { name: string; blob: Blob }[] = [];
    let blob = new Blob();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (b: Blob) => ((blob = b), 'blob:x'), revokeObjectURL: () => undefined }));
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        files.push({ name: this.download, blob });
    });
    return files;
}

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('CSV lesen und schreiben (#503)', () => {
    it('liest UTF-8, Windows-1252 und UTF-16', async () => {
        expect(await readTextFile(new Blob(['Zürich']))).toBe('Zürich');
        expect(await readTextFile(bytes(0x5a, 0xfc))).toBe('Zü');
        expect(await readTextFile(bytes(0xff, 0xfe, 0x5a, 0, 0xfc, 0))).toBe('Zü');
        expect(await readTextFile(bytes(0xfe, 0xff, 0, 0x5a, 0, 0xfc))).toBe('Zü');
    });
    it('schützt vor Formeln, auch nach Leerzeichen und im Titel; Zahlen bleiben Zahlen', () => {
        expect(csvText([['=A1', '+41 44 000 00 00', '-x', '@a', '  =B1', '\t=C1'], [-5, '-1200.50', '-5+1', 'a=b', null, undefined]])).toBe(
            `'=A1;'+41 44 000 00 00;'-x;'@a;'  =B1;"'\t=C1"\r\n-5;-1200.50;'-5+1;a=b;;`,
        );
        expect(csvText([['=HYPERLINK("x";"y")', 'a\nb']])).toBe(`"'=HYPERLINK(""x"";""y"")";"a\nb"`);
        expect(toCsv([{ id: '1', n: '=1+1' }], [{ key: 'n', label: '@Titel' }])).toBe("'@Titel\r\n'=1+1");
    });
    it('hebt den Schutz beim Einlesen auf, andere Apostrophe bleiben', () => {
        expect(["'+41 44", "'=A1", "'s Haus", '+41'].map(withoutFormulaGuard)).toEqual(['+41 44', '=A1', "'s Haus", '+41']);
    });
    it('lädt mit BOM und Endung herunter', async () => {
        const files = catchDownloads();
        downloadCsv('geraete', [['Gerät']]);
        expect(files[0].name).toBe('geraete.csv');
        expect([...new Uint8Array(await files[0].blob.arrayBuffer())].slice(0, 3)).toEqual([0xef, 0xbb, 0xbf]);
    });
});

const TARGETS = [
    { key: 'person', label: 'Person', required: true, aliases: ['E-Mail'] },
    { key: 'tel', label: 'Telefon' },
];

describe('ListInput (#504)', () => {
    const paste = async (text: string) => {
        await userEvent.click(screen.getByRole('tab', { name: 'Aus Excel einfügen' }));
        fireEvent.change(screen.getByRole('textbox', { name: 'Liste' }), { target: { value: text } });
    };
    it('gibt erst beim Prüfen und nur die zugeordneten Spalten weiter, mit der Zeile aus Excel', async () => {
        const onCheck = vi.fn();
        const { container } = render(<ListInput targets={TARGETS} onCheck={onCheck} />);
        expect(screen.getByRole('button', { name: 'Liste prüfen' })).toBeDisabled();
        await paste("E-Mail\tGeheim\tTelefon\na@schule.example\tx\t'+41 1\n\t\t\nb@schule.example\ty\t");
        expect(onCheck).not.toHaveBeenCalled();
        await expectAccessible(container);
        await userEvent.click(screen.getByRole('button', { name: '2 Zeilen prüfen' }));
        expect(onCheck).toHaveBeenCalledWith([
            { row: 2, values: { person: 'a@schule.example', tel: '+41 1' } },
            { row: 4, values: { person: 'b@schule.example', tel: '' } },
        ]);
    });
    it('ein Anführungszeichen mitten im Feld und eine Titelzeile mit nur einer Zelle verschieben keine Spalten', async () => {
        const onCheck = vi.fn();
        render(<ListInput targets={TARGETS} onCheck={onCheck} />);
        await paste('Person\nSchirm 24"\tGeheim\nb\tGeheim');
        await userEvent.click(screen.getByRole('button', { name: '2 Zeilen prüfen' }));
        expect(onCheck).toHaveBeenCalledWith([
            { row: 2, values: { person: 'Schirm 24"' } },
            { row: 3, values: { person: 'b' } },
        ]);
    });
    it('ohne Titelzeile zählt die erste Zeile mit', async () => {
        const onCheck = vi.fn();
        render(<ListInput targets={TARGETS} onCheck={onCheck} />);
        await paste('a@schule.example\t1');
        expect(screen.getByText('Unter der Titelzeile steht keine Zeile.')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('checkbox', { name: 'Die erste Zeile enthält die Titel' }));
        expect(screen.getByText('Noch zuordnen: Person.')).toBeInTheDocument();
        await userEvent.selectOptions(screen.getByRole('combobox', { name: /Person/ }), '0');
        await userEvent.click(screen.getByRole('button', { name: '1 Zeile prüfen' }));
        expect(onCheck).toHaveBeenCalledWith([{ row: 1, values: { person: 'a@schule.example' } }]);
    });
    it('begrenzt Zeilen und Grösse auch beim Einfügen', async () => {
        render(<ListInput targets={TARGETS} onCheck={() => undefined} maxRows={1} maxSize={40} />);
        await paste('Person\na\nb');
        expect(screen.getByText(/Die Liste hat 2 Zeilen, höchstens 1/)).toBeInTheDocument();
        await paste('Person\n' + 'ü'.repeat(20));
        expect(screen.getByText(/Der Text ist zu lang/)).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.getByRole('textbox', { name: 'Liste' })).toHaveAttribute('spellcheck', 'false');
    });
    it('liest eine Datei aus Excel (Windows-1252)', async () => {
        const { container } = render(<ListInput targets={TARGETS} onCheck={() => undefined} />);
        const file = new File([new Uint8Array([...'Person;Telefon\r\nM'].map((c) => c.charCodeAt(0)).concat(0xfc, 0x6c))], 'liste.csv', { type: 'text/csv' });
        await userEvent.upload(container.querySelector<HTMLInputElement>('input[type=file]')!, file);
        await waitFor(() => expect(screen.getByText('Mül')).toBeInTheDocument());
        expect(screen.getByRole('button', { name: '1 Zeile prüfen' })).toBeEnabled();
    });
});

const ROWS: ImportRow[] = [
    { row: 2, status: 'ready', values: { person: 'a' } },
    { row: 3, status: 'approval', reason: 'Zweite Person', values: { person: 'b' } },
    { row: 4, status: 'existing', values: { person: 'c' } },
    { row: 7, status: 'error', reason: 'Person unbekannt', values: { person: '=d' } },
];
const COLUMNS = [{ key: 'person', label: 'Person' }];

describe('ImportResult (#504)', () => {
    const bodyRows = () => screen.getAllByRole('row').slice(1);
    it('zeigt Status als Text, Zusammenfassung und filtert Fehler', async () => {
        const { container } = render(<ImportResult rows={ROWS} columns={COLUMNS} onApply={() => undefined} />);
        expect(screen.getByText('4 Zeilen: 1 bereit, 1 mit Genehmigung, 1 schon da, 1 mit Fehler')).toBeInTheDocument();
        expect(bodyRows()).toHaveLength(4);
        expect(within(bodyRows()[1]).getByText('Braucht Genehmigung')).toBeInTheDocument();
        expect(container.querySelector('[data-slot=import-result]')).toHaveFocus();
        await userEvent.click(screen.getByRole('button', { name: 'Nur Fehler' }));
        expect(bodyRows()).toHaveLength(1);
        expect(within(bodyRows()[0]).getByText('Person unbekannt')).toBeInTheDocument();
        await expectAccessible(container);
    });
    it('fragt bei fehlerhaften Zeilen nach und übernimmt erst dann', async () => {
        const onApply = vi.fn();
        const { rerender } = render(<ImportResult rows={ROWS} columns={COLUMNS} onApply={onApply} />);
        await userEvent.click(screen.getByRole('button', { name: '2 Zeilen übernehmen' }));
        expect(onApply).not.toHaveBeenCalled();
        const dialog = screen.getByRole('alertdialog', { name: '2 von 4 Zeilen übernehmen?' });
        await userEvent.click(within(dialog).getByRole('button', { name: 'Übernehmen' }));
        expect(onApply).toHaveBeenCalledOnce();
        rerender(<ImportResult rows={ROWS} columns={COLUMNS} onApply={onApply} applied />);
        expect(screen.getByText('4 Zeilen: 1 übernommen, 1 beantragt, 1 schon da, 1 nicht übernommen')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /übernehmen/ })).toBeNull();
    });
    it('übernimmt ohne Fehler direkt', async () => {
        const onApply = vi.fn();
        render(<ImportResult rows={ROWS.slice(0, 1)} columns={COLUMNS} onApply={onApply} />);
        await userEvent.click(screen.getByRole('button', { name: '1 Zeile übernehmen' }));
        expect(onApply).toHaveBeenCalledOnce();
    });
    it('gibt fehlerhafte Zeilen als CSV aus', async () => {
        const files = catchDownloads();
        render(<ImportResult rows={ROWS} columns={COLUMNS} />);
        await userEvent.click(screen.getByRole('button', { name: 'Fehler als CSV' }));
        expect(await readTextFile(files[0].blob)).toBe("Zeile;Person;Grund\r\n7;'=d;Person unbekannt");
    });
    it('blättert lange Listen', async () => {
        render(<ImportResult rows={Array.from({ length: 60 }, (_, i) => ({ row: i + 2, status: 'ready' as const, values: {} }))} columns={COLUMNS} />);
        expect(bodyRows()).toHaveLength(50);
        await userEvent.click(screen.getByRole('button', { name: /2$/ }));
        expect(bodyRows()).toHaveLength(10);
    });
});

describe('Seitenabschnitt und Kopfband (#502)', () => {
    it('benennt den Abschnitt nach dem Titel, ohne die Nummer', async () => {
        const { container } = render(
            <PageSection number={1} title="Angaben" id="angaben" description={<SectionNote>Wichtig</SectionNote>} columns={1}>
                Inhalt
            </PageSection>,
        );
        expect(screen.getByRole('region', { name: 'Angaben' })).toHaveAttribute('id', 'angaben');
        expect(screen.getByRole('heading', { level: 2, name: 'Angaben' })).toBeInTheDocument();
        expect(container.querySelector('[data-slot=page-section-frame]')).not.toHaveClass('sm:grid-cols-2');
        await expectAccessible(container);
    });
    it('lässt den Rahmen auf Wunsch weg', () => {
        const { container } = render(<PageSection title="Liste" framed={false} level={3}>Inhalt</PageSection>);
        expect(container.querySelector('[data-slot=page-section-frame]')).toBeNull();
        expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
    });
    it('zeigt Rücksprung und Kennzeichen, sonst bleibt der Kopf wie bisher', () => {
        const { container, rerender } = render(<PageHeader variant="band" back={<a href="/gruppen">Gruppen</a>} title="Musik" badges={<Badge>Aktiv</Badge>} description="Text" />);
        expect(screen.getByRole('link', { name: 'Gruppen' })).toBeInTheDocument();
        expect(screen.getByText('Aktiv')).toBeInTheDocument();
        expect(container.querySelector('header')).toHaveAttribute('data-variant', 'band');
        rerender(<PageHeader title="Musik" description="Text" />);
        expect(container.querySelector('header')).not.toHaveAttribute('data-variant');
    });
});
