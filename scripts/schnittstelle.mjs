#!/usr/bin/env node
/**
 * Öffentliche Schnittstelle von @eduksx/ui (#222).
 *
 * - Stabil ist, was `src/index.ts` exportiert (`@eduksx/ui`); die Namen stehen in `api/stabil.json`.
 * - Experimentell ist, was `src/experimental.ts` exportiert (`@eduksx/ui/experimental`); darf sich in jedem Release ändern.
 *
 *   node scripts/schnittstelle.mjs check    Liste, letztes Release und Grössenbudget prüfen (Teil von `npm run check`)
 *   node scripts/schnittstelle.mjs update   `api/stabil.json` aus `src/index.ts` neu schreiben (`npm run api:update`)
 *
 * `check` scheitert, wenn
 * - `api/stabil.json` nicht zu `src/index.ts` passt (neue Exporte sollen im Pull Request sichtbar sein),
 * - ein Export des letzten Release (`vX.Y.Z`) fehlt oder von Wert zu Typ wechselt und nicht mit Begründung in
 *   `api/ausnahmen.json` steht,
 * - ein Name in beiden Einstiegen steht,
 * - eine gebaute Datei grösser ist als ihr Budget in `api/budget.json` (gzip, nur wenn `dist/` vorhanden ist).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Exporte eines Einstiegs, der nur weiterreicht (`export { A, type B } from '…'`, `export type { C } from '…'`).
 * Jede andere Form von `export` ist ein Fehler, damit nichts unbemerkt durchrutscht.
 *
 * @param {string} source
 * @returns {Record<string, 'wert' | 'typ'>}
 */
