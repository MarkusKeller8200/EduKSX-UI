import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useOptionSearch, type OptionSearch } from '../lib/option-search';
import { OPEN_UP_CLASSES, useOpenUpwards } from '../lib/placement';
import { Button, IconButton } from './button';
import { FIELD_CONTROL_CLASSES, useFieldControl } from './field';
import { Spinner } from './loading';
import { CheckSymbol, ChevronDownSymbol, SearchSymbol, XSymbol } from './symbols';
import { tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Bausteine «Auswahl mit Suche» und «Mehrfachauswahl» (Eingabe, KONZEPT-BAUSTEINE 2.30 und 2.31).
 * - Combobox (ARIA 1.2 «Combobox» mit Liste): Tippen filtert ohne Akzente und Gross/Klein, Zusatzangabe je Eintrag,
 *   Pfeil hoch/runter, Enter wählt, Esc schliesst (zweites Esc stellt die Wahl wieder her). Für lange Listen
 *   (eine Person aus 500, ein Gerät); bis etwa 15 Einträge genügt das Dropdown (NativeSelect).
 * - MultiSelect: mehrere Werte (Klassen, Zielgruppen) mit Suche, «Alle»/«Keine» und den gewählten Werten als
 *   Kennzeichen, die sich einzeln entfernen lassen. Die Liste besteht aus Kontrollkästchen (Tastatur wie gewohnt).
 *   Im `Field` übernimmt sie Beschriftung, Hinweis, Fehler, Pflicht und Gesperrt wie jedes andere Feld (#388).
 * - `onSearch` lädt die Treffer beim Tippen vom Server, statt alle Einträge in den Browser zu geben (#388): Pflicht bei
 *   langen Personenlisten (Datenminimierung). `selected` nennt dann die Beschriftung der bereits gewählten Werte.
 */

export type ComboboxOption = { value: string; label: string; hint?: string; disabled?: boolean };

/** Für die Suche: klein, ohne Akzente/Umlaut-Punkte, ohne doppelte Leerzeichen («Zürich» findet «zurich»). */
export function normalizeSearch(text: string): string {
    return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function filterOptions(options: ComboboxOption[], query: string): ComboboxOption[] {
    const q = normalizeSearch(query);
    if (!q) return options;
    const teile = q.split(' ');
    return options.filter((o) => {
        const t = normalizeSearch(`${o.label} ${o.hint ?? ''}`);
        return teile.every((w) => t.includes(w));
    });
}

/** Angaben für Treffer vom Server (#388) */
type ServerSearchProps = {
    /** lädt die Treffer beim Tippen; `options` entfällt dann */
    onSearch?: OptionSearch;
    /** ab so vielen Zeichen wird gesucht (Vorgabe 2) */
    minChars?: number;
};

/** Zeile in der Liste, solange der Server keine Treffer liefert. */
function SuchHinweis({ zustand, minChars, onRetry }: { zustand: 'kurz' | 'laedt' | 'fehler'; minChars: number; onRetry: () => void }) {
    useUiLanguage();
    if (zustand === 'kurz') return <>{tx('Mindestens {0} Zeichen eingeben.', minChars)}</>;
    if (zustand === 'laedt')
        return (
            <span className="inline-flex items-center gap-2">
                <Spinner /> {tr('Wird gesucht …')}
            </span>
        );
    return (
        <span className="grid justify-items-center gap-2">
            {tr('Die Suche ist fehlgeschlagen.')}
            <Button size="sm" variant="outline" onMouseDown={(e) => e.preventDefault()} onClick={onRetry}>
                {tr('Nochmals versuchen')}
            </Button>
        </span>
    );
}

const ansageServer = (zustand: 'kurz' | 'laedt' | 'fehler' | 'bereit', anzahl: number) => (zustand === 'laedt' ? tr('Wird gesucht') : zustand === 'fehler' ? tr('Die Suche ist fehlgeschlagen') : zustand === 'bereit' ? tr('{0} Treffer', anzahl) : '');

const LISTE = cn('absolute top-full right-0 left-0 z-(--layer-dropdown) mt-1 max-h-64 overflow-auto rounded-md border border-border bg-popover text-sm text-popover-foreground shadow-lg', OPEN_UP_CLASSES);

export type ComboboxProps = ServerSearchProps & {
    /** alle Einträge; mit `onSearch` weglassen */
    options?: ComboboxOption[];
    /** gewählter Eintrag, wenn er nicht in `options` steht (mit `onSearch`) */
    selected?: ComboboxOption | null;
    value: string | null;
    onChange: (value: string | null) => void;
    placeholder?: string;
    emptyText?: string;
    /** höchstens so viele Treffer zeigen (Vorgabe 50) */
    limit?: number;
    id?: string;
    disabled?: boolean;
    required?: boolean;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
    className?: string;
};

export function Combobox({ options = [], selected, onSearch, minChars = 2, value, onChange, placeholder = tr('Suchen …'), emptyText = tr('Nichts gefunden.'), limit = 50, className, ...rest }: ComboboxProps) {
    useUiLanguage();
    const p = useFieldControl(rest);
    const listId = useId();
    const [gemerkt, setGemerkt] = useState<ComboboxOption | null>(null);
    const gewaehlt = [...options, selected, gemerkt].find((o) => o && o.value === value) ?? null;
    const [text, setText] = useState(gewaehlt?.label ?? '');
    const [offen, setOffen] = useState(false);
    const [aktiv, setAktiv] = useState(0);
    const rahmen = useRef<HTMLDivElement>(null);
    const feld = useRef<HTMLInputElement>(null);
    const liste = useRef<HTMLUListElement>(null);
    const suchtext = offen && text !== gewaehlt?.label ? text : '';
    const server = useOptionSearch(onSearch, suchtext, offen, minChars);
    const lokal = useMemo(() => (onSearch ? [] : filterOptions(options, suchtext).slice(0, limit)), [onSearch, options, suchtext, limit]);
    const treffer = onSearch ? server.treffer.slice(0, limit) : lokal;
    const zustand = onSearch ? server.zustand : 'bereit';
    const hinweis = useRef<HTMLDivElement>(null);
    useOpenUpwards(liste, offen, treffer.length);
    useOpenUpwards(hinweis, offen && zustand !== 'bereit', treffer.length);

    useEffect(() => {
        if (!offen) setText(gewaehlt?.label ?? '');
    }, [gewaehlt, offen]);
    useEffect(() => {
        if (!offen) return;
        const klick = (e: MouseEvent) => {
            if (rahmen.current && !rahmen.current.contains(e.target as Node)) setOffen(false);
        };
        document.addEventListener('mousedown', klick);
        return () => document.removeEventListener('mousedown', klick);
    }, [offen]);

    const waehlen = (o: ComboboxOption) => {
        if (o.disabled) return;
        setGemerkt(o);
        onChange(o.value);
        setText(o.label);
        setOffen(false);
    };
    const optId = (i: number) => `${listId}-o${i}`;

    return (
        <div data-edx="auswahl-suche" ref={rahmen} className={cn('relative', className)} data-slot="combobox">
            <SearchSymbol className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
                ref={feld}
                {...p}
                type="text"
                role="combobox"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={offen}
                data-state={offen ? 'open' : 'closed'}
                aria-controls={listId}
                aria-activedescendant={offen && treffer[aktiv] ? optId(aktiv) : undefined}
                placeholder={placeholder}
                value={text}
                onChange={(e) => {
                    setText(e.target.value);
                    setOffen(true);
                    setAktiv(0);
                    if (!e.target.value) onChange(null);
                }}
                onFocus={() => setAktiv(0)}
                onClick={() => setOffen(true)}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        if (!offen) setOffen(true);
                        else setAktiv((a) => Math.min(a + 1, Math.max(treffer.length - 1, 0)));
                    } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setAktiv((a) => Math.max(a - 1, 0));
                    } else if (e.key === 'Enter' && offen) {
                        e.preventDefault();
                        if (zustand === 'fehler') server.nochmals();
                        else if (treffer[aktiv]) waehlen(treffer[aktiv]);
                    } else if (e.key === 'Escape') {
                        if (offen) {
                            e.preventDefault();
                            setOffen(false);
                        } else if (text) {
                            e.preventDefault();
                            setText(gewaehlt?.label ?? '');
                        }
                    }
                }}
                className={cn(FIELD_CONTROL_CLASSES, 'h-9 py-1 pr-9 pl-9')}
            />
            <ChevronDownSymbol className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
            {offen && zustand !== 'bereit' && (
                <div ref={hinweis} data-edx="auswahl-suche" data-slot="combobox-status" className={cn(LISTE, 'px-2 py-3 text-center text-muted-foreground')}>
                    <ul id={listId} role="listbox" aria-busy={zustand === 'laedt' || undefined} />
                    <SuchHinweis zustand={zustand} minChars={minChars} onRetry={server.nochmals} />
                </div>
            )}
            {offen && zustand === 'bereit' && (
                <ul
                    ref={liste}
                    id={listId}
                    role="listbox"
                    className={cn(LISTE, 'p-1')}
                >
                    {treffer.length === 0 && (
                        <li role="presentation" className="px-2 py-3 text-center text-muted-foreground">
                            {emptyText}
                        </li>
                    )}
                    {treffer.map((o, i) => (
                        <li
                            key={o.value}
                            id={optId(i)}
                            role="option"
                            aria-selected={o.value === value}
                            aria-disabled={o.disabled || undefined}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => waehlen(o)}
                            onMouseMove={() => setAktiv(i)}
                            className={cn(
                                'flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5',
                                i === aktiv && 'bg-accent text-accent-foreground',
                                o.disabled && 'cursor-not-allowed opacity-50',
                            )}
                        >
                            <span className="flex size-4 shrink-0 items-center">{o.value === value && <CheckSymbol />}</span>
                            <span className="min-w-0 flex-1 truncate">{o.label}</span>
                            {o.hint && <span className="shrink-0 text-xs text-muted-foreground">{o.hint}</span>}
                        </li>
                    ))}
                </ul>
            )}
            <span className="sr-only" aria-live="polite">
                {offen ? ansageServer(zustand, treffer.length) : ''}
            </span>
        </div>
    );
}

