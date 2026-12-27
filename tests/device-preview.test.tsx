import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppHeader, SidebarLayout } from '../src';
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

/** Fensterbreite nachstellen: `true` = ab «desk»; die zurückgegebene Funktion wechselt sie im laufenden Betrieb. */
function fenster(desk: boolean) {
    let matches = desk;
    const hoerer = new Set<() => void>();
    vi.stubGlobal('matchMedia', () => ({
        get matches() {
            return matches;
        },
        addEventListener: (_: string, cb: () => void) => hoerer.add(cb),
        removeEventListener: (_: string, cb: () => void) => hoerer.delete(cb),
    }));
    return (neu: boolean) =>
        act(() => {
            matches = neu;
            hoerer.forEach((cb) => cb());
        });
}

/** Element oder ein Vorfahre gesperrt? jsdom kennt `inert` nur als Eigenschaft, nicht als Attribut. */
function istGesperrt(e: HTMLElement | null): boolean {
    return !!e && (e.inert === true || istGesperrt(e.parentElement));
}

describe('Gerätevorschau (#365)', () => {
    beforeEach(() => {
        fenster(true);
        window.sessionStorage.clear();
        window.location.hash = '';
    });
    afterEach(() => {
        window.name = '';
        vi.unstubAllGlobals();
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

    it('sperrt auch Seitenleiste und Kopfleiste, die sie überdeckt (#432)', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <>
                <AppHeader product="Registry" brandActions={<DevicePreview allowed />} />
                <SidebarLayout nav={<a href="#/klassen">Klassen</a>} topbar="Pfad">
                    <main>Inhalt</main>
                </SidebarLayout>
            </>,
        );
        const gesperrt = () => ['sidebar', 'sidebar-topbar'].map((s) => istGesperrt(container.querySelector<HTMLElement>(`[data-slot="${s}"]`)));
        await user.click(screen.getByRole('button', { name: 'Handy' }));
        expect(gesperrt()).toEqual([true, true]);
        expect(istGesperrt(screen.getByRole('button', { name: 'Desktop' }))).toBe(false);
        await user.click(screen.getByRole('button', { name: 'Desktop' }));
        expect(gesperrt()).toEqual([false, false]);
    });

    it('Kopfzeile im Rahmen der Seitenleiste bleibt bedienbar (#432)', async () => {
        const { container } = render(
            <SidebarLayout nav={<a href="#/klassen">Klassen</a>} topbar="Pfad">
                <AppHeader product="Registry" brandActions={<DevicePreview allowed />} />
                <main>Inhalt</main>
            </SidebarLayout>,
        );
        await userEvent.click(screen.getByRole('button', { name: 'Handy' }));
        expect(container.querySelector<HTMLElement>('[data-slot="sidebar"]')!.inert).toBe(true);
        expect(istGesperrt(screen.getByRole('button', { name: 'Desktop' }))).toBe(false);
    });

    it('unter «desk» ohne Umschalter ist auch die Vorschau weg, beim Verbreitern kommt sie zurück (#433)', async () => {
        const breite = fenster(true);
        const { container } = render(<Modul />);
        await userEvent.click(screen.getByRole('button', { name: 'Handy' }));
        breite(false);
        expect(buehne()).toBeNull();
        expect(container.querySelector('main')!.inert).toBe(false);
        expect(document.documentElement.style.overflow).toBe('');
        breite(true);
        expect(buehne()).toHaveTextContent('Handy hoch');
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
