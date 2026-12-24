// @ts-expect-error – .mjs ohne Typen
import { ANSICHTEN, BEREICHE, REGELN } from '../gui-tester/lib/regeln.mjs';
// @ts-expect-error – .mjs ohne Typen
import { bindAdresse, browserAngaben, eigenerRechner, umgebungPruefen, zielErlaubt } from '../gui-tester/lib/umgebung.mjs';
// @ts-expect-error – .mjs ohne Typen
import { esc, issueLink, zaehlen } from '../gui-tester/lib/bericht.mjs';
// @ts-expect-error – .mjs ohne Typen
import { Hinweis, fuerOberflaeche, ladefehler } from '../gui-tester/lib/fehler.mjs';

type Regel = { id: string; bereich: string; art: string; schwere: string; titel: string; quelle: string };

describe('GUI-Tester (#82)', () => {
    it('Regelkatalog: eindeutige Kennungen, Bereich, Prüfart, Quelle', () => {
        const ids = (REGELN as Regel[]).map((r) => r.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const r of REGELN as Regel[]) {
            expect(Object.keys(BEREICHE), r.id).toContain(r.bereich);
            expect(['auto', 'hand'], r.id).toContain(r.art);
            expect(['fehler', 'warnung'], r.id).toContain(r.schwere);
            expect(r.quelle.length, r.id).toBeGreaterThan(3);
        }
        expect(ANSICHTEN.map((a: { id: string }) => a.id)).toEqual(['handy-hoch', 'handy-quer', 'tablet-hoch', 'tablet-quer', 'desktop-optimiert', 'desktop-breit', 'desktop-voll']);
    });

    it('hört lokal nur auf diesem Rechner, ausser im Container (#269)', () => {
        expect(bindAdresse('local', {})).toBe('127.0.0.1');
        expect(bindAdresse('local', { GUI_TESTER_BIND: '0.0.0.0' })).toBe('0.0.0.0');
        expect(bindAdresse('dev', {})).toBe('0.0.0.0');
    });

    it('startet nur lokal oder auf DEV, nie PROD oder TEST', () => {
        expect(umgebungPruefen({})).toBe('local');
        expect(umgebungPruefen({ GUI_TESTER_ENV: 'dev', GUI_TESTER_PUBLIC_HOST: 'ui-dev.markussx.ch' })).toBe('dev');
        for (const env of ['prod', 'production', 'test', 'staging', '']) {
            expect(() => umgebungPruefen({ GUI_TESTER_ENV: env || 'x' })).toThrow();
        }
        expect(() => umgebungPruefen({ GUI_TESTER_ENV: 'dev' })).toThrow(/PUBLIC_HOST/);
        expect(() => umgebungPruefen({ GUI_TESTER_ENV: 'dev', GUI_TESTER_PUBLIC_HOST: 'ui.markussx.ch' })).toThrow(/kein DEV-Host/);
        expect(() => umgebungPruefen({ GUI_TESTER_ENV: 'dev', GUI_TESTER_PUBLIC_HOST: 'ui-dev.test.markussx.ch' })).toThrow();
    });

    it('prüft nur erlaubte Ziele (kein Sprungbrett)', () => {
        expect(zielErlaubt('http://localhost:8000/', 'local', {}).ok).toBe(true);
        expect(zielErlaubt('http://glossary.localhost/', 'local', {}).ok).toBe(true);
        expect(zielErlaubt('https://example.com/', 'local', {}).ok).toBe(false);
        expect(zielErlaubt('http://localhost:8000/', 'dev', {}).ok).toBe(false);
        expect(zielErlaubt('https://glossary-dev.markussx.ch/', 'dev', { GUI_TESTER_ZIELE: 'glossary-dev.markussx.ch' }).ok).toBe(true);
        expect(zielErlaubt('https://glossary.markussx.ch/', 'dev', { GUI_TESTER_ZIELE: 'glossary-dev.markussx.ch' }).ok).toBe(false);
        expect(zielErlaubt('https://glossary-prod.markussx.ch/', 'local', { GUI_TESTER_ZIELE: 'glossary-prod.markussx.ch' }).ok).toBe(false);
        expect(zielErlaubt('file:///etc/passwd', 'local', {}).ok).toBe(false);
        expect(zielErlaubt('http://user:pw@localhost/', 'local', {}).ok).toBe(false);
    });

    it('Bericht maskiert Texte und baut einen Issue-Link nur für «Owner/Repo»', () => {
        expect(esc('<img onerror=x>"')).toBe('&lt;img onerror=x&gt;&quot;');
        const ergebnisse = { sprache: { status: 'fehler', funde: [{ ansicht: 'handy-hoch', schema: 'hell', detail: 'lang fehlt' }] } };
        const bericht = { id: 'x', adresse: 'http://localhost:8000/', zeit: 'jetzt', ergebnisse, hand: { tastatur: false }, zaehler: zaehlen(ergebnisse, { tastatur: false }) };
        const link = issueLink(bericht, 'MarkusKeller8200/EduKSX-UI');
        expect(link).toMatch(/^https:\/\/github\.com\/MarkusKeller8200\/EduKSX-UI\/issues\/new\?title=/);
        expect(decodeURIComponent(link)).toContain('- [ ] Seitensprache gesetzt');
        expect(() => issueLink(bericht, 'https://evil.example/x')).toThrow();
    });


    it('gibt nach aussen nur feste Meldungen weiter, nie Stack oder Pfade (#89)', () => {
        const still = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(fuerOberflaeche(new Hinweis('Bericht nicht gefunden.'))).toBe('Bericht nicht gefunden.');
        const technisch = new Error("ENOENT: no such file or directory, open '/home/x/berichte/a/bericht.json'");
        expect(fuerOberflaeche(technisch)).not.toMatch(/ENOENT|\/home/);
        expect(ladefehler(new Error('page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:9/\nCall log: …'))).toMatch(/Verbindung abgelehnt/);
        expect(ladefehler(new Error('at Object.<anonymous> (/app/x.js:1:1)'))).not.toMatch(/\/app/);
        still.mockRestore();
    });
});

