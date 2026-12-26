// Erzeugt die Wartungsseite (EDX-UI:wartungsseite, #324) aus tokens/tokens.json: eine einzige HTML-Datei, die auch
// erscheint, wenn das Modul nicht läuft. Der Proxy (Caddy, Cloudflare Worker) und die 503-Seite der Module liefern sie aus.
// Dazu die Fehlerseiten 403, 404, 419 und 500 (EDX-UI:fehlerseiten, #395) im selben Gerüst, Texte aus src/lib/error-pages.json.
// Ohne JavaScript und ohne fremde Quellen, damit sie unter «default-src 'none'; style-src 'unsafe-inline'» läuft.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lesen = (datei) => JSON.parse(readFileSync(join(root, 'tokens', datei), 'utf8'));
const tokens = lesen('tokens.json');
const kontrast = lesen('kontrast.json');

const FARBEN = ['brand-violet', 'brand-orange', 'brand-blue', 'brand-neutral', 'muted', 'card', 'foreground', 'muted-foreground', 'border', 'primary', 'info', 'info-soft'];
/** Seitenfläche: hell die zurückhaltende Fläche, dunkel der Hintergrund, damit sich die Karte abhebt */
const seite = { light: tokens.color.muted.$value, dark: tokens.color.background.$extensions['ch.eduksx'].dark };
const wert = (name, mode) => (mode === 'light' ? tokens.color[name].$value : tokens.color[name].$extensions['ch.eduksx'].dark);
const farben = (mode) => [...FARBEN.filter((n) => n !== 'muted').map((n) => `--${n}: ${wert(n, mode)};`), `--page: ${seite[mode]};`].join(' ');
const mehrKontrast = (mode) =>
    [...FARBEN.filter((n) => n !== 'muted' && kontrast[mode][n]).map((n) => `--${n}: ${kontrast[mode][n]};`), `--page: ${mode === 'light' ? kontrast.light.muted : kontrast.dark.background};`].join(' ');
const schrift = tokens.font.sans.$value.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(', ');
const { size, weight, leading } = tokens.font;

const seiteHtml = ({ kennung, titel, kopf = '', stil = '', inhalt }) => `<!DOCTYPE html>
<!-- Erzeugt von @eduksx/ui (EDX-UI:${kennung}) aus den Design-Tokens. Nicht von Hand ändern. -->
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
${kopf}<title>${titel}</title>
<style>
  :root { color-scheme: light dark; ${farben('light')} }
  @media (prefers-color-scheme: dark) { :root { ${farben('dark')} } }
  @media (prefers-contrast: more) { :root { ${mehrKontrast('light')} } }
  @media (prefers-contrast: more) and (prefers-color-scheme: dark) { :root { ${mehrKontrast('dark')} } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 1.5rem;
         font: ${weight.regular.$value} ${size.base.$value}/${leading.normal.$value} ${schrift}; color: var(--foreground); background: var(--page); }
  main { width: 100%; max-width: 34rem; padding: 2rem; background: var(--card);
         border: 1px solid var(--border); border-top: 4px solid var(--primary); border-radius: ${tokens.radius.lg.$value}; }
  .wortmarke { margin: 0 0 1.5rem; font-size: ${size.xl.$value}; font-weight: ${weight.semibold.$value}; color: var(--brand-neutral); }
  /* wie BrandWordmark: ein Name für Bildschirmleser, Farben sind Teil der Marke */
  .wortmarke [data-text]::before { content: attr(data-text); }
  .violett { color: var(--brand-violet); } .orange { color: var(--brand-orange); } .blau { color: var(--brand-blue); }
  .kennzeichen { display: inline-flex; align-items: center; gap: 0.375rem; margin: 0 0 1rem; padding: 0.125rem 0.625rem;
                 border: 1px solid var(--info); border-radius: ${tokens.radius.sm.$value}; background: var(--info-soft); color: var(--info);
                 font-size: ${size.sm.$value}; font-weight: ${weight.medium.$value}; }
  h1 { margin: 0 0 0.75rem; font-size: ${size['2xl'].$value}; line-height: ${leading.tight.$value}; font-weight: ${weight.semibold.$value}; }
  h2 { margin: 0 0 0.25rem; font-size: ${size.base.$value}; font-weight: ${weight.semibold.$value}; }
  p { margin: 0; }
  .leise { margin-top: 1.25rem; padding-top: 1.25rem; border-top: 1px solid var(--border); color: var(--muted-foreground); font-size: ${size.sm.$value}; }
${stil}  @media print { body { background: none; } }
</style>
</head>
<body>
<main>
  <p class="wortmarke" role="img" aria-label="EduKSX" translate="no"><span class="violett" data-text="E"></span><span data-text="du"></span><span class="orange" data-text="K"></span><span class="blau" data-text="SX"></span></p>
${inhalt}</main>
</body>
</html>
`;