export function exporte(source) {
    // Der Einstieg enthält nur Weiterreichungen; Pfade haben kein «//», darum gilt alles ab «//» als Kommentar
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const found = {};
    const rest = code.replace(/export\s+(type\s+)?\{([^}]*)\}\s*from\s*['"][^'"]+['"]\s*;?/g, (_all, typeOnly, names) => {
        for (const part of names.split(',')) {
            const item = part.trim();
            if (item === '') continue;
            const match = /^(type\s+)?([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/.exec(item);
            if (!match) throw new Error(`Export nicht lesbar: «${item}»`);
            found[match[3] ?? match[2]] = typeOnly || match[1] ? 'typ' : 'wert';
        }
        return '';
    });
    if (/\bexport\b/.test(rest.replace(/export\s*\{\s*\}\s*;?/g, ''))) {
        throw new Error('Einstieg enthält eine Form von «export», die die Prüfung nicht kennt (nur `export { … } from`).');
    }
    return Object.fromEntries(Object.entries(found).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/**
 * Verstösse zwischen dem Stand des letzten Release, der Liste im Repository und den heutigen Einstiegen.
 *
 * @param {{ stabil: Record<string, string>, experimentell?: Record<string, string>, liste?: Record<string, string> | null, release?: Record<string, string> | null, ausnahmen?: Record<string, string> }} input
 * @returns {string[]}
 */
export function verstoesse({ stabil, experimentell = {}, liste = null, release = null, ausnahmen = {} }) {
    const problems = [];
    if (liste !== null && JSON.stringify(liste) !== JSON.stringify(stabil)) {
        const added = Object.keys(stabil).filter((name) => !(name in liste));
        const removed = Object.keys(liste).filter((name) => !(name in stabil));
        problems.push(
            'api/stabil.json passt nicht zu src/index.ts (npm run api:update)' +
                (added.length ? `; neu: ${added.join(', ')}` : '') +
                (removed.length ? `; entfernt: ${removed.join(', ')}` : ''),
        );
    }
    for (const name of Object.keys(experimentell)) {
        if (name in stabil) problems.push(`${name}: steht im stabilen und im experimentellen Einstieg`);
    }
    for (const [name, kind] of Object.entries(release ?? {})) {
        if (typeof ausnahmen[name] === 'string' && ausnahmen[name].trim() !== '') continue;
        if (!(name in stabil)) {
            problems.push(`${name}: stabiler Export des letzten Release fehlt (erst @deprecated, Entfernen im Release danach)`);
        } else if (kind === 'wert' && stabil[name] === 'typ') {
            problems.push(`${name}: war ein Wert und ist nur noch ein Typ`);
        }
    }
    return problems;
}

/**
 * Dateien über ihrem Budget (gzip, Bytes).
 *
 * @param {Record<string, number>} budget
 * @param {(file: string) => Buffer | null} read
 * @returns {string[]}
 */
export function ueberBudget(budget, read) {
    const problems = [];
    for (const [file, limit] of Object.entries(budget)) {
        const content = read(file);
        if (content === null) continue;
        const size = gzipSync(content, { level: 9 }).length;
        if (size > limit) problems.push(`${file}: ${size} Bytes (gzip) über dem Budget von ${limit}`);
    }
    return problems;
}

function git(args) {
    return execFileSync('git', ['-C', REPO, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

/** Letzter Release-Tag `vX.Y.Z` (ohne Vorabversion); holt ihn bei flachem Checkout nach. */
function letztesRelease() {
    const pick = (lines) =>
        lines
            .map((line) => /v(\d+)\.(\d+)\.(\d+)$/.exec(line.trim()))
            .filter(Boolean)
            .sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3])[0]?.[0] ?? null;
    try {
        const local = pick(git(['tag', '--list', 'v[0-9]*']).split('\n'));
        if (local) return local;
        const remote = pick(git(['ls-remote', '--tags', '--refs', 'origin', 'v[0-9]*']).split('\n'));
        if (remote) {
            git(['fetch', '--quiet', '--depth=1', 'origin', 'tag', remote]);
            return remote;
        }
    } catch {
        // kein Git oder kein Netz
    }
    return null;
}

function standImRelease(tag) {
    try {
        return JSON.parse(git(['show', `${tag}:api/stabil.json`]));
    } catch {
        // Releases vor #222 haben die Liste noch nicht
    }
    try {
        return exporte(git(['show', `${tag}:src/index.ts`]));
    } catch (error) {
        throw new Error(`Stand ${tag} lässt sich nicht lesen: ${error instanceof Error ? error.message : error}`);
    }
}

function json(file, fallback) {
    const path = join(REPO, file);
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;
}

function main(command) {
    const stabil = exporte(readFileSync(join(REPO, 'src/index.ts'), 'utf8'));
    if (command === 'update') {
        writeFileSync(join(REPO, 'api/stabil.json'), JSON.stringify(stabil, null, 2) + '\n');
        console.log(`api/stabil.json: ${Object.keys(stabil).length} Exporte`);
        return 0;
    }
    if (command !== 'check') {
        console.error('Aufruf: node scripts/schnittstelle.mjs check|update');
        return 2;
    }
    const experimentell = exporte(readFileSync(join(REPO, 'src/experimental.ts'), 'utf8'));
    const tag = letztesRelease();
    if (tag === null && process.env.CI) {
        console.error('Schnittstelle: kein Release-Tag gefunden; in der CI ist der Vergleich Pflicht.');
        return 2;
    }
    const problems = [
        ...verstoesse({ stabil, experimentell, liste: json('api/stabil.json', {}), release: tag ? standImRelease(tag) : null, ausnahmen: json('api/ausnahmen.json', {}) }),
        ...ueberBudget(json('api/budget.json', {}), (file) => (existsSync(join(REPO, file)) ? readFileSync(join(REPO, file)) : null)),
    ];
    if (problems.length > 0) {
        console.error(`Schnittstelle: ${problems.length} Verstösse\n- ${problems.join('\n- ')}`);
        console.error('Gewollte Brüche mit Begründung in api/ausnahmen.json eintragen (README «Öffentliche Schnittstelle»).');
        return 1;
    }
    console.log(
        `Schnittstelle: ${Object.keys(stabil).length} stabile, ${Object.keys(experimentell).length} experimentelle Exporte` +
            (tag ? `, verglichen mit ${tag}` : ', ohne Vergleich (kein Release-Tag)'),
    );
    return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        process.exit(main(process.argv[2] ?? 'check'));
    } catch (error) {
        console.error(`Schnittstelle: ${error instanceof Error ? error.message : error}`);
        process.exit(2);
    }
}
