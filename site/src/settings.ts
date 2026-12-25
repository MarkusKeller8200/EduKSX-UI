import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { APPEARANCE_EVENT, THEME_STORAGE_KEY } from '../../src/components/appearance';

/**
 * Einstellungen der Vorschau-Leiste (#17, #19, #21). Gespeichert je Browser in localStorage; die eingebettete Seite
 * (Geräte-Ansichten im iframe) hört über das storage-Ereignis mit. Nur Anzeige, ändert nichts für andere.
 */
export type Schema = 'hell' | 'dunkel' | 'system';
export type Ansicht = 'handy' | 'tablet' | 'optimiert' | 'breit' | 'voll';
export type Ausrichtung = 'hoch' | 'quer';
/** Theme der Vorschau (DS11, #105): Standard «EduKSX - Orange» oder ein mitgeliefertes Theme. */
export type Theme = 'eduksx' | 'blau' | 'violett' | 'neutral';
/** Menü der Testseite (#179): Seitenleiste `SideNav` in der Variante Schlicht (Vorgabe, #362), Fläche oder Balken. */
export type Menue = 'schlicht' | 'flaeche' | 'balken';

type Settings = { schema: Schema; theme: Theme; vergleich: boolean; ansicht: Ansicht; ausrichtung: Ausrichtung; menue: Menue };

const PREFIX = 'eduksx-testseite:';
const DEFAULTS: Settings = { schema: 'system', theme: 'eduksx', vergleich: false, ansicht: 'optimiert', ausrichtung: 'hoch', menue: 'schlicht' };
const ALLOWED = {
    schema: ['hell', 'dunkel', 'system'],
    theme: ['eduksx', 'blau', 'violett', 'neutral'],
    ansicht: ['handy', 'tablet', 'optimiert', 'breit', 'voll'],
    ausrichtung: ['hoch', 'quer'],
    menue: ['schlicht', 'flaeche', 'balken'],
} as const;

/** In der eingebetteten Seite (iframe der Geräte-Ansicht) läuft nur der Inhalt, ohne Vorschau-Leiste. */
export const EMBEDDED = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1';

/**
 * Gleicher Speicher wie in jedem Modul (#72, #86): Farbschema unter `eduksx:farbschema`, die Desktop-Ansichten unter
 * `eduksx:ansicht`. Nur die Geräte-Vorschau (Handy, Tablet) und die übrigen Werkzeug-Einstellungen bleiben unter
 * `eduksx-testseite:…`. So prüft der GUI-Tester die Testseite wie ein Modul.
 */
const SCHEMA_ZU_MODUL: Record<string, string> = { hell: 'light', dunkel: 'dark', system: 'system' };
const SCHEMA_VON_MODUL: Record<string, string> = { light: 'hell', dark: 'dunkel', system: 'system' };
const ANSICHT_ZU_MODUL: Record<string, string> = { optimiert: 'optimized', breit: 'wide', voll: 'full' };
const ANSICHT_VON_MODUL: Record<string, string> = { optimized: 'optimiert', wide: 'breit', full: 'voll', mobile: 'handy' };

function stored(key: keyof Settings): string | null {
    const ls = window.localStorage;
    if (key === 'schema') {
        const m = ls.getItem('eduksx:farbschema');
        if (m && SCHEMA_VON_MODUL[m]) return SCHEMA_VON_MODUL[m];
        return ls.getItem(PREFIX + key); // ältere Wahl der Testseite
    }
    if (key === 'ansicht') {
        const geraet = ls.getItem(PREFIX + key);
        if (geraet === 'handy' || geraet === 'tablet') return geraet;
        const m = ls.getItem('eduksx:ansicht');
        return m && ANSICHT_VON_MODUL[m] ? ANSICHT_VON_MODUL[m] : geraet;
    }
    // Theme: gleicher Speicher wie das Fenster «Erscheinungsbild» in jedem Modul (DS20, #107).
    if (key === 'theme') return ls.getItem(THEME_STORAGE_KEY);
    return ls.getItem(PREFIX + key);
}

