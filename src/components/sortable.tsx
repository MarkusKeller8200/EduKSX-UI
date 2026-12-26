import { useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Alert } from './alert';
import { IconButton } from './button';
import { Spinner } from './loading';
import { DropdownMenu } from './menu';
import { ArrowDownSymbol, ArrowUpSymbol, GripVerticalSymbol, LockSymbol } from './symbols';

/*
 * Baustein «Drag & Drop» (Eingabe, KONZEPT-BAUSTEINE 2.34): Ziehen und Ablegen – Liste umsortieren, Zuordnen
 * (Personen → Gruppen) und Kanban-Tafel (Status von Tickets/Bestellungen). Eigenbau ohne Bibliothek (B1): Ziehen mit
 * der Maus über HTML Drag and Drop, und **alles geht auch ohne Ziehen**:
 * - Liste: Griff fokussieren, Leertaste hebt an, Pfeile verschieben, Leertaste legt ab, Esc bricht ab; dazu die Knöpfe
 *   «Nach oben»/«Nach unten». Jede Änderung wird für Bildschirmleser angesagt.
 * - Zuordnen/Kanban: Karten in eine Spalte ziehen oder im Knopf «Nach …» die Spalte wählen.
 * Dateien: siehe «Datei hochladen» (2.33). Tabellen-Spalten: im Spaltenmenü verschieben (2.4).
 */

export type SortableItem = { id: string; label: ReactNode; text?: string };

export function moveItem<T>(list: T[], from: number, to: number): T[] {
    const n = [...list];
    const [x] = n.splice(from, 1);
    n.splice(Math.max(0, Math.min(to, n.length)), 0, x);
    return n;
}

export type SortableListProps = {
    items: SortableItem[];
    onReorder: (items: SortableItem[]) => void;
    /** Name der Liste für Bildschirmleser */
    label: string;
    className?: string;
};

export function SortableList({ items, onReorder, label, className }: SortableListProps) {
    const anleitung = useId();
    const [gehoben, setGehoben] = useState<{ id: string; start: number } | null>(null);
    const [ansage, setAnsage] = useState('');
    const [ziehen, setZiehen] = useState<string | null>(null);
    const liste = useRef<HTMLUListElement>(null);
    const name = (it: SortableItem) => it.text ?? (typeof it.label === 'string' ? it.label : it.id);
    const fokusGriff = (id: string) => requestAnimationFrame(() => liste.current?.querySelector<HTMLElement>(`[data-griff="${CSS.escape(id)}"]`)?.focus());
    const verschieben = (i: number, ziel: number, sagen = true) => {
        if (ziel < 0 || ziel >= items.length || ziel === i) return;
        const neu = moveItem(items, i, ziel);
        onReorder(neu);
        if (sagen) setAnsage(`${name(items[i])}: Position ${ziel + 1} von ${items.length}`);
        fokusGriff(items[i].id);
    };
    return (
        <>
            <p data-edx="drag-drop" id={anleitung} className="sr-only">
                Leertaste hebt den Eintrag an, Pfeiltasten verschieben, Leertaste legt ab, Esc bricht ab.
            </p>
            <ul data-edx="drag-drop" ref={liste} aria-label={label} data-slot="sortable-list" className={cn('grid gap-1.5', className)}>
                {items.map((it, i) => {
                    const oben = gehoben?.id === it.id;
                    return (
                        <li
                            key={it.id}
                            draggable
                            onDragStart={(e) => {
                                setZiehen(it.id);
                                e.dataTransfer.effectAllowed = 'move';
                                e.dataTransfer.setData('text/plain', it.id);
                            }}
                            onDragOver={(e) => {
                                e.preventDefault();
                                const von = items.findIndex((x) => x.id === ziehen);
                                if (ziehen && von !== i) onReorder(moveItem(items, von, i));
                            }}
                            onDragEnd={() => setZiehen(null)}
                            data-dragging={ziehen === it.id || oben || undefined}
                            className={cn(
                                'flex items-center gap-2 rounded-md border border-border bg-card p-1.5 pr-2 text-sm',
                                (ziehen === it.id || oben) && 'border-primary-mark shadow-md ring-2 ring-[color-mix(in_srgb,var(--primary-mark)_30%,transparent)]',
                            )}
                        >
                            <button
                                type="button"
                                data-griff={it.id}
                                aria-label={`${name(it)} verschieben`}
                                aria-describedby={anleitung}
                                aria-pressed={oben}
                                onKeyDown={(e) => {
                                    if (e.key === ' ' || e.key === 'Enter') {
                                        e.preventDefault();
                                        if (oben) {
                                            setGehoben(null);
                                            setAnsage(`${name(it)} abgelegt auf Position ${i + 1}`);
                                        } else {
                                            setGehoben({ id: it.id, start: i });
                                            setAnsage(`${name(it)} angehoben, Position ${i + 1} von ${items.length}`);
                                        }
                                    } else if (oben && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                                        e.preventDefault();
                                        verschieben(i, e.key === 'ArrowUp' ? i - 1 : i + 1);
                                    } else if (oben && e.key === 'Escape') {
                                        e.preventDefault();
                                        if (gehoben) verschieben(i, gehoben.start, false);
                                        setGehoben(null);
                                        setAnsage(`Verschieben abgebrochen, ${name(it)} wieder auf Position ${(gehoben?.start ?? i) + 1}`);
                                    }
                                }}
                                onBlur={() => oben && setGehoben(null)}
                                className="grid size-8 shrink-0 cursor-grab place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-accent aria-pressed:text-foreground"
                            >
                                <GripVerticalSymbol />
                            </button>
                            <span className="min-w-0 flex-1">{it.label}</span>
                            <IconButton label={`${name(it)} nach oben`} icon={<ArrowUpSymbol />} size="icon-xs" disabled={i === 0} onClick={() => verschieben(i, i - 1)} />
                            <IconButton label={`${name(it)} nach unten`} icon={<ArrowDownSymbol />} size="icon-xs" disabled={i === items.length - 1} onClick={() => verschieben(i, i + 1)} />
                        </li>
                    );
                })}
            </ul>
            <p data-edx="drag-drop" className="sr-only" aria-live="assertive">
                {ansage}
            </p>
        </>
    );
}

