// @vitest-environment node
// @ts-expect-error – ohne @types/node
import { Buffer } from "node:buffer";
// @ts-expect-error – ohne @types/node (wie die .mjs-Importe)
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
// @ts-expect-error – ohne @types/node
import { tmpdir } from 'node:os';
// @ts-expect-error – ohne @types/node
import { join } from 'node:path';
// @ts-expect-error – .mjs ohne Typen
import { ablageOeffnen, artPruefen, ausgangslage, mehrereFreigeben, nurLesen, standLesen, standName, statusWechseln, uebernahmenAbhaken, versionAnlegen, wunschErfassen } from '../gui-tester/lib/prototypen.mjs';
import START from '../site/src/stand.json';

type Rec = {
    versionen: { version: string; status: string; verlauf: { status: string; bemerkung: string; person: string }[] }[];
    wuensche: { id: string; version?: string }[];
    uebernahmen?: { modul: string; aenderung: string; erledigtAm?: string; erledigtVon?: string }[];
};
const P = { person: 'Test Person', datum: '07.12.2026' };

describe('GUI-Prototypen (#132, KONZEPT-BAUSTEINE §6)', () => {
    it('keine Versionsnummer je Baustein, Art der Änderung', () => {
        // DS36: keine Versionsnummer je Baustein, nur die Art der Änderung
        expect(artPruefen('korrektur')).toBe('korrektur');
        expect(artPruefen('neu')).toBe('uebernahme');
        expect(() => artPruefen('x')).toThrow();
        expect(standName({ verlauf: [{ datum: '09.12.2026' }] })).toBe('Stand vom 09.12.2026');
        expect(standName({ verlauf: [] })).toBe('Ausgangslage');
    });

    it('Ablauf Entwicklung → Prüfung → zurück → Prüfung → Freigegeben, mit Verlauf', () => {
        let r: Rec = ausgangslage();
        expect(() => statusWechseln(r, { ...P, aktion: 'freigeben' })).toThrow(/passt nicht/);
        r = statusWechseln(r, { ...P, aktion: 'pruefen', bemerkung: '' });
        expect(() => statusWechseln(r, { ...P, aktion: 'zurueck', bemerkung: ' ' })).toThrow(/Bemerkung/);
        r = statusWechseln(r, { ...P, aktion: 'zurueck', bemerkung: 'Fokus fehlt' });
        r = statusWechseln(r, { ...P, aktion: 'pruefen' });
        r = statusWechseln(r, { ...P, aktion: 'freigeben' });
        expect(r.versionen[0].status).toBe('freigegeben');
        expect(r.versionen[0].verlauf.map((s) => s.status)).toEqual(['pruefung', 'entwicklung', 'pruefung', 'freigegeben']);
        expect(r.versionen[0].verlauf[1]).toMatchObject({ bemerkung: 'Fokus fehlt', person: 'Test Person' });
        expect(r).not.toHaveProperty('ueberarbeiten'); // eine Freigabe merkt nichts vor (#420)
    });

    it('höchstens eine offene Version; Wünsche fliessen in die neue Version', () => {
        let r: Rec = ausgangslage();
        expect(() => versionAnlegen(r, { ...P, art: 'korrektur', aenderungen: 'x' })).toThrow(/noch offen/);
        r = statusWechseln(statusWechseln(r, { ...P, aktion: 'pruefen' }), { ...P, aktion: 'freigeben' });
        r = wunschErfassen(r, { ...P, text: 'Grösse xs', id: 'w1' });
        r = wunschErfassen(r, { ...P, text: 'Anderes', id: 'w2' });
        expect(() => versionAnlegen(r, { ...P, art: 'erweiterung', aenderungen: ' ' })).toThrow(/Beschreibung/);
        r = versionAnlegen(r, { ...P, art: 'erweiterung', aenderungen: 'Grösse xs', wuensche: ['w1'] });
        expect(r.versionen.at(-1)).toMatchObject({ version: 'stand-2', art: 'erweiterung', status: 'entwicklung' });
        expect(r.wuensche.map((w) => w.version)).toEqual(['stand-2', undefined]);
        r = statusWechseln(statusWechseln(r, { ...P, aktion: 'pruefen' }), { ...P, aktion: 'freigeben' });
        expect(r.versionen.map((v) => v.status)).toEqual(['abgeloest', 'freigegeben']);
    });

    it('Übernahmen gesammelt abhaken und wieder öffnen; alte Listen je Datei entfallen beim Öffnen (#420)', async () => {
        const ordner = mkdtempSync(join(tmpdir(), 'gui-uebernahme-'));
        const datei = join(ordner, 'p.sqlite');
        const alt = await ablageOeffnen(datei);
        alt.speichern('button', { ...ausgangslage(), wuensche: [{ id: 'w1' }], ueberarbeiten: [{ modul: 'Registry', seite: 'a.tsx', erledigt: false }] });
        alt.schliessen();
        const ablage = await ablageOeffnen(datei);
        try {
            expect(ablage.holen('button')).not.toHaveProperty('ueberarbeiten');
            expect(ablage.holen('button').wuensche).toHaveLength(1);
            const module = ['Glossary', 'Registry'];
            const punkte = [
                { key: 'button', modul: 'Registry', aenderung: '0.15.0/button' },
                { key: 'app-footer', modul: 'Registry', aenderung: '0.15.0/app-footer' },
            ];
            expect(Object.keys(uebernahmenAbhaken(ablage, { ...P, module, punkte }))).toEqual(['button', 'app-footer']);
            uebernahmenAbhaken(ablage, { person: 'Andere', datum: '08.12.2026', module, punkte });
            const haken = { modul: 'Registry', aenderung: '0.15.0/button', erledigtAm: P.datum, erledigtVon: P.person };
            expect((ablage.holen('button') as Rec).uebernahmen).toEqual([haken]); // Datum und Person bleiben
            uebernahmenAbhaken(ablage, { ...P, module, punkte: [punkte[0]], erledigt: false });
            expect(ablage.holen('button').uebernahmen).toEqual([]);
            expect(ablage.holen('app-footer').uebernahmen).toHaveLength(1);
            // Ein ungültiger Punkt ändert nichts
            for (const falsch of [{ ...punkte[0], modul: 'X' }, { ...punkte[0], aenderung: '<b>' }, { ...punkte[0], key: '../x' }, null])
                expect(() => uebernahmenAbhaken(ablage, { ...P, module, punkte: [punkte[0], falsch] })).toThrow();
            expect(() => uebernahmenAbhaken(ablage, { ...P, module, punkte: [] })).toThrow(/Keine Änderung/);
            expect(ablage.holen('button').uebernahmen).toEqual([]);
        } finally {
            ablage.schliessen();
            rmSync(ordner, { recursive: true, force: true });
        }
    });

    it('SQLite: leerer Speicher übernimmt stand.json, Daten bleiben nach erneutem Öffnen', async () => {
        const ordner = mkdtempSync(join(tmpdir(), 'proto-'));
        const start = join(ordner, 'stand.json');
        writeFileSync(start, JSON.stringify(START));
        try {
            const db = join(ordner, 'p.sqlite');
            const a = await ablageOeffnen(db, start);
            expect(Object.keys(a.alle()).sort()).toEqual(Object.keys(START).sort());
            expect(a.holen('neu-baustein').versionen[0]).toMatchObject({ version: 'stand-1', status: 'entwicklung' });
            a.speichern('button', wunschErfassen(a.holen('button'), { ...P, text: 'bleibt', id: 'w9' }));
            expect(() => a.holen('../x')).toThrow();
            a.schliessen();
            const b = await ablageOeffnen(db, start);
            expect(b.holen('button').wuensche.map((w: { id: string }) => w.id)).toEqual(['w9']);
            b.schliessen();
        } finally {
            rmSync(ordner, { recursive: true, force: true });
        }
    });

    it('Nur Lesen (#406): Stand immer aus stand.json, ohne Datenbank', () => {
        const ordner = mkdtempSync(join(tmpdir(), 'proto-'));
        const start = join(ordner, 'stand.json');
        try {
            writeFileSync(start, JSON.stringify({ button: ausgangslage(), '../x': ausgangslage() }));
            expect(Object.keys(standLesen(start).alle())).toEqual(['button']);
            const neu = wunschErfassen(ausgangslage(), { ...P, text: 'neu', id: 'w1' });
            writeFileSync(start, JSON.stringify({ button: neu }));
            expect(standLesen(start).alle()).toEqual({ button: neu });
            expect(standLesen(start)).not.toHaveProperty('speichern');
            expect(readdirSync(ordner)).toEqual(['stand.json']);
        } finally {
            rmSync(ordner, { recursive: true, force: true });
        }
        expect(nurLesen({ GUI_PROTOTYP_NUR_LESEN: 'ja' })).toBe(true);
        expect(nurLesen({})).toBe(false);
    });

    it('Sammelfreigabe (#351): beide Schritte im Verlauf, ein Fehler hält die anderen nicht auf', async () => {
        const ordner = mkdtempSync(join(tmpdir(), 'gui-sammel-'));
        const ablage = await ablageOeffnen(join(ordner, 'p.sqlite'));
        try {
            ablage.speichern('button', statusWechseln(ausgangslage(), { ...P, aktion: 'pruefen' }));
            ablage.speichern('fertig', statusWechseln(statusWechseln(ausgangslage(), { ...P, aktion: 'pruefen' }), { ...P, aktion: 'freigeben' }));
            const r: { stand: Record<string, Rec>; fehler: { key: string; text: string }[] } = mehrereFreigeben(ablage, {
                ...P, bausteine: ['button', 'neu', 'fertig', 'neu'], bemerkung: 'Abnahme',
            });
            expect(Object.keys(r.stand)).toEqual(['button', 'neu']);
            expect(r.fehler).toEqual([{ key: 'fertig', text: 'Keine offene Version.' }]);
            const neu: Rec = ablage.holen('neu');
            expect(neu.versionen[0].status).toBe('freigegeben');
            expect(neu.versionen[0].verlauf).toEqual(['pruefung', 'freigegeben'].map((status) => ({ ...P, status, bemerkung: 'Abnahme' })));
            expect(ablage.holen('button').versionen[0].verlauf).toHaveLength(2);
            expect(() => mehrereFreigeben(ablage, { ...P, bausteine: [] })).toThrow(/Kein Baustein/);
            expect(() => mehrereFreigeben(ablage, { ...P, bausteine: ['ok', '../x'] })).toThrow(/Ungültig/);
            expect(ablage.alle()).not.toHaveProperty('ok');
        } finally {
            ablage.schliessen();
            rmSync(ordner, { recursive: true, force: true });
        }
    });

    it('stand.json: jede Version mit gültigem Status und Verlauf', () => {
        for (const [key, r] of Object.entries(START as Record<string, Rec>)) {
            expect(key).toMatch(/^[a-z0-9-]+$/);
            expect(r.versionen.filter((v) => v.status === 'entwicklung' || v.status === 'pruefung').length, key).toBeLessThanOrEqual(1);
            for (const v of r.versionen) expect(['entwicklung', 'pruefung', 'freigegeben', 'abgeloest']).toContain(v.status);
        }
    });
});

