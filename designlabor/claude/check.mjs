import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = dirname(fileURLToPath(import.meta.url));
const pages = ['index.html', 'prototypes/landingpage/index.html', ...['index', 'module', 'glossary', 'codex', 'prinzipien', 'mitmachen'].map((n) => 'microsite/' + n + '.html')];
let refs = 0;
for (const path of pages) {
  const html = readFileSync(resolve(root, path), 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    if (/^https:\/\//.test(url)) {
      assert.ok(/^<a\b/.test(html.slice(html.lastIndexOf('<', html.indexOf(url)), html.indexOf(url))), path + ': externe Ressource ' + url);
      continue;
    }
    assert.ok(existsSync(resolve(root, dirname(path), url)), path + ' → ' + url);
    refs++;
  }
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|cdn\./, path + ': externe Schrift oder CDN');
  assert.doesNotMatch(html, /\{\{|\/_blob\//, path + ': Platzhalter aus dem Entwurf');
  for (const [, code] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)) new Function(code);
}
new Function(readFileSync(resolve(root, 'microsite/assets/site.js'), 'utf8'));
console.log(pages.length + ' Seiten und ' + refs + ' lokale Verweise geprüft.');