export type BoardColumn = {
    id: string;
    title: string;
    /** Plätze; eine volle Spalte nimmt nichts mehr an, ausser mit `overbook` */
    capacity?: number;
    /** Darf über die Plätze hinaus belegt werden (wird als «1 zu viel» gezeigt) */
    overbook?: boolean;
    /** Grund, warum die Spalte nichts annimmt, z. B. «Anmeldung geschlossen» */
    locked?: string;
};
export type BoardItem = {
    id: string;
    column: string;
    label: ReactNode;
    text?: string;
    /** Grund, warum diese Karte nicht verschoben werden kann, z. B. «Von der Schulleitung fixiert» */
    locked?: string;
};

export type AssignBoardProps = {
    columns: BoardColumn[];
    items: BoardItem[];
    /**
     * Verschiebt eine Karte. Mit einem Promise bestätigt das Modul: Die Karte zeigt so lange «Wird verschoben», danach
     * übergibt das Modul die neuen `items`. `{ error }` oder ein Fehler lässt sie am alten Ort und zeigt den Grund.
     */
    onMove: (itemId: string, columnId: string) => void | Promise<void | { error: string }>;
    /** Name der Tafel, z. B. «Einteilung in Gruppen» */
    label: string;
    /** Nur ansehen: ohne Ziehen und ohne «Nach …» */
    readOnly?: boolean;
    className?: string;
};

