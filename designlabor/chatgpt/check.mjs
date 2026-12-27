import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = dirname(fileURLToPath(import.meta.url));
const read = path => readFileSync(resolve(root,path),'utf8');
const pages = ['index.html','prototypes/experience/index.html','gallery/index.html',...['eduksx','landingpage','glossary'].map(n=>'prototypes/'+n+'/index.html')];
for (const path of pages) {
  const html = read(path);
  for (const [,url] of html.matchAll(/["']((?:\.\.\/|[\w-]+\/)[\w./-]+\.(?:html|svg|js|css|md))["']/g)) {
    assert.ok(existsSync(resolve(root,dirname(path),url)), path+' → '+url);
  }
  for (const [,code] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)) new Function(code);
}
new Function(read('animations/campus.js'));
const sets = JSON.parse(read('gallery/index.html').split('const sets=')[1].split('\nconst labels=')[0]);
assert.equal(Object.keys(sets).length,30);
for (const files of Object.values(sets)) {
  assert.equal(files.length,20);
  for (const i of [0,1,2,18,19]) assert.ok(files[i]);
  for (const path of files) {
    if (path !== null) assert.match(read('gallery/'+path), /<svg\b/);
  }
}
for (const file of ['experience.css','experience.js','model.js','controller.js']) {
  assert.ok(existsSync(resolve(root,'prototypes/experience',file)),file);
}
await import('./prototypes/experience/test.mjs');
await import('./prototypes/glossary-campus/pruefen.mjs');
console.log('6 Seiten und 30 Motive mit Original, vier Campus-V4-Varianten und vorhandenen Studien geprüft.');
