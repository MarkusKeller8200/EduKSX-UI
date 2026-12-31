import { useMemo, useState, type ReactNode } from 'react';
import { leavePage } from '../lib/back-guard';
import { tr, useUiLanguage } from '../lib/i18n';
import { useHandy } from '../lib/use-handy';
import { AppearanceButton, type AppearanceButtonProps } from './appearance';
import { IconButton } from './button';
import { ColorSchemeToggle, useColorScheme, type ColorScheme } from './color-scheme-toggle';
import { APPEARANCE_COMMAND, CommandPaletteButton, type CommandItem } from './command-palette';
import { ContrastToggle, useContrast } from './contrast-toggle';
import { DeveloperMode, developerModeCommands } from './developer-mode';
import { Dialog } from './dialog';
import { SettingRow } from './field';
import type { NavGroup, NavLink } from './side-nav';
import { SlidersSymbol } from './symbols';
import { FullscreenButton, ViewAlignToggle, ViewWidthToggle, type ViewWidth } from './view-width-toggle';

/*
 * Baustein «Werkzeuge der Kopfzeile» (KONZEPT-BAUSTEINE 2.96, #475): Suche, Ansicht, Vollbild, Ausrichtung, Farbschema, Kontrast und
 * Erscheinungsbild in fester Reihenfolge. Auf dem Handy bleiben Suche und ein Knopf «Darstellung» mit dem Rest; Ansicht,
 * Vollbild und Ausrichtung haben dort keine Wirkung (DS15, DS37) und fallen weg. Alle Wahlen liegen nur im Browser.
 */

export type HeaderTool = 'search' | 'view' | 'fullscreen' | 'align' | 'colorScheme' | 'contrast' | 'appearance';

/** Seite für die Suche: nur, was die Person sehen darf */
export type HeaderPage = { label: string; href: string; /** Zusatz rechts, z. B. der Bereich */ hint?: string };

export type HeaderToolsProps = {
    /** Seiten des Menüs für die Suche, z. B. aus `pagesFromNav(menue)` */
    pages?: HeaderPage[];
    /** Weitere Einträge der Suche, stehen vor den Seiten */
    items?: CommandItem[];
    /** Öffnet eine Seite aus der Suche, z. B. `(href) => router.visit(href)`; ohne Angabe lädt der Browser sie */
    onNavigate?: (href: string) => void;
    /** Ansicht der Seite aus `useViewWidth()`; ohne Wert erscheinen Ansicht und Ausrichtung nicht */
    view?: ViewWidth;
    onViewChange?: (view: ViewWidth) => void;
    /** Rahmen mit Seitenleiste: «Automatisch» heisst dort linksbündig */
    sideNav?: boolean;
    /** Werkzeuge weglassen; auch ihre Befehle in der Suche entfallen */
    omit?: HeaderTool[];
    /** Vorgaben und Auswahl der Schule für das Erscheinungsbild, auch zur Ausrichtung */
    appearance?: Pick<AppearanceButtonProps, 'defaults' | 'defaultsLabel' | 'themes' | 'styles'>;
    /** Entwicklermodus, Freigabe vom Server (`system.develop`, nur DEV und TEST) */
    developer?: boolean;
    /**
     * Wo der Baustein erscheint. `auto`: überall in der passenden Form. Hat `AppHeader` ein `mobileMenu`, steht er zweimal: mit
     * `desktop` als Inhalt und mit `mobile` in `mobileActions`. So ist immer genau einer eingehängt.
     */
    show?: 'auto' | 'desktop' | 'mobile';
    /** Eigene Werkzeuge des Moduls am Ende, z. B. Hilfe */
    children?: ReactNode;
};

const FARBSCHEMA: { key: ColorScheme; label: string; keywords: string }[] = [
    { key: 'light', label: 'Farbschema: Hell', keywords: 'hell light farbe modus' },
    { key: 'dark', label: 'Farbschema: Dunkel', keywords: 'dunkel dark nacht farbe modus' },
    { key: 'system', label: 'Farbschema: Wie System', keywords: 'system automatisch farbe modus' },
];

export function HeaderTools(props: HeaderToolsProps) {
    const handy = useHandy();
    const { show = 'auto' } = props;
    if (show !== 'auto' && handy !== (show === 'mobile')) return null;
    return <Werkzeuge {...props} handy={handy} />;
}

