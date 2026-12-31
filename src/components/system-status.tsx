import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Facts } from '../lib/portal';
import { texts, useUiLanguage } from '../lib/i18n';
import { Alert } from './alert';
import { Badge, type BadgeVariant } from './badge';
import { Button } from './button';
import { ErrorSymbol, RefreshSymbol, SuccessSymbol, WarningSymbol } from './symbols';

/*
 * Baustein «Systemzustand» (KONZEPT-BAUSTEINE 2.91, #479; EduKSX-Architektur KONZEPT-ADMINSEITEN S1, ADS1, ADS4, ADS8).
 * - Zeigt Version, Umgebung und die Prüfungen aus EduKSX-Core. Zustand immer als Text und Symbol, Farbe nur zusätzlich.
 * - Nur lesen: Die einzige Aktion ist «Erneut prüfen». Der Baustein fragt selbst nichts ab.
 * - Keine Werte der Umgebung (ADS8): Den Hinweis einer bestandenen Prüfung zeigt er nicht, weil dort Werte wie ein
 *   Hostname stehen können. Den Hinweis bei Warnung und Fehler zeigt er ungeprüft als reinen Text; der Server liefert
 *   dort nur feste Texte.
 * - Das Modul übergibt nur die Felder von `SystemStatusData`, aus `SystemOverview::page()`, nie `toArray()`:
 *   Was im Browser ankommt, ist lesbar, auch wenn es nicht gezeichnet wird.
 * - Die Seite braucht ein eigenes Recht; `administration.access` allein genügt nicht (ADS1).
 */

export type SystemStage = 'dev' | 'test' | 'prod';
export type SystemCheckStatus = 'ok' | 'warning' | 'error';

export type SystemStatusCheck = {
    /** Gruppe, z. B. «Daten» */
    area: string;
    name: string;
    status: SystemCheckStatus;
    /** Was zu tun ist, ohne Werte der Umgebung; erscheint nur bei Warnung und Fehler */
    hint?: string | null;
};

export type SystemStatusData = {
    /** Name des Moduls, z. B. «EduKSX-Glossary» */
    module: string;
    version: string;
    core_version: string | null;
    /** Nur, wenn der Server sie liefert; die Seite des Core lässt sie weg (ADS8) */
    php?: string | null;
    stage: SystemStage;
    checks: SystemStatusCheck[];
    /** Hinweis auf neuere Versionen; `enabled: false`, wenn der Betrieb die Abfrage nicht eingeschaltet hat */
    update?: { enabled: boolean; latest: string | null; newer: boolean; url: string | null } | null;
};

export const SYSTEM_STATUS_LABELS = texts({
    title: 'Systemzustand',
    version: 'Version',
    core: 'EduKSX-Core',
    php: 'PHP',
    stage: 'Umgebung',
    dev: 'Entwicklung',
    test: 'Test',
    prod: 'Produktion',
    unknown: 'unbekannt',
    checkedAt: 'Zuletzt geprüft',
    recheck: 'Erneut prüfen',
    checks: 'Prüfungen',
    noChecks: 'Keine Prüfungen vorhanden.',
    ok: 'In Ordnung',
    warning: 'Warnung',
    error: 'Fehler',
    allOk: 'Alle Prüfungen sind in Ordnung.',
    someWarning: 'Das System läuft, einzelne Punkte brauchen Aufmerksamkeit.',
    someError: 'Mindestens eine Prüfung ist fehlgeschlagen.',
    updateTitle: 'Neue Version verfügbar',
    updateText: 'Veröffentlicht ist Version',
    updateLink: 'Was ist neu',
    updateOff: 'Die Suche nach neuen Versionen ist ausgeschaltet.',
    updateUnknown: 'Die neueste Version ist zurzeit nicht bekannt.',
    updateCurrent: 'Es ist die neueste Version installiert.',
    loading: 'Systemzustand wird geladen',
    problemTitle: 'Systemzustand nicht verfügbar',
    problem: 'Die Prüfungen liessen sich nicht laden. Bitte später nochmals versuchen.',
});
export type SystemStatusLabels = typeof SYSTEM_STATUS_LABELS;

export type SystemStatusProps = {
    /** `null`, solange geladen wird oder wenn das Laden scheiterte */
    data: SystemStatusData | null;
    /** Laden gescheitert: Hinweis statt Angaben, auch wenn noch alte Daten da sind */
    loadProblem?: boolean;
    /** Zeitpunkt der Prüfung als Text, z. B. «16.03.2027, 10:20» */
    checkedAt?: string;
    /** «Erneut prüfen»; bis das Promise fertig ist, zeigt der Knopf die Ladeanzeige */
    onRecheck?: () => void | Promise<void>;
    /** Ebene der Hauptüberschrift, die Blöcke liegen eine tiefer */
    level?: 2 | 3;
    labels?: Partial<SystemStatusLabels>;
    className?: string;
};

const ZUSTAND: Record<SystemCheckStatus, { variant: BadgeVariant; icon: ReactNode }> = {
    ok: { variant: 'success', icon: <SuccessSymbol /> },
    warning: { variant: 'warning', icon: <WarningSymbol /> },
    error: { variant: 'destructive', icon: <ErrorSymbol /> },
};
const RANG: SystemCheckStatus[] = ['error', 'warning', 'ok'];

