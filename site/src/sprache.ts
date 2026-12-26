import { setUiLanguage, type UiCatalog } from '../../src/lib/i18n';

/** Sprache der Bausteine auf der Testseite (#400): je Browser gespeichert, Kataloge erst bei Bedarf geladen. */
const KEY = 'eduksx:sprache';

const KATALOGE: Record<string, () => Promise<UiCatalog>> = {
    en: () => import('../../src/languages/en').then((m) => m.en),
    'gsw-u-sd-chzh': () => import('../../src/languages/gsw').then((m) => m.gsw),
};

export async function spracheWaehlen(code: string): Promise<void> {
    const laden = Object.hasOwn(KATALOGE, code) ? KATALOGE[code] : undefined;
    setUiLanguage(laden ? await laden() : null);
    try {
        if (laden) localStorage.setItem(KEY, code);
        else localStorage.removeItem(KEY);
    } catch {
        /* gesperrter Speicher: gilt nur für diesen Besuch */
    }
}

export async function spracheLaden(): Promise<void> {
    let code: string | null = null;
    try {
        code = localStorage.getItem(KEY);
    } catch {
        /* gesperrter Speicher: Deutsch */
    }
    if (code) await spracheWaehlen(code).catch(() => undefined);
}
