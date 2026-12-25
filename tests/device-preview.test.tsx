import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppHeader } from '../src';
import { DEVICE_PREVIEW_KEY, DevicePreview, isDevicePreview } from '../src/components/device-preview';

const buehne = () => screen.queryByRole('region', { name: /^Gerätevorschau/ });

function Modul({ allowed = true }: { allowed?: boolean }) {
    return (
        <>
            <AppHeader product="Glossary" brandActions={<DevicePreview allowed={allowed} />} />
            <main>
                <button type="button">Speichern</button>
            </main>
        </>
    );
}

describe('Gerätevorschau (#365)', () => {
    beforeEach(() => {
        window.sessionStorage.clear();
        window.location.hash = '';
    });
    afterEach(() => {
        window.name = '';
        vi.restoreAllMocks();
    });

    it('steht in der Kopfzeile direkt neben dem Modulnamen', () => {
        render(<Modul />);
        const platz = screen.getByRole('group', { name: 'Gerätevorschau' }).closest('[data-slot="app-header-brand-actions"]');
        expect(platz?.previousElementSibling).toBe(screen.getByRole('link', { name: /Glossary/ }));
        expect(screen.getByRole('button', { name: 'Desktop' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('ohne Freigabe erscheint nichts, auch nicht mit gemerkter Wahl', () => {
        window.sessionStorage.setItem(DEVICE_PREVIEW_KEY, 'phone');
        render(<Modul allowed={false} />);
        expect(screen.queryByRole('button', { name: 'Handy' })).toBeNull();
        expect(buehne()).toBeNull();
    });

    it('zeigt die Seite in Gerätegrösse, dreht und endet mit «Desktop»', async () => {
        const user = userEvent.setup();
        const { container } = render(<Modul />);
        await user.click(screen.getByRole('button', { name: 'Handy' }));
        expect(buehne()).toHaveTextContent('Handy hoch · 390 × 844 px');
        expect(screen.getByTitle('Vorschau Handy hoch')).toHaveAttribute('src', window.location.href);
        // Die Seite dahinter ist nicht bedienbar
        expect(container.querySelector('main')!.inert).toBe(true);
        await user.click(screen.getByRole('button', { name: 'Querformat' }));
        expect(buehne()).toHaveTextContent('Handy quer · 844 × 390 px');
        expect(window.sessionStorage.getItem(DEVICE_PREVIEW_KEY)).toBe('phone:quer');
        await user.click(screen.getByRole('button', { name: 'Desktop' }));
        expect(buehne()).toBeNull();
        expect(container.querySelector('main')!.inert).toBe(false);
        expect(document.documentElement.style.overflow).toBe('');
        expect(window.sessionStorage.getItem(DEVICE_PREVIEW_KEY)).toBeNull();
    });

    it('merkt die Wahl im Tab', () => {
        window.sessionStorage.setItem(DEVICE_PREVIEW_KEY, 'tablet:quer');
        render(<Modul />);
        expect(buehne()).toHaveTextContent('Tablet quer · 1180 × 820 px');
    });

    /** jsdom lädt keine Seiten in Rahmen: Fenster der Vorschau nachstellen */
    function rahmen(href: string) {
        const location = { href, origin: window.location.origin, replace: vi.fn(), reload: vi.fn() };
        Object.defineProperty(screen.getByTitle(/^Vorschau/), 'contentWindow', { value: { location } });
        return location;
    }

    it('«Desktop» fährt auf der Seite weiter, die in der Vorschau offen ist', async () => {
        const user = userEvent.setup();
        render(<Modul />);
        await user.click(screen.getByRole('button', { name: 'Tablet' }));
        rahmen(`${window.location.origin}/#/klassen`);
        await user.click(screen.getByRole('button', { name: 'Desktop' }));
        expect(window.location.hash).toBe('#/klassen');
    });

    it('folgt, wenn das Modul die Seite wechselt', async () => {
        render(<Modul />);
        await userEvent.click(screen.getByRole('button', { name: 'Handy' }));
        const ort = rahmen(`${window.location.origin}/#/klassen`);
        fireEvent(window, new Event('hashchange'));
        expect(ort.replace).toHaveBeenCalledWith(window.location.href);
    });

    it('erscheint nicht in der Vorschau selbst', () => {
        vi.spyOn(window, 'parent', 'get').mockReturnValue({} as Window);
        window.name = 'eduksx-geraetevorschau';
        expect(isDevicePreview()).toBe(true);
        render(<Modul />);
        expect(screen.queryByRole('button', { name: 'Handy' })).toBeNull();
    });
});
