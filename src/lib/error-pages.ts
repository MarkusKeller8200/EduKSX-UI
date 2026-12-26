import texte from './error-pages.json';

export type ErrorPageKind = 'forbidden' | 'not-found' | 'expired' | 'server';

/** Texte der Fehlerseiten, gemeinsam für `ErrorPage` und die fertigen HTML-Dateien (scripts/build-wartungsseite.mjs). */
export const ERROR_PAGES: Record<ErrorPageKind, { code: number; title: string; text: string; titleEn: string; textEn: string }> = texte;

/** Art zu einem HTTP-Status; 401 und 419 gelten als abgelaufene Sitzung, alles Unbekannte als Serverfehler. */
export function errorPageKind(status: number): ErrorPageKind {
    if (status === 401 || status === 419) return 'expired';
    if (status === 403) return 'forbidden';
    if (status === 404 || status === 410) return 'not-found';
    return 'server';
}