export type MultiSelectProps = ServerSearchProps & {
    /** alle Einträge; mit `onSearch` weglassen */
    options?: ComboboxOption[];
    /** bereits gewählte Einträge, wenn sie nicht in `options` stehen (mit `onSearch`) */
    selected?: ComboboxOption[];
    value: string[];
    onChange: (value: string[]) => void;
    /** Name der Auswahl, z. B. «Klassen» (für Knopf, Liste und Kennzeichen) */
    label: string;
    placeholder?: string;
    id?: string;
    disabled?: boolean;
    required?: boolean;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
    className?: string;
};

export function MultiSelect({ options = [], selected = [], onSearch, minChars = 2, value, onChange, label, placeholder = tr('Auswählen …'), className, ...rest }: MultiSelectProps) {
    useUiLanguage();
    // Ein Knopf kennt weder Pflicht noch Ungültig; die Rolle «combobox» mit Fenster schon (ARIA 1.2).
    const { required, disabled, ...feld } = useFieldControl(rest);
    const [gemerkt, setGemerkt] = useState<ComboboxOption[]>([]);
    const [offen, setOffen] = useState(false);
    const [suche, setSuche] = useState('');
    const panelId = useId();
    const rahmen = useRef<HTMLDivElement>(null);
    const flaeche = useRef<HTMLDivElement>(null);
    const suchfeld = useRef<HTMLInputElement>(null);
    const server = useOptionSearch(onSearch, suche, offen, minChars);
    const treffer = onSearch ? server.treffer : filterOptions(options, suche);
    const zustand = onSearch ? server.zustand : 'bereit';
    useOpenUpwards(flaeche, offen, treffer.length);
    // Erst nach dem Platzieren fokussieren; nach oben geöffnet ist die Liste schon ganz sichtbar, Scrollen würde das Feld verschieben
    useEffect(() => {
        if (offen) suchfeld.current?.focus({ preventScroll: flaeche.current?.dataset.side === 'top' });
    }, [offen]);
    // Reihenfolge der Liste; mit Treffern vom Server in der Reihenfolge der Wahl
    const bekannt = [...options, ...selected, ...gemerkt];
    const gewaehlt = onSearch ? value.flatMap((v) => bekannt.find((o) => o.value === v) ?? []) : options.filter((o) => value.includes(o.value));
    const umschalten = (o: ComboboxOption) => {
        if (onSearch) setGemerkt((g) => [...g.filter((x) => x.value !== o.value), o]);
        if (value.includes(o.value)) onChange(value.filter((x) => x !== o.value));
        else onChange(onSearch ? [...value, o.value] : options.filter((x) => x.value === o.value || value.includes(x.value)).map((x) => x.value));
    };
    useEffect(() => {
        if (!offen) return;
        const klick = (e: MouseEvent) => {
            if (rahmen.current && !rahmen.current.contains(e.target as Node)) setOffen(false);
        };
        document.addEventListener('mousedown', klick);
        return () => document.removeEventListener('mousedown', klick);
    }, [offen]);
    return (
        <div data-edx="mehrfachauswahl" ref={rahmen} className={cn('relative grid gap-2', className)} data-slot="multi-select">
            <button
                {...feld}
                type="button"
                role="combobox"
                aria-haspopup="dialog"
                aria-label={feld.id ? undefined : label}
                aria-required={required || undefined}
                disabled={disabled}
                aria-expanded={offen}
                data-state={offen ? 'open' : 'closed'}
                aria-controls={panelId}
                onClick={() => setOffen(!offen)}
                className={cn(FIELD_CONTROL_CLASSES, 'flex h-9 cursor-pointer items-center justify-between gap-2 px-3 text-left')}
            >
                <span className={cn('truncate', gewaehlt.length === 0 && 'text-muted-foreground')}>
                    {gewaehlt.length === 0 ? placeholder : tr('{0}: {1} gewählt', label, gewaehlt.length)}
                </span>
                <ChevronDownSymbol className="size-4 shrink-0 text-muted-foreground" />
            </button>
            {offen && (
                <div
                    ref={flaeche}
                    id={panelId}
                    role="dialog"
                    aria-label={label}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                            e.preventDefault();
                            setOffen(false);
                            rahmen.current?.querySelector<HTMLElement>('button[aria-expanded]')?.focus();
                        }
                    }}
                    className={cn('absolute top-11 right-0 left-0 z-(--layer-dropdown) grid gap-2 rounded-md border border-border bg-popover p-2 text-sm text-popover-foreground shadow-lg', OPEN_UP_CLASSES)}
                >
                    <div className="relative">
                        <SearchSymbol className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            ref={suchfeld}
                            type="search"
                            aria-label={tr('{0} durchsuchen', label)}
                            placeholder={tr('Suchen …')}
                            value={suche}
                            onChange={(e) => setSuche(e.target.value)}
                            className={cn(FIELD_CONTROL_CLASSES, 'h-8 pr-2 pl-8')}
                        />
                    </div>
                    <div className="flex gap-2">
                        {!onSearch && (
                            <Button size="sm" variant="ghost" onClick={() => onChange([...new Set([...value, ...treffer.filter((o) => !o.disabled).map((o) => o.value)])])}>
                                {tr('Alle')}
                            </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => onChange(suche && !onSearch ? value.filter((v) => !treffer.some((o) => o.value === v)) : [])}>
                            {tr('Keine')}
                        </Button>
                    </div>
                    <ul className="max-h-56 overflow-auto" aria-busy={zustand === 'laedt' || undefined}>
                        {treffer.length === 0 && <li className="px-2 py-3 text-center text-muted-foreground">{zustand === 'bereit' ? tr('Nichts gefunden.') : <SuchHinweis zustand={zustand} minChars={minChars} onRetry={server.nochmals} />}</li>}
                        {treffer.map((o) => (
                            <li key={o.value}>
                                <label className={cn('flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-accent', o.disabled && 'cursor-not-allowed opacity-50')}>
                                    <input type="checkbox" className="size-4 accent-primary-mark" checked={value.includes(o.value)} disabled={o.disabled} onChange={() => umschalten(o)} />
                                    <span className="flex-1">{o.label}</span>
                                    {o.hint && <span className="text-xs text-muted-foreground">{o.hint}</span>}
                                </label>
                            </li>
                        ))}
                    </ul>
                    {onSearch && (
                        <span className="sr-only" aria-live="polite">
                            {ansageServer(zustand, treffer.length)}
                        </span>
                    )}
                </div>
            )}
            {gewaehlt.length > 0 && (
                <ul aria-label={tr('Gewählte {0}', label)} className="flex flex-wrap gap-1.5">
                    {gewaehlt.map((o) => (
                        <li key={o.value} className={cn('inline-flex items-center gap-0.5 rounded-full border border-border bg-muted py-0.5 pl-2.5 text-xs font-medium', disabled ? 'min-h-7 pr-2.5' : 'pr-0.5')}>
                            {o.label}
                            {!disabled && <RemoveChip label={tr('{0} entfernen', o.label)} onRemove={() => onChange(value.filter((v) => v !== o.value))} />}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function RemoveChip({ label, onRemove }: { label: string; onRemove: () => void }): ReactNode {
    return <IconButton label={label} icon={<XSymbol className="size-3" />} size="icon-xs" className="size-6 rounded-full" onClick={onRemove} />;
}
