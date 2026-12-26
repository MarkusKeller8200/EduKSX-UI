import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { OPEN_UP_CLASSES, useOpenUpwards } from '../lib/placement';
import { Button, IconButton } from './button';
import type { DataColumn, DataView } from './data-table';
import { FILTER_OP_LABELS, FILTER_OPS, needsValue, plainText, type FilterCondition, type FilterLogic, type FilterOp } from './data-table-tools';
import { Kalender, parseDate } from './date-picker';
import { DeleteButton } from './delete-button';
import { Checkbox } from './field';
import { CalendarSymbol, PlusSymbol, XSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/* Teile der bearbeitbaren Tabelle (KONZEPT-BAUSTEINE 2.4a, #382): Editoren für Datum und Mehrfachauswahl, Filter, eigene Ansichten. */

const FELD = 'h-9 min-w-0 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring';

/**
 * Fenster an einer Zelle in der obersten Ebene (Popover-Schnittstelle des Browsers): Der Scrollbereich der Tabelle schneidet
 * es nicht ab. Es bleibt im DOM in der Zelle, darum gilt der Fokus darin noch als Fokus in der Zelle.
 */
function ZellFenster({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    // Inhalt erst, wenn das Fenster liegt: Er misst selbst, ob er nach unten oder oben öffnet
    const [liegt, setLiegt] = useState(false);
    useLayoutEffect(() => {
        const el = ref.current;
        const zelle = el?.parentElement;
        if (!el || !zelle) return;
        const legen = () => {
            const r = zelle.getBoundingClientRect();
            el.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - 296))}px`;
            el.style.top = `${r.top}px`;
            el.style.height = `${r.height}px`;
        };
        legen();
        // Ohne die Schnittstelle bleibt es ein gewöhnliches festes Fenster
        if (typeof el.showPopover === 'function') {
            el.setAttribute('popover', 'manual');
            el.showPopover();
        }
        setLiegt(true);
        window.addEventListener('scroll', legen, true);
        window.addEventListener('resize', legen);
        return () => {
            window.removeEventListener('scroll', legen, true);
            window.removeEventListener('resize', legen);
        };
    }, []);
    return (
        <div ref={ref} data-top-layer="" data-edx="tabellen" data-slot="data-table-cell-panel" className="fixed right-auto bottom-auto m-0 block w-0 overflow-visible border-0 bg-transparent p-0">
            {liegt && children}
        </div>
    );
}

export type EditorProps = {
    label: string;
    initial: string;
    /** Enter, Tab: speichern und weiter; Esc: abbrechen */
    onKey: (e: KeyboardEvent<HTMLElement>, value: string) => void;
    /** Fokus verlässt die Zelle, oder im Kalender gewählt (`stay`: Fokus zurück auf die Zelle) */
    onCommit: (value: string, stay?: boolean) => void;
};

/** Fokus verlässt den ganzen Editor, nicht nur ein Feld darin */
const verlassen = (e: React.FocusEvent<HTMLElement>) => !e.currentTarget.contains(e.relatedTarget as Node | null);

/** Datum eintippen oder mit dem Knopf (Alt+Pfeil runter) im Kalender wählen. */
export function DateEditor({ label, initial, onKey, onCommit }: EditorProps) {
    useUiLanguage();
    const [text, setText] = useState(initial);
    const [offen, setOffen] = useState(false);
    const feld = useRef<HTMLInputElement>(null);
    return (
        <div data-edx="tabellen" className="relative flex h-9 min-w-36 items-center bg-background outline-2 -outline-offset-2 outline-ring" onBlur={(e) => verlassen(e) && onCommit(text)}>
            <input
                ref={feld}
                autoFocus
                aria-label={label}
                inputMode="numeric"
                placeholder={tr('TT.MM.JJJJ')}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                    if (e.altKey && e.key === 'ArrowDown') {
                        e.preventDefault();
                        setOffen(true);
                    } else onKey(e, text);
                }}
                className="h-full w-full min-w-0 border-0 bg-transparent px-2 text-sm tabular-nums outline-none"
            />
            <IconButton label={tr('Kalender öffnen')} icon={<CalendarSymbol />} size="icon-sm" aria-haspopup="dialog" aria-expanded={offen} onClick={() => setOffen(!offen)} className="mr-0.5 shrink-0" />
            {offen && (
                <ZellFenster>
                    <Kalender
                        value={parseDate(text)}
                        onPick={(d) => onCommit(plainText(d, 'date'), true)}
                        onClose={() => {
                            setOffen(false);
                            feld.current?.focus();
                        }}
                    />
                </ZellFenster>
            )}
        </div>
    );
}

type ListeProps = { label: string; options: string[]; werte: string[]; onWerte: (werte: string[]) => void; onKey: (e: KeyboardEvent<HTMLElement>) => void };

function HaekchenListe({ label, options, werte, onWerte, onKey }: ListeProps) {
    const liste = useRef<HTMLFieldSetElement>(null);
    useOpenUpwards(liste, true);
    useEffect(() => liste.current?.querySelector('input')?.focus(), []);
    return (
        <fieldset
            ref={liste}
            tabIndex={-1}
            aria-label={label}
            onKeyDown={(e) => {
                const felder = Array.from(liste.current?.querySelectorAll('input') ?? []);
                const i = felder.indexOf(e.target as HTMLInputElement);
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    felder[(i + (e.key === 'ArrowDown' ? 1 : felder.length - 1)) % felder.length]?.focus();
                } else onKey(e);
            }}
            className={cn('absolute top-full left-0 grid max-h-64 w-60 gap-2 overflow-y-auto rounded-md border border-border bg-popover p-3 text-sm whitespace-normal text-popover-foreground shadow-lg outline-none', OPEN_UP_CLASSES)}
        >
            {options.map((o) => (
                <Checkbox key={o} label={o} checked={werte.includes(o)} onChange={(e) => onWerte(e.target.checked ? [...werte, o] : werte.filter((w) => w !== o))} />
            ))}
        </fieldset>
    );
}

/** Mehrfachauswahl als Liste mit Häkchen: Pfeiltasten wechseln, Leertaste wählt, Enter speichert. */
export function MultiEditor({ label, initial, options, onKey, onCommit }: EditorProps & { options: string[] }) {
    const [werte, setWerte] = useState(() => initial.split('; ').filter(Boolean));
    const text = options.filter((o) => werte.includes(o)).join('; ');
    return (
        <div data-edx="tabellen" className="relative flex h-9 min-w-36 items-center bg-background px-2 outline-2 -outline-offset-2 outline-ring" onBlur={(e) => verlassen(e) && onCommit(text)}>
            <span className="truncate">{text.replaceAll('; ', ', ') || '–'}</span>
            <ZellFenster>
                <HaekchenListe label={label} options={options} werte={werte} onWerte={setWerte} onKey={(e) => onKey(e, text)} />
            </ZellFenster>
        </div>
    );
}

export type FilterBuilderProps = {
    columns: Pick<DataColumn<never>, 'key' | 'label' | 'type' | 'options'>[];
    conditions: FilterCondition[];
    logic: FilterLogic;
    onChange: (conditions: FilterCondition[], logic: FilterLogic) => void;
};

/** Bedingungen untereinander, verknüpft mit UND oder ODER; gilt sofort. */
export function FilterBuilder({ columns, conditions, logic, onChange }: FilterBuilderProps) {
    useUiLanguage();
    const rahmen = useRef<HTMLDivElement>(null);
    const setzen = (i: number, teil: Partial<FilterCondition>) => onChange(conditions.map((c, n) => (n === i ? { ...c, ...teil } : c)), logic);
    const vorgabe = (key: string): FilterCondition => ({ key, op: FILTER_OPS[columns.find((c) => c.key === key)?.type ?? 'text'][0]! });
    const wertFeld = (c: FilterCondition, i: number, feld: 'value' | 'value2', name: string) => {
        const spalte = columns.find((x) => x.key === c.key);
        const props = { 'aria-label': name, value: c[feld] ?? '', className: cn(FELD, 'flex-1') };
        if (spalte?.type === 'select' || spalte?.type === 'multi')
            return (
                <select {...props} onChange={(e) => setzen(i, { [feld]: e.target.value })}>
                    <option value="">{tr('Wählen …')}</option>
                    {spalte.options?.map((o) => (
                        <option key={o}>{o}</option>
                    ))}
                </select>
            );
        return <input {...props} type={spalte?.type === 'date' ? 'date' : 'text'} inputMode={spalte?.type === 'number' ? 'decimal' : undefined} onChange={(e) => setzen(i, { [feld]: e.target.value })} />;
    };
    return (
        <div ref={rahmen} data-edx="tabellen" data-slot="data-table-filter" className="grid grid-cols-1 gap-3">
            {conditions.length > 1 && (
                <label className="flex items-center gap-2 text-sm">
                    {tr('Zeilen zeigen, wenn')}
                    <select value={logic} onChange={(e) => onChange(conditions, e.target.value as FilterLogic)} aria-label={tr('Verknüpfung')} className={FELD}>
                        <option value="and">{tr('alle zutreffen (UND)')}</option>
                        <option value="or">{tr('eine zutrifft (ODER)')}</option>
                    </select>
                </label>
            )}
            {conditions.length === 0 && <p className="text-sm text-muted-foreground">{tr('Noch keine Bedingung. Alle Zeilen sind sichtbar.')}</p>}
            <ul role="list" className="grid grid-cols-1 gap-3">
                {conditions.map((c, i) => {
                    const typ = columns.find((x) => x.key === c.key)?.type ?? 'text';
                    const nr = tr('Bedingung {0}', i + 1);
                    return (
                        <li key={i} aria-label={nr} className="grid grid-cols-1 gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0">
                            <div className="flex items-center gap-2">
                                <select aria-label={tr('{0}: Spalte', nr)} value={c.key} onChange={(e) => onChange(conditions.map((x, n) => (n === i ? vorgabe(e.target.value) : x)), logic)} className={cn(FELD, 'flex-1')}>
                                    {columns.map((x) => (
                                        <option key={x.key} value={x.key}>
                                            {x.label}
                                        </option>
                                    ))}
                                </select>
                                <select aria-label={tr('{0}: Vergleich', nr)} value={c.op} onChange={(e) => setzen(i, { op: e.target.value as FilterOp })} className={cn(FELD, 'flex-1')}>
                                    {FILTER_OPS[typ].map((op) => (
                                        <option key={op} value={op}>
                                            {FILTER_OP_LABELS[op]}
                                        </option>
                                    ))}
                                </select>
                                <IconButton
                                    label={tr('{0} entfernen', nr)}
                                    icon={<XSymbol />}
                                    size="icon-sm"
                                    onClick={() => {
                                        onChange(conditions.filter((_, n) => n !== i), logic);
                                        rahmen.current?.querySelector<HTMLElement>('[data-hinzu]')?.focus();
                                    }}
                                />
                            </div>
                            {needsValue(c.op) && (
                                <div className="flex items-center gap-2 pr-10">
                                    {wertFeld(c, i, 'value', `${nr}: ${c.op === 'between' ? tr('Von').toLowerCase() : tr('Wert')}`)}
                                    {c.op === 'between' && (
                                        <>
                                            <span aria-hidden="true">{tr('und')}</span>
                                            {wertFeld(c, i, 'value2', tr('{0}: bis', nr))}
                                        </>
                                    )}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
            <div className="flex flex-wrap gap-2">
                <Button data-hinzu="" variant="outline" size="sm" onClick={() => columns[0] && onChange([...conditions, vorgabe(columns[0].key)], logic)}>
                    <PlusSymbol /> {tr('Bedingung')}
                </Button>
                <Button variant="ghost" size="sm" disabled={conditions.length === 0} onClick={() => onChange([], logic)}>
                    {tr('Alle entfernen')}
                </Button>
            </div>
        </div>
    );
}

/** Aktuellen Zustand als eigene Ansicht speichern; gleicher Name ersetzt die eigene Ansicht. */
export function ViewManager({ views, onSave, onDelete }: { views: DataView[]; onSave: (label: string) => void; onDelete: (id: string) => void }) {
    useUiLanguage();
    const [name, setName] = useState('');
    const eigene = views.filter((v) => v.own);
    const gesperrt = views.some((v) => !v.own && v.label === name.trim());
    const ersetzt = eigene.some((v) => v.label === name.trim());
    return (
        <div data-edx="tabellen" data-slot="data-table-views" className="grid gap-3">
            <form
                className="grid gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!name.trim() || gesperrt) return;
                    onSave(name.trim());
                    setName('');
                }}
            >
                <label className="grid gap-1 text-sm font-medium">
                    {tr('Name der Ansicht')}
                    <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={cn(FELD, 'font-normal')} />
                </label>
                <p role="status" className="text-xs text-muted-foreground">
                    {gesperrt ? tr('Diesen Namen hat schon eine Ansicht des Moduls.') : ersetzt ? tr('Ersetzt deine Ansicht mit diesem Namen.') : tr('Speichert Spalten, Sortierung, Filter und Gruppierung.')}
                </p>
                <Button type="submit" size="sm" disabled={!name.trim() || gesperrt} className="w-fit">
                    {tr('Speichern')}
                </Button>
            </form>
            {eigene.length > 0 && (
                <ul role="list" aria-label={tr('Eigene Ansichten')} className="grid gap-1 border-t border-border pt-3">
                    {eigene.map((v) => (
                        <li key={v.id} className="flex items-center justify-between gap-2">
                            <span className="min-w-0 truncate">{v.label}</span>
                            <DeleteButton iconOnly itemKind={tr('Ansicht')} itemName={v.label} onDelete={() => onDelete(v.id)} />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
