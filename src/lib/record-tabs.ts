/*
 * Zustand der Datensatz-Reiter (KONZEPT-BAUSTEINE 2.85, KONZEPT-OBERFLAECHE 3.5): reine Funktionen ohne Speicher. Wo die Liste
 * liegt (Adresse, Sitzung), entscheidet das Modul.
 */

export type RecordTab = {
    id: string;
    /** voller Titel, z. B. «Gerät Laptop 02» */
    title: string;
    /** Kürzel für schmale Reiter, z. B. «LT-02» */
    short?: string;
    /** Adresse des Datensatzes */
    href: string;
    pinned?: boolean;
    /** ungespeicherte Änderungen: sichtbar markiert, rutscht nie von selbst weg */
    unsaved?: boolean;
};

export type RecordTabsState = {
    open: RecordTab[];
    /** «Zuletzt geöffnet», neueste zuerst */
    recent: RecordTab[];
    /** gewählter Datensatz; null = Startreiter */
    active: string | null;
};

export const MAX_RECORD_TABS = 8;
const MAX_RECENT = 10;

export const emptyRecordTabs: RecordTabsState = { open: [], recent: [], active: null };

const merken = (recent: RecordTab[], t: RecordTab) => [{ ...t, pinned: false, unsaved: false }, ...recent.filter((r) => r.id !== t.id)].slice(0, MAX_RECENT);

/** Öffnet oder wählt einen Datensatz. Über der Grenze rutscht der älteste nicht angeheftete nach «Zuletzt geöffnet». */
export function openRecordTab(s: RecordTabsState, tab: RecordTab, max = MAX_RECORD_TABS): RecordTabsState {
    if (s.open.some((t) => t.id === tab.id)) return { ...s, open: s.open.map((t) => (t.id === tab.id ? { ...t, ...tab } : t)), active: tab.id };
    let open = [...s.open, tab];
    let recent = s.recent.filter((r) => r.id !== tab.id);
    while (open.length > max) {
        const weg = open.find((t) => !t.pinned && !t.unsaved && t.id !== tab.id);
        // Alles angeheftet oder ungespeichert: lieber ein Reiter zu viel als verlorene Eingaben
        if (!weg) break;
        open = open.filter((t) => t !== weg);
        recent = merken(recent, weg);
    }
    return { open, recent, active: tab.id };
}

/** Schliesst einen Reiter; war er gewählt, gilt der rechte Nachbar, sonst der linke, sonst der Startreiter. */
export function closeRecordTab(s: RecordTabsState, id: string): RecordTabsState {
    const i = s.open.findIndex((t) => t.id === id);
    if (i < 0) return s;
    const open = s.open.filter((t) => t.id !== id);
    return { open, recent: merken(s.recent, s.open[i]!), active: s.active === id ? ((open[i] ?? open[i - 1])?.id ?? null) : s.active };
}

/** Schliesst alle ausser dem gewählten, angehefteten und ungespeicherten. */
export function closeOtherRecordTabs(s: RecordTabsState, id: string | null): RecordTabsState {
    const bleibt = (t: RecordTab) => t.id === id || t.pinned || t.unsaved;
    return { open: s.open.filter(bleibt), recent: s.open.filter((t) => !bleibt(t)).reduce(merken, s.recent), active: id };
}

/** Heftet an oder löst; angeheftete stehen vorne. */
export function pinRecordTab(s: RecordTabsState, id: string, pinned: boolean): RecordTabsState {
    const neu = s.open.map((t) => (t.id === id ? { ...t, pinned } : t));
    return { ...s, open: [...neu.filter((t) => t.pinned), ...neu.filter((t) => !t.pinned)] };
}
