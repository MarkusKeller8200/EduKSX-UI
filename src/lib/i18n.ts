import { createElement, Fragment, useSyncExternalStore, type ReactNode } from 'react';

/*
 * Sprache der Bausteintexte (#400, KONZEPT-BAUSTEINE 2.89). Der deutsche Text ist der Schlüssel; fehlt eine Übersetzung,
 * steht der deutsche Text da. Kataloge liegen getrennt vor (`@eduksx/ui/languages/en`, `@eduksx/ui/languages/gsw`), damit
 * nur lädt, was ein Modul braucht. Eine Seite hat genau eine Sprache, darum ein gemeinsamer Zustand statt eines Kontexts;
 * so übersetzen auch Hilfsfunktionen ausserhalb von React.
 */

/** Übersetzungen eines Katalogs: deutscher Text → Text der Sprache. Platzhalter `{0}`, `{1}` … bleiben stehen. */
export type UiCatalog = { code: string; texts: Readonly<Record<string, string>> };

/** Sprachen, die `@eduksx/ui` mitbringt. Namen in der eigenen Sprache, ohne Flaggen. */
export const UI_LANGUAGES: { code: string; label: string }[] = [
    { code: 'de-CH', label: 'Deutsch' },
    { code: 'en', label: 'English' },
    { code: 'gsw-u-sd-chzh', label: 'Züritüütsch' },
];

let current: UiCatalog | null = null;
const listeners = new Set<() => void>();

/** Sprache der Bausteine setzen; `null` = Deutsch. Alle sichtbaren Bausteine zeigen den neuen Text sofort. */
export function setUiLanguage(catalog: UiCatalog | null): void {
    if (catalog === current) return;
    current = catalog;
    listeners.forEach((l) => l());
}

/** Code der gesetzten Sprache, ohne Katalog `de-CH`. */
export function uiLanguage(): string {
    return current?.code ?? 'de-CH';
}

const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
};

/** Zeichnet den Baustein neu, wenn die Sprache wechselt, und gibt den Code zurück. */
export function useUiLanguage(): string {
    return useSyncExternalStore(subscribe, uiLanguage, uiLanguage);
}

const lookup = (text: string) => (current && Object.hasOwn(current.texts, text) ? current.texts[text] : text);

/** Text in der gesetzten Sprache; `{0}`, `{1}` … werden durch die Werte ersetzt. */
export function tr(text: string, ...values: unknown[]): string {
    const found = lookup(text);
    return values.length ? found.replace(/\{(\d+)\}/g, (all, i: string) => (Number(i) < values.length ? String(values[Number(i)]) : all)) : found;
}

/** Wie `tr`, die Werte dürfen React-Elemente sein. */
export function tx(text: string, ...values: ReactNode[]): ReactNode {
    const parts = lookup(text).split(/\{(\d+)\}/);
    return createElement(Fragment, null, ...parts.map((p, i) => (i % 2 ? values[Number(p)] : p)));
}

const ID_FIELDS = new Set(['id', 'key', 'code', 'kind', 'variant', 'tone', 'cls', 'className']);

/**
 * Konstante mit Texten (`XXX_LABELS`): jeder Text wird beim Lesen übersetzt, nicht beim Laden der Datei. Kennungen und
 * andere Werte bleiben: Felder aus `ID_FIELDS` immer, der Rest, weil er in keinem Katalog steht.
 */
export function texts<T extends object>(source: T): T {
    const out: Record<string, unknown> | unknown[] = Array.isArray(source) ? [] : {};
    for (const [key, value] of Object.entries(source)) {
        if (typeof value === 'string' && !ID_FIELDS.has(key)) Object.defineProperty(out, key, { get: () => lookup(value), enumerable: true, configurable: true });
        else Object.defineProperty(out, key, { value: isPlain(value) ? texts(value) : value, enumerable: true, configurable: true, writable: true });
    }
    return out as T;
}

const isPlain = (v: unknown): v is object => Array.isArray(v) || (typeof v === 'object' && v !== null && Object.getPrototypeOf(v) === Object.prototype && !('$$typeof' in v));
