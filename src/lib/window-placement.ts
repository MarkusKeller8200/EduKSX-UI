import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from 'react';

/*
 * Ort eines Eingabefensters auf grossen Bildschirmen (#468, KONZEPT-BAUSTEINE 2.18): beim auslösenden Link oder Knopf,
 * wenn dort Platz ist, sonst in der Mitte.
 */

/** Ab dieser Fensterbreite (px) öffnen Eingabefenster beim Klick oder in der Mitte statt am rechten Rand. */
export const WINDOW_PLACEMENT_BREAKPOINT = 1280;

/** Abstand zum Rand des Fensters und zum Auslöser in px */
const RAND = 12;
const ABSTAND = 6;

export type AnchorRect = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
export type AnchorSide = 'below' | 'above';
export type AnchoredPosition = { side: AnchorSide; left: number; top: number };

/**
 * Lage beim Auslöser: unterhalb und linksbündig; ohne Platz unten oberhalb, ohne Platz rechts rechtsbündig. `null`, wenn es
 * weder unten noch oben passt. Mit `side` bleibt die Seite fest, das Fenster rückt nur noch in den sichtbaren Bereich.
 */
export function anchoredPosition(anchor: AnchorRect, size: { width: number; height: number }, view: { width: number; height: number }, side?: AnchorSide): AnchoredPosition | null {
    const unten = anchor.bottom + ABSTAND;
    const oben = anchor.top - ABSTAND - size.height;
    const seite = side ?? (unten + size.height <= view.height - RAND ? 'below' : oben >= RAND ? 'above' : null);
    if (!seite) return null;
    const links = anchor.left + size.width <= view.width - RAND ? anchor.left : anchor.right - size.width;
    const begrenzen = (wert: number, max: number) => Math.max(RAND, Math.min(wert, max - RAND));
    return { side: seite, left: begrenzen(links, view.width - size.width), top: begrenzen(seite === 'below' ? unten : oben, view.height - size.height) };
}

const ABFRAGE = `(min-width: ${WINDOW_PLACEMENT_BREAKPOINT}px)`;
function abonnieren(cb: () => void) {
    const mq = window.matchMedia?.(ABFRAGE);
    mq?.addEventListener('change', cb);
    return () => mq?.removeEventListener('change', cb);
}

/** Fenster breit genug für ein Eingabefenster beim Klick oder in der Mitte. */
export function useLargeWindow(): boolean {
    return useSyncExternalStore(abonnieren, () => window.matchMedia?.(ABFRAGE).matches ?? false, () => false);
}

// Safari setzt beim Klick keinen Fokus auf Knöpfe; darum zählt dort der zuletzt angeklickte Knopf oder Link.
let zuletzt: Element | null = null;
let horcht = false;
function klickMerken() {
    if (horcht) return;
    horcht = true;
    document.addEventListener('click', (e) => (zuletzt = e.target instanceof Element ? e.target.closest('a, button, [role="button"], [tabindex]') : null), true);
}

/**
 * Setzt ein offenes `<dialog>` zum Auslöser (`data-placement="below"` bzw. `"above"`) oder lässt es in der Mitte
 * (`"center"`). Der Ort wird beim Öffnen gewählt; danach folgt das Fenster nur noch dem Auslöser und bleibt ganz im Bild.
 * Nach `useModal` aufrufen: Der Dialog muss schon offen sein, damit er sich messen lässt.
 */
export function useAnchoredWindow(fenster: RefObject<HTMLDialogElement | null>, open: boolean, aktiv: boolean, nurMitte: boolean) {
    const ausloeser = useRef<Element | null>(null);
    useEffect(klickMerken, []);
    // Vor `showModal()`, das den Fokus ins Fenster setzt
    useLayoutEffect(() => {
        if (!open) return;
        const fokus = document.activeElement;
        ausloeser.current = fokus && fokus !== document.body ? fokus : zuletzt;
    }, [open]);
    useEffect(() => {
        const el = fenster.current;
        if (!el || !open || !aktiv) return;
        let seite: AnchorSide | null = null;
        const setzen = (erstesMal: boolean) => {
            const a = ausloeser.current;
            const r = a?.isConnected ? a.getBoundingClientRect() : null;
            if (nurMitte || !r || (r.width === 0 && r.height === 0)) {
                if (erstesMal) el.dataset.placement = 'center';
                return;
            }
            const lage = anchoredPosition(r, { width: el.offsetWidth, height: el.offsetHeight }, { width: document.documentElement.clientWidth, height: window.innerHeight }, seite ?? undefined);
            if (!lage) {
                el.dataset.placement = 'center';
                return;
            }
            seite = lage.side;
            el.dataset.placement = lage.side;
            Object.assign(el.style, { margin: '0', right: 'auto', bottom: 'auto', left: `${lage.left}px`, top: `${lage.top}px` });
        };
        setzen(true);
        const folgen = () => seite && setzen(false);
        // Rollt die Seite oder wächst der Inhalt (z. B. durch eine Fehlermeldung), rückt das Fenster nach
        window.addEventListener('scroll', folgen, true);
        window.addEventListener('resize', folgen);
        const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(folgen);
        ro?.observe(el);
        return () => {
            window.removeEventListener('scroll', folgen, true);
            window.removeEventListener('resize', folgen);
            ro?.disconnect();
            delete el.dataset.placement;
            for (const p of ['margin', 'right', 'bottom', 'left', 'top']) el.style.removeProperty(p);
        };
    }, [fenster, open, aktiv, nurMitte]);
}
