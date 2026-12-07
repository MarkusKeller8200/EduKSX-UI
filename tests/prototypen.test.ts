// @vitest-environment node
// @ts-expect-error – ohne @types/node (wie die .mjs-Importe)
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
// @ts-expect-error – ohne @types/node
import { tmpdir } from 'node:os';
// @ts-expect-error – ohne @types/node
import { join } from 'node:path';
// @ts-expect-error – .mjs ohne Typen
import { ablageOeffnen, ausgangslage, erhoehen, statusWechseln, ueberarbeitungAbhaken, versionAnlegen, wunschErfassen } from '../gui-tester/lib/prototypen.mjs';
import START from '../site/src/stand.json';

type Rec = {
    versionen: { version: string; status: string; verlauf: { status: string; bemerkung: string; person: string }[] }[];
    wuensche: { id: string; version?: string }[];
    ueberarbeiten: { modul: string; seite: string; erledigt: boolean; erledigtVon?: string }[];
};
const P = { person: 'Test Person', datum: '07.12.2026' };

describe('GUI-Prototypen (#132, KONZEPT-BAUSTEINE §6)', () => {
    it('SemVer je Baustein', () => {
        expect(erhoehen('1.2.3', 'korrektur')).toBe('1.2.4');
        expect(erhoehen('1.2.3', 'erweiterung')).toBe('1.3.0');
        expect(erhoehen('1.2.3', 'neu')).toBe('2.0.0');
        expect(() => erhoehen('1.2.3', 'x')).toThrow();
    });

    it('Ablauf Entwicklung → Prüfung → zurück → Prüfung → Freigegeben, mit Verlauf', () => {
        let r: Rec = ausgangslage();
        expect(() => statusWechseln(r, { ...P, aktion: 'freigeben' })).toThrow(/passt nicht/);
        r = statusWechseln(r, { ...P, aktion: 'pruefen', bemerkung: '' });
        expect(() => statusWechseln(r, { ...P, aktion: 'zurueck', bemerkung: ' ' })).toThrow(/Bemerkung/);
        r = statusWechseln(r, { ...P, aktion: 'zurueck', bemerkung: 'Fokus fehlt' });
        r = statusWechseln(r, { ...P, aktion: 'pruefen' });
        r = statusWechseln(r, { ...P, aktion: 'freigeben', verwendung: [{ modul: 'Glossary', seite: 'pages/home.tsx' }] });
        expect(r.versionen[0].status).toBe('freigegeben');
        expect(r.versionen[0].verlauf.map((s) => s.status)).toEqual(['pruefung', 'entwicklung', 'pruefung', 'freigegeben']);
        expect(r.versionen[0].verlauf[1]).toMatchObject({ bemerkung: 'Fokus fehlt', person: 'Test Person' });
        expect(r.ueberarbeiten).toEqual([{ modul: 'Glossary', seite: 'pages/home.tsx', version: '1.0.0', erledigt: false }]);
    });

    it('höchstens eine offene Version; Wünsche fliessen in die neue Version', () => {
        let r: Rec = ausgangslage();
        expect(() => versionAnlegen(r, { ...P, art: 'korrektur', aenderungen: 'x' })).toThrow(/noch offen/);
        r = statusWechseln(statusWechseln(r, { ...P, aktion: 'pruefen' }), { ...P, aktion: 'freigeben' });
        r = wunschErfassen(r, { ...P, text: 'Grösse xs', id: 'w1' });
        r = wunschErfassen(r, { ...P, text: 'Anderes', id: 'w2' });
        expect(() => versionAnlegen(r, { ...P, art: 'erweiterung', aenderungen: ' ' })).toThrow(/Beschreibung/);
        r = versionAnlegen(r, { ...P, art: 'erweiterung', aenderungen: 'Grösse xs', wuensche: ['w1'] });
        expect(r.versionen.at(-1)).toMatchObject({ version: '1.1.0', status: 'entwicklung' });
        expect(r.wuensche.map((w) => w.version)).toEqual(['1.1.0', undefined]);
        r = statusWechseln(statusWechseln(r, { ...P, aktion: 'pruefen' }), { ...P, aktion: 'freigeben' });
        expect(r.versionen.map((v) => v.status)).toEqual(['abgeloest', 'freigegeben']);
    });

    it('Überarbeitung abhaken und wieder öffnen', () => {
        let r: Rec = statusWechseln(statusWechseln(ausgangslage(), { ...P, aktion: 'pruefen' }), { ...P, aktion: 'freigeben', verwendung: [{ modul: 'Registry', seite: 'a.tsx' }] });
        r = ueberarbeitungAbhaken(r, { ...P, modul: 'Registry', seite: 'a.tsx' });
        expect(r.ueberarbeiten[0]).toMatchObject({ erledigt: true, erledigtVon: 'Test Person' });
        r = ueberarbeitungAbhaken(r, { ...P, modul: 'Registry', seite: 'a.tsx', erledigt: false });
        expect(r.ueberarbeiten[0].erledigt).toBe(false);
        expect(() => ueberarbeitungAbhaken(r, { ...P, modul: 'X', seite: 'y' })).toThrow();
    });

    it('SQLite: leerer Speicher übernimmt stand.json, Daten bleiben nach erneutem Öffnen', async () => {
        const ordner = mkdtempSync(join(tmpdir(), 'proto-'));
        const start = join(ordner, 'stand.json');
        writeFileSync(start, JSON.stringify(START));
        try {
            const db = join(ordner, 'p.sqlite');
            const a = await ablageOeffnen(db, start);
            expect(Object.keys(a.alle()).sort()).toEqual(Object.keys(START).sort());
            expect(a.holen('neu-baustein').versionen[0]).toMatchObject({ version: '1.0.0', status: 'entwicklung' });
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

    it('stand.json: jede Version mit gültigem Status und Verlauf', () => {
        for (const [key, r] of Object.entries(START as Record<string, Rec>)) {
            expect(key).toMatch(/^[a-z0-9-]+$/);
            expect(r.versionen.filter((v) => v.status === 'entwicklung' || v.status === 'pruefung').length, key).toBeLessThanOrEqual(1);
            for (const v of r.versionen) expect(['entwicklung', 'pruefung', 'freigegeben', 'abgeloest']).toContain(v.status);
        }
    });
});
