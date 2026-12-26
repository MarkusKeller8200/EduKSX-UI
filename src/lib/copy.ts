import { useEffect, useRef, useState, type RefObject } from 'react';
import {  } from './i18n';

export const COPY_FAILED = 'Kopieren ist nicht möglich. Der Text ist markiert: mit Strg+C oder Cmd+C kopieren.';

export type CopyState = 'idle' | 'copied' | 'failed';

/**
 * Text in die Zwischenablage kopieren. Meldet Erfolg nur, wenn es gelungen ist: Bei Geheimnissen (Schlüssel,
 * Wiederherstellungscodes) wäre ein falsches «Kopiert» ein Ausschluss. Geht es nicht, wird `quelle` markiert, damit
 * die Person mit Strg+C kopieren kann.
 */
export function useCopy(quelle?: RefObject<HTMLElement | null>): [CopyState, (text: string) => Promise<void>] {
    const [state, setState] = useState<CopyState>('idle');
    const uhr = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(uhr.current), []);
    const copy = async (text: string) => {
        window.clearTimeout(uhr.current);
        try {
            await navigator.clipboard.writeText(text);
            setState('copied');
            uhr.current = window.setTimeout(() => setState('idle'), 3000);
        } catch {
            const el = quelle?.current;
            if (el instanceof HTMLInputElement) {
                el.focus();
                el.select();
            } else if (el) window.getSelection()?.selectAllChildren(el);
            setState('failed');
        }
    };
    return [state, copy];
}
