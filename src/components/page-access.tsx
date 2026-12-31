import { useMemo, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';
import { Badge } from './badge';
import { DataTable, type DataColumn, type DataTableGroup } from './data-table';
import { NativeSelect } from './field';
import type { SitemapLinkComponent } from './sitemap';

/*
 * Baustein «Zugriff je Seite» (KONZEPT-BAUSTEINE 2.99, #482, KONZEPT-ADMINSEITEN A1): Seite, Recht und Rollen mit Suche und Filter nach
 * Rolle. Er nennt Rollen, nie Personen (ADS16). Anzahlen je Rolle gibt das Modul nur mit, wenn die Person das Recht der
 * Benutzerverwaltung hat. Weitere Wege zu denselben Daten (PDF, Export) stehen bei der Seite. Nur lesen, kein Export.
 */

export type PageAccessEntry = {
    /** Eindeutige Kennung, z. B. Name der Route */
    id: string;
    page: string;
    /** Nur setzen, wenn die Person die Seite öffnen darf */
    href?: string;
    /** Bereich im Menü; Seiten desselben Bereichs stehen zusammen */
    area?: string;
    /** Recht aus dem Manifest, z. B. `classes.view`; `null`: kein eigenes Recht, dann sagt `openTo`, wer hineinkommt */
    permission: string | null;
    /** Recht in Worten */
    permissionLabel?: string;
    /** Für Seiten ohne Recht: ohne Anmeldung oder alle Angemeldeten (Vorgabe) */
    openTo?: 'public' | 'signed-in';
    /** Namen der Rollen mit diesem Recht, nie Namen von Personen */
    roles: string[];
    /** Weitere Wege zu denselben Daten, z. B. «PDF», «Export CSV», mit eigenem Recht, wenn es abweicht */
    otherWays?: { label: string; permission?: string }[];
};

export type PageAccessProps = {
    entries: PageAccessEntry[];
    /** Reihenfolge der Rollen im Filter; ohne Angabe nach Alphabet */
    roles?: string[];
    /** Anzahl Personen je Rolle; nur mit dem Recht der Benutzerverwaltung übergeben */
    roleCounts?: Record<string, number>;
    /** Link des Frameworks, damit die Seite nicht neu lädt */
    linkComponent?: SitemapLinkComponent;
    caption?: string;
    loading?: boolean;
    error?: ReactNode;
    onRetry?: () => void;
    className?: string;
};

type Zeile = PageAccessEntry & Record<string, unknown>;

/** Darf eine Rolle auf die Seite? Seiten ohne eigenes Recht stehen allen Rollen offen. */
const darf = (e: PageAccessEntry, rolle: string) => e.permission === null || e.roles.includes(rolle);

export function PageAccess({ entries, roles, roleCounts, linkComponent: Link, caption = tr('Zugriff je Seite'), loading, error, onRetry, className }: PageAccessProps) {
    const sprache = useUiLanguage();
    const [rolle, setRolle] = useState('');
    const alleRollen = useMemo(() => roles ?? [...new Set(entries.flatMap((e) => e.roles))].sort((a, b) => a.localeCompare(b, 'de-CH')), [roles, entries]);
    const zeilen = useMemo(() => (rolle ? entries.filter((e) => darf(e, rolle)) : entries) as Zeile[], [entries, rolle]);
    const gruppen = useMemo<DataTableGroup[] | undefined>(() => {
        if (!entries.some((e) => e.area)) return undefined;
        const nach = new Map<string, string[]>();
        for (const e of entries) nach.set(e.area ?? '', [...(nach.get(e.area ?? '') ?? []), e.id]);
        return [...nach].map(([key, rowIds]) => ({ key: key || 'ohne', label: key || tr('Ohne Bereich'), rowIds }));
    }, [entries, sprache]);
    const mitWegen = entries.some((e) => e.otherWays?.length);
    const spalten = useMemo<DataColumn<Zeile>[]>(() => {
        const mitZahl = (r: string) => (roleCounts && r in roleCounts ? `${r} (${roleCounts[r]})` : r);
        const offen = (e: PageAccessEntry) => (e.openTo === 'public' ? tr('Ohne Anmeldung') : tr('Alle Angemeldeten'));
        return [
            {
                key: 'page',
                label: tr('Seite'),
                pin: 'left',
                card: 'title',
                cell: (e) => (!e.href ? e.page : Link ? <Link href={e.href} className={LINK}>{e.page}</Link> : <a href={e.href} className={LINK}>{e.page}</a>),
            },
            {
                // eigener Schlüssel: Steht er in der Zeile, sucht `DataTable` dort statt in `sortValue`
                key: 'permissionText',
                label: tr('Recht'),
                sortValue: (e) => (e.permission === null ? offen(e) : `${e.permissionLabel ?? ''} ${e.permission}`.trim()),
                cell: (e) =>
                    e.permission === null ? (
                        <span className="text-muted-foreground">{tr('kein eigenes Recht')}</span>
                    ) : (
                        <span className="grid desk:py-1">
                            {e.permissionLabel}
                            <code className="font-mono text-xs break-all text-muted-foreground">{e.permission}</code>
                        </span>
                    ),
            },
            {
                key: 'roleText',
                label: tr('Rollen'),
                wrap: true,
                width: 280,
                sortValue: (e) => (e.permission === null ? offen(e) : e.roles.join(', ')),
                cell: (e) =>
                    e.permission === null ? (
                        <Badge variant="outline">{offen(e)}</Badge>
                    ) : e.roles.length === 0 ? (
                        <span className="text-muted-foreground">{tr('keine Rolle')}</span>
                    ) : (
                        <span className="flex flex-wrap gap-1">
                            {e.roles.map((r) => (
                                <Badge key={r} variant="secondary">
                                    {mitZahl(r)}
                                </Badge>
                            ))}
                        </span>
                    ),
            },
            ...(mitWegen
                ? [
                      {
                          key: 'otherWaysText',
                          label: tr('Weitere Wege'),
                          wrap: true,
                          width: 200,
                          sortValue: (e: Zeile) => (e.otherWays ?? []).map((w) => `${w.label} ${w.permission ?? ''}`.trim()).join(', '),
                          cell: (e: Zeile) => (
                              <span className="grid gap-0.5">
                                  {(e.otherWays ?? []).map((w) => (
                                      <span key={w.label}>
                                          {w.label}
                                          {w.permission && <code className="block font-mono text-xs break-all text-muted-foreground">{w.permission}</code>}
                                      </span>
                                  ))}
                              </span>
                          ),
                      },
                  ]
                : []),
        ];
        // `sprache`: Texte neu holen, wenn die Sprache wechselt
    }, [Link, roleCounts, mitWegen, sprache]);
    return (
        <div data-edx="zugriff-je-seite" data-slot="page-access" className={cn('min-w-0', className)}>
            <DataTable
                caption={caption}
                columns={spalten}
                rows={zeilen}
                groups={gruppen}
                exportable={false}
                filterable={false}
                columnPicker={false}
                scroll="page"
                loading={loading}
                error={error}
                onRetry={onRetry}
                filtered={rolle !== ''}
                onResetFilters={() => setRolle('')}
                toolbarStart={
                    <NativeSelect aria-label={tr('Nach Rolle filtern')} value={rolle} onChange={(e) => setRolle(e.target.value)} className="w-auto">
                        <option value="">{tr('Alle Rollen')}</option>
                        {alleRollen.map((r) => (
                            <option key={r} value={r}>
                                {r}
                            </option>
                        ))}
                    </NativeSelect>
                }
            />
        </div>
    );
}

const LINK = 'text-link underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring';
