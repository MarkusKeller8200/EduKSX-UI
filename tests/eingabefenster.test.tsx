import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Sheet } from '../src';
import { EditSheet, SPLIT_EDIT_KEY, SplitEditView } from '../src/experimental';
import { anchoredPosition } from '../src/lib/window-placement';

const FENSTER = { width: 1600, height: 900 };
const link = (left: number, top: number) => ({ left, right: left + 100, top, bottom: top + 20 });

describe('Eingabefenster: Platzprüfung (#468)', () => {
    const klein = { width: 384, height: 300 };
    it('öffnet unterhalb und linksbündig', () => {
        expect(anchoredPosition(link(200, 100), klein, FENSTER)).toEqual({ side: 'below', left: 200, top: 126 });
    });
    it('öffnet oberhalb, wenn unten der Platz fehlt', () => {
        expect(anchoredPosition(link(200, 800), klein, FENSTER)).toEqual({ side: 'above', left: 200, top: 494 });
    });
    it('steht rechtsbündig, wenn rechts der Platz fehlt', () => {
        expect(anchoredPosition(link(1480, 100), klein, FENSTER)).toEqual({ side: 'below', left: 1196, top: 126 });
    });
    it('passt weder unten noch oben', () => {
        expect(anchoredPosition(link(200, 400), { width: 384, height: 600 }, FENSTER)).toBeNull();
    });
    it('hält die gewählte Seite und bleibt ganz im Bild, wenn der Inhalt wächst', () => {
        expect(anchoredPosition(link(200, 500), { width: 384, height: 500 }, FENSTER, 'below')).toEqual({ side: 'below', left: 200, top: 388 });
    });
});

describe('Eingabefenster: Ort je Bildschirm (#468)', () => {
    afterEach(() => vi.restoreAllMocks());
    const gross = (breit: boolean) => {
        const vorher = window.matchMedia;
        vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ ...vorher(q), matches: breit && q.includes('1280px'), addEventListener: () => undefined, removeEventListener: () => undefined }));
        vi.spyOn(HTMLButtonElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(50, 40, 100, 20));
        vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1600);
    };
    function Seite({ size }: { size?: 'md' | 'lg' }) {
        const [offen, setOffen] = useState(false);
        return (
            <>
                <button onClick={() => setOffen(true)}>Frist ändern</button>
                <EditSheet open={offen} onOpenChange={setOffen} title="Frist" size={size} dirty={false} onSave={() => {}}>
                    <input aria-label="Neue Frist" />
                </EditSheet>
            </>
        );
    }
    const oeffnen = async () => {
        await userEvent.click(screen.getByRole('button', { name: 'Frist ändern' }));
        return screen.getByRole('dialog', { name: 'Frist' });
    };

    it('klein beim Auslöser, Fokus danach zurück', async () => {
        gross(true);
        render(<Seite />);
        const d = await oeffnen();
        expect(d).toHaveAttribute('data-placement', 'below');
        expect(d.style.left).toBe('50px');
        await userEvent.click(within(d).getByRole('button', { name: 'Abbrechen' }));
        expect(screen.getByRole('button', { name: 'Frist ändern' })).toHaveFocus();
        expect(d.style.left).toBe('');
    });
    it('gross in der Mitte', async () => {
        gross(true);
        render(<Seite size="lg" />);
        expect(await oeffnen()).toHaveAttribute('data-placement', 'center');
    });
    it('auf kleinen Bildschirmen und bei Details bleibt es am Rand', async () => {
        gross(false);
        const { unmount } = render(<Seite />);
        const d = await oeffnen();
        expect(d).not.toHaveAttribute('data-placement');
        expect(d).toHaveClass('ml-auto', 'h-full');
        unmount();
        vi.restoreAllMocks();
        gross(true);
        render(<Sheet open onOpenChange={() => {}} title="Hilfe" />);
        expect(screen.getByRole('dialog', { name: 'Hilfe' })).toHaveClass('ml-auto', 'h-full');
    });
});

