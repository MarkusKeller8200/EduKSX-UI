import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useEditGuard } from '../lib/edit-guard';
import { tr, useUiLanguage } from '../lib/i18n';
import { IconButton } from './button';
import { EditFooter, EditSheet, type EditSheetProps } from './edit-sheet';
import { clampSize, SplitHandle } from './split-view';
import { XSymbol } from './symbols';

/*
 * Baustein «Liste mit einfahrender Eingabe» (KONZEPT-BAUSTEINE 2.24a, #469): Ohne Auswahl nutzt die Liste die ganze Breite.
 * Öffnet ein Eintrag, rückt sie zusammen, und die Eingabe fährt von rechts herein; die Liste bleibt bedienbar. Die Trennlinie
 * hat eine eigene Spalte neben dem Scrollbalken. Gespeichert wird nur ihre Lage, nur im Browser (`localStorage`), gleich für
 * alle Seiten des Moduls. Reicht der Platz nicht, öffnet die Eingabe als `EditSheet`.
 */

/** Ab diesem Platz (px, ohne Seitenleiste) stehen Liste und Eingabe nebeneinander. */
export const SPLIT_EDIT_MIN_WIDTH = 1000;
/** Breite der Liste in Prozent, gleich auf allen Seiten eines Moduls. */
export const SPLIT_EDIT_KEY = 'eduksx:geteilt:breite';
/** Breite der Liste in Prozent: Vorgabe zwei Drittel */
const LISTE = { min: 40, max: 80, default: 66.7, step: 2 } as const;
/** Spalte der Trennlinie */
const SPALTE = '1rem';

function breiteLesen(): number {
    try {
        const roh = window.localStorage.getItem(SPLIT_EDIT_KEY);
        const n = Number(roh);
        if (roh && Number.isFinite(n)) return clampSize(n, LISTE.min, LISTE.max);
    } catch {
        // Ohne Speicher gilt die Vorgabe.
    }
    return LISTE.default;
}
function breiteSchreiben(n: number | null) {
    try {
        if (n === null) window.localStorage.removeItem(SPLIT_EDIT_KEY);
        else window.localStorage.setItem(SPLIT_EDIT_KEY, String(n));
    } catch {
        // Ohne Speicher gilt die Breite nur bis zum Neuladen.
    }
}

export type SplitEditViewProps = EditSheetProps & {
    /**
     * Die Liste. Als Funktion bekommt sie `leave`: den Wechsel zum nächsten Eintrag darin ausführen, dann fragt der Baustein bei
     * ungespeicherten Änderungen zuerst nach, z. B. `onClick={() => leave(() => setEintrag(e))}`.
     */
    list: ReactNode | ((leave: (then: () => void) => void) => ReactNode);
    /** Kennung des geöffneten Eintrags; wechselt sie, geht der Fokus ins erste Feld */
    entryKey?: string | number;
    /** Höchste Höhe der geteilten Ansicht (CSS), Vorgabe 70dvh; Liste und Felder rollen darin je für sich */
    height?: string;
    /** Name der Trennlinie, Vorgabe «Breite der Liste» */
    handleLabel?: string;
};

const FELD = 'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
const ROLLEN = '[scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:var(--color-muted-foreground)_transparent]';

