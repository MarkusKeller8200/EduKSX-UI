import { useEffect, useRef, useState, type RefObject } from 'react';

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
            if (quelle?.current) window.getSelection()?.selectAllChildren(quelle.current);
            setState('failed');
        }
    };
    return [state, copy];
}
