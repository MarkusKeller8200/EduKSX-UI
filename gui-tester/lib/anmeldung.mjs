// Anmeldung der App auf DEV (statt Basic Auth in Traefik): Passwort-Hash aus der Umgebung, Sitzung als signiertes
// Cookie, Sperre nach zu vielen Fehlversuchen. Ohne Abhängigkeit (node:crypto).
//
//   DEV_BENUTZER        Benutzername (Vorgabe markus)
//   DEV_PASSWORT_HASH   scrypt-Hash, erzeugt mit «node lib/anmeldung.mjs hash» (liest das Passwort von stdin)
//   DEV_SITZUNG_TAGE    Gültigkeit der Sitzung in Tagen (Vorgabe 7)
//
// Das Geheimnis für die Signatur leitet sich aus dem Hash ab: Wer das Passwort ändert, meldet alle Sitzungen ab.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const COOKIE = 'eduksx_dev_sitzung';
const PARAMS = { N: 16384, r: 8, p: 1 };

/** Passwort → «scrypt:N:r:p:salz:hash» (Base64) */
export function hashErzeugen(passwort, salz = randomBytes(16)) {
    const h = scryptSync(String(passwort).normalize('NFC'), salz, 32, PARAMS);
    return `scrypt:${PARAMS.N}:${PARAMS.r}:${PARAMS.p}:${salz.toString('base64')}:${h.toString('base64')}`;
}

/** Prüft ein Passwort gegen einen Hash, zeitkonstant. */
export function passwortPruefen(passwort, hash) {
    const teile = String(hash ?? '').split(':');
    if (teile.length !== 6 || teile[0] !== 'scrypt') return false;
    const [, N, r, p, salz, soll] = teile;
    const sollBuf = Buffer.from(soll, 'base64');
    if (sollBuf.length !== 32) return false;
    const ist = scryptSync(String(passwort ?? '').normalize('NFC'), Buffer.from(salz, 'base64'), 32, { N: Number(N), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024 });
    return timingSafeEqual(ist, sollBuf);
}

const gleich = (a, b) => {
    const x = Buffer.from(String(a));
    const y = Buffer.from(String(b));
    return x.length === y.length && timingSafeEqual(x, y);
};

/** Einstellungen aus der Umgebung; null = Anmeldung aus. Auf DEV ist sie Pflicht. */
export function anmeldungEinstellungen(umgebung, env = process.env) {
    const hash = (env.DEV_PASSWORT_HASH ?? '').trim();
    if (!hash) {
        if (umgebung === 'dev') throw new Error('DEV_PASSWORT_HASH fehlt: Auf DEV läuft die App nur mit Anmeldung (gui-tester/deploy/server/passwort.sh).');
        return null;
    }
    if (!hash.startsWith('scrypt:') || hash.split(':').length !== 6) throw new Error('DEV_PASSWORT_HASH hat ein unbekanntes Format (erwartet «scrypt:…», siehe passwort.sh).');
    const tage = Number(env.DEV_SITZUNG_TAGE ?? 7);
    return {
        benutzer: (env.DEV_BENUTZER ?? 'markus').trim() || 'markus',
        hash,
        geheimnis: createHmac('sha256', 'eduksx-ui-sitzung').update(hash).digest(),
        dauerMs: (Number.isFinite(tage) && tage > 0 ? Math.min(tage, 30) : 7) * 86_400_000,
    };
}

const signieren = (e, text) => createHmac('sha256', e.geheimnis).update(text).digest('base64url');

/** Wert des Cookies: benutzer.ablauf.signatur */
export function sitzungErstellen(e, jetzt = Date.now()) {
    const text = `${Buffer.from(e.benutzer).toString('base64url')}.${jetzt + e.dauerMs}`;
    return `${text}.${signieren(e, text)}`;
}

/** Benutzer der gültigen Sitzung oder null */
export function sitzungPruefen(e, wert, jetzt = Date.now()) {
    const teile = String(wert ?? '').split('.');
    if (teile.length !== 3) return null;
    const text = `${teile[0]}.${teile[1]}`;
    if (!gleich(signieren(e, text), teile[2])) return null;
    if (!(Number(teile[1]) > jetzt)) return null;
    const benutzer = Buffer.from(teile[0], 'base64url').toString();
    return benutzer === e.benutzer ? benutzer : null;
}

export function cookieLesen(kopf, name = COOKIE) {
    for (const teil of String(kopf ?? '').split(';')) {
        const i = teil.indexOf('=');
        if (i > 0 && teil.slice(0, i).trim() === name) return teil.slice(i + 1).trim();
    }
    return null;
}

export function cookieSetzen(wert, maxAlterS, sicher = true) {
    return `${COOKIE}=${wert}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAlterS}${sicher ? '; Secure' : ''}`;
}

/** Zugangsdaten prüfen (Benutzer und Passwort beide, zeitkonstant). */
export function zugangPruefen(e, benutzer, passwort) {
    const benutzerOk = gleich(String(benutzer ?? '').trim().toLowerCase(), e.benutzer.toLowerCase());
    const passwortOk = passwortPruefen(passwort, e.hash);
    return benutzerOk && passwortOk;
}

/** Sperre nach Fehlversuchen: je Adresse 5 in 15 Minuten, insgesamt 30 in 15 Minuten. */
export function sperreErstellen({ jeAdresse = 5, gesamt = 30, fensterMs = 15 * 60_000 } = {}) {
    const versuche = new Map();
    let alle = [];
    const frisch = (liste, jetzt) => liste.filter((t) => jetzt - t < fensterMs);
    return {
        /** Sekunden bis zum nächsten erlaubten Versuch, 0 = frei */
        warten(adresse, jetzt = Date.now()) {
            alle = frisch(alle, jetzt);
            const eigene = frisch(versuche.get(adresse) ?? [], jetzt);
            versuche.set(adresse, eigene);
            const voll = eigene.length >= jeAdresse ? eigene : alle.length >= gesamt ? alle : null;
            return voll ? Math.ceil((fensterMs - (jetzt - voll[0])) / 1000) : 0;
        },
        fehlschlag(adresse, jetzt = Date.now()) {
            versuche.set(adresse, [...frisch(versuche.get(adresse) ?? [], jetzt), jetzt]);
            alle.push(jetzt);
        },
        erfolg(adresse) {
            versuche.delete(adresse);
        },
    };
}

// «node lib/anmeldung.mjs hash»: Passwort von stdin lesen (nicht als Argument, damit es nicht in der Shell-Historie
// landet), Hash ausgeben.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv[2] === 'hash') {
    let roh = '';
    for await (const t of process.stdin) roh += t;
    const passwort = roh.replace(/\r?\n$/, '');
    if (passwort.length < 12) {
        console.error('Passwort zu kurz (mindestens 12 Zeichen).');
        process.exit(1);
    }
    console.log(hashErzeugen(passwort));
}