export function SplitEditView({ list, entryKey, height = '70dvh', handleLabel = tr('Breite der Liste'), className, ...eingabe }: SplitEditViewProps) {
    useUiLanguage();
    const { open, onOpenChange, title, description, children, dirty, saving = false, onSave, onDiscard, saveLabel = tr('Speichern'), cancelLabel = tr('Abbrechen') } = eingabe;
    const rahmen = useRef<HTMLDivElement>(null);
    const panel = useRef<HTMLElement>(null);
    const ausloeser = useRef<HTMLElement | null>(null);
    const [platz, setPlatz] = useState<number | null>(null);
    const [size, setSize] = useState<number>(LISTE.default);
    const [zieht, setZieht] = useState(false);
    const titelId = useId();
    const descId = useId();
    const formId = useId();
    const geteilt = platz !== null && platz >= SPLIT_EDIT_MIN_WIDTH;
    const nebeneinander = geteilt && open;
    // Als Seitenpanel fragt `EditSheet` selbst nach
    const { leave, question } = useEditGuard({ open: nebeneinander, dirty, saving, onDiscard });

    useLayoutEffect(() => {
        setSize(breiteLesen());
        const el = rahmen.current;
        if (!el) return;
        const messen = () => setPlatz(el.getBoundingClientRect().width);
        messen();
        if (typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(messen);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // Fokus: beim Öffnen und beim Wechsel ins erste Feld, beim Schliessen zurück zum Eintrag. Wer inzwischen anderswo ist, bleibt dort.
    useLayoutEffect(() => {
        if (!nebeneinander) return;
        const fokus = document.activeElement;
        if (fokus instanceof HTMLElement && fokus !== document.body && !panel.current?.contains(fokus)) ausloeser.current = fokus;
        const felder = panel.current?.querySelector('form');
        (felder?.querySelector<HTMLElement>(FELD) ?? panel.current)?.focus({ preventScroll: true });
    }, [nebeneinander, entryKey]);
    useEffect(() => {
        if (open) return;
        const ziel = ausloeser.current;
        ausloeser.current = null;
        if (ziel?.isConnected && (!document.activeElement || document.activeElement === document.body)) ziel.focus({ preventScroll: true });
    }, [open]);

    const hinaus = () => leave(() => onOpenChange(false));
    const senden = (e: FormEvent) => {
        e.preventDefault();
        if (dirty && !saving) onSave();
    };
    const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
        if (e.key !== 'Escape' || e.nativeEvent.isComposing || e.defaultPrevented) return;
        // Esc gehört zuerst einem Dialog, Menü oder einer Auswahl im Formular
        const ziel = e.target as Element;
        if (ziel.closest('dialog') !== e.currentTarget.closest('dialog') || ziel.closest('[aria-expanded="true"], [role="menu"], [data-slot="popover"]')) return;
        e.preventDefault();
        hinaus();
    };

    // Die Trennlinie liegt mittig auf der eingestellten Breite
    const rest = `calc(${100 - size}% - ${SPALTE} / 2)`;
    return (
        <>
            <div
                ref={rahmen}
                data-edx="geteilte-ansicht"
                data-slot="split-edit-view"
                data-state={nebeneinander ? 'open' : 'closed'}
                className={cn('grid', geteilt && !zieht && 'transition-[grid-template-columns] duration-(--duration-slow) motion-reduce:transition-none', zieht && 'cursor-col-resize select-none', className)}
                style={geteilt ? { gridTemplateColumns: nebeneinander ? `minmax(0,1fr) ${SPALTE} ${rest}` : 'minmax(0,1fr) 0rem calc(0% - 0rem)', gridTemplateRows: 'minmax(0,1fr)', maxHeight: height, height: nebeneinander ? height : undefined } : { gridTemplateColumns: 'minmax(0,1fr)' }}
            >
                <div data-edx="geteilte-ansicht" data-slot="split-edit-list" className={cn('min-w-0', geteilt && 'min-h-0 overflow-y-auto', geteilt && ROLLEN, nebeneinander && '[&:not(:hover,:focus-within)]:[scrollbar-color:transparent_transparent]')}>
                    {typeof list === 'function' ? list(leave) : list}
                </div>
                {nebeneinander && (
                    <>
                        <SplitHandle size={size} defaultSize={LISTE.default} min={LISTE.min} max={LISTE.max} step={LISTE.step} label={handleLabel} frame={rahmen} onChange={setSize} onCommit={breiteSchreiben} onDragging={setZieht} className="flex min-w-0 rounded-sm" />
                        <div className="min-h-0 min-w-0 overflow-hidden">
                            {/* Von Anfang an in der endgültigen Breite, damit die Eingabe hereinfährt und nicht umbricht */}
                            <section
                                ref={panel}
                                data-edx="geteilte-ansicht"
                                data-slot="split-edit-panel"
                                role="region"
                                aria-labelledby={titelId}
                                aria-describedby={description ? descId : undefined}
                                tabIndex={-1}
                                onKeyDown={onKeyDown}
                                className="relative flex max-h-full flex-col rounded-lg border border-border bg-popover text-popover-foreground outline-none"
                                style={{ width: `calc(${((platz ?? 0) * (100 - size)) / 100}px - ${SPALTE} / 2)` }}
                            >
                                <header className="grid shrink-0 gap-1.5 p-6 pr-14 pb-4">
                                    <h2 id={titelId} className="typo-h3 text-foreground">
                                        {title}
                                    </h2>
                                    {description && (
                                        <p id={descId} className="text-sm text-muted-foreground">
                                            {description}
                                        </p>
                                    )}
                                </header>
                                <form id={formId} data-edx="geteilte-ansicht" data-slot="split-edit-form" noValidate onSubmit={senden} className={cn('grid min-h-0 gap-4 overflow-y-auto px-6 pt-1 pb-6', ROLLEN)}>
                                    {children}
                                </form>
                                <footer className="shrink-0 border-t border-border p-4">
                                    <EditFooter formId={formId} dirty={dirty} saving={saving} saveLabel={saveLabel} cancelLabel={cancelLabel} onCancel={hinaus} />
                                </footer>
                                <div className="absolute top-3 right-3">
                                    <IconButton label={tr('Schliessen')} icon={<XSymbol />} size="icon-sm" tooltipSide="bottom" onClick={hinaus} />
                                </div>
                            </section>
                        </div>
                    </>
                )}
            </div>
            {geteilt ? question : platz !== null && <EditSheet {...eingabe} />}
        </>
    );
}