/** Zuordnen und Kanban: Karten in Spalten ziehen oder mit «Nach …» verschieben. */
export function AssignBoard({ columns, items, onMove, label, readOnly = false, className }: AssignBoardProps) {
    const [ueber, setUeber] = useState<string | null>(null);
    const [zieht, setZieht] = useState(false);
    const [laufend, setLaufend] = useState<string[]>([]);
    const [ansage, setAnsage] = useState('');
    const [fehler, setFehler] = useState<string | null>(null);
    const name = (it: BoardItem) => it.text ?? (typeof it.label === 'string' ? it.label : it.id);
    const anzahl = (c: BoardColumn) => items.filter((i) => i.column === c.id).length;
    /** Grund, warum die Spalte nichts annimmt */
    const sperre = (c: BoardColumn) => c.locked ?? (c.capacity !== undefined && !c.overbook && anzahl(c) >= c.capacity ? 'voll' : undefined);
    const bewegen = async (it: BoardItem, spalte: BoardColumn) => {
        setFehler(null);
        const antwort = onMove(it.id, spalte.id);
        if (!(antwort instanceof Promise)) {
            setAnsage(`${name(it)} nach «${spalte.title}» verschoben`);
            return;
        }
        setLaufend((l) => [...l, it.id]);
        setAnsage(`${name(it)} wird verschoben`);
        let grund: string | undefined;
        try {
            grund = (await antwort)?.error;
        } catch {
            grund = 'Bitte nochmals versuchen.';
        }
        setLaufend((l) => l.filter((x) => x !== it.id));
        setAnsage(grund ? '' : `${name(it)} nach «${spalte.title}» verschoben`);
        if (grund) setFehler(`${name(it)} bleibt am bisherigen Ort. ${grund}`);
    };
    return (
        <section data-edx="drag-drop" aria-label={label} data-slot="assign-board" className={cn('grid gap-3', className)}>
            {fehler && (
                <Alert variant="destructive" announce onDismiss={() => setFehler(null)}>
                    {fehler}
                </Alert>
            )}
            <div className="grid gap-3 sm:grid-flow-col sm:auto-cols-fr">
                {columns.map((c) => {
                    const karten = items.filter((i) => i.column === c.id);
                    const zu = sperre(c);
                    const zuViel = c.capacity === undefined ? 0 : karten.length - c.capacity;
                    return (
                        <div
                            key={c.id}
                            onDragOver={(e) => {
                                // Ohne preventDefault zeigt der Browser «nicht erlaubt» und nimmt nichts an
                                if (readOnly || zu) return;
                                e.preventDefault();
                                setUeber(c.id);
                            }}
                            onDragLeave={() => setUeber(null)}
                            data-drop-target={ueber === c.id || undefined}
                            data-locked={zu ? true : undefined}
                            onDrop={(e) => {
                                if (readOnly || zu) return;
                                e.preventDefault();
                                setUeber(null);
                                const it = items.find((i) => i.id === e.dataTransfer.getData('text/plain'));
                                if (it && it.column !== c.id && !it.locked && !laufend.includes(it.id)) void bewegen(it, c);
                            }}
                            className={cn(
                                'grid min-h-32 min-w-0 content-start gap-2 rounded-lg border border-border bg-muted p-2',
                                ueber === c.id && 'border-dashed border-ring bg-accent',
                                zieht && zu && 'opacity-60',
                            )}
                        >
                            <div className="px-1">
                                <h3 className="flex items-center justify-between gap-2 text-sm font-semibold">
                                    {c.title}
                                    <span className={cn('text-xs font-normal text-muted-foreground tabular-nums', zuViel > 0 && 'font-medium text-destructive-foreground')}>
                                        {c.capacity === undefined ? karten.length : `${karten.length} von ${c.capacity}${zuViel > 0 ? ` (${zuViel} zu viel)` : zuViel === 0 ? ' (voll)' : ''}`}
                                    </span>
                                </h3>
                                {c.locked && (
                                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <LockSymbol className="size-3 shrink-0" />
                                        {c.locked}
                                    </p>
                                )}
                            </div>
                            <ul aria-label={c.title} className="grid gap-2">
                                {karten.map((it) => {
                                    const laeuft = laufend.includes(it.id);
                                    const fest = readOnly || Boolean(it.locked) || laeuft;
                                    return (
                                        <li
                                            key={it.id}
                                            draggable={!fest}
                                            aria-busy={laeuft || undefined}
                                            onDragStart={(e) => {
                                                e.dataTransfer.effectAllowed = 'move';
                                                e.dataTransfer.setData('text/plain', it.id);
                                                setZieht(true);
                                            }}
                                            onDragEnd={() => setZieht(false)}
                                            className={cn('flex flex-wrap items-center gap-2 rounded-md border border-border bg-card p-2 text-sm shadow-xs', !fest && 'cursor-grab')}
                                        >
                                            {!fest && <GripVerticalSymbol className="size-4 shrink-0 text-muted-foreground" />}
                                            <span className="min-w-20 flex-1 break-words">
                                                {it.label}
                                                {it.locked && (
                                                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                                        <LockSymbol className="size-3 shrink-0" />
                                                        {it.locked}
                                                    </span>
                                                )}
                                            </span>
                                            {laeuft && <Spinner aria-hidden="true" label="Wird verschoben" size="sm" />}
                                            {!fest && (
                                                <DropdownMenu
                                                    trigger="Nach …"
                                                    label={`${name(it)} verschieben nach`}
                                                    align="end"
                                                    triggerClassName="h-7 px-2 text-xs"
                                                    items={columns
                                                        .filter((z) => z.id !== c.id)
                                                        .map((z) => {
                                                            const grund = sperre(z);
                                                            return { id: z.id, label: grund ? `${z.title} (${grund})` : z.title, disabled: Boolean(grund), onSelect: () => void bewegen(it, z) };
                                                        })}
                                                />
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    );
                })}
            </div>
            <p className="sr-only" aria-live="polite">
                {ansage}
            </p>
        </section>
    );
}
