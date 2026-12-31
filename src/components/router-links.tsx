import type { MouseEvent, ReactNode } from 'react';
import { leavePage } from '../lib/back-guard';

/*
 * Baustein «Links ohne Neuladen» (KONZEPT-BAUSTEINE 2.92, #474): Links der Bausteine (`<a href>`) öffnen über den Router des
 * Moduls, ohne dass die Seite voll neu lädt. `@eduksx/ui` kennt den Router nicht, das Modul übergibt eine Funktion. Am Link
 * selbst ändert sich nichts: Tastatur, Bildschirmleser, Adresse beim Darüberfahren und Kontextmenü bleiben wie im Browser.
 */

/** Adresse, die der Router öffnen soll; `null`: Der Browser öffnet selbst (neuer Tab, Tastenkürzel, fremd, Download). */
export function routerLinkUrl(event: Pick<globalThis.MouseEvent, 'defaultPrevented' | 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'target'>, ignore?: (link: HTMLAnchorElement) => boolean): URL | null {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement)) return null;
    if ((link.target && link.target !== '_self') || link.hasAttribute('download') || link.relList.contains('external')) return null;
    if (link.origin !== window.location.origin || link.getAttribute('href') === '#' || ignore?.(link)) return null;
    return new URL(link.href);
}

/**
 * Sprung zu einer Stelle derselben Seite: Adresse ersetzen statt neuer Eintrag im Verlauf (sonst zeigt der Router beim
 * Zurückgehen einen alten Stand), hinscrollen und den Fokus setzen, wie es der Browser bei einem Sprungziel tut.
 */
function jump(hash: string) {
    const vorher = window.location.href;
    window.history.replaceState(window.history.state, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: vorher, newURL: window.location.href }));
    let id = hash.slice(1);
    try {
        id = decodeURIComponent(id);
    } catch {
        // ungültige Kodierung: Kennung wie geschrieben
    }
    const ziel = document.getElementById(id);
    if (!ziel) return;
    ziel.scrollIntoView?.();
    ziel.focus({ preventScroll: true });
    if (document.activeElement === ziel) return;
    ziel.setAttribute('tabindex', '-1');
    ziel.focus({ preventScroll: true });
    ziel.addEventListener('blur', () => ziel.removeAttribute('tabindex'), { once: true });
}

export type RouterLinksProps = {
    /** Öffnet die Adresse über den Router des Moduls, z. B. `(href) => router.visit(href)` bei Inertia */
    visit: (href: string) => void;
    /** `true` lässt den Browser öffnen, z. B. für Seiten ausserhalb des Routers wie `/api/docs` */
    ignore?: (link: HTMLAnchorElement) => boolean;
    children: ReactNode;
    className?: string;
};

/** Einmal um den App-Rahmen legen; gilt für alle Links darin, auch in Fenstern und Seitenpanels. */
export function RouterLinks({ visit, ignore, children, className }: RouterLinksProps) {
    const klick = (e: MouseEvent<HTMLDivElement>) => {
        const url = routerLinkUrl({ defaultPrevented: e.isDefaultPrevented(), button: e.button, metaKey: e.metaKey, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, target: e.target }, ignore);
        if (!url) return;
        e.preventDefault();
        if (url.hash && url.pathname + url.search === window.location.pathname + window.location.search) jump(url.hash);
        // offene Eingaben: Ohne Neuladen warnt der Browser nicht mehr, darum fragt die Seite selbst
        else leavePage(() => visit(url.pathname + url.search + url.hash));
    };
    // Die Klicks kommen von den Links darin; bedienbar bleiben die Links selbst (Enter löst dort einen Klick aus)
    return (
        <div data-edx="links-ohne-neuladen" data-slot="router-links" className={className ?? 'contents'} onClick={klick}>
            {children}
        </div>
    );
}
