// Erzeugt das Startskript gegen das Aufblitzen (#496) als eigene Datei, für Module, deren CSP kein Skript in der Seite
// erlaubt. Quelle ist src/lib/init-script.ts, derselbe Text wie `colorSchemeInitScript()`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const quelle = readFileSync(join(root, 'src/lib/init-script.ts'), 'utf8');
const treffer = /COLOR_SCHEME_INIT_SCRIPT =\s*("(?:[^"\\]|\\.)*");/.exec(quelle);
if (!treffer) throw new Error('Startskript in src/lib/init-script.ts nicht gefunden');

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/startskript.js'), `${JSON.parse(treffer[1])}\n`);
console.log('Startskript → dist/startskript.js');
