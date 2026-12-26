import { createContext, useContext, useEffect } from 'react';
import pkg from '../../package.json';
import type { Entry } from './registry';

/*
 * Baustein-Kennung und KI-Anweisung (#191, KONZEPT-BAUSTEINE §6.9).
 * Jede Seite der Testseite hat die Kennung `EDX-UI:<seite>`, jedes beschriftete Beispiel `EDX-UI:<seite>/<beispiel>`.
 * <seite> ist die Adresse der Seite (#/<seite>), <beispiel> die Beschriftung des Beispiels in Kleinbuchstaben.
 * Die Kennung ändert sich nicht, wenn Abschnitte im Konzept neu nummeriert werden.
 */

export const KENNUNG_PRAEFIX = 'EDX-UI';
export const PAGES_URL = 'https://markuskeller8200.github.io/EduKSX-UI/';
const REPO = 'https://github.com/MarkusKeller8200/EduKSX-UI';

/** Beschriftung → Teil einer Kennung: klein, Umlaute ausgeschrieben, nur a–z, 0–9 und Bindestrich. */
export function kennungsTeil(text: string): string {
    return text
        .toLowerCase()
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss')
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export function kennung(seite: string, beispiel?: string): string {
    const teil = beispiel ? kennungsTeil(beispiel) : '';
    return teil ? `${KENNUNG_PRAEFIX}:${seite}/${teil}` : `${KENNUNG_PRAEFIX}:${seite}`;
}

/** Namen, die der Beispielcode aus `@eduksx/ui` importiert. */
export function bausteineAusCode(code: string): string[] {
    const namen: string[] = [];
    for (const m of code.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*['"]@eduksx\/ui['"]/g)) {
        for (const n of m[1].split(',')) {
            const name = n.replace(/^\s*type\s+/, '').trim().split(/\s+as\s+/)[0];
            if (name && !namen.includes(name)) namen.push(name);
        }
    }
    return namen;
}

const konzeptUrl = (path: string) => (path.startsWith('http') ? path : `${REPO}/blob/main/${path}`);

export type KiQuelle = { entry: Pick<Entry, 'id' | 'title' | 'code' | 'summary' | 'concept' | 'group'>; code?: string; beispiel?: string };

/**
 * Fertige Anweisung für die KI eines Modul-Projekts. Sie muss ohne die Testseite verständlich sein: Kennung, Zweck,
 * Paket, Import, Muster, Konzept mit voller Adresse und die Regeln für den Einbau.
 */
export function kiAnweisung({ entry, code, beispiel }: KiQuelle): string {
    const k = kennung(entry.id, beispiel);
    const muster = code?.trim();
    const namen = muster ? bausteineAusCode(muster) : [];
    const istBaustein = namen.length > 0;
    const zeilen: string[] = [
        `EduKSX-UI-Baustein einbauen: ${k}`,
        `Baustein: ${entry.title}${entry.code ? ` (${entry.code})` : ''}${beispiel ? ` – Beispiel «${beispiel}»` : ''}`,
        `Zweck: ${entry.summary}`,
        '',
        `Paket: @eduksx/ui ab Version ${pkg.version} (Styles einmal: import '@eduksx/ui/eduksx.css').`,
    ];
    if (istBaustein) zeilen.push(`Aus @eduksx/ui verwenden: ${namen.join(', ')}`);
    if (muster) zeilen.push('', 'Muster (Testseite, Daten durch die des Moduls ersetzen):', '```tsx', muster, '```');
    zeilen.push(
        '',
        `Regeln: ${entry.concept.label} – ${konzeptUrl(entry.concept.path)}`,
        `Ansehen: ${PAGES_URL}#/${entry.id}`,
        '',
        'Vorgehen:',
        istBaustein || muster
            ? '1. Baustein nur aus @eduksx/ui importieren – nicht nachbauen, keinen Quellcode kopieren, kein eigenes CSS und keine festen Farben. Fehlt er in der installierten Version, @eduksx/ui aktualisieren.'
            : '1. Regel bzw. Tokens aus @eduksx/ui übernehmen (Klassen und CSS-Variablen aus eduksx.css) – keine eigenen Werte, keine Kopie.',
        '2. Varianten und Props wie im Muster wählen, Texte und Daten des Moduls einsetzen.',
        '3. Passt der Baustein nicht, zuerst prüfen, ob die Regel ins UI-Konzept (EduKSX-UI) gehört; eine verbleibende Abweichung im Modul mit Begründung vermerken (KONZEPT-MARKE §1).',
        '4. Prüfen: hell und dunkel, Handy, Tablet und Desktop, nur mit Tastatur (WCAG 2.1 AA).',
        `5. Im Code beim Einbau die Kennung als Kommentar setzen: // ${k}`,
    );
    return zeilen.join('\n');
}

/** Beispielcode der gezeigten Seite, damit Seitenkopf und Beispiele ihn in die Anweisung übernehmen. */
export const KiCodeContext = createContext<{ current: string | undefined }>({ current: undefined });

/** Von BausteinSeite und MusterSeite aufgerufen: meldet den Beispielcode der Seite. */
export function useKiCode(code: string) {
    const ref = useContext(KiCodeContext);
    ref.current = code;
    useEffect(() => {
        ref.current = code;
        return () => {
            if (ref.current === code) ref.current = undefined;
        };
    }, [ref, code]);
}

export const useKiCodeRef = () => useContext(KiCodeContext);

/** In die Zwischenablage; ohne Clipboard-API (http, alte Browser) über ein verstecktes Textfeld. */
export async function kopieren(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        /* weiter mit dem Ersatzweg */
    }
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand?.('copy') ?? false;
        ta.remove();
        return ok;
    } catch {
        return false;
    }
}
