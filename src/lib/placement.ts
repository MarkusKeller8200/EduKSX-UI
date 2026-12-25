import { useLayoutEffect, type RefObject } from 'react';

/** Abstand zum Rand des sichtbaren Bereichs in px */
export const RAND = 8;

/** Sichtbarer Bereich: Fenster, eingeschränkt durch Vorfahren, die abschneiden oder scrollen (z. B. Seitenleiste). */
export function sichtbarerBereich(el: HTMLElement) {
    const b = { left: 0, right: document.documentElement.clientWidth, top: 0, bottom: window.innerHeight };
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
