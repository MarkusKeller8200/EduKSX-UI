/**
 * GUI-Prototypen (#132, KONZEPT-BAUSTEINE §6, DS13/DS25): Versionen, Status, Wünsche und Überarbeitung je Baustein.
 *
 * Ablauf je Version: Entwicklung → Prüfung → Freigegeben (Prüfung kann mit Bemerkung zurück an Entwicklung).
 * Höchstens eine offene Version; bei einer Freigabe wird die vorher freigegebene «abgelöst». Zu überarbeiten ist ein
 * Modul nur bei «Übernahme nötig» (#420): Die Punkte leitet die App aus dem CHANGELOG ab (site/src/uebernahmen.ts),
 * gespeichert wird nur, was abgehakt ist (`uebernahmen`).
 *
 * Gespeichert wird je Baustein ein Datensatz (gleiche Form wie site/src/stand.json) in einer SQLite-Datei. Ein leerer
 * Speicher übernimmt beim ersten Start die Ausgangslage aus stand.json.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Hinweis } from './fehler.mjs';

export const STATUS = ['entwicklung', 'pruefung', 'freigegeben', 'abgeloest'];
/** Art der Änderung → welche Stelle der Paketversion steigt (DS36, KONZEPT-BAUSTEINE §6.10). */
export const ARTEN = { korrektur: 'Korrektur (Patch)', erweiterung: 'Erweiterung (Minor)', uebernahme: 'Übernahme nötig (Major)' };
export const AKTIONEN = { pruefen: ['entwicklung', 'pruefung'], zurueck: ['pruefung', 'entwicklung'], freigeben: ['pruefung', 'freigegeben'] };

const SCHLUESSEL = /^[a-z0-9][a-z0-9-]{0,59}$/;
const MAX_DATENSAETZE = 200;

/** Datum wie in stand.json: TT.MM.JJJJ (Zürich). */
export function heute(d = new Date()) {
    return new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
}

export function schluesselPruefen(key) {
    if (typeof key !== 'string' || !SCHLUESSEL.test(key)) throw new Hinweis('Ungültiger Baustein.');
    return key;
}

function text(wert, name, { pflicht = false, max = 1000 } = {}) {
    const t = typeof wert === 'string' ? wert.trim() : '';
    if (pflicht && !t) throw new Hinweis(`${name} fehlt.`);
    if (t.length > max) throw new Hinweis(`${name} ist zu lang (höchstens ${max} Zeichen).`);
    return t;
}

/**
 * Keine Versionsnummer je Baustein (DS36): Ein Stand hat nur einen Schlüssel (`stand-<n>`, ältere Einträge «1.0.0»).
 * Angezeigt wird «Stand vom <Datum>»; welche Paketversion die Änderung bringt, steht im CHANGELOG («geändert in»).
 */
export function artPruefen(art) {
    const a = art === 'neu' ? 'uebernahme' : art;
    if (!(a in ARTEN)) throw new Hinweis('Art der Änderung: Korrektur, Erweiterung oder Übernahme nötig.');
    return a;
}

export const naechsterStand = (r) => `stand-${r.versionen.length + 1}`;

/** Anzeige eines Stands: «Stand vom TT.MM.JJJJ» (erster Schritt im Verlauf), sonst «Ausgangslage». */
export const standName = (v) => (v.verlauf?.[0]?.datum ? `Stand vom ${v.verlauf[0].datum}` : 'Ausgangslage');

/** Ausgangslage eines Bausteins ohne Eintrag: in Entwicklung (der bestehende Baustein). */
export function ausgangslage() {
    return {
        versionen: [{ version: 'stand-1', status: 'entwicklung', aenderungen: 'Ausgangslage: bestehender Baustein.', issues: [], verlauf: [] }],
        wuensche: [],
    };
}

function vollstaendig(r) {
    return { versionen: [], wuensche: [], ...structuredClone(r) };
}

export const offeneVersion = (r) => r.versionen.find((v) => v.status === 'entwicklung' || v.status === 'pruefung');

/** Neue Version in «Entwicklung» (nur, wenn keine offen ist); gewählte offene Wünsche werden ihr zugeordnet. */
export function versionAnlegen(record, { art, aenderungen, wuensche = [], issues = [], person, datum = heute() }) {
    const r = vollstaendig(record);
    const offen = offeneVersion(r);
    if (offen) throw new Hinweis(`${standName(offen)} ist noch offen. Erst freigeben, dann einen neuen Stand anlegen.`);
    const a = artPruefen(art);
    const version = naechsterStand(r);
    const bemerkung = text(aenderungen, 'Beschreibung der Änderung', { pflicht: true });
    const ids = new Set(Array.isArray(wuensche) ? wuensche.map(String) : []);
    r.versionen.push({
        version,
        art: a,
        status: 'entwicklung',
        aenderungen: bemerkung,
        issues: (Array.isArray(issues) ? issues : []).map(Number).filter((n) => Number.isInteger(n) && n > 0),
        verlauf: [{ datum, person, status: 'entwicklung', bemerkung }],
    });
    r.wuensche = r.wuensche.map((w) => (ids.has(w.id) && !w.version ? { ...w, version } : w));
    return r;
}

