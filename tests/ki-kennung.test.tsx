import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../site/src/app';
import { ENTRIES } from '../site/src/registry';
import { bausteineAusCode, kennung, kennungsTeil, kiAnweisung } from '../site/src/ki';

// Baustein-Kennung und «Für KI kopieren» (#191, KONZEPT-BAUSTEINE §6.9)
describe('Baustein-Kennung für KI', () => {
    beforeAll(() => {
        window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    });

    it('bildet Kennungen aus Seite und Beschriftung', () => {
        expect(kennungsTeil('Grössen und Zustände')).toBe('groessen-und-zustaende');
        expect(kennungsTeil('Symbol-Knöpfe')).toBe('symbol-knoepfe');
        expect(kennungsTeil('Drag & Drop (Kanban)')).toBe('drag-drop-kanban');
        expect(kennung('button')).toBe('EDX-UI:button');
        expect(kennung('button', 'Varianten')).toBe('EDX-UI:button/varianten');
    });

    it('liest die Bausteine aus dem Beispielcode', () => {
        const code = "import { Button, IconButton, type ButtonVariant } from '@eduksx/ui';\nimport { Trash2 } from 'lucide-react';";
        expect(bausteineAusCode(code)).toEqual(['Button', 'IconButton', 'ButtonVariant']);
    });

    it('Anweisung enthält Kennung, Paket, Import, Konzept und Regeln', () => {
        const entry = ENTRIES.find((e) => e.id === 'button')!;
        const text = kiAnweisung({ entry, code: "import { Button } from '@eduksx/ui';\n<Button>Speichern</Button>", beispiel: 'Varianten' });
        expect(text).toMatch(/^EduKSX-UI-Baustein einbauen: EDX-UI:button\/varianten/);
        expect(text).toContain('Aus @eduksx/ui verwenden: Button');
        expect(text).toContain('<Button>Speichern</Button>');
        expect(text).toContain('KONZEPT-BAUSTEINE §2.1 – https://github.com/MarkusKeller8200/EduKSX-UI/blob/main/docs/KONZEPT-BAUSTEINE.md');
        expect(text).toContain('#/button');
        expect(text).toContain('nicht nachbauen');
        expect(text).toContain('// EDX-UI:button/varianten');
    });

    it('jede Seite zeigt ihre Kennung; Kennungen der Beispiele sind je Seite eindeutig', () => {
        for (const e of ENTRIES) {
            window.location.hash = `/${e.id}`;
            const { container, unmount } = render(<App />);
            const kennungen = [...container.querySelectorAll('[data-ki-kennung]')].map((el) => el.getAttribute('data-ki-kennung')!);
            expect(kennungen[0], e.id).toBe(`EDX-UI:${e.id}`);
            for (const k of kennungen) expect(k).toMatch(/^EDX-UI:[a-z0-9-]+(\/[a-z0-9-]+)?$/);
            const doppelt = kennungen.filter((k, i) => kennungen.indexOf(k) !== i);
            expect(doppelt, `${e.id}: doppelte Kennungen`).toEqual([]);
            unmount();
        }
    }, 120_000);

    it('kopiert die Anweisung der Seite mit dem Beispielcode', async () => {
        const user = userEvent.setup();
        const writeText = vi.spyOn(navigator.clipboard, 'writeText');
        window.location.hash = '/button';
        render(<App />);
        await user.click(screen.getByRole('button', { name: 'Für KI kopieren' }));
        expect(writeText).toHaveBeenCalledTimes(1);
        const text = writeText.mock.calls[0][0];
        expect(text).toContain('EDX-UI:button');
        expect(text).toContain('Aus @eduksx/ui verwenden: Button, IconButton, buttonClasses');
        expect(await screen.findByText('Kopiert')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Für KI kopieren: EDX-UI:button/varianten' }));
        expect(writeText.mock.calls[1][0]).toMatch(/^EduKSX-UI-Baustein einbauen: EDX-UI:button\/varianten/);

        await user.click(screen.getByRole('button', { name: 'Anweisung ansehen' }));
        const dialog = screen.getByRole('dialog', { name: 'KI-Anweisung: EDX-UI:button' });
        expect(within(dialog).getByLabelText('KI-Anweisung')).toHaveTextContent('import { Button, IconButton, buttonClasses }');
    });
});
