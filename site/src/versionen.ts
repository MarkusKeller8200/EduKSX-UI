import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { api } from './lokal';
import START from './stand.json';
import VERWENDUNG from './verwendung.json';

/**
 * GUI-Prototypen (DS13, DS25, KONZEPT-BAUSTEINE §6): Versionen, Status, Überarbeitungen und Wünsche je Baustein.
 * Status Entwicklung → Prüfung → Freigegeben, SemVer je Baustein (Korrektur x.x.+1, Erweiterung x.+1.0, grundlegend neu
 * +1.0.0), höchstens eine offene Version; bis zur nächsten Freigabe bleibt die zuletzt freigegebene verbindlich, ältere
 * gelten als «abgelöst». Jeder Schritt mit Datum, Person und Bemerkung.
 *
 * Arbeitsstand: SQLite im Server der App (lokal und DEV, `/api/prototypen`, #132). Ohne Server (GitHub Pages) gilt der
 * freigegebene Stand aus `stand.json` im Repo, nur zum Ansehen.
 */
export type VersionStatus = 'entwicklung' | 'pruefung' | 'freigegeben' | 'abgeloest';

export const VERSION_STATUS_LABELS: Record<VersionStatus, string> = {
    entwicklung: 'Entwicklung',
    pruefung: 'Prüfung',
    freigegeben: 'Freigegeben',
    abgeloest: 'Abgelöst',
};

export type Schritt = { datum: string; person: string; status: VersionStatus; bemerkung: string };
export type Version = { version: string; status: VersionStatus; aenderungen?: string; issues: number[]; verlauf: Schritt[] };
export type Wunsch = { id: string; text: string; person: string; datum: string; /** Version, in die der Wunsch eingeflossen ist */ version?: string };
export type Ueberarbeitung = { modul: string; seite: string; version?: string; erledigt: boolean; erledigtAm?: string; erledigtVon?: string };
export type BausteinStand = { versionen: Version[]; wuensche?: Wunsch[]; ueberarbeiten?: Ueberarbeitung[] };
export type Verwendung = { modul: string; seite: string };

export type ProtoDaten = {
    /** true: Server mit Speicher erreichbar (lokal, DEV) – Knöpfe sichtbar */
    schreiben: boolean;
    person?: string;
    /** Server hat ein GitHub-Token: Freigaben gehen als PR nach GitHub (#133) */
    github?: boolean;
    stand: Record<string, BausteinStand>;
    verwendung: Record<string, Verwendung[]>;
};

const STATISCH: ProtoDaten = { schreiben: false, stand: START as unknown as Record<string, BausteinStand>, verwendung: VERWENDUNG as Record<string, Verwendung[]> };

/** Ausgangslage eines Bausteins ohne Eintrag: 1.0.0 in Entwicklung (der bestehende Baustein). */
export const AUSGANGSLAGE: BausteinStand = {
    versionen: [{ version: '1.0.0', status: 'entwicklung', aenderungen: 'Ausgangslage: bestehender Baustein.', issues: [], verlauf: [] }],
};

/** Verbindliche Version (zuletzt freigegeben), offene Version (Entwicklung oder Prüfung), Listen. */
export function stand(id: string, daten: ProtoDaten = STATISCH) {
    const s = daten.stand[id] ?? AUSGANGSLAGE;
    return {
        verbindlich: [...s.versionen].reverse().find((v) => v.status === 'freigegeben'),
        offen: s.versionen.find((v) => v.status === 'entwicklung' || v.status === 'pruefung'),
        versionen: s.versionen,
        ueberarbeiten: s.ueberarbeiten ?? [],
        wuensche: s.wuensche ?? [],
        verwendung: daten.verwendung[id] ?? [],
    };
}

/* Gemeinsamer Stand für alle Seiten: einmal laden, nach jedem Schritt ersetzen. */
let aktuell: ProtoDaten = STATISCH;
let geladen = false;
const hoerer = new Set<() => void>();
function setzen(d: ProtoDaten) {
    aktuell = d;
    hoerer.forEach((h) => h());
}
function abonnieren(h: () => void) {
    hoerer.add(h);
    return () => hoerer.delete(h);
}
async function laden() {
    if (geladen) return;
    geladen = true;
    try {
        const d = await api<ProtoDaten>('/api/prototypen');
        if (d && d.stand) setzen({ ...d, schreiben: Boolean(d.schreiben), verwendung: d.verwendung ?? STATISCH.verwendung });
    } catch {
        /* kein Server (GitHub Pages): statischer Stand bleibt */
    }
}

export type GithubErgebnis = { status: 'unveraendert' | 'aktualisiert' | 'neu'; url?: string };
export type GithubAntwort = { github?: GithubErgebnis; githubFehler?: string };

/** Stand nach GitHub schicken (#133): PR mit site/src/stand.json. */
export async function standNachGithub(): Promise<GithubErgebnis> {
    return (await api<{ github: GithubErgebnis }>('/api/prototypen/github', { method: 'POST', body: '{}' })).github;
}

export const GITHUB_TEXTE: Record<GithubErgebnis['status'], string> = {
    neu: 'Pull Request mit dem Stand geöffnet.',
    aktualisiert: 'Offenen Pull Request mit dem Stand ergänzt.',
    unveraendert: 'GitHub hat schon diesen Stand.',
};

export type Schrittart = 'version' | 'status' | 'wunsch' | 'ueberarbeitung';

/** Stand der GUI-Prototypen und Schritte (nur mit Server). Fehler wirft `ausfuehren` mit deutscher Meldung. */
export function usePrototypen() {
    const daten = useSyncExternalStore(abonnieren, () => aktuell, () => STATISCH);
    useEffect(() => {
        void laden();
    }, []);
    const ausfuehren = useCallback(async (id: string, art: Schrittart, body: Record<string, unknown>) => {
        const r = await api<{ key: string; stand: BausteinStand } & GithubAntwort>(`/api/prototypen/${encodeURIComponent(id)}/${art}`, { method: 'POST', body: JSON.stringify(body) });
        setzen({ ...aktuell, stand: { ...aktuell.stand, [r.key]: r.stand } });
        return { github: r.github, githubFehler: r.githubFehler };
    }, []);
    return { daten, ausfuehren };
}

/** Nur für Tests: Stand zurücksetzen. */
export function _zuruecksetzen() {
    aktuell = STATISCH;
    geladen = false;
}