function read<K extends keyof Settings>(key: K): Settings[K] {
    let raw: string | null = null;
    try {
        raw = new URLSearchParams(window.location.search).get(key) ?? stored(key);
    } catch {
        raw = null;
    }
    if (key === 'vergleich') return (raw === '1') as Settings[K];
    const allowed = ALLOWED[key as keyof typeof ALLOWED] as readonly string[];
    return (raw && allowed.includes(raw) ? raw : DEFAULTS[key]) as Settings[K];
}

const listeners = new Set<() => void>();
let cache: Settings | null = null;
function snapshot(): Settings {
    if (!cache) cache = { schema: read('schema'), theme: read('theme'), vergleich: read('vergleich'), ansicht: read('ansicht'), ausrichtung: read('ausrichtung'), menue: read('menue') };
    return cache;
}
function emit() {
    cache = null;
    listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) =>
        (e.key?.startsWith(PREFIX) || e.key === 'eduksx:farbschema' || e.key === 'eduksx:ansicht' || e.key === THEME_STORAGE_KEY) && emit();
    window.addEventListener('storage', onStorage);
    window.addEventListener(APPEARANCE_EVENT, emit);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
        window.removeEventListener(APPEARANCE_EVENT, emit);
    };
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    try {
        const ls = window.localStorage;
        if (key === 'schema') {
            ls.setItem('eduksx:farbschema', SCHEMA_ZU_MODUL[String(value)] ?? 'system');
            ls.removeItem(PREFIX + key);
        } else if (key === 'theme') {
            ls.setItem(THEME_STORAGE_KEY, String(value));
            ls.removeItem(PREFIX + key);
        } else if (key === 'ansicht' && ANSICHT_ZU_MODUL[String(value)]) {
            ls.setItem('eduksx:ansicht', ANSICHT_ZU_MODUL[String(value)]);
            ls.removeItem(PREFIX + key);
        } else {
            ls.setItem(PREFIX + key, key === 'vergleich' ? (value ? '1' : '0') : String(value));
        }
    } catch {
        /* privater Modus: gilt nur bis zum Neuladen */
    }
    // URL-Vorgaben (z. B. ?schema=dunkel) gelten nur beim Öffnen; danach zählt die Wahl in der Leiste.
    const url = new URL(window.location.href);
    if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        window.history.replaceState(null, '', url);
    }
    if (key === 'theme') window.dispatchEvent(new Event(APPEARANCE_EVENT));
    else emit();
}

export function useSettings(): Settings {
    return useSyncExternalStore(subscribe, snapshot, () => DEFAULTS);
}

function prefersDark(): boolean {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Setzt `.dark` am Wurzelelement (das Theme setzt `useAppearance`, DS20). Im Vergleich «Hell und Dunkel» bleibt die Seite hell, die Beispiele zeigen beides. */
export function useApplyScheme() {
    const { schema, vergleich } = useSettings();
    useEffect(() => {
        const apply = () => {
            const dark = !vergleich && (schema === 'dunkel' || (schema === 'system' && prefersDark()));
            document.documentElement.classList.toggle('dark', dark);
        };
        apply();
        if (schema !== 'system' || typeof window.matchMedia !== 'function') return;
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        mq.addEventListener('change', apply);
        return () => mq.removeEventListener('change', apply);
    }, [schema, vergleich]);
}

/** Aktuelle Seite aus dem Hash (#/farben). Hash-Routing, weil GitHub Pages keine Umleitungen kennt. */
export function useRoute(fallback: string): [string, (id: string) => void] {
    const get = useCallback(() => window.location.hash.replace(/^#\/?/, '').split('?')[0] || fallback, [fallback]);
    const route = useSyncExternalStore(
        (l) => {
            window.addEventListener('hashchange', l);
            return () => window.removeEventListener('hashchange', l);
        },
        get,
        () => fallback,
    );
    const go = useCallback((id: string) => {
        window.location.hash = `/${id}`;
    }, []);
    return [route, go];
}
