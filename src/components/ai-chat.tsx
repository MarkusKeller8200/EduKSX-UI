import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button, IconButton } from './button';
import { Textarea } from './field';
import type { MenuItem } from './menu';
import { ArrowDownSymbol, CopySymbol, RefreshSymbol, SendSymbol, SparklesSymbol, StopSymbol, ThumbsDownSymbol, ThumbsUpSymbol, UserSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «KI-Unterhaltung» (KI, KONZEPT-BAUSTEINE 2.57, #154): `ChatThread` (Verlauf), `ChatMessage` (Nachricht als
 * Blase), `ChatComposer` (Eingabe mit Vorschlägen), `ChatResponseActions` (Abbrechen, Kopieren, Neu erzeugen,
 * Bewerten) und `aiMenuItems` (KI-Aktionen im Kontextmenü). Die KI-Seitenleiste ist ein `Sheet` mit diesen Teilen.
 * Gilt auch für Unterhaltungen zwischen Personen (Chat-Blase, Nachrichtenverlauf).
 * - Antworten der KI stehen links mit Funken-Symbol und «KI», eigene Nachrichten rechts.
 * - Schrittweise Antwort: der Verlauf ist währenddessen `aria-busy`, Bildschirmleser hören die fertige Antwort einmal,
 *   nicht jedes Wort. «Abbrechen» ist immer erreichbar (auch Esc in der Eingabe).
 * - Enter sendet, Shift+Enter macht eine neue Zeile.
 */

export type ChatRole = 'user' | 'assistant' | 'system';

export type ChatThreadProps = {
    /** Name des Verlaufs für Bildschirmleser */
    label: string;
    /** solange eine Antwort entsteht */
    busy?: boolean;
    children: ReactNode;
    className?: string;
};

/** So nah am Ende (px) gilt der Verlauf als «unten» und folgt der neuesten Nachricht. */
const NAH_AM_ENDE = 32;

/**
 * Verlauf: folgt der neuesten Nachricht, solange die Person unten ist. Liest sie weiter oben, bleibt die Stelle stehen und
 * ein Knopf führt ans Ende; eine eigene neue Nachricht springt immer dorthin. Ansage nur bei fertigen Nachrichten.
 */
export function ChatThread({ label, busy = false, children, className }: ChatThreadProps) {
    useUiLanguage();
    const ref = useRef<HTMLDivElement>(null);
    const folgen = useRef(true);
    const anzahl = useRef(0);
    const [oben, setOben] = useState(false);
    const ansEnde = () => {
        const el = ref.current;
        if (!el) return;
        el.scrollTop = el.scrollHeight;
        folgen.current = true;
        setOben(false);
    };
    useEffect(() => {
        const nachrichten = Array.from(ref.current?.querySelectorAll<HTMLElement>('[data-slot="chat-message"]') ?? []);
        const eigene = nachrichten.slice(anzahl.current).some((n) => n.dataset.role === 'user');
        anzahl.current = nachrichten.length;
        if (folgen.current || eigene) ansEnde();
    });
    return (
        <div data-edx="ki-unterhaltung" ref={ref} role="log" aria-label={label} aria-live="polite" aria-busy={busy} tabIndex={0} data-slot="chat-thread"
            onScroll={(e) => {
                const el = e.currentTarget;
                folgen.current = el.scrollHeight - el.scrollTop - el.clientHeight <= NAH_AM_ENDE;
                setOben(!folgen.current);
            }}
            className={cn('flex flex-col gap-4 overflow-y-auto p-1 focus-visible:outline-2 focus-visible:outline-ring', className)}>
            {children}
            {oben && (
                <div aria-live="off" className="pointer-events-none sticky bottom-1 -mt-4 flex h-0 shrink-0 items-end justify-center">
                    <Button
                        size="sm"
                        variant="outline"
                        className="pointer-events-auto shadow-md"
                        onClick={() => {
                            ansEnde();
                            ref.current?.focus({ preventScroll: true });
                        }}
                    >
                        <ArrowDownSymbol /> {tr('Zur neuesten Nachricht')}
                    </Button>
                </div>
            )}
        </div>
    );
}

export type ChatMessageProps = {
    role: ChatRole;
    children: ReactNode;
    /** Name (bei Personen); KI-Nachrichten heissen «KI» bzw. der Name des Assistenten */
    author?: string;
    /** «14:32» */
    time?: string;
    /** `streaming`: Antwort entsteht; `stopped`: abgebrochen; `error`: Fehler */
    status?: 'done' | 'streaming' | 'stopped' | 'error';
    /** Knöpfe unter der Antwort (`ChatResponseActions`) */
    actions?: ReactNode;
    /** Quellen, Ablauf usw. unter dem Text */
    footer?: ReactNode;
    className?: string;
};

export function ChatMessage({ role, children, author, time, status = 'done', actions, footer, className }: ChatMessageProps) {
    useUiLanguage();
    if (role === 'system')
        return (
            <p data-edx="ki-unterhaltung" data-slot="chat-message" data-role="system" className={cn('mx-auto max-w-prose text-center text-xs text-muted-foreground', className)}>
                {children}
            </p>
        );
    const ki = role === 'assistant';
    const name = author ?? (ki ? tr('KI') : tr('Ich'));
    return (
        <article data-edx="ki-unterhaltung" data-slot="chat-message" data-role={role} data-status={status} aria-label={`${name}${time ? `, ${time}` : ''}`} className={cn('flex max-w-[min(42rem,92%)] gap-2', ki ? 'self-start' : 'flex-row-reverse self-end', className)}>
            <span aria-hidden="true" className={cn('mt-0.5 grid size-7 shrink-0 place-items-center rounded-full', ki ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground')}>
                {ki ? <SparklesSymbol className="size-4" /> : <UserSymbol className="size-4" />}
            </span>
            <div className={cn('min-w-0', !ki && 'flex flex-col items-end')}>
                <p className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{name}</span>
                    {time && <time>{time}</time>}
                </p>
                <div className={cn('rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed [&_p+p]:mt-2', ki ? 'rounded-tl-sm border border-border bg-card text-card-foreground' : 'rounded-tr-sm bg-primary text-primary-foreground', status === 'error' && 'border-destructive bg-destructive-soft text-foreground')}>
                    {children}
                    {status === 'streaming' && <span aria-hidden="true" className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-current align-text-bottom motion-reduce:animate-none" />}
                    {status === 'stopped' && <span className="mt-2 block text-xs italic text-muted-foreground">{tr('Abgebrochen.')}</span>}
                </div>
                {footer && <div className="mt-2 text-sm">{footer}</div>}
                {actions && <div className="mt-1">{actions}</div>}
            </div>
        </article>
    );
}

/** Rückmeldung zu einer Antwort: Daumen hoch/runter, bei «runter» Grund und Text. */
export type ResponseRating = { value: 'gut' | 'schlecht'; reason?: string; comment?: string };

export const RATING_REASONS = texts(['Falsch oder erfunden', 'Unvollständig', 'Nicht hilfreich', 'Unpassend für Schule', 'Anderes']);

export type ChatResponseActionsProps = {
    /** Antwort entsteht gerade: nur «Abbrechen» */
    streaming?: boolean;
    onStop?: () => void;
    /** Text zum Kopieren (ohne: kein Kopieren-Knopf) */
    copyText?: string;
    onRegenerate?: () => void;
    rating?: ResponseRating | null;
    onRate?: (r: ResponseRating | null) => void;
    className?: string;
};

export function ChatResponseActions({ streaming, onStop, copyText, onRegenerate, rating, onRate, className }: ChatResponseActionsProps) {
    useUiLanguage();
    const [kopiert, setKopiert] = useState(false);
    const [formular, setFormular] = useState(false);
    const [grund, setGrund] = useState('');
    const [text, setText] = useState('');
    const id = useId();
    if (streaming)
        return (
            <div data-edx="ki-unterhaltung" className={cn('flex items-center gap-2 text-xs text-muted-foreground', className)} data-slot="chat-response-actions">
                <span role="status">{tr('Antwort wird erstellt …')}</span>
                {onStop && (
                    <Button size="sm" variant="outline" onClick={onStop}>
                        <StopSymbol className="size-3.5 fill-current" /> {tr('Abbrechen')}
                    </Button>
                )}
            </div>
        );
    return (
        <div data-edx="ki-unterhaltung" data-slot="chat-response-actions" className={cn('space-y-2', className)}>
            <div className="flex flex-wrap items-center gap-0.5" role="group" aria-label={tr('Aktionen zur Antwort')}>
                {copyText !== undefined && (
                    <IconButton
                        size="icon-sm"
                        label={kopiert ? tr('Kopiert') : tr('Antwort kopieren')}
                        icon={<CopySymbol />}
                        onClick={async () => {
                            try {
                                await navigator.clipboard?.writeText(copyText);
                            } catch {
                                /* ohne Berechtigung: nichts */
                            }
                            setKopiert(true);
                            setTimeout(() => setKopiert(false), 2000);
                        }}
                    />
                )}
                {onRegenerate && <IconButton size="icon-sm" label={tr('Neu erzeugen')} icon={<RefreshSymbol />} onClick={onRegenerate} />}
                {onRate && (
                    <>
                        <IconButton size="icon-sm" label={tr('Gute Antwort')} pressed={rating?.value === 'gut'} icon={<ThumbsUpSymbol />} onClick={() => onRate(rating?.value === 'gut' ? null : { value: 'gut' })} />
                        <IconButton
                            size="icon-sm"
                            label={tr('Schlechte Antwort')}
                            pressed={rating?.value === 'schlecht'}
                            icon={<ThumbsDownSymbol />}
                            onClick={() => {
                                if (rating?.value === 'schlecht') {
                                    onRate(null);
                                    setFormular(false);
                                } else {
                                    onRate({ value: 'schlecht' });
                                    setFormular(true);
                                }
                            }}
                        />
                    </>
                )}
                <span aria-live="polite" className="sr-only">
                    {kopiert ? tr('Antwort kopiert') : ''}
                </span>
                {rating && !formular && <span className="ml-1 text-xs text-muted-foreground">{tr('Danke für die Rückmeldung.')}</span>}
            </div>
            {formular && onRate && (
                <form
                    className="grid max-w-md gap-2 rounded-lg border border-border bg-card p-3"
                    aria-labelledby={`${id}-t`}
                    onSubmit={(e) => {
                        e.preventDefault();
                        onRate({ value: 'schlecht', reason: grund || undefined, comment: text.trim() || undefined });
                        setFormular(false);
                    }}
                >
                    <p id={`${id}-t`} className="text-sm font-medium">
                        {tr('Was war nicht gut?')}
                    </p>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr('Grund')}>
                        {RATING_REASONS.map((r) => (
                            <button key={r} type="button" aria-pressed={grund === r} onClick={() => setGrund(grund === r ? '' : r)} className={cn('cursor-pointer rounded-full border px-2.5 py-1 text-xs focus-visible:outline-2 focus-visible:outline-ring', grund === r ? 'border-primary-mark bg-primary text-primary-foreground' : 'border-border hover:bg-accent')}>
                                {r}
                            </button>
                        ))}
                    </div>
                    <label htmlFor={`${id}-k`} className="text-sm">
                        {tr('Bemerkung (freiwillig, ohne Personendaten)')}
                    </label>
                    <Textarea id={`${id}-k`} rows={2} value={text} onChange={(e) => setText(e.target.value)} />
                    <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setFormular(false)}>
                            {tr('Überspringen')}
                        </Button>
                        <Button size="sm" type="submit">
                            {tr('Senden')}
                        </Button>
                    </div>
                </form>
            )}
        </div>
    );
}

export type ChatComposerProps = {
    value: string;
    onChange: (v: string) => void;
    onSend: (text: string) => void;
    /** Antwort entsteht: Senden wird zu «Abbrechen» */
    busy?: boolean;
    onStop?: () => void;
    /** Vorschläge als Knöpfe über der Eingabe (füllen das Feld, senden nicht) */
    suggestions?: string[];
    label?: string;
    placeholder?: string;
    maxLength?: number;
    /** Hinweis unter dem Feld, z. B. Datenschutz-Anzeige */
    hint?: ReactNode;
    className?: string;
};

export function ChatComposer({ value, onChange, onSend, busy = false, onStop, suggestions = [], label = tr('Nachricht an die KI'), placeholder = tr('Frage oder Auftrag eingeben …'), maxLength = 4000, hint, className }: ChatComposerProps) {
    useUiLanguage();
    const id = useId();
    const feld = useRef<HTMLTextAreaElement>(null);
    const senden = () => {
        const t = value.trim();
        if (!t || busy) return;
        onSend(t);
    };
    return (
        <form
            data-edx="ki-unterhaltung"
            data-slot="chat-composer"
            className={cn('grid gap-2', className)}
            onSubmit={(e) => {
                e.preventDefault();
                senden();
            }}
        >
            {suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr('Vorschläge')}>
                    {suggestions.map((s) => (
                        <button
                            key={s}
                            type="button"
                            onClick={() => {
                                onChange(s);
                                feld.current?.focus();
                            }}
                            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <SparklesSymbol className="size-3 text-primary-mark" />
                            {s}
                        </button>
                    ))}
                </div>
            )}
            <div className="flex items-end gap-2 rounded-xl border border-input bg-background p-2 focus-within:outline-2 focus-within:outline-ring">
                <label htmlFor={`${id}-f`} className="sr-only">
                    {label}
                </label>
                <textarea
                    ref={feld}
                    id={`${id}-f`}
                    rows={1}
                    value={value}
                    maxLength={maxLength}
                    placeholder={placeholder}
                    aria-describedby={hint ? `${id}-h` : undefined}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            senden();
                        }
                        if (e.key === 'Escape' && busy && onStop) {
                            e.preventDefault();
                            onStop();
                        }
                    }}
                    className="field-sizing-content max-h-48 min-h-9 flex-1 resize-none bg-transparent px-1.5 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
                />
                {busy ? (
                    <IconButton label={tr('Antwort abbrechen')} icon={<StopSymbol className="size-4 fill-current" />} variant="outline" onClick={onStop} />
                ) : (
                    <IconButton type="submit" label={tr('Senden')} icon={<SendSymbol />} variant="default" aria-disabled={!value.trim() || undefined} />
                )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                {hint ? <div id={`${id}-h`}>{hint}</div> : <span />}
                <span>{tr('Enter sendet, Shift+Enter neue Zeile')}</span>
            </div>
        </form>
    );
}

