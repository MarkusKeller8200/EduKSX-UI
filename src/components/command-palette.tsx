import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { IconButton } from './button';
import { useModal } from './dialog';
import { SearchSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/**
 * Suche und Befehle (DS23, KONZEPT-OBERFLAECHE §3.1), Pflicht in jedem Modul: öffnet mit `Ctrl/⌘ K`, mit `/` (nicht in
 * Eingabefeldern) und über die Lupe in der Kopfzeile. Eine Eingabe als Combobox, Treffer in Gruppen; ↑↓ wählt, Enter
 * führt aus, Esc schliesst, der Fokus kehrt zurück. Die Treffer liefert das Modul (nur, was die Person sehen darf).
 */
export type CommandItem = {
    id: string;
    /** Gruppe, z. B. «Aktionen», «Personen», «Seiten» */
    group: string;
    label: string;
    /** Zusatz rechts, z. B. Klasse, Datum, Modul */
    hint?: string;
    /** weitere Suchwörter, nicht sichtbar */
    keywords?: string;
    icon?: ReactNode;
    /** ohne Eingabe vorschlagen */
    suggested?: boolean;
    onSelect: () => void;
};

/** Ereignis am `window`, das die Suche öffnet (z. B. aus einem anderen Baustein). */
export const COMMAND_PALETTE_EVENT = 'eduksx:suche-oeffnen';
/** Ereignis am `window`, das das Fenster «Erscheinungsbild» öffnet (gemeinsamer Befehl). */
export const APPEARANCE_OPEN_EVENT = 'eduksx:erscheinungsbild-oeffnen';

/** Gemeinsamer Befehl aus `@eduksx/ui`: öffnet das Fenster «Erscheinungsbild» (`AppearanceButton` hört darauf). */
export const APPEARANCE_COMMAND: CommandItem = texts({
    id: 'eduksx:erscheinungsbild',
    group: 'Einstellungen',
    label: 'Erscheinungsbild …',
    keywords: 'theme farbe dichte kompakt komfortabel animation bewegung transparenz einstellungen',
    suggested: true,
    onSelect: () => window.dispatchEvent(new Event(APPEARANCE_OPEN_EVENT)),
});

/** Filtert nach allen eingegebenen Wörtern (Bezeichnung, Zusatz, Suchwörter); ohne Eingabe die Vorschläge. */
export function filterCommands(items: CommandItem[], query: string, limit = 50): CommandItem[] {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const hits = words.length
        ? items.filter((i) => {
              const text = `${i.label} ${i.hint ?? ''} ${i.keywords ?? ''} ${i.group}`.toLowerCase();
              return words.every((w) => text.includes(w));
          })
        : items.filter((i) => i.suggested);
    // nach Gruppen ordnen, Reihenfolge der Gruppen wie in items
    const order = [...new Set(items.map((i) => i.group))];
    return hits.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group)).slice(0, limit);
}

function isTyping(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    return !!el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], dialog');
}

/** Tastenkürzel `Ctrl/⌘ K` und `/` (nicht beim Schreiben) sowie das Ereignis `eduksx:suche-oeffnen`. */
export function useCommandPaletteShortcut(open: () => void) {
    useEffect(() => {
        const onKey = (e: globalThis.KeyboardEvent) => {
            // Beim Einfüllen durch den Passwortmanager schickt Chromium ein `keydown` ohne `key` (#464)
            if ((e.key?.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target))) {
                e.preventDefault();
                open();
            }
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener(COMMAND_PALETTE_EVENT, open);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener(COMMAND_PALETTE_EVENT, open);
        };
    }, [open]);
}

export type CommandPaletteProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    items: CommandItem[];
    placeholder?: string;
    emptyText?: string;
};