/** Unbekannter Zustand gilt als Warnung, nie als «in Ordnung». */
const zustand = (check: SystemStatusCheck): SystemCheckStatus => (Object.hasOwn(ZUSTAND, check.status) ? check.status : 'warning');

/** Schlechtester Zustand aller Prüfungen. */
export function systemStatusOf(checks: SystemStatusCheck[]): SystemCheckStatus {
    return RANG.find((s) => checks.some((c) => zustand(c) === s)) ?? 'ok';
}

const sichereAdresse = (url: string | null) => (url && URL.canParse(url) && new URL(url).protocol === 'https:' ? url : null);

export function SystemStatus({ data, loadProblem = false, checkedAt, onRecheck, level = 2, labels, className }: SystemStatusProps) {
    useUiLanguage();
    const t = { ...SYSTEM_STATUS_LABELS, ...labels };
    const H = `h${level}` as 'h2';
    const Sub = `h${level + 1}` as 'h3';
    const Area = `h${level + 2}` as 'h4';
    const id = useId();
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const recheck = async () => {
        if (busy) return;
        setBusy(true);
        setFailed(false);
        try {
            await onRecheck?.();
        } catch {
            if (mounted.current) setFailed(true);
        } finally {
            if (mounted.current) setBusy(false);
        }
    };

    const problem = loadProblem || failed;
    const shown = problem ? null : data;
    const areas = [...new Set(shown?.checks.map((c) => c.area))];
    const total = shown && shown.checks.length > 0 ? systemStatusOf(shown.checks) : null;
    const update = shown?.update;
    const updateUrl = sichereAdresse(update?.url ?? null);

    return (
        <section data-edx="core-system" data-slot="system-status" aria-labelledby={`${id}-title`} aria-busy={busy || undefined} className={cn('grid gap-6', className)}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="grid gap-1">
                    <H id={`${id}-title`} className="text-lg font-semibold">
                        {t.title}
                    </H>
                    {shown && (
                        <p className="text-sm text-muted-foreground" translate="no">
                            {shown.module}
                        </p>
                    )}
                </div>
                {onRecheck && (
                    <Button variant="outline" icon={<RefreshSymbol />} loading={busy} onClick={() => void recheck()}>
                        {t.recheck}
                    </Button>
                )}
            </div>

            {/* Bleibt stehen, damit das Ergebnis nach «Erneut prüfen» vorgelesen wird */}
            <div role="status" className="grid gap-3 empty:hidden">
                {problem ? (
                    <Alert variant="destructive" title={t.problemTitle}>
                        {t.problem}
                    </Alert>
                ) : !shown ? (
                    <p className="text-sm text-muted-foreground">{t.loading}</p>
                ) : (
                    total && (
                        <Alert
                            variant={total === 'ok' ? 'success' : total === 'warning' ? 'warning' : 'destructive'}
                            title={total === 'ok' ? t.allOk : total === 'warning' ? t.someWarning : t.someError}
                        />
                    )
                )}
            </div>

            {shown && (
                <>
                    <div className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                        <Facts
                            items={[
                                [t.version, shown.version],
                                [t.stage, shown.stage === 'dev' || shown.stage === 'test' || shown.stage === 'prod' ? t[shown.stage] : t.unknown],
                                [t.core, shown.core_version ?? t.unknown],
                                ...(shown.php ? ([[t.php, shown.php]] as [string, ReactNode][]) : []),
                                ...(checkedAt ? ([[t.checkedAt, checkedAt]] as [string, ReactNode][]) : []),
                            ]}
                        />
                        {update &&
                            (update.newer && update.latest ? (
                                <Alert variant="info" title={t.updateTitle}>
                                    {t.updateText} {update.latest}.{' '}
                                    {updateUrl && (
                                        <a href={updateUrl} target="_blank" rel="noreferrer" className="text-link underline">
                                            {t.updateLink}
                                        </a>
                                    )}
                                </Alert>
                            ) : (
                                <p className="text-muted-foreground">{!update.enabled ? t.updateOff : update.latest ? t.updateCurrent : t.updateUnknown}</p>
                            ))}
                    </div>

                    <div className="grid gap-3">
                        <Sub className="text-base font-semibold">{t.checks}</Sub>
                        {areas.length === 0 && <p className="text-sm text-muted-foreground">{t.noChecks}</p>}
                        <div className="grid gap-3">
                            {areas.map((area, i) => (
                                <div key={area} className="grid content-start gap-2 rounded-lg border border-border bg-card p-4 text-sm">
                                    <Area id={`${id}-${i}`} className="font-semibold">
                                        {area}
                                    </Area>
                                    <ul aria-labelledby={`${id}-${i}`} className="grid">
                                        {shown.checks
                                            .filter((c) => c.area === area)
                                            .map((check, n) => {
                                                const s = zustand(check);
                                                return (
                                                    <li key={n} data-check-status={s} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-t border-border py-2 first:border-t-0 last:pb-0">
                                                        <div className="min-w-0 flex-1 basis-48">
                                                            <p className="break-words">{check.name}</p>
                                                            {s !== 'ok' && check.hint && <p className="break-words text-muted-foreground">{check.hint}</p>}
                                                        </div>
                                                        <Badge variant={ZUSTAND[s].variant} colored>
                                                            {ZUSTAND[s].icon} {t[s]}
                                                        </Badge>
                                                    </li>
                                                );
                                            })}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
