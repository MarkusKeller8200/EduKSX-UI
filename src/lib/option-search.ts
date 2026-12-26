import { useEffect, useRef, useState } from 'react';
import type { ComboboxOption } from '../components/combobox';

/*
 * Treffer vom Server für «Auswahl mit Suche» und «Mehrfachauswahl» (#388): Das Modul übergibt nicht mehr alle Einträge im
 * Voraus. Gesucht wird erst ab `minChars` Zeichen und nach einer kurzen Pause; eine überholte Anfrage wird abgebrochen
 * (`signal`), ihre Antwort nie gezeigt.
 */

/** Sucht auf dem Server; bricht das Modul bei `signal` ab, wird die Meldung verworfen. */
export type OptionSearch = (query: string, signal: AbortSignal) => Promise<ComboboxOption[]>;

export const SEARCH_DELAY_MS = 250;

export type OptionSearchState = 'kurz' | 'laedt' | 'bereit' | 'fehler';

export function useOptionSearch(onSearch: OptionSearch | undefined, query: string, active: boolean, minChars: number) {
    const [stand, setStand] = useState<{ query: string; treffer: ComboboxOption[]; fehler: boolean } | null>(null);
    const [versuch, setVersuch] = useState(0);
    const suche = useRef(onSearch);
    suche.current = onSearch;
    const eingeschaltet = Boolean(onSearch) && active;
    const q = query.trim();
    const kurz = q.length < minChars;

    useEffect(() => {
        if (!eingeschaltet || kurz) return;
        const abbruch = new AbortController();
        const timer = setTimeout(() => {
            suche
                .current!(q, abbruch.signal)
                .then((treffer) => !abbruch.signal.aborted && setStand({ query: q, treffer, fehler: false }))
                .catch(() => !abbruch.signal.aborted && setStand({ query: q, treffer: [], fehler: true }));
        }, SEARCH_DELAY_MS);
        return () => {
            clearTimeout(timer);
            abbruch.abort();
        };
    }, [eingeschaltet, kurz, q, versuch]);

    const passt = stand?.query === q ? stand : null;
    const zustand: OptionSearchState = kurz ? 'kurz' : !passt ? 'laedt' : passt.fehler ? 'fehler' : 'bereit';
    return {
        zustand,
        treffer: passt?.treffer ?? [],
        nochmals: () => {
            setStand(null);
            setVersuch((v) => v + 1);
        },
    };
}
