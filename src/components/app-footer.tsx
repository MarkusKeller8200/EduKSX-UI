import { StageBadge, type ReleaseStage } from './badge';
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { BrandWordmark } from './brand-wordmark';
import { IconButton } from './button';
import type { SitemapLinkComponent } from './sitemap';
import { ChevronUpSymbol } from './symbols';
import { texts, useUiLanguage } from '../lib/i18n';

export type FooterLink = {
    /** Sichtbarer Text, z. B. «API» oder «Daten CC BY 4.0». */
    label: string;
    href: string;
    /** Öffnet in neuem Tab (z. B. Quellcode auf GitHub). */
    external?: boolean;
    /** Kein Link des Frameworks, auch mit `linkComponent` (z. B. `/api/docs`) */
    native?: boolean;
};

export type AppFooterProps = {
    /** Laufende Version ohne «v», z. B. «0.17.1». */
    version: string;
    /** Stufe des Builds (Beta-Stempel hinter der Version), Vorgabe ohne Stempel. */
    stage?: ReleaseStage | string;
    /** Build, z. B. kurzer Commit; erscheint im Tooltip des Stempels. */
    build?: string;
    /** Versionsseite des Moduls (Änderungen, Releases). */
    versionHref?: string;
    /** Pflichtlinks (GUIDELINE §4.1, W1–W13), in fester Reihenfolge. Fehlt eine Adresse, entfällt der Link. */
    helpHref?: string;
    privacyHref?: string;
    legalHref?: string;
    /** Impressum als eigene Seite (W8) */
    imprintHref?: string;
    /** API-Beschreibung, `/api/docs` (W2) */
    apiHref?: string;
    /** Entwicklerhinweise (W3) */
    developerHref?: string;
    /** KI-Hinweise (W4) */
    aiHref?: string;
    /** Text zur Lizenz der Daten (W10), z. B. «Daten CC BY 4.0» oder «Daten nicht freigegeben» */
    dataLicense?: string;
    /** Adresse der Lizenz; ohne Adresse führt der Text auf «Rechtliches» */
    dataLicenseUrl?: string;
    /** Übersichtsseite des Repositorys (W11), Einstellung der Instanz */
    pagesUrl?: string;
    /** Ko-fi (W12), Einstellung der Instanz; nur ein einfacher Link */
    sponsorUrl?: string;
    /** Quellcode der laufenden Version (AGPL-3.0 §13), z. B. Tag auf GitHub. */
    sourceUrl?: string;
    /** Lizenz des Quellcodes im Linktext, Vorgabe «AGPL-3.0». */
    sourceLicense?: string;
    /** Fehler melden, z. B. Issue-Formular des Moduls. */
    issuesUrl?: string;
    /** Zusätzliche Links des Moduls (z. B. «Text prüfen», «Administration»), stehen nach den KI-Hinweisen. */
    links?: FooterLink[];
    /** Signatur «Developed by MarKusSXCH» (M4: Vorgabe ein, Admin der Instanz darf abschalten). */
    signature?: boolean;
    signatureHref?: string;
    /** Link des Frameworks (z. B. Inertia) für interne Links, damit die Seite nicht neu lädt */
    linkComponent?: SitemapLinkComponent;
    /** Bleibt bei langen Seiten unten sichtbar (Vorgabe ein). */
    sticky?: boolean;
    /** Breite des Inhalts wie der Seiteninhalt, z. B. `viewWidthClass(view)`. Vorgabe `max-w-page-optimized`. */
    widthClassName?: string;
    /** Rand wie der Seiteninhalt, z. B. `viewAlignClass(align, sideNav)` (#212). Vorgabe `mx-auto` (zentriert). */
    alignClassName?: string;
    className?: string;
};

const LINK = 'rounded-sm whitespace-nowrap text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Linktexte der Pflichtlinks (GUIDELINE §4.1). */
export const FOOTER_LABELS = texts({
    version: 'Version',
    help: 'Hilfe',
    privacy: 'Datenschutz',
    legal: 'Rechtliches',
    imprint: 'Impressum',
    api: 'API',
    developer: 'Entwickler',
    ai: 'KI-Hinweise',
    pages: 'GitHub Pages',
    sponsor: 'Ko-fi',
    source: 'Quellcode',
    issues: 'Fehler melden',
    toggleOpen: 'Version und Links ausblenden',
    toggleClosed: 'Version und Links anzeigen',
} as const);

export type FooterLinksInput = Pick<
    AppFooterProps,
    'helpHref' | 'privacyHref' | 'legalHref' | 'imprintHref' | 'apiHref' | 'developerHref' | 'aiHref' | 'dataLicense' | 'dataLicenseUrl' | 'pagesUrl' | 'sponsorUrl' | 'sourceUrl' | 'sourceLicense' | 'issuesUrl' | 'links'
>;

