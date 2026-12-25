import { act, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { AppearanceButton, VIEW_ALIGN_HEADER_STORAGE_KEY, VIEW_ALIGN_STORAGE_KEY, ViewAlignToggle, VIEW_WIDTH_CLASSES, VIEW_WIDTH_STORAGE_KEY, ViewWidthToggle, resolveViewAlign, useViewAlign, useViewWidth, viewAlignClass, viewWidthClass, limitViewWidth, PAGE_KIND_MAX_WIDTH, type ViewWidth } from '../src';

function Demo() {
    const [v, setV] = useState<ViewWidth>('optimized');
    return <ViewWidthToggle value={v} onChange={setV} />;
}

describe('ViewWidthToggle (#19)', () => {
    afterEach(() => window.localStorage.clear());

    it('hat drei benannte Ansichten ohne «Mobil» (#365), Vorgabe darstellungsoptimiert', async () => {
        const user = userEvent.setup();
        render(<Demo />);
        expect(screen.getByRole('group', { name: 'Ansicht' })).toBeInTheDocument();
        const breit = screen.getByRole('button', { name: 'Breit' });
        expect(screen.getByRole('button', { name: 'Darstellungsoptimiert' })).toHaveAttribute('aria-pressed', 'true');
        await user.click(breit);
        expect(breit).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
        expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Darstellungsoptimiert', 'Breit', 'Voll (ganze Breite)']);
    });

    it('useViewWidth speichert die Wahl und ignoriert ungültige Werte', () => {
        const { result } = renderHook(() => useViewWidth());
        expect(result.current[0]).toBe('optimized');
        act(() => result.current[1]('full'));
        expect(window.localStorage.getItem(VIEW_WIDTH_STORAGE_KEY)).toBe('full');
        window.localStorage.setItem(VIEW_WIDTH_STORAGE_KEY, 'riesig');
        expect(renderHook(() => useViewWidth()).result.current[0]).toBe('optimized');
    });

    it('liest den Glossary-Wert narrow als darstellungsoptimiert (#70)', () => {
        window.localStorage.setItem(VIEW_WIDTH_STORAGE_KEY, 'narrow');
        const { result } = renderHook(() => useViewWidth());
        expect(result.current[0]).toBe('optimized');
    });

    it('ein gespeichertes «Mobil» gilt als darstellungsoptimiert (#365)', () => {
        window.localStorage.setItem(VIEW_WIDTH_STORAGE_KEY, 'mobile');
        expect(renderHook(() => useViewWidth()).result.current[0]).toBe('optimized');
    });

    it('viewWidthClass: Seitenart begrenzt die Breite (#215)', () => {
        // Info-Seite: bei «Voll» gilt Breit
        expect(viewWidthClass('full', 'info')).toBe('max-w-page-wide');
        expect(viewWidthClass('wide', 'info')).toBe('max-w-page-wide');
        expect(viewWidthClass('optimized', 'info')).toBe('max-w-page-optimized');
        expect(viewWidthClass('mobile', 'info')).toBe('max-w-page-mobile');
        // Arbeitsseite: alle Stufen
        expect(viewWidthClass('full', 'work')).toBe('max-w-none');
        // Schmale Seite = bisher `true`
        expect(viewWidthClass('full', 'narrow')).toBe('max-w-page-optimized');
        expect(viewWidthClass('mobile', 'narrow')).toBe('max-w-page-mobile');
        // Höchststufe direkt
        expect(viewWidthClass('full', 'wide')).toBe('max-w-page-wide');
        expect(viewWidthClass('mobile', 'wide')).toBe('max-w-page-mobile');
        expect(limitViewWidth('wide', 'optimized')).toBe('optimized');
        expect(limitViewWidth('optimized', 'wide')).toBe('optimized');
        expect(PAGE_KIND_MAX_WIDTH).toEqual({ info: 'wide', work: 'full', narrow: 'optimized' });
        // bisherige Aufrufe unverändert
        for (const v of ['mobile', 'optimized', 'wide', 'full'] as ViewWidth[]) {
            expect(viewWidthClass(v, false)).toBe(VIEW_WIDTH_CLASSES[v]);
            expect(viewWidthClass(v, true)).toBe(viewWidthClass(v, 'narrow'));
        }
    });

    it('viewWidthClass: darstellungsoptimierte Seiten bleiben bei Breit und Voll schmal (#70)', () => {
        expect(viewWidthClass('wide')).toBe(VIEW_WIDTH_CLASSES.wide);
        expect(viewWidthClass('full')).toBe('max-w-none');
        expect(viewWidthClass('wide', true)).toBe(VIEW_WIDTH_CLASSES.optimized);
        expect(viewWidthClass('full', true)).toBe(VIEW_WIDTH_CLASSES.optimized);
        expect(viewWidthClass('mobile', true)).toBe(VIEW_WIDTH_CLASSES.mobile);
    });
});

describe('Ausrichtung des Seitenbereichs (#212)', () => {
    afterEach(() => window.localStorage.clear());

    it('automatisch: links mit Seitenleiste, sonst zentriert; Wahl übersteuert', () => {
        expect(resolveViewAlign('auto', true)).toBe('start');
        expect(resolveViewAlign('auto', false)).toBe('center');
        expect(resolveViewAlign('center', true)).toBe('center');
        expect(resolveViewAlign('start', false)).toBe('start');
        expect(viewAlignClass('auto')).toBe('mx-auto');
        expect(viewAlignClass('auto', true)).toBe('ms-0 me-auto');
        expect(viewAlignClass('center', true)).toBe('mx-auto');
    });

    it('useViewAlign speichert unter eduksx:ausrichtung, null setzt auf Vorgabe zurück, ungültig = automatisch', () => {
        const a = renderHook(() => useViewAlign());
        const b = renderHook(() => useViewAlign());
        expect(a.result.current[0]).toBe('auto');
        act(() => a.result.current[1]('start'));
        expect(window.localStorage.getItem(VIEW_ALIGN_STORAGE_KEY)).toBe('start');
        // andere Stelle derselben Seite folgt
        expect(b.result.current[0]).toBe('start');
        act(() => a.result.current[1](null));
        expect(window.localStorage.getItem(VIEW_ALIGN_STORAGE_KEY)).toBeNull();
        expect(b.result.current[0]).toBe('auto');
        window.localStorage.setItem(VIEW_ALIGN_STORAGE_KEY, 'rechts');
        expect(renderHook(() => useViewAlign()).result.current[0]).toBe('auto');
    });

    it('Erscheinungsbild bietet die Ausrichtung an und setzt sie mit zurück', async () => {
        const user = userEvent.setup();
        render(<AppearanceButton />);
        await user.click(screen.getByRole('button', { name: 'Erscheinungsbild' }));
        const gruppe = screen.getByRole('group', { name: 'Ausrichtung der Seite' });
        expect(within(gruppe).getByRole('radio', { name: 'Automatisch' })).toBeChecked();
        await user.click(within(gruppe).getByRole('radio', { name: 'Links' }));
        expect(window.localStorage.getItem(VIEW_ALIGN_STORAGE_KEY)).toBe('start');
        await user.click(screen.getByRole('button', { name: 'Auf Vorgabe zurücksetzen' }));
        expect(window.localStorage.getItem(VIEW_ALIGN_STORAGE_KEY)).toBeNull();
        expect(within(gruppe).getByRole('radio', { name: 'Automatisch' })).toBeChecked();
    });
});

describe('Ausrichtung in der Kopfzeile (#212)', () => {
    afterEach(() => window.localStorage.clear());

    it('ViewAlignToggle erscheint erst nach Einschalten im Erscheinungsbild und schaltet um', async () => {
        const user = userEvent.setup();
        render(
            <>
                <ViewAlignToggle sideNav />
                <AppearanceButton />
            </>,
        );
        expect(screen.queryByRole('group', { name: 'Ausrichtung' })).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Erscheinungsbild' }));
        await user.click(screen.getByRole('checkbox', { name: /Ausrichtung in der Kopfzeile zeigen/ }));
        expect(window.localStorage.getItem(VIEW_ALIGN_HEADER_STORAGE_KEY)).toBe('an');
        const gruppe = screen.getByRole('group', { name: 'Ausrichtung' });
        expect(within(gruppe).getByRole('button', { name: 'Automatisch (links)' })).toHaveAttribute('aria-pressed', 'true');
        await user.click(within(gruppe).getByRole('button', { name: 'Zentriert' }));
        expect(window.localStorage.getItem(VIEW_ALIGN_STORAGE_KEY)).toBe('center');
        expect(screen.getByRole('radio', { name: 'Zentriert' })).toBeChecked();
        await user.click(screen.getByRole('button', { name: 'Auf Vorgabe zurücksetzen' }));
        expect(window.localStorage.getItem(VIEW_ALIGN_HEADER_STORAGE_KEY)).toBeNull();
        expect(screen.queryByRole('group', { name: 'Ausrichtung' })).toBeNull();
    });

    it('always zeigt den Umschalter auch ohne Einschalten', () => {
        render(<ViewAlignToggle always />);
        expect(screen.getByRole('button', { name: 'Automatisch (zentriert)' })).toBeInTheDocument();
    });
});
