import { useMemo, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText } from '../lib/server-time';
import { Alert } from './alert';
import { Badge, type BadgeVariant } from './badge';
import { Button } from './button';
import { DataTable, type DataColumn } from './data-table';
import { formatBytes } from './file-upload';
import { CircleDashedSymbol, ErrorSymbol, HelpSymbol, SendSymbol, SuccessSymbol } from './symbols';

/*
 * Baustein «Sicherungen» (KONZEPT-BAUSTEINE 2.106, #508; EduKSX-Architektur KONZEPT-ADMINSEITEN S2, E3-1, E3-2), zu `backups` aus EduKSX-Core.
 * - Nur ansehen: kein Download und kein Wiederherstellen (E3-1).
 * - Nie Dateiname, Pfad oder Kennung, auch nicht, wenn der Server sie mitgibt. Unbekannte Werte stehen als «unbekannt», nie roh.
 */

export type BackupItem = {
    /** ISO 8601 */
    created_at: string;
    /** Byte */
    size: number;
    /** `core` Baustein des Core, `operation` Ordner des Betriebs */
    origin: 'core' | 'operation';
    state: 'present' | 'sent' | 'deleted' | 'empty';
    trigger?: 'manual' | 'scheduled' | 'pre_update' | 'pre_restore' | null;
    expires_at: string | null;
};

/** Warum es keine Liste gibt: nicht eingerichtet, Ablage nicht lesbar oder Laden gescheitert */
export type BackupProblem = 'not_configured' | 'unreadable' | 'unavailable';

export type BackupListProps = {
    items: BackupItem[];
    /** `backups.enabled: false` aus dem Core ist `not_configured` */
    problem?: BackupProblem | null;
    loading?: boolean;
    onRetry?: () => void;
    /** Sicherung älter als so viele Stunden: Warnung über der Liste. Ohne Angabe beurteilt der Baustein das Alter nicht. */
    warnAfterHours?: number;
    className?: string;
};

const ZUSTAND: Record<BackupItem['state'], { variant: BadgeVariant; icon: ReactNode; label: () => string }> = {
    present: { variant: 'success', icon: <SuccessSymbol />, label: () => tr('vorhanden') },
    sent: { variant: 'info', icon: <SendSymbol />, label: () => tr('versandt') },
    deleted: { variant: 'outline', icon: <CircleDashedSymbol />, label: () => tr('gelöscht') },
    empty: { variant: 'destructive', icon: <ErrorSymbol />, label: () => tr('leer, unbrauchbar') },
};
const HERKUNFT: Record<BackupItem['origin'], () => string> = { core: () => tr('Anwendung'), operation: () => tr('Betrieb') };
const ANLASS: Record<NonNullable<BackupItem['trigger']>, () => string> = {
    manual: () => tr('von Hand'),
    scheduled: () => tr('nach Zeitplan'),
    pre_update: () => tr('vor einem Update'),
    pre_restore: () => tr('vor einer Wiederherstellung'),
};

const text = (map: Record<string, () => string>, key: string | null | undefined) => (key && Object.hasOwn(map, key) ? map[key]() : tr('unbekannt'));

type Zeile = { id: string; erstellt: string; anlass: string; herkunft: string; groesse: string; byte: number; zustand: BackupItem['state'] | null; bis: string; created_at: string; expires_at: string };