/** Status der offenen Version: pruefen (→ Prüfung), zurueck (→ Entwicklung, Bemerkung Pflicht), freigeben. */
export function statusWechseln(record, { aktion, bemerkung, person, datum = heute() }) {
    const r = vollstaendig(record);
    const schritt = AKTIONEN[aktion];
    if (!schritt) throw new Hinweis('Unbekannter Schritt.');
    const v = offeneVersion(r);
    if (!v || v.status !== schritt[0]) {
        throw new Hinweis(v ? `${standName(v)} ist in «${v.status === 'pruefung' ? 'Prüfung' : 'Entwicklung'}» – dieser Schritt passt nicht.` : 'Keine offene Version.');
    }
    const b = text(bemerkung, 'Bemerkung', { pflicht: aktion === 'zurueck' });
    if (aktion === 'freigeben') {
        for (const alt of r.versionen) if (alt.status === 'freigegeben') alt.status = 'abgeloest';
    }
    v.status = schritt[1];
    v.verlauf.push({ datum, person, status: schritt[1], bemerkung: b });
    return r;
}

/**
 * Sammelfreigabe (#351): gibt den offenen Stand mehrerer Bausteine frei. Wer noch in «Entwicklung» ist, geht zuerst zur
 * Prüfung; beide Schritte stehen im Verlauf. Ein Baustein, der nicht freigegeben werden kann, hält die anderen nicht auf.
 */
export function mehrereFreigeben(ablage, { bausteine, bemerkung, person, datum = heute() }) {
    if (!Array.isArray(bausteine) || bausteine.length === 0) throw new Hinweis('Kein Baustein gewählt.');
    if (bausteine.length > MAX_DATENSAETZE) throw new Hinweis('Zu viele Bausteine.');
    const keys = [...new Set(bausteine.map(schluesselPruefen))];
    const b = text(bemerkung, 'Bemerkung');
    const stand = {};
    const fehler = [];
    for (const key of keys) {
        try {
            let r = ablage.holen(key);
            if (offeneVersion(r)?.status === 'entwicklung') r = statusWechseln(r, { aktion: 'pruefen', bemerkung: b, person, datum });
            r = statusWechseln(r, { aktion: 'freigeben', bemerkung: b, person, datum });
            stand[key] = ablage.speichern(key, r);
        } catch (e) {
            if (!(e instanceof Hinweis)) throw e;
            fehler.push({ key, text: e.message });
        }
    }
    return { stand, fehler };
}

export function wunschErfassen(record, { text: wunsch, person, datum = heute(), id }) {
    const r = vollstaendig(record);
    r.wuensche.push({ id: id ?? `w${Date.now().toString(36)}`, text: text(wunsch, 'Wunsch', { pflicht: true, max: 2000 }), person, datum });
    return r;
}

/** Schlüssel einer Änderung mit «Übernahme nötig»: Paketversion und Baustein (site/src/uebernahmen.ts). */
const AENDERUNG = /^\d+\.\d+\.\d+\/[a-z0-9][a-z0-9-]{0,63}$/;
const MAX_PUNKTE = 200;

/**
 * Übernahmen abhaken oder wieder öffnen (#420), einzeln oder gesammelt: `punkte` = [{ key, modul, aenderung }].
 * Zuerst wird alles geprüft, dann gespeichert; ein ungültiger Punkt ändert nichts. Schon Abgehaktes behält Datum und Person.
 * @returns { [key]: Datensatz } – nur die betroffenen Bausteine
 */
