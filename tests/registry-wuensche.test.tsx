import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button, DropdownMenu, FormActions, IconButton, Sheet, SideNav, Tabs, buildSitemap, cn, type NavGroup } from '../src';
import { ButtonRow, EditSheet, ExportMenu, PictureHeader, SaveButton, TextButton, useTabParam } from '../src/experimental';
import { THEME_CSS } from '../src/generated/css';

const nichts = () => undefined;

describe('Fehler (#436, #438, #429, #439)', () => {
    it('theme.css bindet dark: an die Klasse .dark', () => {
        expect(THEME_CSS).toContain('@custom-variant dark (&:where(.dark, .dark *));');
    });

    it('Symbolknopf heisst wie `label`, Pfeil abschaltbar; mit Text bleibt der Text der Name', () => {
        const { container, rerender } = render(<DropdownMenu trigger={<svg />} label="Drucken" chevron={false} items={[]} />);
        expect(screen.getByRole('button', { name: 'Drucken' })).toBeInTheDocument();
        expect(container.querySelectorAll('svg')).toHaveLength(1);
        rerender(<DropdownMenu trigger="Aktionen" label="Aktionen zur Klasse" items={[]} />);
        expect(screen.getByRole('button', { name: 'Aktionen' })).not.toHaveAttribute('aria-label');
        expect(container.querySelectorAll('svg')).toHaveLength(1);
    });

    it('Export mit Dialog meldet nicht «Export bereit», CSV schon', async () => {
        const user = userEvent.setup();
        render(<ExportMenu formats={[{ id: 'pdf', label: 'PDF …', onExport: nichts }, { id: 'csv', label: 'CSV', onExport: nichts }]} />);
        await user.click(screen.getByRole('button', { name: 'Export' }));
        await user.click(screen.getByRole('menuitem', { name: 'PDF …' }));
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        await user.click(screen.getByRole('button', { name: 'Export' }));
        await user.click(screen.getByRole('menuitem', { name: 'CSV' }));
        expect(screen.getByRole('status')).toHaveTextContent('CSV: Export bereit');
    });

    it('hidden in className ersetzt die Anzeigeart des Bausteins, andere Klassen bleiben', () => {
        expect(cn('inline-flex gap-2', 'hidden sm:inline-flex')).toBe('gap-2 hidden sm:inline-flex');
        expect(cn('inline-flex', 'sm:hidden')).toBe('inline-flex sm:hidden');
        expect(cn('flex', 'overflow-hidden')).toBe('flex overflow-hidden');
        render(<Button className="hidden desk:inline-flex">Text</Button>);
        expect(screen.getByRole('button', { name: 'Text' })).not.toHaveClass('inline-flex');
    });

    it('IconButton blendet mit der Hülle des Tooltips aus', () => {
        render(<IconButton label="Laden" icon={<svg />} className="hidden desk:flex text-link" />);
        const knopf = screen.getByRole('button', { name: 'Laden' });
        expect(knopf).toHaveClass('text-link', 'inline-flex');
        expect(knopf).not.toHaveClass('hidden');
        expect(knopf.parentElement).toHaveClass('hidden', 'desk:flex');
        expect(knopf.parentElement).not.toHaveClass('inline-flex');
    });
});

describe('Menü mit Grund (#437)', () => {
    it('gesperrter Eintrag mit Grund ist erreichbar, löst nichts aus; ohne Grund übersprungen', async () => {
        const user = userEvent.setup();
        const gewaehlt = vi.fn();
        render(
            <DropdownMenu
                trigger="Aktionen"
                label="Aktionen"
                items={[
                    { id: 'a', label: 'Öffnen', onSelect: nichts },
                    { id: 'b', label: 'Archivieren', disabled: true, onSelect: gewaehlt },
                    { id: 'c', label: 'Abschliessen', disabled: true, disabledReason: 'Zuerst zuteilen', onSelect: gewaehlt },
                ]}
            />,
        );
        await user.click(screen.getByRole('button', { name: 'Aktionen' }));
        await user.keyboard('{ArrowDown}');
        const c = screen.getByRole('menuitem', { name: /^Abschliessen\s*–\s*Zuerst zuteilen$/ });
        expect(c).toHaveFocus();
        expect(c).toHaveAttribute('aria-disabled', 'true');
        await user.keyboard('{Enter}');
        expect(gewaehlt).not.toHaveBeenCalled();
        expect(screen.getByRole('menu')).toBeInTheDocument();
    });
});

