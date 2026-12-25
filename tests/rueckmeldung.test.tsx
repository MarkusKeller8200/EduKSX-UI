import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Banner, Button, HoverCard, MoreMenu, Popover, Skeleton, Spinner, ToastProvider, useToast } from '../src';

describe('Rückmeldung aus dem INTRANET (#139)', () => {
    it('Banner: benannter Bereich, Art für Bildschirmleser, Schliessen', async () => {
        const zu = vi.fn();
        render(<Banner variant="warning" title="Prototyp:" onDismiss={zu}>Daten werden zurückgesetzt.</Banner>);
        const b = screen.getByRole('region', { name: 'Warnung' });
        expect(b).toHaveTextContent('Warnung: Prototyp: Daten werden zurückgesetzt.');
        await userEvent.click(screen.getByRole('button', { name: 'Banner schliessen' }));
        expect(zu).toHaveBeenCalled();
    });

    it('Spinner sagt «Wird geladen» an, Platzhalter ist stumm', () => {
        render(<><Spinner /><Skeleton data-testid="s" /></>);
        expect(screen.getByRole('status')).toHaveTextContent('Wird geladen');
        expect(screen.getByTestId('s')).toHaveAttribute('aria-hidden', 'true');
    });

    it('Popover und Vorschaukarte bleiben im Fenster und wechseln bei Platzmangel die Seite (#326)', async () => {
        const user = userEvent.setup();
        const breite = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(360);
        const lage = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
        try {
            for (const [oben, seite] of [[700, 'top'], [100, 'bottom']] as const) {
                lage.mockImplementation(function (this: HTMLElement) {
                    const fenster = this.matches('[role="dialog"], [role="tooltip"]');
                    const height = fenster ? 200 : 36;
                    const width = fenster ? 288 : 80;
                    return { top: oben, bottom: oben + height, height, left: 190, right: 190 + width, width } as DOMRect;
                });
                const { unmount } = render(
                    <>
                        <Popover label="Filter" trigger={<Button>Filter</Button>}>Inhalt</Popover>
                        <HoverCard content="Mia Muster, Fachstelle ICT"><a href="/p/1">Mia Muster</a></HoverCard>
                    </>,
                );
                await user.click(screen.getByRole('button', { name: 'Filter' }));
                expect(screen.getByRole('dialog').dataset.side).toBe(seite);
                expect(screen.getByRole('dialog').style.translate).toBe('-126px');
                await user.tab();
                expect(screen.getByRole('tooltip').dataset.side).toBe(seite);
                expect(screen.getByRole('tooltip').style.translate).toBe('-126px');
                unmount();
            }
        } finally {
            lage.mockRestore();
            breite.mockRestore();
        }
    });

    it('Menü verschiebt sich seitlich ins Bild (#346)', async () => {
        const user = userEvent.setup();
        const breite = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(360);
        const lage = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top: 100, bottom: 200, height: 100, left: -14, right: 178, width: 192 }) as DOMRect);
        try {
            render(<MoreMenu items={[{ id: 'a', label: 'Ausleihen', onSelect: () => undefined }]} />);
            await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }));
            expect(screen.getByRole('menu').parentElement?.style.translate).toBe('22px');
        } finally {
            lage.mockRestore();
            breite.mockRestore();
        }
    });

    it('Popover: öffnet per Tastatur, Fokus hinein, Esc schliesst und gibt Fokus zurück', async () => {
        const user = userEvent.setup();
        render(<Popover label="Filter" trigger={<Button>Filter</Button>}>{(close) => <Button onClick={close}>Übernehmen</Button>}</Popover>);
        const knopf = screen.getByRole('button', { name: 'Filter' });
        expect(knopf).toHaveAttribute('aria-expanded', 'false');
        knopf.focus();
        await user.keyboard('{Enter}');
        expect(screen.getByRole('dialog', { name: 'Filter' })).toBeInTheDocument();
        expect(knopf).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: 'Übernehmen' })).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(knopf).toHaveFocus();
        await user.click(knopf);
        await user.click(screen.getByRole('button', { name: 'Übernehmen' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(knopf).toHaveFocus();
    });

    it('Vorschaukarte: beim Fokus sofort, Esc schliesst, Link bleibt Link', async () => {
        const user = userEvent.setup();
        render(<HoverCard content="Mia Muster, Fachstelle ICT"><a href="/p/1">Mia Muster</a></HoverCard>);
        await user.tab();
        const link = screen.getByRole('link', { name: 'Mia Muster' });
        expect(link).toHaveFocus();
        expect(link).toHaveAccessibleDescription('Mia Muster, Fachstelle ICT');
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('Toast: erscheint im Bereich «Meldungen», verschwindet nach 6 s, Fehler bleiben', () => {
        vi.useFakeTimers();
        let zeigen: ReturnType<typeof useToast>['toast'] = () => 0;
        function Ausloeser() {
            zeigen = useToast().toast;
            return null;
        }
        render(<ToastProvider><Ausloeser /></ToastProvider>);
        act(() => {
            zeigen({ title: 'Gespeichert', variant: 'success' });
            zeigen({ title: 'Fehlgeschlagen', variant: 'destructive' });
        });
        const bereich = screen.getByRole('region', { name: 'Meldungen' });
        expect(bereich).toHaveTextContent('Erfolg: Gespeichert');
        expect(screen.getByRole('alert')).toHaveTextContent('Fehler: Fehlgeschlagen');
        act(() => vi.advanceTimersByTime(6100));
        expect(bereich).not.toHaveTextContent('Gespeichert');
        expect(bereich).toHaveTextContent('Fehlgeschlagen');
        act(() => {
            for (let i = 0; i < 5; i++) zeigen({ title: `M${i}`, duration: 0 });
        });
        expect(bereich.querySelectorAll('[data-slot="toast"]')).toHaveLength(3);
        vi.useRealTimers();
    });
});
