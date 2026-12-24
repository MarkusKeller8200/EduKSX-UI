import { StageBadge, type ReleaseStage } from './badge';
import { useId, useState } from 'react';
import { cn } from '../lib/cn';
import { BrandWordmark } from './brand-wordmark';
import { IconButton } from './button';
import { ChevronDownSymbol } from './symbols';

export type FooterLink = {
    /** Sichtbarer Text, z. B. «API» oder «Daten CC BY 4.0». */
    label: string;
    href: string;
    /** Öffnet in neuem Tab (z. B. Quellcode auf GitHub). */
    external?: boolean;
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
    /** Bleibt bei langen Seiten unten sichtbar (Vorgabe ein). */
    sticky?: boolean;
    /** Breite des Inhalts wie der Seiteninhalt, z. B. `viewWidthClass(view)`. Vorgabe `max-w-page-optimized`. */
    widthClassName?: string;
    /** Rand wie der Seiteninhalt, z. B. `viewAlignClass(align, sideNav)` (#212). Vorgabe `mx-auto` (zentriert). */
    alignClassName?: string;
    className?: string;
};

const LINK = 'rounded-sm text-foreground underline decoration-muted-foreground underline-offset-2 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Linktexte der Pflichtlinks (GUIDELINE §4.1). */
export const FOOTER_LABELS = {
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
} as const;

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
    if (apiHref) result.push({ label: FOOTER_LABELS.api, href: apiHref });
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

function FooterAnchor({ link }: { link: FooterLink }) {
    return (
        <a href={link.href} className={LINK} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            {link.label}
        </a>
    );
}

/**
 * Gemeinsame Fusszeile aller Module (#123, GUIDELINE §4.1), Vorbild EduKSX-Glossary.
 * Links Version und Links mit « · », rechts die Signatur. Auf dem Handy eingeklappt: Signatur, Kurzversion und
 * ein Knopf, der Version und Links zeigt; ab `desk:` immer ausgeklappt.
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
    ...linkProps
}: AppFooterProps) {
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const items = footerLinks(linkProps);
    const versionText = `${FOOTER_LABELS.version} ${version}`;

    return (
        <footer
            data-slot="app-footer"
            className={cn(
                'border-t border-border bg-background text-sm text-muted-foreground',
                sticky && 'sticky bottom-0 z-(--layer-raised)',
                className,
            )}
        >
            <div className={cn('flex w-full flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2 desk:gap-x-4', alignClassName, widthClassName)}>
                <div
                    id={panelId}
                    data-offen={open ? 'ja' : 'nein'}
                    className={cn('order-3 w-full flex-wrap items-center gap-x-2 gap-y-1 desk:order-1 desk:flex desk:w-auto desk:min-w-0 desk:flex-1', open ? 'flex' : 'hidden')}
                >
                    {versionHref ? (
                        <a href={versionHref} className={LINK}>
                            {versionText}
                        </a>
                    ) : (
                        <span className="text-foreground">{versionText}</span>
                    )}
                    <StageBadge stage={stage} build={build} />
                    {items.map((link) => (
                        <span key={`${link.label}|${link.href}`} className="contents">
                            <span aria-hidden="true">·</span>
                            <FooterAnchor link={link} />
                        </span>
                    ))}
                </div>
                <div className="order-1 flex items-center gap-2 desk:hidden">
                    <span className="font-mono text-xs">
                        v{version}
                    </span>
                    <StageBadge stage={stage} build={build} />
                    <IconButton
                        label={open ? FOOTER_LABELS.toggleOpen : FOOTER_LABELS.toggleClosed}
                        aria-expanded={open}
                        data-state={open ? 'open' : 'closed'}
                        aria-controls={panelId}
                        onClick={() => setOpen((o) => !o)}
                        icon={<ChevronDownSymbol className={cn('size-4 transition-transform', open && 'rotate-180')} />}
                    />
                </div>
                {signature && (
                    <a
                        href={signatureHref}
                        className="order-2 ml-auto inline-flex shrink-0 items-center gap-1 rounded-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring desk:order-2"
                    >
                        <span>Developed by</span>{' '}
                        <BrandWordmark brand="developer" />
                    </a>
                )}
            </div>
        </footer>
    );
}