// @ts-expect-error – .mjs ohne Typen
import { exporteLesen, importeFinden, lucideFinden, lucideName, modulStand, paketversion } from '../scripts/verwendung.mjs';
import INDEX from '../src/index.ts?raw';

describe('Verwendet in (#134)', () => {
    it('ordnet Exporte von @eduksx/ui den Baustein-Seiten zu', () => {
        const namen = exporteLesen(INDEX);
        expect(namen).toMatchObject({ Button: 'button', IconButton: 'button', Field: 'formularfelder', Table: 'tabelle', AlertDialog: 'dialog', Alert: 'hinweisbox', ViewWidthToggle: 'ansicht', CommandPalette: 'suche' });
        expect(namen.cn).toBeUndefined();
    });

    it('findet Importe, ohne «import type» und mit Umbenennung', () => {
        const code = `import { Button, Field as F } from '@eduksx/ui';\nimport type { ButtonProps } from '@eduksx/ui';\nimport { type TableProps, Table } from "@eduksx/ui";\nimport { x } from './y';`;
        expect(importeFinden(code).sort()).toEqual(['Button', 'Field', 'Table']);
    });

    it('hält je Modul die Paketversion fest und seit wann ein neuer Baustein verwendet wird (#420)', () => {
        const nutzt = (...module: string[]) => module.map((modul) => ({ modul, seite: 'a.tsx' }));
        const vorher = { button: nutzt('A'), dialog: nutzt('A'), karten: nutzt('A') };
        const stand = { A: { version: '0.14.0', seit: { karten: '0.13.0', dialog: '0.12.0' } } };
        const jetzt = { button: nutzt('A', 'Neu'), karten: nutzt('A'), tabellen: nutzt('A') };
        expect(modulStand({ Neu: null, A: '0.16.0' }, jetzt, vorher, stand)).toEqual({
            A: { version: '0.16.0', seit: { karten: '0.13.0', tabellen: '0.16.0' } },
            Neu: { version: null, seit: {} },
        });
    });

    it('liest die Paketversion aus dem Lockfile, sonst aus package.json (#420)', () => {
        const ordner = mkdtempSync(join(tmpdir(), 'modul-'));
        try {
            expect(paketversion(ordner)).toBeNull();
            writeFileSync(join(ordner, 'package.json'), JSON.stringify({ dependencies: { '@eduksx/ui': '^0.15.0' } }));
            expect(paketversion(ordner)).toBe('0.15.0');
            writeFileSync(join(ordner, 'package-lock.json'), JSON.stringify({ packages: { 'node_modules/@eduksx/ui': { version: '0.15.2' } } }));
            expect(paketversion(ordner)).toBe('0.15.2');
        } finally {
            rmSync(ordner, { recursive: true, force: true });
        }
    });
});

