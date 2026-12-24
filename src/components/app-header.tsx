import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { BrandWordmark, type BrandKey } from './brand-wordmark';
import { IconButton } from './button';
import { ModuleSwitcher, type ModuleLink } from './module-switcher';
import { Sheet } from './sheet';
import type { SitemapLinkComponent } from './sitemap';
import { MenuSymbol } from './symbols';

export type AppHeaderProps = {
    /** Produktzusatz der Wortmarke, z. B. «Glossary». */
    product?: string;
    brand?: BrandKey;
    homeUrl?: string;
    /** Logo der Organisation (zusätzlich zur Wortmarke, KONZEPT-DESIGN 5). */
    organizationLogo?: { src: string; alt: string };
    modules?: ModuleLink[];
    currentModule?: string;
    /** Rechter Bereich: Suche, Ansicht, Farbschema, Person … Mit `mobileMenu` oder `mobileActions` nur ab Tablet. */
    children?: ReactNode;
    /** Bleibt beim Scrollen oben stehen und setzt ihre Höhe als `--kopf-hoehe` am Dokument, damit Leisten darunter kleben */
    sticky?: boolean;
    /** Inhalt des Menüs auf dem Handy (Navigation, Farbschema, Bereichswechsel); der Knopf dazu steht links. Ein Klick auf einen Link schliesst es. */
    mobileMenu?: ReactNode;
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
    organizationLogo,
    modules = [],
    currentModule,
    children,
    sticky = false,
    mobileMenu,
    mobileMenuTitle = 'Menü',
    mobileActions,
    secondRow,
    linkComponent: Link,
    widthClassName,
    alignClassName = 'mx-auto',
    className,
}: AppHeaderProps) {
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
    const marke = <BrandWordmark brand={brand} suffix={product} className="text-lg" />;
    const markeKlassen = 'flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-ring';
    const beiLink = (e: MouseEvent) => {
        if (e.target instanceof Element && e.target.closest('a')) setOffen(false);
    };

    return (
        <>
            <header ref={kopf} data-edx="app-header" data-slot="app-header" className={cn('border-b border-border bg-background text-foreground', sticky && 'sticky top-0 z-(--layer-header) print:static', className)}>
                <div className={cn(inhalt, 'gap-y-2 py-2', handy ? 'gap-x-2 desk:flex-wrap desk:gap-x-4' : 'flex-wrap gap-x-4')}>
                    {mobileMenu !== undefined && (
                        <span className="-ml-2 shrink-0 desk:hidden">
                            <IconButton label={`${mobileMenuTitle} öffnen`} icon={<MenuSymbol />} tooltipSide="bottom" aria-haspopup="dialog" aria-expanded={offen} onClick={() => setOffen(true)} />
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
                <Sheet open={offen} onOpenChange={setOffen} side="left" size="sm" title={mobileMenuTitle}>
                    <div className="grid gap-6" onClick={beiLink}>
                        {mobileMenu}
                        {modules.length > 0 && (
                            <nav aria-label="Module" className="grid gap-1">
                                <p className="text-xs font-medium text-muted-foreground">Module</p>
                                {modules.map((m) => (
                                    <a
                                        key={m.key}
                                        href={m.url}
                                        aria-current={m.key === currentModule ? 'page' : undefined}
                                        className="flex min-h-9 items-center gap-2 rounded-md px-2 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:font-semibold"
                                    >
                                        {m.icon && <img src={m.icon} alt="" width={20} height={20} />}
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
