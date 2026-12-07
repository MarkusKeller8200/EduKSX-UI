import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Workspace, arrangeWindows, workspaceAvailable, type WorkspaceWindow } from '../src';
import { checkA11y } from './a11y';

const blocking = async (el: Element) => (await checkA11y(el)).blocking.map((v) => v.id);

// Nur erfundene Beispieldaten.
const FENSTER: WorkspaceWindow[] = [
    { id: 'a', title: 'Klasse 2a', x: 0, y: 0, children: <p>Plan 2a</p> },
    { id: 'b', title: 'Klasse 2b', x: 400, y: 0, children: <p>Plan 2b</p> },
];

describe('Arbeitsfläche (DS24, #111)', () => {
    it('nur auf dem Desktop in Breit und Voll', () => {
        expect(workspaceAvailable('wide', true)).toBe(true);
        expect(workspaceAvailable('full', true)).toBe(true);
        expect(workspaceAvailable('optimized', true)).toBe(false);
        expect(workspaceAvailable('mobile', true)).toBe(false);
        expect(workspaceAvailable('full', false)).toBe(false);
    });

    it('zeigt in schmalen Ansichten den Ersatz statt Fenster', () => {
        const { rerender } = render(<Workspace view="optimized" desk windows={FENSTER} fallback={<p>Tabs</p>} />);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByText('Tabs')).toBeInTheDocument();
        rerender(<Workspace view="full" desk={false} windows={FENSTER} />);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByRole('region', { name: 'Klasse 2a' })).toBeInTheDocument();
    });

    it('Fenster mit Titel, nicht modal, ohne blockierende Befunde', async () => {
        const { container } = render(
            <main>
                <Workspace view="wide" desk windows={FENSTER} />
            </main>,
        );
        const dialogs = screen.getAllByRole('dialog');
        expect(dialogs).toHaveLength(2);
        expect(dialogs[0]).toHaveAttribute('aria-modal', 'false');
        expect(screen.getByRole('dialog', { name: /Klasse 2a/ })).toBeInTheDocument();
        expect(screen.getByRole('group', { name: 'Taskleiste' })).toBeInTheDocument();
        expect(await blocking(container)).toEqual([]);
    });

    it('verschiebt und vergrössert per Pfeiltasten', () => {
        render(<Workspace view="wide" desk windows={FENSTER} />);
        const win = screen.getByRole('dialog', { name: /Klasse 2a/ });
        fireEvent.keyDown(screen.getByRole('button', { name: '«Klasse 2a» verschieben (Pfeiltasten)' }), { key: 'ArrowRight' });
        fireEvent.keyDown(screen.getByRole('button', { name: '«Klasse 2a» verschieben (Pfeiltasten)' }), { key: 'ArrowDown', shiftKey: true });
        expect(win.style.left).toBe('16px');
        expect(win.style.top).toBe('64px');
        fireEvent.keyDown(screen.getByRole('button', { name: 'Grösse von «Klasse 2a» ändern (Pfeiltasten)' }), { key: 'ArrowRight' });
        expect(win.style.width).toBe('376px');
        // nicht über den linken Rand hinaus
        for (let i = 0; i < 5; i++) fireEvent.keyDown(screen.getByRole('button', { name: '«Klasse 2a» verschieben (Pfeiltasten)' }), { key: 'ArrowLeft' });
        expect(win.style.left).toBe('0px');
    });

    it('wechselt mit Alt+Bild↓, minimiert, holt über die Taskleiste zurück und schliesst', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(<Workspace view="full" desk windows={FENSTER} onClose={onClose} />);
        const a = screen.getByRole('dialog', { name: /Klasse 2a/ });
        const b = screen.getByRole('dialog', { name: /Klasse 2b/ });
        fireEvent.keyDown(b, { key: 'PageDown', altKey: true });
        expect(a).toHaveFocus();
        expect(a).toHaveAttribute('data-aktiv', 'an');

        await user.click(screen.getByRole('button', { name: '«Klasse 2a» minimieren' }));
        expect(screen.queryByRole('dialog', { name: /Klasse 2a/ })).toBeNull();
        const taskbar = screen.getByRole('group', { name: 'Taskleiste' });
        const knopf = within(taskbar).getByRole('button', { name: /Klasse 2a/ });
        expect(knopf).toHaveAttribute('aria-pressed', 'false');
        await user.click(knopf);
        expect(screen.getByRole('dialog', { name: /Klasse 2a/ })).toHaveFocus();

        await user.click(screen.getByRole('button', { name: '«Klasse 2b» schliessen' }));
        expect(onClose).toHaveBeenCalledWith('b');
        expect(screen.queryByRole('dialog', { name: /Klasse 2b/ })).toBeNull();
        expect(within(taskbar).queryByRole('button', { name: /Klasse 2b/ })).toBeNull();
    });

    it('ordnet Fenster in ein Raster', () => {
        expect(arrangeWindows(4, { w: 1000, h: 600 }, 10)).toEqual([
            { x: 10, y: 10, w: 485, h: 285 },
            { x: 505, y: 10, w: 485, h: 285 },
            { x: 10, y: 305, w: 485, h: 285 },
            { x: 505, y: 305, w: 485, h: 285 },
        ]);
        render(<Workspace view="wide" desk windows={FENSTER} />);
        fireEvent.click(screen.getByRole('button', { name: 'Anordnen' }));
        const b = screen.getByRole('dialog', { name: /Klasse 2b/ });
        expect(b.style.top).toBe('12px');
    });
});
