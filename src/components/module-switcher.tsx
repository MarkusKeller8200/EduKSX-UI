import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { ModuleSymbol, moduleSymbolName } from './module-symbol';
import { ChevronDownSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/** Eintrag aus GET /api/v1/me/modules (Plattform S7). */
export type ModuleLink = { key: string; name: string; url: string; icon?: string };

/** Antwort von `GET /api/v1/me/modules` (EduKSX-Architektur `spec/v1/me-modules.schema.json`). */
export type MeModulesResponse = { organization: string; modules: { module: string; name: string; url: string; icon?: string }[] };

const istHttps = (s: unknown): s is string => typeof s === 'string' && URL.canParse(s) && new URL(s).protocol === 'https:';

/** Antwort von S7 → Einträge für `ModuleSwitcher`; Einträge ohne `https:`-Adresse entfallen (Vertrag S7). */
export function moduleLinks(response: MeModulesResponse): ModuleLink[] {
    return response.modules.filter((m) => istHttps(m.url)).map((m) => ({ key: m.module, name: m.name, url: m.url, ...(istHttps(m.icon) ? { icon: m.icon } : {}) }));
}

export const MODULE_SWITCHER_LABELS = texts({
    loading: 'Module werden geladen …',
    empty: 'Keine Module verfügbar.',
    single: 'Keine weiteren Module verfügbar.',
});

/** Symbol eines Eintrags: Module aus dem Icon-Set im gewählten Set, hell und dunkel (#287, #299), sonst das Bild aus S7. */
export function ModuleLinkIcon({ module }: { module: ModuleLink }) {
    const name = moduleSymbolName(module.key);
    if (!module.icon) return null;
    return name ? <ModuleSymbol name={name} size={20} /> : <img data-edx="module-switcher" src={module.icon} alt="" width={20} height={20} />;
}

export type ModuleSwitcherProps = {
    modules: ModuleLink[];
    /** Modulschlüssel des aktuellen Moduls (Modulregister). */
    current?: string;
    label?: string;
    /** Liste lädt noch: der Knopf steht schon da, die Liste sagt es */
    loading?: boolean;
    /** Leere Liste zeigen statt den Knopf wegzulassen (Vorgabe: ohne Module kein Knopf) */
    showEmpty?: boolean;
    labels?: Partial<typeof MODULE_SWITCHER_LABELS>;
};

/**
 * Modulwechsel als Schaltfläche mit Liste (Muster «Disclosure», kein ARIA-Menü).
 * Tastatur: Enter/Leertaste öffnet, Escape schliesst; verlässt der Fokus Knopf und Liste (Tab, Shift+Tab), schliesst die Liste.
 */
export function ModuleSwitcher({ modules, current, label = tr('Module'), loading = false, showEmpty = false, labels }: ModuleSwitcherProps) {
    useUiLanguage();
    const [open, setOpen] = useState(false);
    const listId = useId();
    const button = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false);
                button.current?.focus();
            }
        };
        const onClick = (e: MouseEvent) => {
            if (!panel.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('mousedown', onClick);
        panel.current?.querySelector<HTMLAnchorElement>('a')?.focus();
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('mousedown', onClick);
        };
    }, [open]);

    if (modules.length === 0 && !loading && !showEmpty) return null;
    const t = { ...MODULE_SWITCHER_LABELS, ...labels };
    const hinweis = loading ? t.loading : modules.length === 0 ? t.empty : modules.length === 1 && modules[0].key === current ? t.single : null;

    return (
        <div
            data-edx="module-switcher"
            ref={root}
            className="relative"
            onBlur={(e) => {
                // Nur schliessen, wenn der Fokus ein Ziel ausserhalb hat; Klicks ohne Fokusziel regelt «mousedown».
                const next = e.relatedTarget as Node | null;
                if (open && next && !root.current?.contains(next)) setOpen(false);
            }}
        >
            <button
                ref={button}
                type="button"
                aria-expanded={open}
                data-state={open ? 'open' : 'closed'}
                aria-controls={listId}
                onClick={() => setOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-button px-3 py-2 text-sm text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
                {label}
                <ChevronDownSymbol className={cn('size-4 transition-transform', open && 'rotate-180')} />
            </button>
            {open && (
                <div
                    ref={panel}
                    id={listId}
                    className="absolute right-0 z-(--layer-dropdown) mt-2 min-w-56 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
                >
                    {!loading && modules.length > 0 && (
                    <ul>
                        {modules.map((m) => (
                            <li key={m.key}>
                                <a
                                    href={m.url}
                                    aria-current={m.key === current ? 'page' : undefined}
                                    className={cn(
                                        'flex items-center gap-2 rounded-sm px-3 py-2 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
                                        m.key === current && 'font-semibold',
                                    )}
                                >
                                    <ModuleLinkIcon module={m} />
                                    {m.name}
                                </a>
                            </li>
                        ))}
                    </ul>
                    )}
                    {hinweis && (
                        <p role="status" aria-busy={loading || undefined} className="px-3 py-2 text-sm text-muted-foreground">
                            {hinweis}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
