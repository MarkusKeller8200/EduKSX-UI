import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import { cn } from '../lib/cn';
import { closeOtherRecordTabs, closeRecordTab, openRecordTab, pinRecordTab, type RecordTab, type RecordTabsState } from '../lib/record-tabs';
import { IconButton } from './button';
import { NativeSelect } from './field';
import { MoreMenu, type MenuItem } from './menu';
import { PinSymbol, XSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Datensatz-Reiter» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.85, KONZEPT-OBERFLAECHE 3.5): offene Datensätze
 * nebeneinander, der Startreiter ist fest. Es sind Links in einer Navigation, keine ARIA-Tabs: Jeder Datensatz hat eine eigene
 * Adresse, und in einer `tablist` dürften die Schliessen-Knöpfe nicht stehen. Für Bereiche einer Seite gilt `Tabs` (2.19).
 */

export type RecordTabsProps = {
    /** Name der Navigation, z. B. «Offene Geräte» */
    label: string;
    /** fester Startreiter, z. B. die Liste */
    home: { title: string; href: string };
    state: RecordTabsState;
    /** neuer Zustand nach Wählen, Schliessen oder Anheften; das Modul speichert ihn und wechselt die Adresse zu `active` */
    onChange: (next: RecordTabsState) => void;
    /** Rückfrage vor dem Schliessen, z. B. bei ungespeicherten Änderungen; false = offen lassen */
    onBeforeClose?: (tab: RecordTab) => boolean | Promise<boolean>;
    /** Kürzel statt voller Titel zeigen */
    short?: boolean;
    /** Alt+1 (Startreiter) bis Alt+9; Vorgabe an */
    shortcuts?: boolean;
    className?: string;
};

const REITER = 'inline-flex min-h-10 max-w-56 items-center gap-1.5 text-sm outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';

