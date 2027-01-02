import { useEffect, useState, type RefObject } from 'react';

/**
 * Scrollt der Bereich seitlich? (#501, KONZEPT-BAUSTEINE 2.4). Gemessen wird beim Aufbau, bei jeder Änderung der Breite von
 * Rahmen oder Inhalt und wenn sich der Inhalt ändert. Nur dann gehört der Bereich in die Tabulatorfolge (WCAG 2.1.1).
 */
export function useSidewaysScroll(ref: RefObject<HTMLElement | null>): boolean {
    const [scrolls, setScrolls] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        // 1 px Spielraum: Browser runden Breiten bei Zoom verschieden
        const measure = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
        const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
        const observe = () => {
            sizes?.disconnect();
            sizes?.observe(el);
            for (const child of el.children) sizes?.observe(child);
        };
        const content = new MutationObserver((changes) => {
            if (changes.some((c) => c.target === el)) observe();
            measure();
        });
        observe();
        measure();
        content.observe(el, { childList: true, characterData: true, subtree: true });
        return () => {
            sizes?.disconnect();
            content.disconnect();
        };
    }, [ref]);
    return scrolls;
}