describe('Liste mit einfahrender Eingabe (#469)', () => {
    let platz = 1200;
    beforeEach(() => {
        platz = 1200;
        localStorage.clear();
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, platz, 500));
    });
    afterEach(() => vi.restoreAllMocks());
    const speichern = vi.fn();
    function Seite({ saving }: { saving?: boolean }) {
        const [id, setId] = useState<string | null>(null);
        const [text, setText] = useState('');
        return (
            <SplitEditView
                open={id !== null}
                onOpenChange={(o) => !o && setId(null)}
                entryKey={id ?? undefined}
                title={`Eintrag ${id}`}
                dirty={text !== ''}
                saving={saving}
                onDiscard={() => setText('')}
                onSave={speichern}
                list={(leave) => ['A', 'B'].map((x) => <button key={x} onClick={() => leave(() => setId(x))}>{`Öffnen ${x}`}</button>)}
            >
                <input aria-label="Raum" value={text} onChange={(e) => setText(e.target.value)} />
            </SplitEditView>
        );
    }
    const klick = (name: string) => userEvent.click(screen.getByRole('button', { name }));

    it('ohne Auswahl nur die Liste; Öffnen setzt den Fokus ins Feld, Esc bringt ihn zurück', async () => {
        render(<Seite />);
        expect(screen.queryByRole('separator')).not.toBeInTheDocument();
        await klick('Öffnen A');
        expect(screen.getByRole('region', { name: 'Eintrag A' })).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Raum')).toHaveFocus();
        await userEvent.keyboard('{Escape}');
        expect(screen.queryByRole('region')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Öffnen A' })).toHaveFocus();
    });

    it('nächster Eintrag wechselt direkt, mit Änderungen erst nach «Verwerfen»', async () => {
        render(<Seite />);
        await klick('Öffnen A');
        await klick('Öffnen B');
        expect(screen.getByRole('region', { name: 'Eintrag B' })).toBeInTheDocument();
        await userEvent.type(screen.getByLabelText('Raum'), '12');
        await klick('Öffnen A');
        await klick('Weiter bearbeiten');
        expect(screen.getByRole('region', { name: 'Eintrag B' })).toBeInTheDocument();
        expect(screen.getByLabelText('Raum')).toHaveValue('12');
        await klick('Öffnen A');
        await klick('Verwerfen');
        expect(screen.getByRole('region', { name: 'Eintrag A' })).toBeInTheDocument();
        expect(screen.getByLabelText('Raum')).toHaveValue('');
        expect(screen.getByLabelText('Raum')).toHaveFocus();
    });

    it('Eingabetaste speichert', async () => {
        render(<Seite />);
        await klick('Öffnen A');
        await userEvent.type(screen.getByLabelText('Raum'), '12{Enter}');
        expect(speichern).toHaveBeenCalledTimes(1);
    });

    it('merkt sich die Breite im Browser, Doppelklick stellt die Vorgabe wieder her', async () => {
        const { unmount } = render(<Seite />);
        await klick('Öffnen A');
        const linie = screen.getByRole('separator', { name: 'Breite der Liste' });
        expect(linie).toHaveAttribute('aria-valuenow', '66.7');
        await userEvent.click(linie);
        expect(localStorage.getItem(SPLIT_EDIT_KEY)).toBeNull();
        act(() => linie.focus());
        await userEvent.keyboard('{ArrowLeft}');
        expect(localStorage.getItem(SPLIT_EDIT_KEY)).toBe('64.7');
        unmount();
        render(<Seite />);
        await klick('Öffnen B');
        expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '64.7');
        await userEvent.dblClick(screen.getByRole('separator'));
        expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '66.7');
        expect(localStorage.getItem(SPLIT_EDIT_KEY)).toBeNull();
    });

    it('unbrauchbarer gespeicherter Wert: Vorgabe bzw. Grenze', async () => {
        localStorage.setItem(SPLIT_EDIT_KEY, 'abc');
        const { unmount } = render(<Seite />);
        await klick('Öffnen A');
        expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '66.7');
        unmount();
        localStorage.setItem(SPLIT_EDIT_KEY, '99');
        render(<Seite />);
        await klick('Öffnen A');
        expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '80');
    });

    it('zu wenig Platz: Eingabe als Seitenpanel', async () => {
        platz = 800;
        render(<Seite />);
        await klick('Öffnen A');
        expect(screen.getByRole('dialog', { name: 'Eintrag A' })).toBeInTheDocument();
        expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    });
});
