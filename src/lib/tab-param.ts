import { useCallback, useSyncExternalStore } from 'react';

const EVENT = 'eduksx:tab-param';

// Navigation API: meldet auch `pushState` eines Routers. Ältere Browser kennen sie nicht, dort gilt die neue Adresse ab dem nächsten Rendern.
const navigation = () => (window as { navigation?: EventTarget }).navigation;

function subscribe(cb: () => void) {
    // Verzögert, weil Router die Adresse auch während eines Effekts wechseln
    const spaeter = () => queueMicrotask(cb);
    const nav = navigation();
    nav?.addEventListener('currententrychange', spaeter);
    window.addEventListener('popstate', cb);
    window.addEventListener(EVENT, cb);
    return () => {
        nav?.removeEventListener('currententrychange', spaeter);
        window.removeEventListener('popstate', cb);
        window.removeEventListener(EVENT, cb);
    };
}

/**
 * Hält den gewählten Reiter in der Adresse (`?tab=verlauf`), damit Neuladen und Lesezeichen denselben Reiter öffnen (#442).
 * Braucht keinen bestimmten Router: ersetzt nur den aktuellen Eintrag im Browserverlauf und behält dessen Zustand.
 * Unbekannte und gesperrte Werte ergeben den ersten freien Reiter. Zwei Reiterleisten auf einer Seite brauchen verschiedene `param`.
 */
export function useTabParam(tabs: readonly { id: string; disabled?: boolean }[], param = 'tab'): [string | undefined, (id: string) => void] {
    const roh = useSyncExternalStore(
        subscribe,
        () => new URLSearchParams(window.location.search).get(param),
        () => null,
    );
    const frei = tabs.filter((t) => !t.disabled);
    const wert = (frei.find((t) => t.id === roh) ?? frei[0])?.id;
    const setzen = useCallback(
        (id: string) => {
            const url = new URL(window.location.href);
            url.searchParams.set(param, id);
            window.history.replaceState(window.history.state, '', url);
            window.dispatchEvent(new Event(EVENT));
        },
        [param],
    );
    return [wert, setzen];
}