describe('Lokale Module aus dem Container (#271)', () => {
    it('nur lokal und nur mit ausdrücklicher Einstellung', () => {
        expect(eigenerRechner('local', {})).toBeNull();
        expect(eigenerRechner('local', { GUI_TESTER_LOKALE_MODULE: 'nein' })).toBeNull();
        expect(eigenerRechner('dev', { GUI_TESTER_LOKALE_MODULE: 'ja' })).toBeNull();
        expect(eigenerRechner('local', { GUI_TESTER_LOKALE_MODULE: 'ja' })).toBe('host.docker.internal');
    });

    it('lenkt nur lokale Namen um, der eigene Port bleibt im Container', () => {
        expect(browserAngaben(null, 4180)).toEqual([]);
        const [regeln] = browserAngaben('host.docker.internal', 4180);
        expect(regeln).toMatch(/^--host-resolver-rules=MAP localhost:4180 127\.0\.0\.1:4180, /);
        expect(regeln).toContain('MAP *.test host.docker.internal');
        expect(regeln).not.toMatch(/MAP \* /);
    });

    it('fremde Adressen bleiben gesperrt, auch der Name des Rechners selbst', () => {
        const env = { GUI_TESTER_LOKALE_MODULE: 'ja' };
        expect(zielErlaubt('https://example.com/', 'local', env).ok).toBe(false);
        expect(zielErlaubt('http://host.docker.internal:8000/', 'local', env).ok).toBe(false);
        expect(zielErlaubt('http://192.168.1.10/', 'local', env).ok).toBe(false);
    });
});

describe('Weiterleitung zum Core-Testhost (#129)', () => {
    it('erlaubt nur Adressen auf diesem Rechner über http', async () => {
        // @ts-expect-error – .mjs ohne Typen
        const { coreZiel } = await import('../gui-tester/lib/core-proxy.mjs');
        expect(coreZiel('http://127.0.0.1:8000')?.origin).toBe('http://127.0.0.1:8000');
        expect(coreZiel('http://localhost:9000/basis')?.pathname).toBe('/basis');
        expect(coreZiel('http://core.example:8000')).toBeNull();
        expect(coreZiel('https://127.0.0.1:8000')).toBeNull();
        expect(coreZiel('kein url')).toBeNull();
    });
});
