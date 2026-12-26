import { useLayoutEffect, type RefObject } from 'react';

/** Abstand zum Rand des sichtbaren Bereichs in px */
export const RAND = 8;

/** Verschiebung in px, damit `left`–`right` zwischen `min` und `max` liegt; passt es nicht, zählt der linke Rand. */
export function shiftIntoView(left: number, right: number, min: number, max: number): number {
    if (left < min) return min - left;
    if (right > max) return Math.max(min - left, max - right);
    return 0;
}

/** Sichtbarer Bereich: Fenster, eingeschränkt durch Vorfahren, die abschneiden oder scrollen (z. B. Seitenleiste). */
export function sichtbarerBereich(el: HTMLElement) {
    const b = { left: 0, right: document.documentElement.clientWidth, top: 0, bottom: window.innerHeight };
    // Ein Fenster in der obersten Ebene (`data-top-layer`) schneidet kein Vorfahre ab
    if (el.closest('[data-top-layer]')) return b;
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (!/(auto|scroll|hidden|clip)/.test(`${s.overflowX} ${s.overflowY}`)) continue;
        const r = p.getBoundingClientRect();
        b.left = Math.max(b.left, r.left);
        b.right = Math.min(b.right, r.right);
        b.top = Math.max(b.top, r.top);
        b.bottom = Math.min(b.bottom, r.bottom);
    }
    return b;
}

/**
 * Aufklappfläche unter einem Feld (#320): öffnet nach unten. Fehlt dort der Platz und hat sie über dem Feld ganz Platz,
 * bekommt sie vor dem Zeichnen `data-side="top"` (Klassen: `OPEN_UP_CLASSES`). Passt sie nirgends ganz, bleibt sie unten,
 * weil man dorthin scrollen kann. Solange sie offen ist, wechselt sie nicht zurück. `inhalt` ändert sich, wenn sie wachsen kann.
 */
export function useOpenUpwards(flaeche: RefObject<HTMLElement | null>, offen: boolean, inhalt?: number) {
    useLayoutEffect(() => {
        const el = flaeche.current;
        const anker = el?.parentElement;
        if (!offen || !el || !anker || el.dataset.side === 'top') return;
        const b = sichtbarerBereich(anker);
        const r = el.getBoundingClientRect();
        const platzOben = anker.getBoundingClientRect().top - b.top;
        if (r.bottom > b.bottom - RAND && platzOben >= r.height + RAND) el.dataset.side = 'top';
    }, [flaeche, offen, inhalt]);
}

export const OPEN_UP_CLASSES = 'data-[side=top]:top-auto data-[side=top]:bottom-full data-[side=top]:mt-0 data-[side=top]:mb-1';

/**
 * Fenster an einem Knopf oder Link (#326): bleibt vor dem Zeichnen seitlich im sichtbaren Bereich und wechselt auf die
 * andere Seite (`data-side`), wenn auf der gewünschten der Platz fehlt und dort genug ist. Klassen: `SIDE_CLASSES`.
 */
export function useKeepInView(flaeche: RefObject<HTMLElement | null>, offen: boolean, seite: 'top' | 'bottom') {
    useLayoutEffect(() => {
        const el = flaeche.current;
        const anker = el?.parentElement;
        if (!offen || !el || !anker) return;
        el.dataset.side = seite;
        el.style.translate = '';
        const b = sichtbarerBereich(anker);
        const r = el.getBoundingClientRect();
        const a = anker.getBoundingClientRect();
        const x = shiftIntoView(r.left, r.right, b.left + RAND, b.right - RAND);
        if (x) el.style.translate = `${x}px`;
        // Abstand zum Knopf (mt-2/mb-2) und zum Rand
        const hoehe = r.height + 2 * RAND;
        const oben = a.top - b.top >= hoehe;
        const unten = b.bottom - a.bottom >= hoehe;
        if (seite === 'bottom' && !unten && oben) el.dataset.side = 'top';
        if (seite === 'top' && !oben && unten) el.dataset.side = 'bottom';
    }, [flaeche, offen, seite]);
}

/** Menü unter einem Knopf (#346): bleibt vor dem Zeichnen seitlich im sichtbaren Bereich, die Öffnungsrichtung bleibt. */
export function useShiftIntoView(flaeche: RefObject<HTMLElement | null>, offen: boolean) {
    useLayoutEffect(() => {
        const el = flaeche.current;
        const anker = el?.parentElement;
        if (!offen || !el || !anker) return;
        const b = sichtbarerBereich(anker);
        const r = el.getBoundingClientRect();
        const x = shiftIntoView(r.left, r.right, b.left + RAND, b.right - RAND);
        if (x) el.style.translate = `${x}px`;
    }, [flaeche, offen]);
}

export const SIDE_CLASSES = 'data-[side=bottom]:top-full data-[side=bottom]:mt-2 data-[side=top]:bottom-full data-[side=top]:mb-2';
