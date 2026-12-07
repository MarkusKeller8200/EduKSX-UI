#!/usr/bin/env node
/**
 * GUI-Tester von EduKSX-UI (#82) – kleiner Server ohne Framework.
 *
 *   GUI_TESTER_ENV=local (Vorgabe)  nur auf 127.0.0.1, prüft localhost/*.localhost/*.test und GUI_TESTER_ZIELE
 *   GUI_TESTER_ENV=dev              DEV-System hinter Cloudflare Access bzw. eigenem Schutz, nur GUI_TESTER_ZIELE
 *   alles andere (prod, test …)     Start verweigert
 *
 * Seiten:  /            gebaute Testseite (dist-site) mit Hauptmenü; der GUI-Tester ist dort die Seite #/gui-tester (#97)
 *          /testseite/  dieselbe Testseite als Prüfziel, damit die Regeln an den Bausteinen live geprüft werden können
 *          /api/…       Katalog, Prüfung, Berichte, Stand für das Hauptmenü
 */
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { berichtSchreiben, issueLink, zaehlen } from './lib/bericht.mjs';
import { fuerOberflaeche, Hinweis } from './lib/fehler.mjs';
import { katalog } from './lib/regeln.mjs';
import { coreWeiterleiten, coreZiel } from './lib/core-proxy.mjs';
import { umgebungPruefen, zielErlaubt } from './lib/umgebung.mjs';

const HIER = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HIER, '..');
const BERICHTE = resolve(process.env.GUI_TESTER_BERICHTE ?? join(HIER, 'berichte'));

let umgebung;
try {
    umgebung = umgebungPruefen();
} catch (e) {
    console.error(e.message);
    process.exit(1);
}

/** Testhost von EduKSX-Core für die Test-UI «Core» (#129), nur lokal */
const CORE = umgebung === 'local' ? coreZiel() : null;

const PORT = Number(process.env.GUI_TESTER_PORT ?? 4180);
const HOST = umgebung === 'local' ? '127.0.0.1' : (process.env.GUI_TESTER_BIND ?? '0.0.0.0');

const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };

/** Statische Wurzeln: Pfad-Präfix → Ordner. */
const WURZELN = [
    ['/berichte/', BERICHTE],
    ['/testseite/', join(REPO, 'dist-site')],
    ['/', join(REPO, 'dist-site')],
];

const SICHERHEIT = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
    'Cross-Origin-Opener-Policy': 'same-origin',
};

