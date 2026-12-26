import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { OPEN_UP_CLASSES, useOpenUpwards } from '../lib/placement';
import { IconButton } from './button';
import { FIELD_CONTROL_CLASSES, useFieldControl } from './field';
import { CalendarSymbol, ChevronLeftSymbol, ChevronRightSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Datumsauswahl» (Eingabe, KONZEPT-BAUSTEINE 2.32): Datum eintippen (TT.MM.JJJJ) oder im Kalender wählen.
 * Die Woche beginnt am Montag, der Bereich lässt sich einschränken (frühestes/spätestes Datum). Werte als ISO-Text
 * `JJJJ-MM-TT` (ohne Zeitzone). Kalender als Raster (ARIA «Date Picker Dialog»): Pfeile ±1 Tag/Woche, Bild auf/ab
 * ±1 Monat (mit Shift ±1 Jahr), Pos1/Ende Wochenanfang/-ende, Enter wählt, Esc schliesst; Fokus zurück an den Knopf.
 * Monat und Jahr sind Auswahlfelder, damit z. B. ein Geburtsjahr mit einer Wahl erreicht ist.
 */

export const MONATE = texts(['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']);
export const WOCHENTAGE = texts(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']);
const WOCHENTAGE_LANG = texts(['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']);

type Tag = { j: number; m: number; t: number };
const iso = ({ j, m, t }: Tag) => `${j}-${String(m).padStart(2, '0')}-${String(t).padStart(2, '0')}`;
const ausIso = (s: string): Tag => {
    const [j, m, t] = s.split('-').map(Number);
    return { j, m, t };
};
const alsDatum = ({ j, m, t }: Tag) => new Date(Date.UTC(j, m - 1, t));
const ausDatum = (d: Date): Tag => ({ j: d.getUTCFullYear(), m: d.getUTCMonth() + 1, t: d.getUTCDate() });
const plusTage = (s: string, n: number) => {
    const d = alsDatum(ausIso(s));
    d.setUTCDate(d.getUTCDate() + n);
    return iso(ausDatum(d));
};
const plusMonate = (s: string, n: number) => {
    const { j, m, t } = ausIso(s);
    const ziel = new Date(Date.UTC(j, m - 1 + n, 1));
    const letzter = new Date(Date.UTC(ziel.getUTCFullYear(), ziel.getUTCMonth() + 1, 0)).getUTCDate();
    return iso({ j: ziel.getUTCFullYear(), m: ziel.getUTCMonth() + 1, t: Math.min(t, letzter) });
};
/** 0 = Montag … 6 = Sonntag */
const wochentag = (s: string) => (alsDatum(ausIso(s)).getUTCDay() + 6) % 7;

/** «TT.MM.JJJJ» (auch «T.M.JJ», «TTMMJJJJ») → «JJJJ-MM-TT»; `null`, wenn es das Datum nicht gibt. */
export function parseDate(text: string): string | null {
    const s = text.trim();
    let m = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(s) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(s);
    if (!m) {
        const i = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
        if (!i) return null;
        m = [s, i[3], i[2], i[1]] as unknown as RegExpExecArray;
    }
    const t = Number(m[1]);
    const mo = Number(m[2]);
    let j = Number(m[3]);
    if (m[3].length === 2) j += 2000;
    const d = alsDatum({ j, m: mo, t });
    const r = ausDatum(d);
    return r.j === j && r.m === mo && r.t === t ? iso(r) : null;
}

/** «JJJJ-MM-TT» → «TT.MM.JJJJ» */
export function formatDate(value: string): string {
    const { j, m, t } = ausIso(value);
    return `${String(t).padStart(2, '0')}.${String(m).padStart(2, '0')}.${j}`;
}

const heute = () => {
    const d = new Date();
    return iso({ j: d.getFullYear(), m: d.getMonth() + 1, t: d.getDate() });
};

const KOPFWAHL = 'h-8 cursor-pointer rounded-md border border-input bg-popover px-1 text-popover-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring';

export type DatePickerProps = {
    value: string | null;
    onChange: (value: string | null) => void;
    /** frühestes Datum (JJJJ-MM-TT) */
    min?: string;
    /** spätestes Datum (JJJJ-MM-TT) */
    max?: string;
    /** Meldet, wenn eine Eingabe ungültig ist (Text der Meldung) und wenn sie es nicht mehr ist (`null`), z. B. für Formulare mit `noValidate` */
    onValidityChange?: (error: string | null) => void;
    id?: string;
    disabled?: boolean;
    required?: boolean;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
    className?: string;
};

const inGrenzen = (s: string, min?: string, max?: string) => (!min || s >= min) && (!max || s <= max);

export type KalenderProps = { value: string | null; min?: string; max?: string; onPick: (value: string) => void; onClose: () => void };

/** Fenster mit dem Monatsraster; auch in der Datumszelle der bearbeitbaren Tabelle. Liegt unter seinem Elternteil (`relative`). */
export function Kalender({ value, min, max, onPick, onClose }: KalenderProps) {
    useUiLanguage();
    const imBereich = (s: string) => inGrenzen(s, min, max);
    const begrenzen = (d: string) => (min && d < min ? min : max && d > max ? max : d);
    const [fokus, setFokus] = useState(() => begrenzen(value ?? heute()));
    const raster = useRef<HTMLTableElement>(null);
    const fenster = useRef<HTMLDivElement>(null);
    const titelId = useId();
    // Monat/Jahr gewählt oder geblättert: Der Fokus bleibt dort, statt ins Raster zu springen
    const fokusBehalten = useRef(false);

    const { j, m } = ausIso(fokus);
    const springen = (monate: number) => {
        const ziel = begrenzen(plusMonate(fokus, monate));
        if (ziel === fokus) return;
        fokusBehalten.current = true;
        setFokus(ziel);
    };
    const jahrHeute = ausIso(heute()).j;
    const vonJahr = min ? ausIso(min).j : Math.min(j, jahrHeute - 100);
    const bisJahr = max ? ausIso(max).j : Math.max(j, jahrHeute + 20);
    const monatErlaubt = (n: number) => (!min || iso({ j, m: n, t: 31 }) >= min) && (!max || iso({ j, m: n, t: 1 }) <= max);
    const erster = iso({ j, m, t: 1 });
    const start = plusTage(erster, -wochentag(erster));
    const wochen: string[][] = [];
    for (let w = 0; w < 6; w++) {
        const reihe = Array.from({ length: 7 }, (_, i) => plusTage(start, w * 7 + i));
        if (w > 3 && ausIso(reihe[0]).m !== m) break;
        wochen.push(reihe);
    }
    useOpenUpwards(fenster, true, wochen.length);
    // nach dem Platzieren, damit die Seite beim Fokussieren nicht springt
    useEffect(() => {
        if (fokusBehalten.current) fokusBehalten.current = false;
        else raster.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: fenster.current?.dataset.side === 'top' });
    }, [fokus]);

    return (
        <div
            data-edx="datumsauswahl"
            ref={fenster}
            role="dialog"
            aria-modal="false"
            aria-labelledby={titelId}
            onKeyDown={(e) => {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    onClose();
                }
            }}
            className={cn('absolute top-11 left-0 z-(--layer-dropdown) w-72 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-lg', OPEN_UP_CLASSES)}
        >
            <div className="mb-2 flex items-center justify-between">
                <IconButton label={tr('Vorheriger Monat')} icon={<ChevronLeftSymbol />} size="icon-sm" onClick={() => springen(-1)} />
                <h2 id={titelId} aria-live="polite" className="sr-only">
                    {MONATE[m - 1]} {j}
                </h2>
                <span className="flex items-center gap-1 text-sm font-semibold">
                    <select aria-label={tr('Monat')} value={m} onChange={(e) => springen(Number(e.target.value) - m)} className={KOPFWAHL}>
                        {MONATE.map((name, i) => (
                            <option key={name} value={i + 1} disabled={!monatErlaubt(i + 1)}>
                                {name}
                            </option>
                        ))}
                    </select>
                    <select aria-label={tr('Jahr')} value={j} onChange={(e) => springen((Number(e.target.value) - j) * 12)} className={cn(KOPFWAHL, 'tabular-nums')}>
                        {Array.from({ length: bisJahr - vonJahr + 1 }, (_, i) => vonJahr + i).map((jahr) => (
                            <option key={jahr} value={jahr}>
                                {jahr}
                            </option>
                        ))}
                    </select>
                </span>
                <IconButton label={tr('Nächster Monat')} icon={<ChevronRightSymbol />} size="icon-sm" onClick={() => springen(1)} />
            </div>
            <table ref={raster} role="grid" aria-labelledby={titelId} className="w-full table-fixed border-collapse text-center text-sm">
                <thead>
                    <tr>
                        {WOCHENTAGE.map((w, i) => (
                            <th key={w} scope="col" abbr={WOCHENTAGE_LANG[i]} className="pb-1 text-xs font-medium text-muted-foreground">
                                {w}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {wochen.map((reihe) => (
                        <tr key={reihe[0]}>
                            {reihe.map((d) => {
                                const t = ausIso(d);
                                const fremd = t.m !== m;
                                const gesperrt = !imBereich(d);
                                const gewaehlt = d === value;
                                return (
                                    <td key={d} role="gridcell" aria-selected={gewaehlt || undefined} className="p-0.5">
                                        <button
                                            type="button"
                                            tabIndex={d === fokus ? 0 : -1}
                                            aria-label={`${WOCHENTAGE_LANG[wochentag(d)]}, ${t.t}. ${MONATE[t.m - 1]} ${t.j}`}
                                            aria-current={d === heute() ? 'date' : undefined}
                                            aria-disabled={gesperrt || undefined}
                                            onClick={() => !gesperrt && onPick(d)}
                                            onKeyDown={(e) => {
                                                const z: Record<string, () => string> = {
                                                    ArrowLeft: () => plusTage(d, -1),
                                                    ArrowRight: () => plusTage(d, 1),
                                                    ArrowUp: () => plusTage(d, -7),
                                                    ArrowDown: () => plusTage(d, 7),
                                                    PageUp: () => plusMonate(d, e.shiftKey ? -12 : -1),
                                                    PageDown: () => plusMonate(d, e.shiftKey ? 12 : 1),
                                                    Home: () => plusTage(d, -wochentag(d)),
                                                    End: () => plusTage(d, 6 - wochentag(d)),
                                                };
                                                if (z[e.key]) {
                                                    e.preventDefault();
                                                    setFokus(begrenzen(z[e.key]()));
                                                }
                                            }}
                                            className={cn(
                                                'h-9 w-full cursor-pointer rounded-md tabular-nums hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
                                                fremd && 'text-muted-foreground',
                                                d === heute() && 'font-semibold underline underline-offset-4',
                                                gewaehlt && 'bg-primary text-primary-foreground hover:bg-primary',
                                                gesperrt && 'cursor-not-allowed opacity-40 hover:bg-transparent',
                                            )}
                                        >
                                            {t.t}
                                        </button>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function DatePicker({ value, onChange, min, max, onValidityChange, className, ...rest }: DatePickerProps) {
    useUiLanguage();
    const p = useFieldControl(rest);
    const [text, setText] = useState(value ? formatDate(value) : '');
    const [fehler, setFehlerZustand] = useState<string | null>(null);
    const gemeldet = useRef<string | null>(null);
    const eingabe = useRef<HTMLInputElement>(null);
    const [offen, setOffen] = useState(false);
    const rahmen = useRef<HTMLDivElement>(null);
    const fehlerId = useId();

    const setFehler = (f: string | null) => {
        setFehlerZustand(f);
        if (gemeldet.current !== f) {
            gemeldet.current = f;
            onValidityChange?.(f);
        }
    };
    useEffect(() => {
        setText(value ? formatDate(value) : '');
        setFehler(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);
    useEffect(() => {
        if (!offen) return;
        const klick = (e: MouseEvent) => {
            if (rahmen.current && !rahmen.current.contains(e.target as Node)) setOffen(false);
        };
        document.addEventListener('mousedown', klick);
        return () => document.removeEventListener('mousedown', klick);
    }, [offen]);

    const imBereich = (s: string) => inGrenzen(s, min, max);
    const knopfFokus = () => rahmen.current?.querySelector<HTMLElement>('[data-slot="date-picker-button"] button, button[data-slot="date-picker-button"]')?.focus();
    /** Meldung zu einer Eingabe oder `null`; leer ist gültig (Pflicht prüft `required`) */
    const pruefen = (s: string): string | null => {
        if (!s.trim()) return null;
        const d = parseDate(s);
        if (!d) return tr('Datum als TT.MM.JJJJ eingeben, z. B. 15.03.2027.');
        if (imBereich(d)) return null;
        if (min && max) return tr('Datum zwischen {0} und {1} wählen.', formatDate(min), formatDate(max));
        return min ? tr('Datum ab {0} wählen.', formatDate(min)) : tr('Datum bis {0} wählen.', formatDate(max!));
    };
    // Sperrt das Absenden schon beim Tippen, sichtbar wird der Fehler beim Verlassen des Felds oder beim Absenden (#268)
    const meldung = pruefen(text);
    useLayoutEffect(() => eingabe.current?.setCustomValidity(meldung ?? ''), [meldung]);
    const uebernehmen = () => {
        if (!text.trim()) {
            setFehler(null);
            onChange(null);
            return;
        }
        if (meldung) return setFehler(meldung);
        setFehler(null);
        onChange(parseDate(text));
    };
    const waehlen = (d: string) => {
        if (!imBereich(d)) return;
        setFehler(null);
        setText(formatDate(d));
        onChange(d);
        setOffen(false);
        knopfFokus();
    };
    const describedBy = [p['aria-describedby'], fehler ? fehlerId : undefined].filter(Boolean).join(' ') || undefined;

    return (
        <div data-edx="datumsauswahl" ref={rahmen} className={cn('relative grid gap-1.5', className)} data-slot="date-picker">
            <div className="flex gap-1">
                <input
                    {...p}
                    ref={eingabe}
                    type="text"
                    inputMode="numeric"
                    placeholder={tr('TT.MM.JJJJ')}
                    autoComplete="off"
                    value={text}
                    aria-describedby={describedBy}
                    aria-invalid={fehler ? true : p['aria-invalid']}
                    onChange={(e) => setText(e.target.value)}
                    onBlur={uebernehmen}
                    onInvalid={() => meldung && setFehler(meldung)}
                    onKeyDown={(e) => e.key === 'Enter' && uebernehmen()}
                    className={cn(FIELD_CONTROL_CLASSES, 'h-9 max-w-40 px-3 py-1 font-mono tabular-nums')}
                />
                <span data-edx="datumsauswahl" data-slot="date-picker-button">
                    <IconButton
                        label={tr('Kalender öffnen')}
                        icon={<CalendarSymbol />}
                        variant="outline"
                        disabled={p.disabled}
                        aria-haspopup="dialog"
                        aria-expanded={offen}
                        data-state={offen ? 'open' : 'closed'}
                        onClick={() => setOffen(!offen)}
                    />
                </span>
            </div>
            {fehler && (
                <p id={fehlerId} className="text-sm font-medium text-destructive-foreground">
                    <span className="sr-only">{tr('Fehler:')}</span> {fehler}
                </p>
            )}
            {offen && (
                <Kalender
                    value={value}
                    min={min}
                    max={max}
                    onPick={waehlen}
                    onClose={() => {
                        setOffen(false);
                        knopfFokus();
                    }}
                />
            )}
        </div>
    );
}
