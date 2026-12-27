import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ErrorPage } from '../src/components/error-page';
import * as stabil from '../src/index';
import * as experimentell from '../src/experimental';
import { DeleteButton } from '../src/components/delete-button';
import { Combobox } from '../src/components/combobox';
import { ALERT_LABELS } from '../src/components/alert';
import { formatDayLong } from '../src/lib/calendar';
import ERROR_PAGES from '../src/lib/error-pages.json';
import { setUiLanguage, texts, tr, uiLanguage } from '../src/lib/i18n';
import { en } from '../src/languages/en';
import { gsw } from '../src/languages/gsw';

afterEach(() => act(() => setUiLanguage(null)));

const QUELLEN = Object.values(import.meta.glob(['../src/components/*.{ts,tsx}', '../src/lib/*.{ts,tsx}', '!../src/lib/i18n.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>);
const ZEICHENKETTE = String.raw`'((?:[^'\\\n]|\\.)*)'`;
const roh = (s: string) => s.replace(/\\(.)/g, '$1');

/** Alle Texte aus `tr('…')` und `tx('…')`. */
const AUFRUFE = new Set(QUELLEN.flatMap((q) => [...q.matchAll(new RegExp(String.raw`\bt[rx]\(\s*${ZEICHENKETTE}`, 'g'))].map((m) => roh(m[1]))));
/** Alle Zeichenketten im Code, z. B. in `texts({ … })`. */
const ALLE = new Set([...QUELLEN.flatMap((q) => [...q.matchAll(new RegExp(ZEICHENKETTE, 'g'))].map((m) => roh(m[1]))), ...Object.values(ERROR_PAGES).flatMap((p) => [p.title, p.text])]);
const platzhalter = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

describe('Kataloge (#400)', () => {
    it.each([en, gsw])('$code: jeder Text aus tr() und tx() ist übersetzt', ({ texts: k }) => {
        expect([...AUFRUFE].filter((s) => !(s in k))).toEqual([]);
    });

    it('jeder Text in den exportierten XXX_LABELS ist übersetzt (ausser Namen)', () => {
        const NAMEN = /^(API|GitHub Pages|Ko-fi|Edulog|Passkey|Campus [23]D|Bühne( Podest)?|Clay|SMTP|SSL\/TLS|STARTTLS|Microsoft 365 \(Graph\)|Google Workspace \(Gmail-API\)|Client-Secret)$/;
        const blaetter = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(blaetter) : []);
        const alle = Object.entries({ ...stabil, ...experimentell }).flatMap(([name, v]) => (/_LABELS$/.test(name) ? blaetter(v) : []));
        expect(alle.length).toBeGreaterThan(300);
        expect(alle.filter((s) => !(s in en.texts) && !NAMEN.test(s))).toEqual([]);
    });

    it('beide Sprachen haben dieselben Einträge', () => {
        expect(Object.keys(gsw.texts)).toEqual(Object.keys(en.texts));
    });

    it('kein Eintrag ohne Verwendung', () => {
        const unbenutzt = Object.keys(en.texts).filter((s) => !AUFRUFE.has(s) && !ALLE.has(s) && !QUELLEN.some((q) => q.includes(s)));
        expect(unbenutzt).toEqual([]);
    });

    it.each([en, gsw])('$code: Platzhalter und Ränder stimmen, kein ß', ({ texts: k }) => {
        const falsch = Object.entries(k).filter(([de, x]) => platzhalter(de) !== platzhalter(x) || /^\s/.test(de) !== /^\s/.test(x) || /\s$/.test(de) !== /\s$/.test(x) || x.trim() === '' || x.includes('ß'));
        expect(falsch).toEqual([]);
    });

    it('kein deutscher Text steht direkt im JSX', () => {
        const direkt = QUELLEN.flatMap((q) => [...q.matchAll(/^\s+([A-ZÄÖÜ][a-zäöüss]+(?: [A-Za-zäöüÄÖÜ,.]+)+)$/gm)].map((m) => m[1]));
        expect(direkt).toEqual([]);
    });
});

describe('Sprache wechseln (#400)', () => {
    it('sichtbare Bausteine wechseln sofort, zurück auf Deutsch ohne Neuladen', () => {
        render(<ErrorPage kind="not-found" />);
        expect(screen.getByRole('heading', { name: 'Seite nicht gefunden' })).toBeInTheDocument();
        act(() => setUiLanguage(en));
        expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
        act(() => setUiLanguage(gsw));
        expect(screen.getByRole('heading', { name: 'Siite nöd gfunde' })).toBeInTheDocument();
        act(() => setUiLanguage(null));
        expect(screen.getByRole('heading', { name: 'Seite nicht gefunden' })).toBeInTheDocument();
    });

    it('Platzhalter und zugängliche Namen sind übersetzt, Namen des Moduls bleiben', () => {
        setUiLanguage(en);
        render(
            <>
                <Combobox options={[{ value: 'a', label: 'Klasse 3a' }]} value={null} onChange={() => undefined} aria-label="Klasse" />
                <DeleteButton iconOnly itemName="Elternbrief März" onDelete={() => undefined} />
            </>,
        );
        expect(screen.getByPlaceholderText('Search …')).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: 'Klasse' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Delete “Elternbrief März”' })).toBeInTheDocument();
    });

    it('eigene Texte des Moduls gehen vor', () => {
        setUiLanguage(en);
        render(<Combobox options={[]} value={null} onChange={() => undefined} aria-label="x" placeholder="Schulhaus wählen" />);
        expect(screen.getByPlaceholderText('Schulhaus wählen')).toBeInTheDocument();
    });

    it('fehlt eine Übersetzung, steht der deutsche Text da', () => {
        setUiLanguage({ code: 'fr-CH', texts: {} });
        expect(uiLanguage()).toBe('fr-CH');
        expect(tr('Seite {0} von', 3)).toBe('Seite 3 von');
        expect(tr('constructor')).toBe('constructor');
    });

    it('Konstanten und Hilfsfunktionen folgen der Sprache, Kennungen bleiben', () => {
        const l = texts({ id: 'offen', label: 'offen', tief: { a: 'Montag' }, f: (n: number) => n });
        expect(ALERT_LABELS.warning).toBe('Warnung');
        expect(formatDayLong('2027-03-15')).toBe('Montag, 15. März 2027');
        setUiLanguage(en);
        expect(ALERT_LABELS.warning).toBe('Warning');
        expect(formatDayLong('2027-03-15')).toBe('Monday, 15 March 2027');
        expect({ ...l }).toMatchObject({ id: 'offen', label: 'open', tief: { a: 'Monday' } });
        expect(l.f(2)).toBe(2);
    });
});
