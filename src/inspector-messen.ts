/*
 * Entwicklermodus (#281): findet Bausteine auf der Seite und misst sie. Liest nur Kennung (`data-edx`), Teil (`data-slot`)
 * und Variante (`data-variant`), nie Texte oder Werte. Verändert nichts an der Seite.
 */
import { BAUSTEIN_TITEL } from './inspector-titel';

/** Kennzeichen der Anzeige selbst; ihr Inhalt wird nie gemessen. */
export const EIGENE = '[data-edx-inspector]';
const GESUCHT = '[data-edx], [data-slot]';

export type Fund = {
    el: Element;
    /** Seite der Kennung, `null` = Baustein des Moduls */
    id: string | null;
    name: string;
    teil?: string;
    variante?: string;
};
export type Kasten = { left: number; top: number; width: number; height: number };

export const kennungVon = (f: Fund) => (f.id ? `EDX-UI:${f.id}` : `Modul: ${f.teil}`);

export function fundVon(el: Element): Fund {
    const id = el.getAttribute('data-edx') || null;
    const teil = el.getAttribute('data-slot') || undefined;
    return { el, id, teil, name: id ? (BAUSTEIN_TITEL[id] ?? id) : (teil ?? 'Baustein'), variante: el.getAttribute('data-variant') || undefined };
}

/** Innerster Baustein an einer Stelle (Maus oder Fokus), ohne die Anzeige selbst. */
export function fundBei(ziel: EventTarget | null): Fund | null {
    if (!(ziel instanceof Element) || ziel.closest(EIGENE)) return null;
    const el = ziel.closest(GESUCHT);
    return el ? fundVon(el) : null;
}

/** Oberster modaler Dialog, sonst die Seite: Dahinter liegt nichts Bedienbares, also auch keine Rahmen. */
export function wurzel(): HTMLElement {
    let modale: HTMLElement[] = [];
    try {
        modale = [...document.querySelectorAll<HTMLElement>('dialog:modal')];
    } catch {
        /* :modal unbekannt: ganze Seite */
    }
    return modale.find((d) => d === document.activeElement?.closest('dialog')) ?? modale.at(-1) ?? document.body;
}

/** Alle Bausteine; Teile innerhalb desselben Bausteins (z. B. Zellen einer Tabelle) zählen nicht einzeln. */
export function funde(in_: Element): Fund[] {
    const liste: Fund[] = [];
    for (const el of in_.querySelectorAll(GESUCHT)) {
        if (el.closest(EIGENE)) continue;
        const f = fundVon(el);
        const aussen = f.id ? el.parentElement?.closest('[data-edx]') : null;
        if (aussen && in_.contains(aussen) && aussen.getAttribute('data-edx') === f.id) continue;
        liste.push(f);
    }
    return liste;
}

function schnitt(a: Kasten, b: Kasten): Kasten {
    const left = Math.max(a.left, b.left);
    const top = Math.max(a.top, b.top);
    return { left, top, width: Math.min(a.left + a.width, b.left + b.width) - left, height: Math.min(a.top + a.height, b.top + b.height) - top };
}

/** Hülle eines Tooltips um einen anderen Baustein: Der Rahmen gehört dem Baustein darin (z. B. Knopf). */
export const istHuelle = (f: Fund) => f.id === 'tooltip' && f.el.querySelector(GESUCHT) !== null;

/** Liegt die Mitte unter etwas anderem, z. B. unter der klebenden Kopfzeile oder einem offenen Menü? */
export function verdeckt(el: Element, k: Kasten): boolean {
    const oben = document.elementFromPoint?.(k.left + k.width / 2, k.top + k.height / 2);
    return !!oben && !oben.closest(EIGENE) && !el.contains(oben) && !oben.contains(el);
}

/** Misst sichtbare Flächen; ein Messer gilt für einen Durchgang und merkt sich die Ausschnitte der Eltern. */
export function messer() {
    const fenster: Kasten = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const ausschnitte = new Map<Element, Kasten>();
    /** Ausschnitt, den die Kinder von `el` nutzen dürfen (Scrollbereiche und Fenster) */
    const ausschnitt = (el: Element | null): Kasten => {
        if (!el || el === document.body || el === document.documentElement) return fenster;
        const bekannt = ausschnitte.get(el);
        if (bekannt) return bekannt;
        const stil = getComputedStyle(el);
        const aussen = stil.position === 'fixed' || el.matches('dialog, [popover]') ? fenster : ausschnitt(el.parentElement);
        const kappt = [stil.overflowX, stil.overflowY].some((o) => o !== '' && o !== 'visible');
        const wert = kappt ? schnitt(aussen, el.getBoundingClientRect()) : aussen;
        ausschnitte.set(el, wert);
        return wert;
    };
    return (el: Element): Kasten | null => {
        if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
        const r = el.getBoundingClientRect();
        const eigenerRahmen = getComputedStyle(el).position === 'fixed' ? fenster : ausschnitt(el.parentElement);
        const k = schnitt(r, eigenerRahmen);
        // sr-only (1 × 1 px) und Weggescrolltes zählt nicht
        return k.width > 2 && k.height > 2 ? k : null;
    };
}