describe('Speichern (#440)', () => {
    function Formular({ onSubmit }: { onSubmit: () => void }) {
        const [w, setW] = useState('');
        const [alt, setAlt] = useState('');
        return (
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    onSubmit();
                    setAlt(w);
                }}
            >
                <input aria-label="Name" value={w} onChange={(e) => setW(e.target.value)} />
                <FormActions dirty={w !== alt} />
            </form>
        );
    }

    it('inaktiv mit Grund, Eingabetaste sendet nichts, nach dem Speichern bleibt der Fokus', async () => {
        const user = userEvent.setup();
        const senden = vi.fn();
        render(<Formular onSubmit={senden} />);
        const knopf = screen.getByRole('button', { name: 'Speichern' });
        expect(knopf).toHaveAttribute('aria-disabled', 'true');
        expect(knopf).toHaveAccessibleDescription('Keine Änderungen zum Speichern');
        await user.type(screen.getByLabelText('Name'), '{Enter}');
        await user.click(knopf);
        expect(senden).not.toHaveBeenCalled();
        await user.type(screen.getByLabelText('Name'), 'x');
        expect(knopf).not.toHaveAttribute('aria-disabled');
        await user.click(knopf);
        expect(senden).toHaveBeenCalledTimes(1);
        expect(knopf).toHaveAttribute('aria-disabled', 'true');
        expect(knopf).toHaveFocus();
    });

    it('ohne `dirty` bleibt «Speichern» aktiv; SaveButton zeigt den Grund selbst', () => {
        const { unmount } = render(<FormActions />);
        expect(screen.getByRole('button', { name: 'Speichern' })).not.toHaveAttribute('aria-disabled');
        unmount();
        render(<SaveButton dirty={false} reason="Nichts geändert" />);
        expect(screen.getByRole('button', { name: 'Speichern' })).toHaveAccessibleDescription('Nichts geändert');
        expect(screen.getByText('Nichts geändert')).toBeVisible();
    });
});

