import { useId, type ReactNode } from 'react';
import { formatDayShort } from '../lib/calendar';
import { cn } from '../lib/cn';
import { Alert } from './alert';
import { Badge } from './badge';
import { buttonClasses } from './button';
import { CheckSymbol, ClockSymbol, MinusSymbol } from './symbols';
import { Collapsible } from './toggle';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Rechteübersicht der Person» (KONZEPT-BAUSTEINE 2.73, #262; EduKSX-Architektur KONZEPT-ROLLEN §8l, RU1–RU8).
 * Auskunft an die angemeldete Person im eigenen Konto, kein Werkzeug der Rechteverwaltung.
 * - Die Daten kommen fertig aus dem Baustein im EduKSX-Core (#506). Hier wird nichts nachgerechnet und nichts ergänzt:
 *   Was nicht in den Daten steht, erscheint nicht, auch kein Hinweis darauf, dass etwas fehlt.
 * - Drei getrennte Blöcke: eigene Rollen, nicht wirksame Rollen, weitere Rollen (ausgegraut). Jede Rolle trägt ihren
 *   Zustand als Symbol und Text, nie nur als Farbe. «Ausgegraut» heisst gedämpfte Schrift mit Kontrast AA und
 *   gestrichelter Rand, nie Transparenz.
 * - Mit Ident im Modul vergebene und ausgesetzte Rollen (#264, §8m VM12): Herkunft «im Modul vergeben» bei den eigenen
 *   Rollen; ausgesetzte Rollen im Block der nicht wirksamen Rollen mit Datum und Ende, ohne Grund und ohne Namen.
 * - Unbekannte Werte (neuer Grund, neue Herkunft) zeigen einen allgemeinen Text, nie den technischen Schlüssel.
 */

/** `module`: im Modul vergeben, in Ident gespeichert (§8m); `local`: nur im Modul geführt */
export type RoleOrigin = 'ident' | 'local' | 'module';
export type InactiveRoleReason = 'linked' | 'organization_managed' | 'transition_ended' | 'expired' | 'not_yet_valid';
export type AssigningOffice = 'ident' | 'module';

/** Daten der Rechteübersicht, wie sie der Core liefert. Tage als `JJJJ-MM-TT`. */
export type RightsOverviewData = {
    /** `local_linked`: lokale Sitzung eines mit Ident verknüpften Kontos, es gelten nur die Grundrechte */
    session: 'full' | 'local_linked';
    organization: { name: string } | null;
    basic_rights: string[];
    access_role: { name: string; description: string | null } | null;
    roles: { name: string; description: string | null; origin: RoleOrigin; valid_from: string | null; valid_until: string | null; rights: string[] }[];
    inactive: { name: string; description: string | null; reason: InactiveRoleReason; since: string | null; valid_from: string | null; valid_until: string | null }[];
    /** Im Modul ausgesetzte Rollen (EduKSX-Core #509); fehlt, solange der Core sie nicht liefert */
    suspended?: { name: string; description: string | null; since: string; until: string }[];
    /** `in_module`: auch die Verwaltung dieses Moduls an der Schule vergibt die Rolle (RU6, VM3); fehlt, solange der Core es nicht liefert */
    available: { name: string; description: string | null; in_module?: boolean }[];
    assigned_by: { office: AssigningOffice; contact: { type: 'email' | 'url'; value: string } | null } | null;
};

export const RIGHTS_OVERVIEW_LABELS = texts({
    title: 'Rollen und Rechte',
    school: 'Schule',
    roles: 'Eigene Rollen',
    noRoles: 'Zurzeit ist in diesem Modul keine Rolle zugewiesen. Es gelten die Grundrechte.',
    assigned: 'zugewiesen',
    originIdent: 'Aus Ident, über die Funktion an der Schule',
    originLocal: 'In diesem Modul vergeben',
    originModule: 'Im Modul vergeben, gespeichert in Ident',
    rights: 'Rechte',
    ofRole: 'Rolle',
    basicRights: 'Grundrechte',
    basicRightsHint: 'Gelten für das Konto, unabhängig von einer Rolle.',
    accessRole: 'Zugangsrolle',
    inactive: 'Nicht wirksame Rollen',
    inactiveHint: 'Diese Rollen geben zurzeit keine Rechte.',
    resting: 'ruht',
    expired: 'abgelaufen',
    notYetValid: 'noch nicht gültig',
    notEffective: 'nicht wirksam',
    reasonLinked: 'Das Konto ist mit Ident verknüpft. Es gelten die Rollen aus Ident.',
    reasonOrganizationManaged: 'Die Rollen dieser Schule werden in Ident geführt.',
    reasonTransitionEnded: 'Die Übergangsfrist für diese Rolle ist abgelaufen.',
    suspended: 'im Modul ausgesetzt',
    suspendedAfter: 'Danach gilt die Rolle wieder.',
    suspendedOffice: 'Auskunft gibt die Rechteverwaltung der Schule',
    available: 'Weitere Rollen in diesem Modul',
    notAssigned: 'nicht zugewiesen',
    assignedBy: 'Vergeben durch',
    officeIdent: 'Rechteverwaltung der Schule',
    officeModule: 'Rechteverwaltung in diesem Modul',
    alsoInModule: 'auch durch die Verwaltung dieses Moduls',
    howIdent: 'Rollen folgen der Funktion an der Schule. Die Rechteverwaltung der Schule trägt die Funktion in Ident ein, die Rolle gilt ab der nächsten Anmeldung.',
    howModule: 'Die Rechteverwaltung vergibt diese Rollen in diesem Modul.',
    contact: 'Kontakt',
    contactPage: 'Kontaktseite der Stelle',
    localLinkedTitle: 'Nur Grundrechte in dieser Sitzung',
    localLinked: 'Das Konto ist mit Ident verknüpft, die Anmeldung lief aber direkt über dieses Modul. Rollen gelten erst nach der Anmeldung über Ident.',
    identLogin: 'Über Ident anmelden',
});
export type RightsOverviewLabels = typeof RIGHTS_OVERVIEW_LABELS;

export type RightsOverviewProps = {
    data: RightsOverviewData;
    /** Adresse der Anmeldung über Ident; erscheint nur in der lokalen Sitzung eines verknüpften Kontos */
    identLoginHref?: string;
    /** Ebene der Hauptüberschrift, die Blöcke liegen eine tiefer */
    level?: 2 | 3;
    labels?: Partial<RightsOverviewLabels>;
    className?: string;
};

export function day(value: string | null): string | null {
    return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDayShort(value) : null;
}

export function validity(from: string | null, until: string | null): string {
    const ab = day(from);
    const bis = day(until);
    if (ab && bis) return tr('Gültig vom {0} bis {1}', ab, bis);
    if (ab) return tr('Gültig ab {0}, unbefristet', ab);
    if (bis) return tr('Gültig bis {0}', bis);
    return tr('Unbefristet gültig');
}

/** Nur `mailto:` und `https:`; alles andere wird nicht zum Link und nicht gezeigt. */
export function contactLink(contact: { type: string; value: string } | null, pageLabel: string): { href: string; text: string } | null {
    if (contact?.type === 'email' && /^[^\s@]+@[^\s@]+$/.test(contact.value)) {
        return { href: `mailto:${contact.value.split('@').map(encodeURIComponent).join('@')}`, text: contact.value };
    }
    if (contact?.type === 'url' && URL.canParse(contact.value) && new URL(contact.value).protocol === 'https:') {
        return { href: contact.value, text: pageLabel };
    }
    return null;
}

/** «Ausgesetzt seit … bis …»; fehlt eine Angabe oder ist sie unlesbar, entfällt nur dieser Teil. */
export function suspension(since: string | null, until: string | null): string {
    const seit = day(since);
    const bis = day(until);
    return [tr('Ausgesetzt'), seit && tr('seit {0}', seit), bis && tr('bis {0}', bis)].filter(Boolean).join(' ');
}

function inactiveTexts(role: RightsOverviewData['inactive'][number], t: RightsOverviewLabels): { state: string; reason?: string; date?: string } {
    const seit = day(role.since);
    const ruht = { state: t.resting, date: seit ? tr('Ruht seit {0}', seit) : undefined };
    switch (role.reason) {
        case 'linked':
            return { ...ruht, reason: t.reasonLinked };
        case 'organization_managed':
            return { ...ruht, reason: t.reasonOrganizationManaged };
        case 'transition_ended':
            return { ...ruht, reason: t.reasonTransitionEnded };
        case 'expired':
            return { state: t.expired, date: day(role.valid_until) ? tr('War gültig bis {0}', day(role.valid_until)) : undefined };
        case 'not_yet_valid':
            return { state: t.notYetValid, date: day(role.valid_from) ? validity(role.valid_from, role.valid_until) : undefined };
        default:
            return { state: t.notEffective };
    }
}

function Role({ state, name, description, badge, children }: { state: 'assigned' | 'inactive' | 'available'; name: string; description: string | null; badge: ReactNode; children?: ReactNode }) {
    const muted = state !== 'assigned';
    return (
        <li
            data-edx="rechteuebersicht"
            data-slot="rights-overview-role"
            data-role-state={state}
            className={cn('grid content-start gap-2 rounded-lg border border-border bg-card p-4 text-sm', muted && 'border-dashed bg-transparent text-muted-foreground')}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={cn('min-w-0 break-words font-semibold', !muted && 'text-foreground')}>{name}</span>
                {badge}
            </div>
            {description && <p>{description}</p>}
            {children}
        </li>
    );
}

function Block({ title, hint, level, children }: { title: string; hint?: ReactNode; level: 3 | 4; children: ReactNode }) {
    const id = useId();
    const H = `h${level}` as 'h3';
    return (
        <section aria-labelledby={id} className="grid gap-3">
            <div className="grid gap-1">
                <H id={id} className="text-base font-semibold">
                    {title}
                </H>
                {hint && <div className="grid max-w-prose gap-1 text-sm text-muted-foreground">{hint}</div>}
            </div>
            {children}
        </section>
    );
}

export function RightsOverview({ data, identLoginHref, level = 2, labels, className }: RightsOverviewProps) {
    useUiLanguage();
    const t = { ...RIGHTS_OVERVIEW_LABELS, ...labels };
    const H = `h${level}` as 'h2';
    const sub = (level + 1) as 3 | 4;
    // In der lokalen Sitzung eines verknüpften Kontos nur Grundrechte und Hinweis (RU3), auch wenn mehr geliefert würde
    const full = data.session === 'full';
    const office = data.assigned_by;
    const contact = contactLink(office?.contact ?? null, t.contactPage);
    const officeName = office?.office === 'ident' ? t.officeIdent : office?.office === 'module' ? t.officeModule : null;
    const how = office?.office === 'ident' ? t.howIdent : office?.office === 'module' ? t.howModule : null;
    const suspended = (full && data.suspended) || [];
    const accessRole = full ? data.access_role : null;

    return (
        <div data-edx="rechteuebersicht" data-slot="rights-overview" className={cn('grid gap-6', className)}>
            <div className="grid gap-1">
                <H className="text-lg font-semibold">{t.title}</H>
                {full && data.organization && (
                    <p className="text-sm text-muted-foreground">
                        {t.school}: <span translate="no">{data.organization.name}</span>
                    </p>
                )}
            </div>

            {!full && (
                <Alert
                    title={t.localLinkedTitle}
                    action={
                        identLoginHref && (
                            <a href={identLoginHref} rel="external" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
                                {t.identLogin}
                            </a>
                        )
                    }
                >
                    {t.localLinked}
                </Alert>
            )}

            {full && (
                <Block title={t.roles} level={sub}>
                    {data.roles.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{t.noRoles}</p>
                    ) : (
                        <ul className="grid gap-3">
                            {data.roles.map((r, i) => (
                                <Role
                                    key={i}
                                    state="assigned"
                                    name={r.name}
                                    description={r.description}
                                    badge={
                                        <Badge variant="success">
                                            <CheckSymbol /> {t.assigned}
                                        </Badge>
                                    }
                                >
                                    <p className="text-muted-foreground">
                                        {r.origin === 'ident' && <>{t.originIdent} · </>}
                                        {r.origin === 'local' && <>{t.originLocal} · </>}
                                        {r.origin === 'module' && <>{t.originModule} · </>}
                                        {validity(r.valid_from, r.valid_until)}
                                    </p>
                                    {r.rights.length > 0 && (
                                        <Collapsible
                                            title={
                                                <span>
                                                    {`${t.rights} (${r.rights.length})`}
                                                    <span className="sr-only">{`, ${t.ofRole} ${r.name}`}</span>
                                                </span>
                                            }
                                        >
                                            <ul className="list-disc space-y-1 pl-5">
                                                {r.rights.map((recht) => (
                                                    <li key={recht}>{recht}</li>
                                                ))}
                                            </ul>
                                        </Collapsible>
                                    )}
                                </Role>
                            ))}
                        </ul>
                    )}
                </Block>
            )}

            {(data.basic_rights.length > 0 || accessRole) && (
                <Block title={t.basicRights} hint={<p>{t.basicRightsHint}</p>} level={sub}>
                    {data.basic_rights.length > 0 && (
                        <ul className="list-disc space-y-1 pl-5 text-sm">
                            {data.basic_rights.map((recht) => (
                                <li key={recht}>{recht}</li>
                            ))}
                        </ul>
                    )}
                    {accessRole && (
                        <p className="text-sm">
                            {t.accessRole}: <span className="font-medium">{accessRole.name}</span>
                            {accessRole.description && <span className="text-muted-foreground"> · {accessRole.description}</span>}
                        </p>
                    )}
                </Block>
            )}

            {full && data.inactive.length + suspended.length > 0 && (
                <Block title={t.inactive} hint={<p>{t.inactiveHint}</p>} level={sub}>
                    <ul className="grid gap-3">
                        {suspended.map((r, i) => (
                            <Role
                                key={`suspended-${i}`}
                                state="inactive"
                                name={r.name}
                                description={r.description}
                                badge={
                                    <Badge variant="outline">
                                        <ClockSymbol /> {t.suspended}
                                    </Badge>
                                }
                            >
                                <p className="text-foreground">
                                    {suspension(r.since, r.until)}. {day(r.until) && t.suspendedAfter}
                                </p>
                                <p>
                                    {t.suspendedOffice}
                                    {office?.office === 'ident' && contact && (
                                        <>
                                            {': '}
                                            <a href={contact.href} rel="noreferrer" className="break-words text-link underline underline-offset-2">
                                                {contact.text}
                                            </a>
                                        </>
                                    )}
                                </p>
                            </Role>
                        ))}
                        {data.inactive.map((r, i) => {
                            const { state, reason, date } = inactiveTexts(r, t);
                            return (
                                <Role
                                    key={i}
                                    state="inactive"
                                    name={r.name}
                                    description={r.description}
                                    badge={
                                        <Badge variant="outline">
                                            <ClockSymbol /> {state}
                                        </Badge>
                                    }
                                >
                                    {(date || reason) && <p className="text-foreground">{[date, reason].filter(Boolean).join('. ')}</p>}
                                </Role>
                            );
                        })}
                    </ul>
                </Block>
            )}

            {full && data.available.length > 0 && (
                <Block
                    title={t.available}
                    level={sub}
                    hint={
                        (how || contact) && (
                            <>
                                {how && <p>{how}</p>}
                                {contact && (
                                    <p>
                                        {t.contact}:{' '}
                                        <a href={contact.href} rel="noreferrer" className="break-words text-link underline underline-offset-2">
                                            {contact.text}
                                        </a>
                                    </p>
                                )}
                            </>
                        )
                    }
                >
                    <ul className="grid gap-3 sm:grid-cols-2">
                        {data.available.map((r, i) => (
                            <Role
                                key={i}
                                state="available"
                                name={r.name}
                                description={r.description}
                                badge={
                                    <Badge variant="outline" className="border-dashed text-muted-foreground">
                                        <MinusSymbol /> {t.notAssigned}
                                    </Badge>
                                }
                            >
                                {officeName && (
                                    <p>
                                        {t.assignedBy}: {officeName}
                                        {r.in_module === true && office?.office === 'ident' && `, ${t.alsoInModule}`}
                                    </p>
                                )}
                            </Role>
                        ))}
                    </ul>
                </Block>
            )}
        </div>
    );
}