export function BackupList({ items, problem, loading = false, onRetry, warnAfterHours, className }: BackupListProps) {
    const sprache = useUiLanguage();
    const zeilen = useMemo<Zeile[]>(
        () =>
            items.map((b, i) => ({
                id: String(i),
                created_at: b.created_at,
                erstellt: serverTimeText(b.created_at) ?? tr('unbekannt'),
                // Der Betrieb nennt keinen Anlass, darum ein Strich statt «unbekannt»
                anlass: b.trigger ? text(ANLASS, b.trigger) : '–',
                herkunft: text(HERKUNFT, b.origin),
                byte: b.size,
                groesse: Number.isFinite(b.size) && b.size >= 0 ? formatBytes(b.size) : tr('unbekannt'),
                zustand: Object.hasOwn(ZUSTAND, b.state) ? b.state : null,
                expires_at: b.expires_at ?? '',
                bis: serverTimeText(b.expires_at, 'Europe/Zurich', true) ?? '–',
            })),
        [items, sprache],
    );
    const spalten = useMemo<DataColumn<Zeile>[]>(
        () => [
            { key: 'erstellt', label: tr('Erstellt'), card: 'title', sortValue: (z) => z.created_at },
            {
                key: 'zustand',
                label: tr('Zustand'),
                sortValue: (z) => text(Object.fromEntries(Object.entries(ZUSTAND).map(([k, v]) => [k, v.label])), z.zustand),
                cell: (z) => {
                    const s = z.zustand && ZUSTAND[z.zustand];
                    return (
                        <Badge variant={s ? s.variant : 'warning'} colored>
                            {s ? s.icon : <HelpSymbol />} {s ? s.label() : tr('unbekannt')}
                        </Badge>
                    );
                },
            },
            { key: 'herkunft', label: tr('Herkunft') },
            { key: 'anlass', label: tr('Anlass') },
            { key: 'groesse', label: tr('Grösse'), sortValue: (z) => z.byte },
            { key: 'bis', label: tr('Aufbewahrt bis'), sortValue: (z) => z.expires_at },
        ],
        [sprache],
    );
    const meldung = meldungZu(problem ?? null);
    const brauchbar = items.filter((b) => b.state === 'present' || b.state === 'sent').map((b) => Date.parse(b.created_at));
    const veraltet = warnAfterHours !== undefined && items.length > 0 && !(Math.max(...brauchbar) > Date.now() - warnAfterHours * 3_600_000);
    return (
        <div data-edx="core-sicherungen" data-slot="backup-list" className={cn('grid min-w-0 grid-cols-1 gap-4', className)}>
            {meldung ? (
                <Alert
                    variant={meldung.variant}
                    title={meldung.title}
                    action={
                        onRetry &&
                        problem !== 'not_configured' && (
                            <Button variant="outline" size="sm" onClick={onRetry}>
                                {tr('Nochmals versuchen')}
                            </Button>
                        )
                    }
                >
                    {meldung.text}
                </Alert>
            ) : !loading && items.length === 0 ? (
                <Alert variant="warning" title={tr('Keine Sicherung gefunden')}>
                    {tr('Die Ablage ist eingerichtet, enthält aber keine Sicherung. Bitte den Betrieb informieren.')}
                </Alert>
            ) : (
                <>
                    {veraltet && (
                        <Alert variant="warning" title={tr('Keine aktuelle Sicherung')}>
                            {tr('Die letzte brauchbare Sicherung ist älter als {0} Stunden oder fehlt. Bitte den Betrieb informieren.', warnAfterHours)}
                        </Alert>
                    )}
                    <DataTable caption={tr('Sicherungen')} columns={spalten} rows={zeilen} loading={loading} exportable={false} searchable={false} filterable={false} columnPicker={false} scroll="page" />
                </>
            )}
        </div>
    );
}

function meldungZu(problem: BackupProblem | null): { variant: 'info' | 'warning' | 'destructive'; title: string; text: string } | null {
    if (problem === 'not_configured') return { variant: 'info', title: tr('Keine Ablage eingerichtet'), text: tr('Für dieses Modul ist keine Ablage für Sicherungen hinterlegt. Der Betrieb kann sie einrichten.') };
    if (problem === 'unreadable') return { variant: 'destructive', title: tr('Ablage nicht lesbar'), text: tr('Ob Sicherungen vorhanden sind, ist darum nicht bekannt. Bitte den Betrieb informieren.') };
    if (problem) return { variant: 'destructive', title: tr('Sicherungen nicht verfügbar'), text: tr('Die Liste liess sich nicht laden. Bitte später nochmals versuchen.') };
    return null;
}