/** Links der Fusszeile in der verbindlichen Reihenfolge (ohne Version). */
export function footerLinks({
    helpHref,
    privacyHref,
    legalHref,
    imprintHref,
    apiHref,
    developerHref,
    aiHref,
    dataLicense,
    dataLicenseUrl,
    pagesUrl,
    sponsorUrl,
    sourceUrl,
    sourceLicense = 'AGPL-3.0',
    issuesUrl,
    links = [],
}: FooterLinksInput): FooterLink[] {
    const result: FooterLink[] = [];
    if (helpHref) result.push({ label: FOOTER_LABELS.help, href: helpHref });
    if (privacyHref) result.push({ label: FOOTER_LABELS.privacy, href: privacyHref });
    if (legalHref) result.push({ label: FOOTER_LABELS.legal, href: legalHref });
    if (imprintHref) result.push({ label: FOOTER_LABELS.imprint, href: imprintHref });
    if (apiHref) result.push({ label: FOOTER_LABELS.api, href: apiHref, native: true });
    if (developerHref) result.push({ label: FOOTER_LABELS.developer, href: developerHref });
    if (aiHref) result.push({ label: FOOTER_LABELS.ai, href: aiHref });
    result.push(...links);
    if (dataLicense && dataLicenseUrl) result.push({ label: dataLicense, href: dataLicenseUrl, external: true });
    else if (dataLicense && legalHref) result.push({ label: dataLicense, href: legalHref });
    if (pagesUrl) result.push({ label: FOOTER_LABELS.pages, href: pagesUrl, external: true });
    if (sourceUrl) result.push({ label: `${FOOTER_LABELS.source} (${sourceLicense})`, href: sourceUrl, external: true });
    if (sponsorUrl) result.push({ label: FOOTER_LABELS.sponsor, href: sponsorUrl, external: true });
    if (issuesUrl) result.push({ label: FOOTER_LABELS.issues, href: issuesUrl, external: true });
    return result;
}

function FooterAnchor({ link, component: Link }: { link: Omit<FooterLink, 'label'> & { label: ReactNode }; component?: SitemapLinkComponent }) {
    if (Link && !link.external && !link.native)
        return (
            <Link href={link.href} className={LINK}>
                {link.label}
            </Link>
        );
    return (
        <a href={link.href} className={LINK} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            {link.label}
        </a>
    );
}

/**
 * Gemeinsame Fusszeile aller Module (#123, #277, GUIDELINE §4.1), Vorbild EduKSX-Glossary.
 * Version und Links als Fliesstext mit « · », rechts daneben die Signatur. Auf dem Handy eine Zeile mit Signatur,
 * Kurzversion und einem Knopf; Version und Links öffnen darüber, der Knopf bleibt am selben Ort. Ab `desk:` immer offen.
 */
export function AppFooter({
    version,
    stage,
    build,
    versionHref,
    signature = true,
    signatureHref = 'https://markussx.ch/eduksx',
    sticky = true,
    widthClassName = 'max-w-page-optimized',
    alignClassName = 'mx-auto',
    className,
    linkComponent,
    ...linkProps
}: AppFooterProps) {
    useUiLanguage();
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const fuss = useRef<HTMLElement>(null);
    // Höhe der klebenden Fusszeile für Leisten, die darüber kleben (z. B. `SelectionBar`)
    useEffect(() => {
        const el = fuss.current;
        if (!sticky || !el || typeof ResizeObserver === 'undefined') return;
        const wurzel = document.documentElement.style;
        const beobachter = new ResizeObserver(() => wurzel.setProperty('--app-footer-height', `${el.offsetHeight}px`));
        beobachter.observe(el);
        return () => {
            beobachter.disconnect();
            wurzel.removeProperty('--app-footer-height');
        };
    }, [sticky]);
    const items = footerLinks(linkProps);
    /** Sichtbar nur die Nummer, auf dem Handy ohne Zusatz (die Stufe zeigt der Stempel); der Name des Links sagt für Bildschirmleser auch «Version». */
    const versionLink = (short: boolean) => {
        const text = short ? `v${version.split(/[-+]/)[0]}` : version;
        const label = (
            <>
                <span className="sr-only">{FOOTER_LABELS.version}</span>{' '}
                {text}
            </>
        );
        return versionHref ? <FooterAnchor link={{ label, href: versionHref }} component={linkComponent} /> : <span className="whitespace-nowrap text-foreground">{label}</span>;
    };

    return (
        <footer
            ref={fuss}
            data-edx="app-footer"
            data-slot="app-footer"
            className={cn(
                'border-t border-border bg-background text-sm text-muted-foreground',
                sticky && 'sticky bottom-0 z-(--layer-raised)',
                className,
            )}
        >
            <div className={cn('flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 desk:flex-nowrap', alignClassName, widthClassName)}>
                <div id={panelId} data-offen={open ? 'ja' : 'nein'} className={cn('w-full leading-6 desk:block desk:w-auto desk:min-w-0', open ? 'block' : 'hidden')}>
                    <span aria-hidden="true">{FOOTER_LABELS.version} </span>
                    {versionLink(false)}{' '}
                    <StageBadge stage={stage} build={build} className="align-middle" />
                    {items.map((link) => (
                        <Fragment key={`${link.label}|${link.href}`}>
                            <span aria-hidden="true">{'\u00a0· '}</span>
                            <FooterAnchor link={link} component={linkComponent} />
                        </Fragment>
                    ))}
                </div>
                <div className="flex w-full flex-wrap items-center gap-x-1.5 desk:w-auto desk:shrink-0">
                    {signature && (
                        <a
                            href={signatureHref}
                            className="inline-flex shrink-0 items-center gap-1 rounded-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                            <span>Developed by</span> <BrandWordmark brand="developer" />
                        </a>
                    )}
                    <div className="-mr-2 ml-auto flex min-w-0 items-center gap-1.5 desk:hidden">
                        {versionLink(true)}
                        <StageBadge stage={stage} build={build} />
                        <IconButton
                            label={open ? FOOTER_LABELS.toggleOpen : FOOTER_LABELS.toggleClosed}
                            aria-expanded={open}
                            data-state={open ? 'open' : 'closed'}
                            aria-controls={panelId}
                            onClick={() => setOpen((o) => !o)}
                            icon={<ChevronUpSymbol className={cn('size-4 transition-transform', open && 'rotate-180')} />}
                        />
                    </div>
                </div>
            </div>
        </footer>
    );
}
