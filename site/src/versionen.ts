import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { api } from './lokal';
import START from './stand.json';
import VERWENDUNG from './verwendung.json';

/**
 * GUI-Prototypen (DS13, DS25, KONZEPT-BAUSTEINE §6): Versionen, Status, Übernahmen und Wünsche je Baustein.
 * Status Entwicklung → Prüfung → Freigegeben, keine Versionsnummer je Baustein (DS36: es zählt die Paketversion, «geändert
 * in» aus dem CHANGELOG), höchstens ein offener Stand; bis zur nächsten Freigabe bleibt die zuletzt freigegebene verbindlich, ältere
 * gelten als «abgelöst». Jeder Schritt mit Datum, Person und Bemerkung.
 *
 * Arbeitsstand: SQLite im Server der App (DEV, `/api/prototypen`, #132). Auf dem eigenen Rechner (#406) und ohne
 * Server (GitHub Pages) gilt der Stand aus `stand.json` im Repo, nur zum Ansehen.
 */
export type VersionStatus = 'entwicklung' | 'pruefung' | 'freigegeben' | 'abgeloest';

export const VERSION_STATUS_LABELS: Record<VersionStatus, string> = {
    entwicklung: 'Entwicklung',
    pruefung: 'Prüfung',
    freigegeben: 'Freigegeben',
    abgeloest: 'Abgelöst',
};

export type Schritt = { datum: string; person: string; status: VersionStatus; bemerkung: string };
export type Version = { /** Schlüssel des Stands (`stand-<n>`, ältere «1.0.0»), keine Versionsnummer */ version: string; art?: string; status: VersionStatus; aenderungen?: string; issues: number[]; verlauf: Schritt[] };
export type Wunsch = { id: string; text: string; person: string; datum: string; /** Version, in die der Wunsch eingeflossen ist */ version?: string };
/** Abgehakte Übernahme (#420); was offen ist, leitet `uebernahmen.ts` aus dem CHANGELOG ab. */
export type Uebernahme = { modul: string; /** z. B. `0.15.0/button` */ aenderung: string; erledigtAm?: string; erledigtVon?: string };
export type BausteinStand = { versionen: Version[]; wuensche?: Wunsch[]; uebernahmen?: Uebernahme[] };
export type Verwendung = { modul: string; seite: string };

export type ProtoDaten = {
    /** true: Server mit Speicher erreichbar (DEV) – Knöpfe sichtbar; auf dem eigenen Rechner false (#406) */
    schreiben: boolean;
    person?: string;
    /** Server hat ein GitHub-Token: Freigaben gehen als PR nach GitHub (#133) */
    github?: boolean;
    stand: Record<string, BausteinStand>;
    verwendung: Record<string, Verwendung[]>;
};

const STATISCH: ProtoDaten = { schreiben: false, stand: START as unknown as Record<string, BausteinStand>, verwendung: VERWENDUNG as Record<string, Verwendung[]> };

/** Anzeige eines Stands: «Stand vom TT.MM.JJJJ» (erster Schritt im Verlauf), sonst «Ausgangslage» (DS36). */
export const standName = (v: Version) => (v.verlauf[0]?.datum ? `Stand vom ${v.verlauf[0].datum}` : 'Ausgangslage');

export const ART_LABELS: Record<string, string> = { korrektur: 'Korrektur (Patch)', erweiterung: 'Erweiterung (Minor)', uebernahme: 'Übernahme nötig (Major)', neu: 'Übernahme nötig (Major)' };

/** Ausgangslage eines Bausteins ohne Eintrag: in Entwicklung (der bestehende Baustein). */
export const AUSGANGSLAGE: BausteinStand = {
    versionen: [{ version: 'stand-1', status: 'entwicklung', aenderungen: 'Ausgangslage: bestehender Baustein.', issues: [], verlauf: [] }],
};

/** Verbindliche Version (zuletzt freigegeben), offene Version (Entwicklung oder Prüfung), Listen. */
export function stand(id: string, daten: ProtoDaten = STATISCH) {
    const s = daten.stand[id] ?? AUSGANGSLAGE;
    return {
        verbindlich: [...s.versionen].reverse().find((v) => v.status === 'freigegeben'),
        offen: s.versionen.find((v) => v.status === 'entwicklung' || v.status === 'pruefung'),
        versionen: s.versionen,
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

export type Sammelfreigabe = { stand: Record<string, BausteinStand>; fehler: { key: string; text: string }[] } & GithubAntwort;

export type Schrittart = 'version' | 'status' | 'wunsch';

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
    /** Sammelfreigabe (#351): mehrere Bausteine in einer Anfrage, der Stand geht einmal nach GitHub. */
    const freigeben = useCallback(async (bausteine: string[], bemerkung: string) => {
        const r = await api<Sammelfreigabe>('/api/prototypen/freigeben', { method: 'POST', body: JSON.stringify({ bausteine, bemerkung }) });
        setzen({ ...aktuell, stand: { ...aktuell.stand, ...r.stand } });
        return r;
    }, []);
    /** Übernahmen abhaken oder wieder öffnen (#420), einzeln oder gesammelt in einer Anfrage. */
    const abhaken = useCallback(async (punkte: { key: string; modul: string; aenderung: string }[], erledigt: boolean) => {
        const body = { punkte: punkte.map(({ key, modul, aenderung }) => ({ key, modul, aenderung })), erledigt };
        const r = await api<{ stand: Record<string, BausteinStand> }>('/api/prototypen/uebernahmen', { method: 'POST', body: JSON.stringify(body) });
        setzen({ ...aktuell, stand: { ...aktuell.stand, ...r.stand } });
    }, []);
    return { daten, ausfuehren, freigeben, abhaken };
}

/** Nur für Tests: Stand zurücksetzen. */
export function _zuruecksetzen() {
    aktuell = STATISCH;
    geladen = false;
}

/** Anzeige eines Stands über seinen Schlüssel (für Wünsche); unbekannt: der Schlüssel selbst. */
export function standNameVon(id: string, schluessel: string, daten: ProtoDaten = STATISCH): string {
    const v = stand(id, daten).versionen.find((x) => x.version === schluessel);
    return v ? standName(v) : schluessel;
}
