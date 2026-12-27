import { useCallback, useEffect, useSyncExternalStore } from 'react';

const EVENT = 'eduksx:tab-param';

// Navigation API: meldet auch `pushState` eines Routers. Ältere Browser kennen sie nicht, dort gilt die neue Adresse ab dem nächsten Rendern.
const navigation = () => (window as { navigation?: EventTarget }).navigation;

/** Zurück und Vor zeigen, was in der Adresse steht: ohne Reiter wieder den ersten. */
function vergessen() {
    const suche = new URLSearchParams(window.location.search);
    for (const [schluessel, eintrag] of gemerkt) {
        const [pfad, param = ''] = schluessel.split('\n');
        if (pfad === window.location.pathname && !suche.get(param)) eintrag.id = undefined;
    }
}

function subscribe(cb: () => void) {
    // Verzögert, weil Router die Adresse auch während eines Effekts wechseln
    const spaeter = (e: Event) => {
        if ((e as Event & { navigationType?: string }).navigationType === 'traverse') vergessen();
        queueMicrotask(cb);
    };
    const nav = navigation();
    nav?.addEventListener('currententrychange', spaeter);
    // Capture: vor dem Router, der die Seite sonst noch mit dem gemerkten Reiter zeichnet
    window.addEventListener('popstate', vergessen, true);
    window.addEventListener('popstate', cb);
    window.addEventListener(EVENT, cb);
    return () => {
        nav?.removeEventListener('currententrychange', spaeter);
        window.removeEventListener('popstate', vergessen, true);
        window.removeEventListener('popstate', cb);
        window.removeEventListener(EVENT, cb);
    };
}

/**
 * Gewählter Reiter je Seite (Pfad), solange die Seite offen ist (#449). Nötig, weil Server nach dem Speichern auf die Adresse ohne
 * Reiter umleiten. Ausserhalb der Komponente, damit er auch bleibt, wenn der Router die Seite dabei neu aufbaut.
 */
const gemerkt = new Map<string, { id?: string; benutzer: number }>();

/**
 * Hält den gewählten Reiter in der Adresse (`?tab=verlauf`), damit Neuladen und Lesezeichen denselben Reiter öffnen (#442).
 * Braucht keinen bestimmten Router: ersetzt nur den aktuellen Eintrag im Browserverlauf und behält dessen Zustand.
 * Fehlt der Reiter nach einer Umleitung auf dieselbe Seite, bleibt er offen und steht danach wieder in der Adresse (#449).
 * Zurück und Vor im Browser gelten nicht als Umleitung. Ein Link, der den ersten Reiter öffnen soll, nennt ihn in der Adresse.
 * Unbekannte und gesperrte Werte ergeben den ersten freien Reiter. Zwei Reiterleisten auf einer Seite brauchen verschiedene `param`.
 */
export function useTabParam(tabs: readonly { id: string; disabled?: boolean }[], param = 'tab'): [string | undefined, (id: string) => void] {
    // Pfad gehört dazu: Auf einer anderen Seite gilt der gemerkte Reiter nicht
    const adresse = useSyncExternalStore(
        subscribe,
        () => `${window.location.pathname}\n${new URLSearchParams(window.location.search).get(param) ?? ''}`,
        () => '\n',
    );
    const [pfad = '', roh = ''] = adresse.split('\n');
    const schluessel = `${pfad}\n${param}`;
    const frei = tabs.filter((t) => !t.disabled);
    const finde = (id: string | undefined) => (id ? frei.find((t) => t.id === id)?.id : undefined);
    const ausAdresse = finde(roh);
    const behalten = roh === '' ? finde(gemerkt.get(schluessel)?.id) : undefined;
    const wert = ausAdresse ?? behalten ?? frei[0]?.id;

    useEffect(() => {
        const eintrag = gemerkt.get(schluessel) ?? { benutzer: 0 };
        eintrag.benutzer += 1;
        gemerkt.set(schluessel, eintrag);
        return () => {
            eintrag.benutzer -= 1;
            // Verzögert: Baut der Router dieselbe Seite neu auf, übernimmt die neue den Eintrag
            setTimeout(() => {
                if (eintrag.benutzer === 0 && gemerkt.get(schluessel) === eintrag) gemerkt.delete(schluessel);
            });
        };
    }, [schluessel]);
    useEffect(() => {
        const eintrag = gemerkt.get(schluessel);
        if (eintrag && ausAdresse) eintrag.id = ausAdresse;
    }, [schluessel, ausAdresse]);

    const setzen = useCallback(
        (id: string) => {
            const url = new URL(window.location.href);
            url.searchParams.set(param, id);
            window.history.replaceState(window.history.state, '', url);
            window.dispatchEvent(new Event(EVENT));
        },
        [param],
    );
    useEffect(() => {
        if (behalten && window.location.pathname === pfad) setzen(behalten);
    }, [behalten, pfad, setzen]);
    return [wert, setzen];
}