/** Schrittweise Anzeige eines fertigen Texts (für Beispiele und Tests): liefert den sichtbaren Teil und `fertig`. */
export function useStreamedText(text: string, { running, wordsPerTick = 2, tickMs = 60 }: { running: boolean; wordsPerTick?: number; tickMs?: number }) {
    const woerter = text.split(/(\s+)/);
    const [n, setN] = useState(0);
    useEffect(() => setN(0), [text]);
    useEffect(() => {
        if (!running || n >= woerter.length) return;
        const t = setTimeout(() => setN((x) => Math.min(woerter.length, x + wordsPerTick * 2)), tickMs);
        return () => clearTimeout(t);
    }, [running, n, woerter.length, wordsPerTick, tickMs]);
    return { visible: woerter.slice(0, n).join(''), done: n >= woerter.length };
}

/**
 * KI-Aktionen im Kontextmenü: eigene Gruppe am Ende (vor gefährlichen Aktionen), mit Funken-Symbol und Trennlinie
 * davor. Der Name beginnt nicht mit «KI», das Symbol zeigt es; für Bildschirmleser hängt «(KI)» an.
 */
export function aiMenuItems(items: MenuItem[], ai: { id: string; label: string; onSelect: () => void; disabled?: boolean }[]): MenuItem[] {
    const sicher = items.filter((i) => !i.destructive);
    const gefaehrlich = items.filter((i) => i.destructive);
    return [
        ...sicher,
        ...ai.map((a, k) => ({ ...a, label: tr('{0} (KI)', a.label), icon: <SparklesSymbol />, separatorBefore: k === 0 })),
        ...gefaehrlich,
    ];
}