export function uebernahmenAbhaken(ablage, { punkte, erledigt = true, person, datum = heute(), module = [] }) {
    if (!Array.isArray(punkte) || punkte.length === 0) throw new Hinweis('Keine Änderung gewählt.');
    if (punkte.length > MAX_PUNKTE) throw new Hinweis('Zu viele Änderungen auf einmal.');
    const stand = {};
    for (const p of punkte) {
        const key = schluesselPruefen(p?.key);
        if (!module.includes(p.modul)) throw new Hinweis('Unbekanntes Modul.');
        if (typeof p.aenderung !== 'string' || !AENDERUNG.test(p.aenderung)) throw new Hinweis('Ungültige Änderung.');
        const r = (stand[key] ??= vollstaendig(ablage.holen(key)));
        const liste = r.uebernahmen ?? [];
        const gleich = (u) => u.modul === p.modul && u.aenderung === p.aenderung;
        if (!erledigt) r.uebernahmen = liste.filter((u) => !gleich(u));
        else if (!liste.some(gleich)) r.uebernahmen = [...liste, { modul: p.modul, aenderung: p.aenderung, erledigtAm: datum, erledigtVon: person }];
    }
    for (const [key, r] of Object.entries(stand)) ablage.speichern(key, r);
    return stand;
}

/** JSON-Datei aus dem Repo, z. B. «Verwendet in» je Baustein (site/src/verwendung.json, #134); fehlt sie, ist das Ergebnis leer. */
export function verwendungLaden(datei) {
    if (!datei || !existsSync(datei)) return {};
    try {
        return JSON.parse(readFileSync(datei, 'utf8'));
    } catch {
        return {};
    }
}

/**
 * Nur Lesen (#406): Auf dem eigenen Rechner gilt immer der Stand aus stand.json, ohne Datenbank; freigegeben wird auf
 * dem DEV-Server. Eingeschaltet mit `GUI_PROTOTYP_NUR_LESEN=ja` (docker/compose.lokal.yaml, start.ps1, start.sh).
 */
export const nurLesen = (env = process.env) => env.GUI_PROTOTYP_NUR_LESEN === 'ja';

/** Stand aus stand.json ohne Datenbank, nur zum Ansehen. */
export function standLesen(startDatei) {
    const stand = Object.fromEntries(Object.entries(JSON.parse(readFileSync(startDatei, 'utf8'))).filter(([key]) => SCHLUESSEL.test(key)));
    return { alle: () => structuredClone(stand) };
}

/**
 * SQLite-Speicher (node:sqlite, ab Node 22.13 ohne Schalter). Ein Datensatz je Baustein als JSON.
 * Wirft beim Öffnen einen verständlichen Fehler, wenn Node zu alt ist.
 */
export async function ablageOeffnen(datei, startDatei) {
    let DatabaseSync;
    try {
        ({ DatabaseSync } = await import('node:sqlite'));
    } catch {
        throw new Error(`GUI-Prototypen: SQLite fehlt in Node ${process.versions.node}. Nötig ist Node 22.13 oder neuer.`);
    }
    mkdirSync(dirname(datei), { recursive: true });
    const db = new DatabaseSync(datei);
    db.exec('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS stand (key TEXT PRIMARY KEY, daten TEXT NOT NULL, geaendert TEXT NOT NULL)');
    const anzahl = db.prepare('SELECT COUNT(*) AS n FROM stand').get().n;
    if (anzahl === 0 && startDatei && existsSync(startDatei)) {
        const start = JSON.parse(readFileSync(startDatei, 'utf8'));
        const neu = db.prepare('INSERT INTO stand (key, daten, geaendert) VALUES (?, ?, ?)');
        for (const [key, r] of Object.entries(start)) if (SCHLUESSEL.test(key)) neu.run(key, JSON.stringify(r), new Date().toISOString());
    }
    // Bis #420 merkte jede Freigabe alle Moduldateien vor; diese Liste entfällt (nachlesbar in der Git-Historie von stand.json).
    db.exec("UPDATE stand SET daten = json_remove(daten, '$.ueberarbeiten') WHERE json_type(daten, '$.ueberarbeiten') IS NOT NULL");
    const lesen = db.prepare('SELECT daten FROM stand WHERE key = ?');
    const schreiben = db.prepare('INSERT INTO stand (key, daten, geaendert) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET daten = excluded.daten, geaendert = excluded.geaendert');
    return {
        alle() {
            return Object.fromEntries(db.prepare('SELECT key, daten FROM stand ORDER BY key').all().map((z) => [z.key, JSON.parse(z.daten)]));
        },
        holen(key) {
            const z = lesen.get(schluesselPruefen(key));
            return z ? JSON.parse(z.daten) : ausgangslage();
        },
        speichern(key, r) {
            schluesselPruefen(key);
            if (!lesen.get(key) && db.prepare('SELECT COUNT(*) AS n FROM stand').get().n >= MAX_DATENSAETZE) throw new Hinweis('Zu viele Bausteine.');
            schreiben.run(key, JSON.stringify(r), new Date().toISOString());
            return r;
        },
        schliessen() {
            db.close();
        },
    };
}
