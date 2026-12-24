/**
 * Weiterleitung `/core/…` → Testhost von EduKSX-Core (#129, Core #108), damit die Test-UI «Core» die echten
 * Endpunkte ohne CORS ansprechen kann. Nur lokal (GUI_TESTER_ENV=local) und nur zu Adressen auf diesem Rechner
 * (localhost, 127.0.0.1, ::1); Vorgabe http://127.0.0.1:8000, ändern mit EDUKSX_CORE_URL.
 * Weitergegeben werden nur Methode, Pfad, Abfrage, Inhalt (höchstens 64 kB) und die Kopfzeilen Accept, Content-Type
 * und X-Requested-With – keine Cookies.
 */
import { request } from 'node:http';

const LOKAL = new Set(['localhost', '127.0.0.1', '[::1]']);
const KOPF = ['accept', 'content-type', 'x-requested-with'];

/** Ziel aus EDUKSX_CORE_URL oder null, wenn es nicht auf diesem Rechner liegt. */
export function coreZiel(roh = process.env.EDUKSX_CORE_URL ?? 'http://127.0.0.1:8000') {
    try {
        const u = new URL(roh);
        if (u.protocol !== 'http:' || !LOKAL.has(u.hostname)) return null;
        return u;
    } catch {
        return null;
    }
}

/** `rechner`: eigener Rechner aus Sicht des Containers (#271); die Verbindung geht dorthin, der Host der Anfrage bleibt lokal. */
export async function coreWeiterleiten(req, res, ziel, pfad, suche, rechner = null) {
    const teile = [];
    let groesse = 0;
    for await (const t of req) {
        groesse += t.length;
        if (groesse > 64_000) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            return res.end(JSON.stringify({ title: 'Anfrage zu gross', detail: 'Anfrage zu gross.' }));
        }
        teile.push(t);
    }
    const kopf = Object.fromEntries(KOPF.filter((k) => req.headers[k]).map((k) => [k, req.headers[k]]));
    if (rechner) kopf.host = ziel.host;
    const basis = ziel.pathname.replace(/\/+$/, '');
    await new Promise((fertig) => {
        const weiter = request(
            { hostname: rechner ?? ziel.hostname.replace(/^\[|\]$/g, ''), port: ziel.port || 80, method: req.method, path: `${basis}${pfad}${suche}`, headers: kopf, timeout: 30_000 },
            (antwort) => {
                const typ = antwort.headers['content-type'] ?? 'application/json; charset=utf-8';
                res.writeHead(antwort.statusCode ?? 502, { 'Content-Type': typ, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
                antwort.pipe(res);
                antwort.on('end', fertig);
            },
        );
        const fehler = () => {
            if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/problem+json; charset=utf-8' });
            res.end(JSON.stringify({ title: 'Core nicht erreichbar', detail: `Core-Testhost unter ${ziel.origin} nicht erreichbar. In EduKSX-Core «bash tests/dienste/testplattform.sh ui» starten.` }));
            fertig();
        };
        weiter.on('timeout', () => weiter.destroy());
        weiter.on('error', fehler);
        weiter.end(Buffer.concat(teile));
    });
}