export function RecordTabs({ label, home, state, onChange, onBeforeClose, short = false, shortcuts = true, className }: RecordTabsProps) {
    useUiLanguage();
    const { open, recent, active } = state;
    const nav = useRef<HTMLElement>(null);
    const waehlId = useId();
    // Nach einer Rückfrage kann der Zustand schon weiter sein: immer vom aktuellen aus rechnen
    const stand = useRef(state);
    stand.current = state;
    const waehlen = (id: string | null) => onChange({ ...stand.current, active: id });
    const schliessen = async (tab: RecordTab) => {
        if (onBeforeClose && !(await onBeforeClose(tab))) return;
        const next = closeRecordTab(stand.current, tab.id);
        onChange(next);
        window.requestAnimationFrame(() => nav.current?.querySelector<HTMLElement>('a[aria-current="page"]')?.focus());
    };

    const kurz = useRef<(n: number) => void>(() => undefined);
    kurz.current = (n) => {
        if (n === 1) waehlen(null);
        else if (open[n - 2]) waehlen(open[n - 2]!.id);
    };
    useEffect(() => {
        if (!shortcuts) return;
        const taste = (e: globalThis.KeyboardEvent) => {
            const ziffer = /^Digit([1-9])$/.exec(e.code);
            if (!ziffer || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
            // In Feldern schreibt Alt+Ziffer auf dem Mac Sonderzeichen
            if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
            e.preventDefault();
            kurz.current(Number(ziffer[1]));
        };
        window.addEventListener('keydown', taste);
        return () => window.removeEventListener('keydown', taste);
    }, [shortcuts]);

    // Mit gedrückter Zusatztaste öffnet der Browser wie gewohnt einen eigenen Tab
    const klick = (e: MouseEvent, id: string | null) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        waehlen(id);
    };
    const pfeile = (e: KeyboardEvent, tab?: RecordTab) => {
        const links = Array.from(nav.current?.querySelectorAll<HTMLElement>('[data-slot="record-tab"]') ?? []);
        const i = links.indexOf(e.currentTarget as HTMLElement);
        const ziel = { ArrowRight: links[(i + 1) % links.length], ArrowLeft: links[(i - 1 + links.length) % links.length], Home: links[0], End: links.at(-1) }[e.key];
        if (ziel) {
            e.preventDefault();
            ziel.focus();
        } else if (e.key === 'Delete' && tab) {
            e.preventDefault();
            void schliessen(tab);
        }
    };

    const aktiv = open.find((t) => t.id === active);
    const andere = open.filter((t) => t.id !== active && !t.pinned && !t.unsaved);
    const aktionen: MenuItem[] = [
        ...(aktiv
            ? [
                  { id: 'pin', label: aktiv.pinned ? tr('Reiter lösen') : tr('Reiter anheften'), icon: <PinSymbol />, onSelect: () => onChange(pinRecordTab(state, aktiv.id, !aktiv.pinned)) },
                  { id: 'zu', label: tr('Reiter schliessen'), icon: <XSymbol />, onSelect: () => void schliessen(aktiv) },
              ]
            : []),
        { id: 'andere', label: tr('Andere schliessen'), disabled: andere.length === 0, onSelect: () => onChange(closeOtherRecordTabs(state, active)) },
        ...recent.map((r, i) => ({ id: `r-${r.id}`, label: tr('Wieder öffnen: {0}', r.title), separatorBefore: i === 0, onSelect: () => onChange(openRecordTab(state, r)) })),
    ];
    const rand = (an: boolean) => cn('-mb-px flex shrink-0 items-center rounded-t-md border-b-2', an ? 'border-primary-mark font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground');

    return (
        <nav ref={nav} data-edx="datensatz-reiter" data-slot="record-tabs" aria-label={label} className={cn('flex items-end gap-2 border-b border-border', className)}>
            {/* schmal: eine Auswahlliste statt vieler Reiter */}
            <div className="min-w-0 flex-1 pb-2 sm:hidden">
                <label htmlFor={waehlId} className="sr-only">
                    {label}
                </label>
                <NativeSelect
                    id={waehlId}
                    value={active ?? ''}
                    onChange={(e) => {
                        const id = e.target.value;
                        const alt = recent.find((r) => r.id === id);
                        if (alt) onChange(openRecordTab(state, alt));
                        else waehlen(id || null);
                    }}
                >
                    <option value="">{home.title}</option>
                    {open.length > 0 && (
                        <optgroup label={tr('Geöffnet')}>
                            {open.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.title}
                                    {t.unsaved ? tr(' (nicht gespeichert)') : ''}
                                </option>
                            ))}
                        </optgroup>
                    )}
                    {recent.length > 0 && (
                        <optgroup label={tr('Zuletzt geöffnet')}>
                            {recent.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.title}
                                </option>
                            ))}
                        </optgroup>
                    )}
                </NativeSelect>
            </div>
            <ul className="hidden min-w-0 flex-1 flex-wrap gap-x-1 sm:flex">
                <li className={rand(active === null)}>
                    <a data-edx="datensatz-reiter" data-slot="record-tab" href={home.href} aria-current={active === null ? 'page' : undefined} onClick={(e) => klick(e, null)} onKeyDown={pfeile} className={cn(REITER, 'px-3')}>
                        {home.title}
                    </a>
                </li>
                {open.map((t) => {
                    const an = t.id === active;
                    return (
                        <li
                            key={t.id}
                            data-pinned={t.pinned || undefined}
                            className={rand(an)}
                            onMouseDown={(e) => e.button === 1 && e.preventDefault()}
                            onAuxClick={(e) => {
                                if (e.button !== 1) return;
                                e.preventDefault();
                                void schliessen(t);
                            }}
                        >
                            <a data-edx="datensatz-reiter" data-slot="record-tab" href={t.href} aria-current={an ? 'page' : undefined} onClick={(e) => klick(e, t.id)} onKeyDown={(e) => pfeile(e, t)} className={cn(REITER, 'pl-3', t.pinned ? 'pr-3' : 'pr-1')}>
                                {t.pinned && <PinSymbol className="size-3.5 shrink-0" />}
                                <span className="truncate">{short && t.short ? t.short : t.title}</span>
                                {short && t.short && <span className="sr-only">{t.title}</span>}
                                {t.pinned && <span className="sr-only">{tr(', angeheftet')}</span>}
                                {t.unsaved && (
                                    <>
                                        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary-mark" />
                                        <span className="sr-only">{tr(', nicht gespeichert')}</span>
                                    </>
                                )}
                            </a>
                            {/* Nur der gewählte Reiter hat zwei Tab-Stopps; die übrigen schliesst «Delete» oder das Menü */}
                            {!t.pinned && <IconButton label={tr('{0} schliessen', t.title)} icon={<XSymbol />} size="icon-xs" tabIndex={an ? 0 : -1} onClick={() => void schliessen(t)} />}
                        </li>
                    );
                })}
            </ul>
            <div className="pb-1">
                <MoreMenu label={tr('Reiter verwalten')} items={aktionen} />
            </div>
        </nav>
    );
}

export type RecordSection = { id: string; title: string; href: string; /** Zähler, z. B. offene Einträge */ count?: number };

/** Abschnitte eines Datensatzes mit Zählern; schmal als umbrechende Zeile, ab `lg` als Spalte. */
export function RecordSections({ label = tr('Abschnitte'), sections, active, onSelect, className }: { label?: string; sections: RecordSection[]; active: string; onSelect?: (id: string) => void; className?: string }) {
    useUiLanguage();
    return (
        <nav data-edx="datensatz-reiter" data-slot="record-sections" aria-label={label} className={className}>
            <ul className="flex flex-wrap gap-1 lg:grid">
                {sections.map((s) => (
                    <li key={s.id}>
                        <a
                            href={s.href}
                            aria-current={s.id === active ? 'page' : undefined}
                            onClick={(e) => {
                                if (!onSelect || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                                e.preventDefault();
                                onSelect(s.id);
                            }}
                            className={cn(
                                'flex min-h-9 items-center justify-between gap-3 rounded-md px-3 text-sm outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
                                s.id === active ? 'bg-secondary font-semibold text-secondary-foreground' : 'text-foreground',
                            )}
                        >
                            {s.title}
                            {s.count !== undefined && <span className="text-xs font-normal tabular-nums text-muted-foreground">{s.count}</span>}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