const html = seiteHtml({
    kennung: 'wartungsseite',
    titel: 'Im Moment nicht erreichbar · Currently unavailable',
    kopf: '<meta http-equiv="refresh" content="60">\n',
    inhalt: `  <p class="kennzeichen"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/></svg>Unterbruch</p>
  <h1>Im Moment nicht erreichbar</h1>
  <p>Dieser Dienst wird gewartet oder hat eine Störung. Wir arbeiten daran. Die Seite lädt jede Minute von selbst neu.</p>
  <section class="leise" lang="en">
    <h2>Currently unavailable</h2>
    <p>This service is under maintenance or has a problem. We are working on it. The page reloads every minute.</p>
  </section>
  <p class="leise">Fehlercode 503 · <span lang="en">Error code 503</span></p>
`,
});

const fehlerseiten = Object.fromEntries(
    Object.values(JSON.parse(readFileSync(join(root, 'src/lib/error-pages.json'), 'utf8'))).map((t) => [
        t.code,
        seiteHtml({
            kennung: 'fehlerseiten',
            titel: `${t.title} · ${t.titleEn}`,
            stil: `  .knopf { display: inline-flex; align-items: center; min-height: 2.75rem; margin-top: 1.5rem; padding: 0 1rem; border: 1px solid var(--foreground);
           border-radius: ${tokens.radius.md.$value}; color: var(--foreground); font-weight: ${weight.medium.$value}; text-decoration: none; }
  .knopf:hover { text-decoration: underline; } .knopf:focus-visible { outline: 2px solid var(--foreground); outline-offset: 2px; }
`,
            // Einziger Link: Startseite des Moduls; bei abgelaufener Sitzung führt sie zur Anmeldung.
            inhalt: `  <h1>${t.title}</h1>
  <p>${t.text}</p>
  <a class="knopf" href="/">${t.code === 419 ? 'Neu anmelden' : 'Zur Startseite'}</a>
  <section class="leise" lang="en">
    <h2>${t.titleEn}</h2>
    <p>${t.textEn}</p>
  </section>
  <p class="leise">Fehlercode ${t.code} · <span lang="en">Error code ${t.code}</span></p>
`,
        }),
    ]),
);

mkdirSync(join(root, 'dist/fehlerseiten'), { recursive: true });
mkdirSync(join(root, 'src/generated'), { recursive: true });
writeFileSync(join(root, 'dist/wartungsseite.html'), html);
// Für Tests und Testseite: als Text (wird nicht aus src/index.ts exportiert).
writeFileSync(
    join(root, 'src/generated/wartungsseite.ts'),
    `// Erzeugt von scripts/build-wartungsseite.mjs – nicht von Hand ändern (npm run tokens).\nexport const WARTUNGSSEITE_HTML = ${JSON.stringify(html)};\n`,
);
for (const [code, seiteText] of Object.entries(fehlerseiten)) writeFileSync(join(root, `dist/fehlerseiten/${code}.html`), seiteText);
writeFileSync(
    join(root, 'src/generated/fehlerseiten.ts'),
    `// Erzeugt von scripts/build-wartungsseite.mjs – nicht von Hand ändern (npm run tokens).\nexport const FEHLERSEITEN_HTML: Record<string, string> = ${JSON.stringify(fehlerseiten, null, 1)};\n`,
);
console.log('Fehlerseiten → dist/fehlerseiten/*.html');
console.log('Wartungsseite → dist/wartungsseite.html');