function senden(res, status, body, typ = 'application/json; charset=utf-8', extra = {}) {
    res.writeHead(status, { 'Content-Type': typ, 'Cache-Control': 'no-store', ...SICHERHEIT, ...extra });
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function statisch(req, res, pfad) {
    for (const [praefix, ordner] of WURZELN) {
        if (!pfad.startsWith(praefix)) continue;
        let rel = decodeURIComponent(pfad.slice(praefix.length));
        if (rel === '' || rel.endsWith('/')) rel += 'index.html';
        const datei = normalize(join(ordner, rel));
        if (!datei.startsWith(ordner + sep) && datei !== ordner) return senden(res, 403, { fehler: 'Pfad nicht erlaubt.' });
        if (!existsSync(datei) || !statSync(datei).isFile()) {
            if (praefix !== '/berichte/') return senden(res, 404, 'Testseite nicht gebaut: im Repo «npm run site:build» ausführen (das Startskript macht das).', 'text/plain; charset=utf-8');
            continue;
        }
        const extra = praefix === '/berichte/' ? { 'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'" } : {};
        return senden(res, 200, readFileSync(datei), TYPEN[extname(datei)] ?? 'application/octet-stream', extra);
    }
    return senden(res, 404, { fehler: 'Nicht gefunden.' });
}

async function lesenJson(req) {
    let roh = '';
    for await (const teil of req) {
        roh += teil;
        if (roh.length > 64_000) throw new Hinweis('Anfrage zu gross.');
    }
    try {
        return JSON.parse(roh || '{}');
    } catch {
        throw new Hinweis('Anfrage ist kein gültiges JSON.');
    }
}

/** Eine Prüfung zur Zeit; Stand für die Oberfläche. */
let auftrag = null;

/** Auf DEV darf der Tester seine eigene Testseite prüfen: öffentlicher Host → intern 127.0.0.1. */
function intern(adresse) {
    const u = new URL(adresse);
    const oeffentlich = (process.env.GUI_TESTER_PUBLIC_HOST ?? '').toLowerCase();
    if (umgebung === 'dev' && oeffentlich && u.hostname.toLowerCase() === oeffentlich && u.pathname.startsWith('/testseite/')) {
        return `http://127.0.0.1:${PORT}${u.pathname}${u.search}`;
    }
    return u.href;
}

function navigationErlaubt(adresse) {
    try {
        const u = new URL(adresse);
        if (u.hostname === '127.0.0.1' && Number(u.port) === PORT && u.pathname.startsWith('/testseite/')) return true;
    } catch {
        return false;
    }
    return zielErlaubt(adresse, umgebung).ok;
}

async function pruefungStarten(adresse) {
    const { pruefen } = await import('./lib/pruefen.mjs');
    const jetzt = new Date();
    const zeit = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', dateStyle: 'medium', timeStyle: 'medium' }).format(jetzt);
    const stempel = jetzt.toISOString().replace(/[:T]/g, '-').slice(0, 19);
    const id = `${stempel}_${new URL(adresse).host.replace(/[^\w.-]/g, '_')}`;
    const ordner = join(BERICHTE, id);
    mkdirSync(ordner, { recursive: true });
    auftrag = { id, adresse, status: 'laeuft', schritt: 'Start', anteil: 0, fehler: null };
    try {
        const { ergebnisse, laeufe, fotos } = await pruefen(intern(adresse), ordner, (schritt, anteil) => Object.assign(auftrag, { schritt, anteil }), navigationErlaubt);
        const bericht = { id, adresse, zeit, umgebung, ergebnisse, laeufe, fotos, hand: {}, zaehler: zaehlen(ergebnisse) };
        berichtSchreiben(ordner, bericht);
        Object.assign(auftrag, { status: 'fertig', anteil: 1, schritt: 'Fertig' });
    } catch (e) {
        const chromiumFehlt = /Executable doesn't exist|playwright install/i.test(String(e?.message ?? ''));
        if (!chromiumFehlt) console.error(e);
        Object.assign(auftrag, {
            status: 'fehler',
            fehler: chromiumFehlt
                ? 'Chromium fehlt: im Ordner gui-tester «npx playwright install chromium» ausführen (das Startskript macht das).'
                : 'Prüfung abgebrochen. Details im Fenster des GUI-Testers.',
        });
    }
}

/** Stand für das Hauptmenü: Paketversion, Branch, Commit und die letzten Berichte (#97). */
function git(...a) {
    try { return execFileSync('git', a, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
}
function info() {
    const version = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).version;
    const berichte = existsSync(BERICHTE)
        ? readdirSync(BERICHTE).filter((id) => /^[\w.-]+$/.test(id) && existsSync(join(BERICHTE, id, 'bericht.json'))).sort().reverse().slice(0, 10)
            .map((id) => { const b = berichtLaden(id); return { id, adresse: b.adresse, zeit: b.zeit, zaehler: b.zaehler }; })
        : [];
    return { umgebung, version, branch: git('branch', '--show-current'), commit: git('rev-parse', '--short', 'HEAD'), berichte, core: CORE ? CORE.origin : null };
}

function berichtLaden(id) {
    if (!/^[\w.-]+$/.test(id)) throw new Hinweis('Ungültige Kennung.');
    const datei = join(BERICHTE, id, 'bericht.json');
    if (!existsSync(datei)) throw new Hinweis('Bericht nicht gefunden.');
    return JSON.parse(readFileSync(datei, 'utf8'));
}

const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
    const pfad = url.pathname;
    try {
        if (CORE && pfad.startsWith('/core/')) return await coreWeiterleiten(req, res, CORE, pfad.slice('/core'.length), url.search);
        if (req.method === 'GET' && pfad === '/api/katalog') return senden(res, 200, { ...katalog(), umgebung });
        if (req.method === 'GET' && pfad === '/api/info') return senden(res, 200, info());
        if (req.method === 'GET' && (pfad === '/tester' || pfad === '/tester/')) return senden(res, 302, '', 'text/plain', { Location: '/#/gui-tester' });
        if (req.method === 'GET' && pfad === '/api/stand') return senden(res, 200, auftrag ?? { status: 'leer' });
        if (req.method === 'POST' && pfad === '/api/pruefen') {
            if (req.headers['content-type']?.split(';')[0] !== 'application/json') return senden(res, 415, { fehler: 'JSON erwartet.' });
            if (auftrag?.status === 'laeuft') return senden(res, 409, { fehler: 'Es läuft schon eine Prüfung.' });
            const { adresse } = await lesenJson(req);
            const roh = String(adresse ?? '');
            const eigene = (() => { try { const u = new URL(roh); return u.hostname.toLowerCase() === (process.env.GUI_TESTER_PUBLIC_HOST ?? '').toLowerCase() && u.pathname.startsWith('/testseite/'); } catch { return false; } })();
            const ziel = eigene ? { ok: true } : zielErlaubt(roh, umgebung);
            if (!ziel.ok) return senden(res, 400, { fehler: ziel.grund });
            pruefungStarten(new URL(adresse).href);
            return senden(res, 202, { ok: true });
        }
        const m = pfad.match(/^\/api\/bericht\/([\w.-]+)$/);
        if (m && req.method === 'GET') return senden(res, 200, berichtLaden(m[1]));
        if (m && req.method === 'PUT') {
            if (req.headers['content-type']?.split(';')[0] !== 'application/json') return senden(res, 415, { fehler: 'JSON erwartet.' });
            const bericht = berichtLaden(m[1]);
            const { hand } = await lesenJson(req);
            bericht.hand = Object.fromEntries(Object.entries(hand ?? {}).filter(([k, v]) => /^[\w-]+$/.test(k) && typeof v === 'boolean'));
            bericht.zaehler = zaehlen(bericht.ergebnisse, bericht.hand);
            berichtSchreiben(join(BERICHTE, m[1]), bericht);
            return senden(res, 200, bericht);
        }
        const l = pfad.match(/^\/api\/bericht\/([\w.-]+)\/issue$/);
        if (l && req.method === 'GET') return senden(res, 200, { link: issueLink(berichtLaden(l[1]), url.searchParams.get('repo') ?? undefined) });
        if (req.method === 'GET' || req.method === 'HEAD') return statisch(req, res, pfad);
        return senden(res, 405, { fehler: 'Methode nicht erlaubt.' });
    } catch (e) {
        return senden(res, e instanceof Hinweis ? 400 : 500, { fehler: fuerOberflaeche(e) });
    }
});

mkdirSync(BERICHTE, { recursive: true });
server.listen(PORT, HOST, () => {
    console.log(`GUI-Tester (${umgebung}) läuft: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/`);
    console.log(`Berichte: ${BERICHTE}`);
    if (CORE) console.log(`Core-Testhost: /core/ → ${CORE.origin} (EDUKSX_CORE_URL)`);
});