describe('Bearbeiten im Seitenpanel (#441)', () => {
    const zeigen = (props: Partial<Parameters<typeof EditSheet>[0]> = {}) => {
        const p = { onOpenChange: vi.fn(), onSave: vi.fn(), onDiscard: vi.fn() };
        render(
            <EditSheet open title="Klasse bearbeiten" dirty={false} {...p} {...props}>
                <input aria-label="Name" />
            </EditSheet>,
        );
        return p;
    };
    const panel = () => screen.getByRole('dialog', { name: 'Klasse bearbeiten' });

    it('ohne Änderung schliesst Esc und «Abbrechen» direkt', () => {
        const p = zeigen();
        fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape' });
        fireEvent.click(within(panel()).getByRole('button', { name: 'Abbrechen' }));
        expect(p.onOpenChange.mock.calls).toEqual([[false], [false]]);
    });

    it.each(['Esc', 'daneben', 'Schliessen', 'Abbrechen'])('mit Änderung fragt %s nach', (weg) => {
        const p = zeigen({ dirty: true });
        if (weg === 'Esc') fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape' });
        else if (weg === 'daneben') fireEvent.click(panel());
        else fireEvent.click(within(panel()).getByRole('button', { name: weg }));
        expect(p.onOpenChange).not.toHaveBeenCalled();
        const frage = screen.getByRole('alertdialog', { name: 'Änderungen verwerfen?' });
        fireEvent.click(within(frage).getByRole('button', { name: 'Weiter bearbeiten' }));
        expect(p.onOpenChange).not.toHaveBeenCalled();
        fireEvent.click(within(panel()).getByRole('button', { name: 'Abbrechen' }));
        fireEvent.click(screen.getByRole('button', { name: 'Verwerfen' }));
        expect(p.onDiscard).toHaveBeenCalledTimes(1);
        expect(p.onOpenChange).toHaveBeenCalledWith(false);
    });

    it('Absenden speichert nur mit Änderung; während des Speicherns bleibt das Panel offen', () => {
        const p = zeigen({ dirty: true });
        fireEvent.click(within(panel()).getByRole('button', { name: 'Speichern' }));
        expect(p.onSave).toHaveBeenCalledTimes(1);
    });

    it('schliesst nicht, während gespeichert wird', () => {
        const p = zeigen({ dirty: true, saving: true });
        fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape' });
        fireEvent.click(within(panel()).getByRole('button', { name: 'Schliessen' }));
        expect(p.onOpenChange).not.toHaveBeenCalled();
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
});

describe('Seitenpanel: Schliessen durch den Browser (#441)', () => {
    it('öffnet wieder, wenn das Modul zuerst nachfragt; die Eingabe bleibt', () => {
        render(
            <EditSheet open title="Klasse" dirty onOpenChange={() => {}} onSave={() => {}}>
                <input aria-label="Name" defaultValue="1a" />
            </EditSheet>,
        );
        const panel = screen.getByRole<HTMLDialogElement>('dialog', { name: 'Klasse' });
        act(() => {
            panel.close();
            fireEvent(panel, new Event('close'));
        });
        expect(panel.open).toBe(true);
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
        expect(screen.getByLabelText('Name')).toHaveValue('1a');
    });
    it('Esc während einer Eingabemethode schliesst nicht', () => {
        const zu = vi.fn();
        render(<Sheet open title="Filter" onOpenChange={zu}><input aria-label="Name" /></Sheet>);
        fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape', isComposing: true });
        expect(zu).not.toHaveBeenCalled();
        fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape' });
        expect(zu).toHaveBeenCalledWith(false);
    });
});

describe('Reiter einer Seite (#442)', () => {
    const TABS = [
        { id: 'a', title: 'Angaben', hint: 'Angaben fehlen', content: 'A' },
        { id: 'b', title: 'Kinder', content: 'B' },
    ];
    function Seite() {
        const [v, setV] = useTabParam(TABS);
        return <Tabs label="Bereiche" tabs={TABS} value={v} onValueChange={setV} />;
    }
    it('Hinweis wird vorgelesen, Wahl steht in der Adresse, unbekannte Werte ergeben den ersten', async () => {
        window.history.replaceState({ router: 1 }, '', '/klasse?seite=2&tab=gibtsnicht');
        const { unmount } = render(<Seite />);
        expect(screen.getByRole('tab', { name: 'Angaben (Angaben fehlen)' })).toHaveAttribute('aria-selected', 'true');
        await userEvent.click(screen.getByRole('tab', { name: 'Kinder' }));
        expect(window.location.search).toBe('?seite=2&tab=b');
        expect(window.history.state).toEqual({ router: 1 });
        unmount();
        render(<Seite />);
        expect(screen.getByRole('tab', { name: 'Kinder' })).toHaveAttribute('aria-selected', 'true');
        act(() => window.history.replaceState(null, '', '/'));
    });
});

describe('Reiter folgt einem Link des Routers (#442)', () => {
    it('pushState wechselt den Reiter, wo der Browser es meldet', async () => {
        const nav = new EventTarget();
        vi.stubGlobal('navigation', nav);
        window.history.replaceState(null, '', '/?tab=b');
        const TABS = [{ id: 'a', title: 'Angaben', content: 'A' }, { id: 'b', title: 'Kinder', content: 'B' }];
        function Seite() {
            const [v, setV] = useTabParam(TABS);
            return <Tabs label="Bereiche" tabs={TABS} value={v} onValueChange={setV} />;
        }
        render(<Seite />);
        await act(async () => {
            window.history.pushState(null, '', '/?tab=a');
            nav.dispatchEvent(new Event('currententrychange'));
        });
        expect(screen.getByRole('tab', { name: 'Angaben' })).toHaveAttribute('aria-selected', 'true');
        act(() => window.history.replaceState(null, '', '/'));
        vi.unstubAllGlobals();
    });
});

describe('Anzahl in der Seitenleiste (#446)', () => {
    it('Untergruppe behält ihre eigene Zahl in «schlicht»', async () => {
        const groups: NavGroup[] = [{ id: 'g', label: 'Schule', items: [{ id: 'u', label: 'Anträge', count: 5, items: [{ id: 'n', label: 'Neu', href: '/n', count: 2 }] }] }];
        render(<SideNav groups={groups} variant="schlicht" iconOnly={false} />);
        await userEvent.click(screen.getByRole('button', { name: 'Schule, 7 offen' }));
        expect(screen.getByText('Anträge').parentElement).toHaveTextContent('5');
    });
    const GRUPPEN: NavGroup[] = [
        { id: 'g', label: 'Schule', items: [{ id: 'x', label: 'Rückmeldungen', href: '/x', count: 3 }, { id: 'y', label: 'Anträge', href: '/y', count: 120 }, { id: 'z', label: 'Leer', href: '/z', count: 0 }] },
    ];
    it('zeigt die Zahl am Eintrag, zugeklappt die Summe', async () => {
        render(<SideNav groups={GRUPPEN} iconOnly={false} />);
        const gruppe = screen.getByRole('button', { name: 'Schule, 123 offen' });
        await userEvent.click(gruppe);
        expect(gruppe).toHaveAccessibleName('Schule');
        expect(screen.getByRole('link', { name: 'Rückmeldungen, 3 offen' })).toBeInTheDocument();
        expect(within(screen.getByRole('link', { name: 'Anträge, 120 offen' })).getByText('99+')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Leer' })).toBeInTheDocument();
    });
    it('eingeklappt steht die Summe am Symbol, die Sitemap bleibt ohne Zahl', () => {
        render(<SideNav groups={GRUPPEN} iconOnly />);
        expect(screen.getByRole('button', { name: /Schule.*, 123 offen/ })).toBeInTheDocument();
        expect(JSON.stringify(buildSitemap(GRUPPEN))).not.toContain('123');
    });
});

describe('Textaktion, Knopfreihe, Seitenkopf (#443–#445)', () => {
    it('Textaktion ist ein Knopf, der kein Formular sendet', () => {
        render(<TextButton icon={<svg />}>Zuweisen</TextButton>);
        expect(screen.getByRole('button', { name: 'Zuweisen' })).toHaveAttribute('type', 'button');
    });
    it('Knopfreihe gibt allen dieselbe Breite', () => {
        const { container } = render(<ButtonRow minWidth="7rem" stack={false}><Button>A</Button><Button>B</Button></ButtonRow>);
        expect(container.firstElementChild).toHaveClass('inline-grid', 'grid-flow-col');
        expect(container.firstElementChild).not.toHaveClass('flex-col-reverse');
    });
    it('Knopfreihe: `hidden` gilt auf jeder Breite, die Mindestbreite am Knopf', () => {
        const { container } = render(<ButtonRow className="hidden lg:inline-grid" minWidth="7rem"><Button>A</Button></ButtonRow>);
        expect(container.firstElementChild).toHaveClass('hidden', 'lg:inline-grid', '[&>*]:min-w-(--knopf-min)');
        expect(container.firstElementChild).not.toHaveClass('sm:inline-grid');
        expect(container.firstElementChild).not.toHaveClass('flex');
    });
    it('Seitenkopf: Bild als Schmuck, in Klassisch keines', () => {
        const { container, rerender } = render(<PictureHeader title="Klasse" image="/b.svg" stil="campus" />);
        expect(container.querySelector('img')).toHaveAttribute('alt', '');
        expect(screen.getByRole('heading', { level: 1, name: 'Klasse' })).toBeInTheDocument();
        rerender(<PictureHeader title="Klasse" image="/b.svg" stil="klassisch" />);
        expect(container.querySelector('img')).toBeNull();
    });
});
