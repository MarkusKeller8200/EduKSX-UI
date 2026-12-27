import { useMemo, useState } from 'react';

/*
 * Reihenfolge beim Abarbeiten einer Liste (#457, KONZEPT-BAUSTEINE 2.90). Die Reihenfolge wird beim Start festgehalten: Ein erledigter
 * Eintrag fällt oft aus dem Filter, der nächste muss trotzdem gefunden werden.
 */

export type WorklistStep = {
    /** nächster offener Eintrag nach dem aktuellen, `null` beim letzten */
    nextId: string | null;
    /** noch offene Einträge, der aktuelle und übersprungene zählen mit */
    remaining: number;
    /** Stelle des aktuellen Eintrags, ab 1; 0, wenn er nicht in der Liste steht */
    position: number;
    total: number;
};

/** Schritt aus Reihenfolge, aktuellem Eintrag und Erledigten; für Module mit einer Adresse je Eintrag. */
export function worklistStep(ids: readonly string[], currentId: string | null, doneIds: Iterable<string> = []): WorklistStep {
    const fertig = new Set(doneIds);
    const i = currentId === null ? -1 : ids.indexOf(currentId);
    return {
        nextId: (i < 0 ? undefined : ids.slice(i + 1).find((id) => !fertig.has(id))) ?? null,
        remaining: ids.filter((id) => !fertig.has(id)).length,
        position: i + 1,
        total: ids.length,
    };
}

export type Worklist = WorklistStep & {
    currentId: string | null;
    /** Start mit den Einträgen in der Reihenfolge der Liste (nach Filter und Sortierung); ohne `id` beim ersten offenen */
    start: (ids: readonly string[], id?: string, doneIds?: Iterable<string>) => void;
    /** Aktueller Eintrag ist erledigt: weiter zum nächsten, beim letzten zurück zur Liste (`currentId` wird `null`) */
    complete: () => void;
    /** Weiter, ohne zu erledigen */
    skip: () => void;
    /** Zurück zur Liste */
    stop: () => void;
};

/** Hält Reihenfolge und aktuellen Eintrag für Listen, die auf derselben Seite abgearbeitet werden. */
export function useWorklist(): Worklist {
    const [stand, setStand] = useState<{ ids: readonly string[]; id: string | null; fertig: readonly string[] }>({ ids: [], id: null, fertig: [] });
    const schritt = useMemo(() => worklistStep(stand.ids, stand.id, stand.fertig), [stand]);
    return {
        ...schritt,
        currentId: stand.id,
        start: (ids, id, doneIds = []) => {
            const fertig = [...doneIds];
            setStand({ ids: [...ids], id: id ?? ids.find((x) => !fertig.includes(x)) ?? null, fertig });
        },
        complete: () =>
            setStand((s) => {
                if (s.id === null) return s;
                const fertig = [...s.fertig, s.id];
                return { ...s, fertig, id: worklistStep(s.ids, s.id, fertig).nextId };
            }),
        skip: () => setStand((s) => ({ ...s, id: worklistStep(s.ids, s.id, s.fertig).nextId })),
        stop: () => setStand((s) => ({ ...s, id: null })),
    };
}
