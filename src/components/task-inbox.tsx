import { useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Badge, CountBadge } from './badge';
import { Button } from './button';
import { EduksxIcon } from './eduksx-icon';
import type { EduksxIconName } from './eduksx-icons.data';
import { Popover } from './popover';
import { BellSymbol, InboxSymbol, WarningSymbol } from './symbols';
import { ToggleGroup } from './toggle';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Bausteine «Aufgabeneingang» und «Benachrichtigungen» (Fachbaustein Freigaben, KONZEPT-BAUSTEINE 2.63, #184, DS32).
 * Herkunft: Prototypen EduKSX-Flow («Für Sie» je Rolle), EduKSX-Sign (Eingang «Zu unterschreiben» aus Staffing, Time,
 * Flow, Core); INTRANET (Glocke mit ungelesenen Mitteilungen).
 * - `TaskInbox`: Aufgaben der angemeldeten Person aus allen Modulen. Je Aufgabe Modul-Icon, Art («Zu unterschreiben»,
 *   «Zu genehmigen», «Zu erledigen»), Titel, Herkunft, Frist. Überfällig: Symbol und Text «überfällig», nie nur Farbe.
 *   Sortierung nach Frist (ohne Frist zuletzt); Filter nach Art. Leer: «Nichts zu tun».
 * - `NotificationBell`: Glocke in der Kopfzeile mit Zähler ungelesener Mitteilungen (auch für Bildschirmleser), Liste
 *   im Popover, «Alle als gelesen markieren». Mitteilungen sind Hinweise; Aufgaben gehören in den Eingang.
 */

export type TaskKind = 'sign' | 'approve' | 'todo' | 'review';

const ART: Record<TaskKind, string> = texts({ sign: 'Zu unterschreiben', approve: 'Zu genehmigen', todo: 'Zu erledigen', review: 'Zu prüfen' });

export type InboxTask = {
    id: string;
    kind: TaskKind;
    title: ReactNode;
    /** Modul, aus dem die Aufgabe kommt (Icon und Name) */
    module: EduksxIconName;
    moduleLabel: string;
    /** «von Ben Beispiel» */
    from?: string;
    /** Frist als ISO-Datum (für Sortierung) und Anzeige */
    due?: string;
    dueLabel?: string;
    overdue?: boolean;
    onOpen?: () => void;
};

export type TaskInboxProps = {
    tasks: InboxTask[];
    title?: string;
    className?: string;
};

export function TaskInbox({ tasks, title = tr('Für Sie'), className }: TaskInboxProps) {
    useUiLanguage();
    const [art, setArt] = useState<string>('alle');
    const arten = Array.from(new Set(tasks.map((t) => t.kind)));
    const liste = tasks
        .filter((t) => art === 'alle' || t.kind === art)
        .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'));
    return (
        <section data-edx="aufgabeneingang" data-slot="task-inbox" aria-label={title} className={cn('grid gap-3', className)}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-semibold">
                    <InboxSymbol className="size-4 text-muted-foreground" />
                    {title}
                    <CountBadge count={tasks.length} label={tr('{0} offene Aufgaben', tasks.length)} />
                </h3>
                {arten.length > 1 && (
                    <ToggleGroup<string> label={tr('Nach Art filtern')} value={art} onChange={setArt} options={[{ value: 'alle', label: tr('Alle') }, ...arten.map((k) => ({ value: k, label: ART[k] }))]} />
                )}
            </div>
            {liste.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">{tr('Nichts zu tun.')}</p>
            ) : (
                <ul className="grid divide-y divide-border rounded-lg border border-border bg-card">
                    {liste.map((t) => (
                        <li key={t.id} data-kind={t.kind} data-overdue={t.overdue || undefined} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                            <div className="flex min-w-0 flex-1 basis-64 items-center gap-3">
                                <EduksxIcon name={t.module} size={28} title={t.moduleLabel} />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant="outline">{ART[t.kind]}</Badge>
                                        <span className="font-medium">{t.title}</span>
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {t.moduleLabel}
                                        {t.from && ` · ${t.from}`}
                                    </div>
                                </div>
                            </div>
                            {(t.dueLabel || t.onOpen) && (
                                <div className="ml-auto flex items-center gap-3">
                                    {t.dueLabel && (
                                        <span className={cn('inline-flex items-center gap-1 text-xs', t.overdue ? 'font-semibold text-destructive-foreground' : 'text-muted-foreground')}>
                                            {t.overdue && <WarningSymbol className="size-3.5" />}
                                            {t.overdue ? tr('überfällig · {0}', t.dueLabel) : t.dueLabel}
                                        </span>
                                    )}
                                    {t.onOpen && (
                                        <Button size="sm" variant="outline" onClick={t.onOpen}>
                                            {tr('Öffnen')}
                                        </Button>
                                    )}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export type AppNotification = {
    id: string;
    title: ReactNode;
    text?: ReactNode;
    /** «vor 5 Min.», «gestern» */
    time: string;
    read?: boolean;
    module?: EduksxIconName;
    onOpen?: () => void;
};

export type NotificationBellProps = {
    notifications: AppNotification[];
    onMarkAllRead?: () => void;
    /** Link «Alle Mitteilungen» */
    onShowAll?: () => void;
    className?: string;
};

export function NotificationBell({ notifications, onMarkAllRead, onShowAll, className }: NotificationBellProps) {
    useUiLanguage();
    const ungelesen = notifications.filter((n) => !n.read).length;
    const name = ungelesen > 0 ? tr('Mitteilungen, {0} ungelesen', ungelesen) : tr('Mitteilungen');
    return (
        <Popover
            label={tr('Mitteilungen')}
            align="end"
            className="w-80 max-w-[calc(100vw-2rem)]"
            trigger={
                <button
                    data-edx="aufgabeneingang"
                    type="button"
                    data-slot="notification-bell"
                    aria-label={name}
                    className={cn('relative inline-flex size-9 items-center justify-center rounded-md text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring', className)}
                >
                    <BellSymbol className="size-5" />
                    {ungelesen > 0 && (
                        <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-destructive px-1 text-center text-2xs font-semibold leading-4 text-destructive-contrast">
                            {ungelesen > 99 ? '99+' : ungelesen}
                        </span>
                    )}
                </button>
            }
        >
            {(close) => (
                <div className="grid gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{tr('Mitteilungen')}</span>
                        {onMarkAllRead && ungelesen > 0 && (
                            <Button size="sm" variant="link" onClick={onMarkAllRead}>
                                {tr('Alle als gelesen markieren')}
                            </Button>
                        )}
                    </div>
                    {notifications.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{tr('Keine Mitteilungen.')}</p>
                    ) : (
                        <ul className="grid max-h-80 gap-1 overflow-y-auto">
                            {notifications.map((n) => (
                                <li key={n.id} data-read={n.read || undefined}>
                                    <button
                                        type="button"
                                        className="flex w-full items-start gap-2 rounded-md p-2 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                                        onClick={() => {
                                            n.onOpen?.();
                                            close();
                                        }}
                                    >
                                        {n.module ? <EduksxIcon name={n.module} size={20} /> : <BellSymbol className="mt-0.5 size-4 text-muted-foreground" />}
                                        <span className="min-w-0 flex-1">
                                            <span className={cn('block', !n.read && 'font-semibold')}>
                                                {!n.read && <span className="sr-only">{tr('Ungelesen:')} </span>}
                                                {n.title}
                                            </span>
                                            {n.text && <span className="block text-xs text-muted-foreground">{n.text}</span>}
                                            <span className="block text-xs text-muted-foreground">{n.time}</span>
                                        </span>
                                        {!n.read && <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary-mark" />}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {onShowAll && (
                        <Button size="sm" variant="outline" onClick={() => { onShowAll(); close(); }}>
                            {tr('Alle Mitteilungen')}
                        </Button>
                    )}
                </div>
            )}
        </Popover>
    );
}