// @ts-expect-error – .mjs ohne Typen
import { BRANCH, githubEinstellungen, standNachGithub, standText } from '../gui-tester/lib/github-abgleich.mjs';

describe('Abgleich zu GitHub (#133)', () => {
    type Aufruf = { url: string; method: string; body?: Record<string, unknown> };
    const fake = (antworten: Record<string, unknown>) => {
        const aufrufe: Aufruf[] = [];
        const holen = async (url: string, opt: { method?: string; body?: string } = {}) => {
            const method = opt.method ?? 'GET';
            aufrufe.push({ url, method, body: opt.body ? JSON.parse(opt.body) : undefined });
            const key = `${method} ${url.replace('https://api.github.com/repos/o/r', '')}`;
            const treffer = Object.entries(antworten).find(([k]) => key.startsWith(k));
            if (!treffer || treffer[1] === 404) return new Response('{}', { status: 404 });
            return new Response(JSON.stringify(treffer[1]), { status: 200 });
        };
        return { holen, aufrufe };
    };
    const alle = { button: { versionen: [{ version: '1.0.0', status: 'freigegeben', issues: [], verlauf: [] }] } };

    it('ohne Token kein Abgleich; Repo-Name geprüft', () => {
        expect(githubEinstellungen({})).toBeNull();
        expect(githubEinstellungen({ GUI_PROTOTYP_GITHUB_TOKEN: 't' })).toEqual({ token: 't', repo: 'MarkusKeller8200/EduKSX-UI' });
        expect(() => githubEinstellungen({ GUI_PROTOTYP_GITHUB_REPO: 'x y' })).toThrow();
    });

    it('neuer Branch, Datei schreiben, PR öffnen', async () => {
        const { holen, aufrufe } = fake({
            'GET /git/ref/heads/main': { object: { sha: 'abc' } },
            'GET /pulls': [],
            [`GET /git/ref/heads/${BRANCH}`]: 404,
            'POST /git/refs': {},
            'GET /contents/': { sha: 'f1', content: Buffer.from('{}').toString('base64') },
            'PUT /contents/': {},
            'POST /pulls': { html_url: 'https://github.com/o/r/pull/9' },
        });
        const r = await standNachGithub(alle, { token: 't', repo: 'o/r' }, { holen });
        expect(r).toEqual({ status: 'neu', url: 'https://github.com/o/r/pull/9' });
        const put = aufrufe.find((a) => a.method === 'PUT');
        expect(Buffer.from(String(put?.body?.content), 'base64').toString()).toBe(standText(alle));
        expect(put?.body).toMatchObject({ branch: BRANCH, sha: 'f1' });
        expect(aufrufe.find((a) => a.method === 'POST' && a.url.endsWith('/git/refs'))?.body).toMatchObject({ sha: 'abc' });
    });

    it('gleicher Stand: nichts schreiben', async () => {
        const { holen, aufrufe } = fake({
            'GET /git/ref/heads/main': { object: { sha: 'abc' } },
            'GET /pulls': [{ html_url: 'u' }],
            [`GET /git/ref/heads/${BRANCH}`]: { object: { sha: 'b' } },
            'GET /contents/': { sha: 'f1', content: Buffer.from(standText(alle)).toString('base64') },
        });
        expect(await standNachGithub(alle, { token: 't', repo: 'o/r' }, { holen })).toEqual({ status: 'unveraendert', url: 'u' });
        expect(aufrufe.some((a) => a.method !== 'GET')).toBe(false);
    });

    it('Lucide (#195): erfasst Symbole aus @eduksx/ui/lucide und direkte Importe aus lucide-react', () => {
        const code = `import { Sun, MoonIcon as Mond, LucideX } from '@eduksx/ui/lucide';\nimport {\n    Trash2,\n    type LucideIcon,\n} from 'lucide-react';\nimport type { LucideProps } from 'lucide-react';\nimport { Button } from '@eduksx/ui';`;
        expect(lucideFinden(code)).toEqual({ ui: ['Moon', 'Sun', 'X'], direkt: ['Trash2'] });
        expect(lucideName('Icon')).toBeNull();
        expect(lucideName('ArrowUpIcon')).toBe('ArrowUp');
    });
});
