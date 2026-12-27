import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { BrandWordmark, type BrandKey } from './brand-wordmark';
import { IconButton } from './button';
import { ModuleSymbol, moduleSymbolName } from './module-symbol';
import { ModuleLinkIcon, ModuleSwitcher, type ModuleLink } from './module-switcher';
import { Sheet } from './sheet';
import type { SitemapLinkComponent } from './sitemap';
import { MenuSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/** Schliesst das Menü auf dem Handy; mit `danach` läuft ein Schritt nach dem Schliessen, z. B. die Suche öffnen. */
export type CloseMobileMenu = (danach?: () => void) => void;
/** Inhalt im Menü auf dem Handy; als Funktion bekommt er `close` für Knöpfe wie «Suchen» */
export type MobileMenuContent = ReactNode | ((close: CloseMobileMenu) => ReactNode);

export type AppHeaderProps = {
    /** Produktzusatz der Wortmarke, z. B. «Glossary». */
    product?: string;
    brand?: BrandKey;
    homeUrl?: string;
    /**
     * Symbol vor dem Schriftzug, auch im Menü auf dem Handy. Vorgabe (#361): das Modul-Icon zu `currentModule` bzw. `product`
     * in der gewählten Fassung (Klar, Campus 2D, Bühne, Clay), ohne eigenes Icon «EduKSX». Nur setzen, wenn das Set kein
     * passendes Icon hat; ein übergebenes `EduksxIcon` folgt der Wahl der Person nicht.
     */
    icon?: ReactNode;
    /** Bereich neben dem Schriftzug, z. B. «Administration»; auf dem Handy ausgeblendet */
    area?: string;
    /** Direkt neben dem Modulnamen in derselben Zeile, z. B. `DevicePreview` für Entwickler (#365); auf dem Handy ausgeblendet */
    brandActions?: ReactNode;
    /** Logo der Organisation (zusätzlich zur Wortmarke, KONZEPT-DESIGN 5). */
    organizationLogo?: { src: string; alt: string };
    modules?: ModuleLink[];
    currentModule?: string;
    /** Rechter Bereich: Suche, Ansicht, Farbschema, Person … Mit `mobileMenu` oder `mobileActions` nur ab Tablet. */
    children?: ReactNode;
    /** Bleibt beim Scrollen oben stehen und setzt ihre Höhe als `--kopf-hoehe` am Dokument, damit Leisten darunter kleben */
    sticky?: boolean;
    /** Inhalt des Menüs auf dem Handy (Navigation, Farbschema, Bereichswechsel); der Knopf dazu steht links. Ein Klick auf einen Link schliesst es. */
    mobileMenu?: MobileMenuContent;
    /** Fester Bereich am unteren Rand des Menüs, z. B. Farbschema und Kontrast; die Einträge scrollen darüber */
    mobileMenuFooter?: MobileMenuContent;
    /** Name des Menüs für Bildschirmleser und Knopf */
    mobileMenuTitle?: string;
    /** Auf dem Handy rechts in derselben Zeile, nur Symbole: Hilfe, Person, An- und Abmelden */
    mobileActions?: ReactNode;
    /** Zweite Zeile, z. B. Menü des Bereichs (`NavMenu`), gleiche Breite wie die erste */
    secondRow?: ReactNode;
    /** Link des Frameworks (z. B. Inertia), damit die Seite nicht neu lädt */
    linkComponent?: SitemapLinkComponent;
    /** Breite des Inhalts wie der Seiteninhalt, z. B. `viewWidthClass(view)`. Vorgabe ganze Breite. */
    widthClassName?: string;
    /** Rand wie der Seiteninhalt, z. B. `viewAlignClass(align)`. Vorgabe `mx-auto` (zentriert). */
    alignClassName?: string;
    className?: string;
};

/** Gemeinsame Kopfzeile aller Module (Plattform S7, KONZEPT-DESIGN 6). */
export function AppHeader({
    product,
    brand = 'education',
    homeUrl = '/',
    icon,
    area,
    brandActions,
    organizationLogo,
    modules = [],
    currentModule,
    children,
    sticky = false,
    mobileMenu,
    mobileMenuFooter,
    mobileMenuTitle = tr('Menü'),
    mobileActions,
    secondRow,
    linkComponent: Link,
    widthClassName,
    alignClassName = 'mx-auto',
    className,
}: AppHeaderProps) {
    useUiLanguage();
    const kopf = useRef<HTMLElement>(null);
    const [offen, setOffen] = useState(false);
    const handy = mobileMenu !== undefined || mobileActions !== undefined;

    useLayoutEffect(() => {
        const el = kopf.current;
        if (!sticky || !el) return;
        const wurzel = document.documentElement.style;
        const setzen = () => wurzel.setProperty('--kopf-hoehe', `${el.offsetHeight}px`);
        setzen();
        const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(setzen);
        ro?.observe(el);
        return () => {
            ro?.disconnect();
            wurzel.removeProperty('--kopf-hoehe');
        };
    }, [sticky]);

    const inhalt = cn('flex w-full items-center px-4', alignClassName, widthClassName);
    /** `eng`: in der Kopfzeile unter 360 px weglassen, damit der Schriftzug neben den Symbolen Platz hat */
    const vorgabe = brand === 'education' && <ModuleSymbol name={moduleSymbolName(currentModule ?? '') ?? moduleSymbolName(product?.toLowerCase() ?? '') ?? 'eduksx'} />;
    const bild = icon === undefined ? vorgabe : icon;
    const symbol = (eng: boolean) => bild && (
        <span data-edx="app-header" data-slot="app-header-icon" aria-hidden="true" className={cn('flex shrink-0 [&>*]:size-6', eng && 'max-[359px]:hidden')}>
            {bild}
        </span>
    );
    const schriftzug = <BrandWordmark brand={brand} suffix={product} className="text-lg" />;
    const marke = (
        <>
            {symbol(handy)}
            {schriftzug}{' '}
            {area && (
                <span data-edx="app-header" data-slot="app-header-area" className="ml-1 hidden text-sm font-normal text-muted-foreground desk:inline">
                    {area}
                </span>
            )}
        </>
    );
    const schliessen: CloseMobileMenu = (danach) => {
        setOffen(false);
        // erst nach dem Schliessen, sonst holt das Menü den Fokus zurück
        if (typeof danach === 'function') window.setTimeout(danach);
    };
    const imMenue = (x: MobileMenuContent) => (typeof x === 'function' ? x(schliessen) : x);
    const markeKlassen = 'flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-ring';
    const beiLink = (e: MouseEvent) => {
        if (e.target instanceof Element && e.target.closest('a')) setOffen(false);
    };

    return (
        <>
            <header ref={kopf} data-edx="app-header" data-slot="app-header" className={cn('border-b border-border bg-background text-foreground', sticky && 'sticky top-0 z-(--layer-header) print:static', className)}>
                <div className={cn(inhalt, 'gap-y-2 py-2', handy ? 'gap-x-2 desk:flex-wrap desk:gap-x-4' : 'flex-wrap gap-x-4')}>
                    {mobileMenu !== undefined && (
                        <span className="-ml-2 shrink-0 desk:hidden">
                            <IconButton label={tr('{0} öffnen', mobileMenuTitle)} icon={<MenuSymbol />} tooltipSide="bottom" aria-haspopup="dialog" aria-expanded={offen} onClick={() => setOffen(true)} />
                        </span>
                    )}
                    {Link ? (
                        <Link href={homeUrl} className={markeKlassen}>
                            {marke}
                        </Link>
                    ) : (
                        <a href={homeUrl} className={markeKlassen}>
                            {marke}
                        </a>
                    )}
                    {brandActions && (
                        <div data-edx="app-header" data-slot="app-header-brand-actions" className="hidden items-center gap-2 desk:flex">
                            {brandActions}
                        </div>
                    )}
                    {organizationLogo && <img src={organizationLogo.src} alt={organizationLogo.alt} className={cn('h-8 w-auto', handy && 'hidden desk:block')} />}
                    {mobileActions !== undefined && <div className="ml-auto flex min-w-0 items-center justify-end gap-1 desk:hidden">{mobileActions}</div>}
                    <div className={cn('ml-auto flex-wrap items-center justify-end gap-2', handy ? 'hidden desk:flex' : 'flex')}>
                        {children}
                        <ModuleSwitcher modules={modules} current={currentModule} />
                    </div>
                </div>
                {secondRow !== undefined && (
                    <div data-edx="app-header" data-slot="app-header-second-row" className={cn(inhalt, 'pb-2')}>
                        {secondRow}
                    </div>
                )}
            </header>
            {mobileMenu !== undefined && (
                <Sheet
                    open={offen}
                    onOpenChange={setOffen}
                    side="left"
                    variant="menu"
                    closeLabel={tr('{0} schliessen', mobileMenuTitle)}
                    title={
                        <>
                            <span className="sr-only">{mobileMenuTitle}</span>
                            <span aria-hidden="true" className="flex min-w-0 items-center gap-2">
                                {symbol(false)}
                                {schriftzug}
                            </span>
                        </>
                    }
                    footer={mobileMenuFooter === undefined ? undefined : imMenue(mobileMenuFooter)}
                >
                    <div className="grid gap-6" onClick={beiLink}>
                        {imMenue(mobileMenu)}
                        {modules.length > 0 && (
                            <nav aria-label={tr('Module')} className="grid gap-1">
                                <p className="text-xs font-medium text-muted-foreground">{tr('Module')}</p>
                                {modules.map((m) => (
                                    <a
                                        key={m.key}
                                        href={m.url}
                                        aria-current={m.key === currentModule ? 'page' : undefined}
                                        className="flex min-h-9 items-center gap-2 rounded-md px-2 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:font-semibold"
                                    >
                                        <ModuleLinkIcon module={m} />
                                        {m.name}
                                    </a>
                                ))}
                            </nav>
                        )}
                    </div>
                </Sheet>
            )}
        </>
    );
}