function Werkzeuge({ pages = [], items = [], onNavigate, view, onViewChange, sideNav, omit = [], appearance, developer = false, children, handy }: HeaderToolsProps & { handy: boolean }) {
    const sprache = useUiLanguage();
    const [schema, setSchema] = useColorScheme();
    const [kontrast, setKontrast] = useContrast();
    const [darstellung, setDarstellung] = useState(false);
    const mit = (t: HeaderTool) => !omit.includes(t);
    const mitFarbe = mit('colorScheme');
    const mitKontrast = mit('contrast');
    const mitBild = mit('appearance');

    const eintraege = useMemo<CommandItem[]>(
        () => [
            ...items,
            ...pages.map((p, i) => ({ id: `seite:${p.href}`, group: tr('Seiten'), label: p.label, hint: p.hint, suggested: i < 5, onSelect: () => (onNavigate ? leavePage(() => onNavigate(p.href)) : window.location.assign(p.href)) })),
            ...(mitFarbe ? FARBSCHEMA.map((f) => ({ id: `farbschema:${f.key}`, group: tr('Einstellungen'), label: tr(f.label), keywords: f.keywords, onSelect: () => setSchema(f.key) })) : []),
            ...(mitKontrast ? [{ id: 'kontrast', group: tr('Einstellungen'), label: kontrast ? tr('Kontrastmodus ausschalten') : tr('Kontrastmodus einschalten'), keywords: 'kontrast hoher sehen barrierefrei', onSelect: () => setKontrast(!kontrast) }] : []),
            ...(mitBild ? [APPEARANCE_COMMAND] : []),
            ...developerModeCommands(developer),
        ],
        // `sprache`: Texte neu holen, wenn die Sprache wechselt
        [items, pages, onNavigate, mitFarbe, mitKontrast, mitBild, kontrast, setSchema, setKontrast, developer, sprache],
    );

    const suche = mit('search') && <CommandPaletteButton items={eintraege} />;
    if (handy)
        return (
            <>
                {suche}
                {(mitFarbe || mitKontrast) && (
                    <>
                        <IconButton data-edx="kopfzeilen-werkzeuge" label={tr('Darstellung')} icon={<SlidersSymbol />} variant="outline" tooltipSide="bottom" aria-haspopup="dialog" onClick={() => setDarstellung(true)} />
                        <Dialog open={darstellung} onOpenChange={setDarstellung} title={tr('Darstellung')} size="sm">
                            <div data-edx="kopfzeilen-werkzeuge" data-slot="header-tools-mobile" className="grid gap-4">
                                {mitFarbe && (
                                    <SettingRow label={tr('Farbschema')}>
                                        <ColorSchemeToggle value={schema} onChange={setSchema} />
                                    </SettingRow>
                                )}
                                {mitKontrast && (
                                    <SettingRow label={tr('Hoher Kontrast')}>
                                        <ContrastToggle value={kontrast} onChange={setKontrast} />
                                    </SettingRow>
                                )}
                            </div>
                        </Dialog>
                    </>
                )}
                {mitBild && <AppearanceButton {...appearance} />}
                {children}
                <DeveloperMode allowed={developer} />
            </>
        );
    const ansicht = view !== undefined && onViewChange !== undefined;
    return (
        <>
            {suche}
            {ansicht && mit('view') && <ViewWidthToggle value={view} onChange={onViewChange} />}
            {mit('fullscreen') && <FullscreenButton />}
            {ansicht && mit('align') && <ViewAlignToggle sideNav={sideNav} defaultAlign={appearance?.defaults?.align} defaultInHeader={appearance?.defaults?.alignInHeader} />}
            {mitFarbe && <ColorSchemeToggle value={schema} onChange={setSchema} />}
            {mitKontrast && <ContrastToggle value={kontrast} onChange={setKontrast} />}
            {mitBild && <AppearanceButton {...appearance} />}
            {children}
            <DeveloperMode allowed={developer} />
        </>
    );
}

/** Seiten aus dem Menü (alle Ebenen) für die Suche, ohne geplante, externe und doppelte Einträge. */
export function pagesFromNav(groups: NavGroup[]): HeaderPage[] {
    const seiten = new Map<string, HeaderPage>();
    const dazu = (e: NavLink | NavGroup, hint: string) => {
        const geplant = 'planned' in e && e.planned;
        const extern = 'external' in e && e.external;
        if (e.href && !geplant && !extern && !seiten.has(e.href)) seiten.set(e.href, { label: e.label, href: e.href, hint: hint === e.label ? undefined : hint });
        for (const u of e.items ?? []) dazu(u, e.label);
    };
    for (const g of groups) dazu(g, g.label);
    return [...seiten.values()];
}
