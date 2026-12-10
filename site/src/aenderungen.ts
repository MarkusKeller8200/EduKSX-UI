import CHANGELOG from '../../CHANGELOG.md?raw';
import { KENNUNG_PRAEFIX } from './ki';

/*
 * Änderungen je Baustein (#197, DS36, KONZEPT-BAUSTEINE §6.10).
 * Es gibt nur eine Version: die Paketversion von `@eduksx/ui`. Welcher Baustein sich in welcher Version geändert hat,
 * steht im CHANGELOG: Jeder Eintrag nennt die Kennung `EDX-UI:<seite>`. `release.py set X.Y.Z` macht aus dem Abschnitt
 * «Unveröffentlicht» die Version – damit steht «geändert in X.Y.Z» ohne Handarbeit am Baustein.
 * Muss ein Modul etwas anpassen, beginnt der Eintrag mit `**Übernahme nötig:**` und sagt, was zu tun ist.
 */

export const UNVEROEFFENTLICHT = 'unveröffentlicht';
/** Kennung für Einträge, die keinen einzelnen Baustein betreffen (Testseite, Paket, Werkzeuge). */
export const ALLGEMEIN = 'allgemein';
/** Markierung im CHANGELOG (fett, damit eine Erwähnung im Fliesstext nicht zählt). */
export const UEBERNAHME = '**Übernahme nötig';
export const RELEASE_URL = (version: string) => `https://github.com/MarkusKeller8200/EduKSX-UI/releases/tag/v${version}`;

export type Aenderung = {
    /** Paketversion oder `unveröffentlicht` */
    version: string;
    datum?: string;
    /** Hinzugefügt, Geändert, Behoben, Entfernt … */
    art: string;
    /** Eintrag als Markdown-Text, Folgezeilen zusammengefügt */
    text: string;
    /** Seiten-ids aus den Kennungen (`EDX-UI:<seite>` bzw. `EDX-UI:<seite>/<beispiel>`) */
    seiten: string[];
    uebernahme: boolean;
};

export type VersionsAbschnitt = { version: string; datum?: string; eintraege: Aenderung[] };

const KENNUNG_RE = new RegExp(`${KENNUNG_PRAEFIX}:([a-z0-9-]+)(?:/[a-z0-9-]+)?`, 'g');

/** Seiten-ids aus allen Kennungen eines Textes (ohne Doppelte). */
export function seitenAusText(text: string): string[] {
    const ids: string[] = [];
    for (const m of text.matchAll(KENNUNG_RE)) if (!ids.includes(m[1])) ids.push(m[1]);
    return ids;
}

/** Liest den CHANGELOG (Keep a Changelog): `## [Version] – Datum`, `### Art`, Einträge `- …` mit eingerückten Folgezeilen. */
export function leseChangelog(text: string): VersionsAbschnitt[] {
    const abschnitte: VersionsAbschnitt[] = [];
    let abschnitt: VersionsAbschnitt | undefined;
    let art = '';
    let eintrag: string[] | undefined;
    const abschliessen = () => {
        if (abschnitt && eintrag) {
            const t = eintrag.join(' ').replace(/\s+/g, ' ').trim();
            abschnitt.eintraege.push({
                version: abschnitt.version,
                datum: abschnitt.datum,
                art,
                text: t,
                seiten: seitenAusText(t),
                uebernahme: t.includes(UEBERNAHME),
            });
        }
        eintrag = undefined;
    };
    for (const zeile of text.split(/\r?\n/)) {
        const v = /^## \[([^\]]+)\](?:\s*[–-]\s*(\S+))?/.exec(zeile);
        if (v) {
            abschliessen();
            const name = v[1].trim();
            abschnitt = { version: /^unver/i.test(name) ? UNVEROEFFENTLICHT : name, datum: v[2], eintraege: [] };
            abschnitte.push(abschnitt);
            art = '';
            continue;
        }
        const a = /^### (.+)$/.exec(zeile);
        if (a) {
            abschliessen();
            art = a[1].trim();
            continue;
        }
        if (/^- /.test(zeile)) {
            abschliessen();
            eintrag = [zeile.slice(2)];
            continue;
        }
        if (eintrag && /^\s+\S/.test(zeile)) {
            eintrag.push(zeile.trim());
            continue;
        }
        if (zeile.trim() === '' || /^#/.test(zeile)) abschliessen();
    }
    abschliessen();
    return abschnitte;
}

export const ABSCHNITTE = leseChangelog(CHANGELOG);

/** Alle Änderungen einer Seite, neueste zuerst. */
export function aenderungenVon(id: string, abschnitte: VersionsAbschnitt[] = ABSCHNITTE): Aenderung[] {
    return abschnitte.flatMap((a) => a.eintraege.filter((e) => e.seiten.includes(id)));
}

/** Neueste Version, in der sich die Seite geändert hat (`unveröffentlicht`, wenn noch nicht veröffentlicht). */
export function geaendertIn(id: string, abschnitte: VersionsAbschnitt[] = ABSCHNITTE): string | undefined {
    return aenderungenVon(id, abschnitte)[0]?.version;
}

/** SemVer-Vergleich für «X.Y.Z»; negativ, wenn a älter ist. */
export function vergleiche(a: string, b: string): number {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
    return 0;
}

/**
 * SemVer streng: Wer «Übernahme nötig» veröffentlicht, erhöht ab 1.0.0 die Hauptversion, vorher die zweite Stelle
 * (0.x: Minor gilt als Bruch). Gibt die Versionen zurück, die gegen die Regel verstossen.
 */
export function semverVerstoesse(abschnitte: VersionsAbschnitt[] = ABSCHNITTE): string[] {
    const versionen = abschnitte.filter((a) => /^\d+\.\d+\.\d+$/.test(a.version));
    const fehler: string[] = [];
    versionen.forEach((a, i) => {
        const vorher = versionen[i + 1];
        if (!vorher || !a.eintraege.some((e) => e.uebernahme)) return;
        const [ma, mi] = a.version.split('.').map(Number);
        const [vma, vmi] = vorher.version.split('.').map(Number);
        const ok = vma >= 1 ? ma > vma : ma > vma || mi > vmi;
        if (!ok) fehler.push(a.version);
    });
    return fehler;
}