/** Fenster «Suchen oder Befehl» (native `<dialog>`, auf dem Handy als Vollbild). */
export function CommandPalette({ open, onOpenChange, items, placeholder = tr('Suchen oder Befehl …'), emptyText = tr('Nichts gefunden.') }: CommandPaletteProps) {
    useUiLanguage();
    const ref = useModal(open);
    const listId = useId();
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const input = useRef<HTMLInputElement>(null);
    const hits = useMemo(() => filterCommands(items, query), [items, query]);
    const current = Math.min(active, Math.max(0, hits.length - 1));

    useEffect(() => {
        if (open) {
            setQuery('');
            setActive(0);
            input.current?.focus();
        }
    }, [open]);

    useEffect(() => {
        ref.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView?.({ block: 'nearest' });
    }, [current, ref]);

    const run = (item?: CommandItem) => {
        if (!item) return;
        onOpenChange(false);
        // nach dem Schliessen ausführen, damit der Fokus zuerst zurückkehrt (z. B. für ein weiteres Fenster)
        setTimeout(item.onSelect, 0);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown') setActive(Math.min(current + 1, hits.length - 1));
        else if (e.key === 'ArrowUp') setActive(Math.max(current - 1, 0));
        else if (e.key === 'Home') setActive(0);
        else if (e.key === 'End') setActive(hits.length - 1);
        else if (e.key === 'Enter') run(hits[current]);
        else return;
        e.preventDefault();
    };

    let lastGroup = '';
    const groups: { name: string; items: { item: CommandItem; index: number }[] }[] = [];
    hits.forEach((item, index) => {
        if (item.group !== lastGroup) groups.push({ name: (lastGroup = item.group), items: [] });
        groups[groups.length - 1].items.push({ item, index });
    });

    return (
        <dialog
            data-edx="suche"
            ref={ref}
            data-slot="command-palette"
            aria-label={tr('Suchen und Befehle')}
            onCancel={(e) => {
                e.preventDefault();
                onOpenChange(false);
            }}
            onClick={(e) => e.target === e.currentTarget && onOpenChange(false)}
            className={cn(
                'm-0 h-full max-h-none w-full max-w-none overflow-hidden bg-popover p-0 text-popover-foreground',
                'desk:mx-auto desk:mt-[12vh] desk:h-auto desk:max-h-[70vh] desk:w-[calc(100%-2rem)] desk:max-w-xl desk:rounded-lg desk:border desk:border-border desk:shadow-lg',
                'backdrop:bg-[color-mix(in_srgb,black_50%,transparent)]',
            )}
        >
            {open && (
                <div className="flex h-full max-h-[inherit] flex-col">
                    <div className="flex items-center gap-2 border-b border-border px-3">
                        <SearchSymbol className="size-4 shrink-0 text-muted-foreground" />
                        <input
                            ref={input}
                            type="text"
                            role="combobox"
                            aria-expanded="true"
                            aria-controls={listId}
                            aria-autocomplete="list"
                            aria-activedescendant={hits.length ? `${listId}-${current}` : undefined}
                            aria-label={tr('Suchen oder Befehl eingeben')}
                            placeholder={placeholder}
                            autoComplete="off"
                            spellCheck={false}
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setActive(0);
                            }}
                            onKeyDown={onKeyDown}
                            className="h-12 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
                        />
                        <kbd className="hidden rounded border border-border px-1.5 py-0.5 font-mono text-xs text-muted-foreground desk:inline">Esc</kbd>
                        <button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            className="rounded-md px-2 py-1 text-sm text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring desk:hidden"
                        >
                            {tr('Schliessen')}
                        </button>
                    </div>
                    <div id={listId} role="listbox" aria-label={tr('Treffer')} className="min-h-0 flex-1 overflow-y-auto p-2">
                        {groups.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">{emptyText}</p>}
                        {groups.map((g) => (
                            <div key={g.name} role="group" aria-label={g.name} className="pb-2">
                                <div role="presentation" className="px-3 pt-2 pb-1 text-xs font-semibold text-muted-foreground">
                                    {g.name}
                                </div>
                                {g.items.map(({ item, index }) => (
                                    <div
                                        key={item.id}
                                        id={`${listId}-${index}`}
                                        data-index={index}
                                        role="option"
                                        aria-selected={index === current}
                                        onMouseMove={() => setActive(index)}
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            run(item);
                                        }}
                                        className={cn(
                                            'flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm',
                                            index === current ? 'bg-accent text-accent-foreground' : 'text-foreground',
                                        )}
                                    >
                                        {item.icon && <span className="shrink-0 [&_svg]:size-4" aria-hidden="true">{item.icon}</span>}
                                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                                        {item.hint && <span className="shrink-0 text-xs text-muted-foreground">{item.hint}</span>}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                    <p className="hidden border-t border-border px-3 py-2 text-xs text-muted-foreground desk:block">
                        {tr('↑↓ wählen · Enter ausführen · Esc schliessen · Öffnen mit Ctrl/⌘ K oder /')}
                    </p>
                </div>
            )}
        </dialog>
    );
}

export type CommandPaletteButtonProps = Omit<CommandPaletteProps, 'open' | 'onOpenChange'> & {
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

/** Lupe für die Kopfzeile: öffnet die Suche, registriert `Ctrl/⌘ K` und `/`. Einmal je Seite einsetzen. */
export function CommandPaletteButton({ tooltipSide = 'bottom', className, ...palette }: CommandPaletteButtonProps) {
    useUiLanguage();
    const [open, setOpen] = useState(false);
    const show = useMemo(() => () => setOpen(true), []);
    useCommandPaletteShortcut(show);
    return (
        <>
            <IconButton
                data-edx="suche"
                label={tr('Suchen (Ctrl/⌘ K)')}
                icon={<SearchSymbol />}
                size="icon"
                variant="outline"
                aria-haspopup="dialog"
                aria-keyshortcuts="Control+K Meta+K /"
                tooltipSide={tooltipSide}
                className={className}
                onClick={show}
            />
            <CommandPalette open={open} onOpenChange={setOpen} {...palette} />
        </>
    );
}
