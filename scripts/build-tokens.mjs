// Erzeugt aus tokens/tokens.json (DTCG) die CSS-Dateien und die Liste der bekannten Tokens (KONZEPT-DESIGN 3).
// Ohne Fremdpaket, damit der Build schlank bleibt und die Zuordnung nachvollziehbar ist.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(readFileSync(join(root, 'tokens/tokens.json'), 'utf8'));
const pairs = JSON.parse(readFileSync(join(root, 'tokens/contrast-pairs.json'), 'utf8')).pairs;
const themeFile = JSON.parse(readFileSync(join(root, 'tokens/themes.json'), 'utf8')).themes;
const stilFile = JSON.parse(readFileSync(join(root, 'tokens/stile.json'), 'utf8')).stile;
const kontrastFile = JSON.parse(readFileSync(join(root, 'tokens/kontrast.json'), 'utf8'));

const HEX = /^#[0-9a-f]{6}$/;
const colors = Object.entries(tokens.color).map(([name, t]) => {
    const light = t.$value;
    const dark = t.$extensions?.['ch.eduksx']?.dark;
    if (!HEX.test(light) || !HEX.test(dark ?? '')) {
        throw new Error(`Token ${name}: hell und dunkel müssen #rrggbb sein`);
    }
    return { name, light, dark, description: t.$description ?? '' };
});
// Mitgelieferte Themes (DS11): nur Abweichungen, nur bekannte Tokens, nur #rrggbb.
const known = new Set(colors.map((c) => c.name));
const themes = Object.entries(themeFile).map(([key, t]) => {
    if (!/^[a-z0-9-]+$/.test(key)) throw new Error(`Theme ${key}: Schlüssel nur a-z, 0-9, -`);
    const check = (label, set) => {
        for (const [name, value] of Object.entries(set ?? {})) {
            if (!known.has(name)) throw new Error(`Theme ${key}${label}: unbekanntes Token ${name}`);
            if (!HEX.test(value)) throw new Error(`Theme ${key}${label}: ${name} muss #rrggbb sein`);
        }
    };
    for (const mode of ['light', 'dark']) {
        check('', t[mode]);
        check(' (Kontrastmodus)', t.kontrast?.[mode]);
    }
    // kontrast: Abweichungen vom Kontrastmodus in diesem Theme (#105), z. B. eine dunklere Hauptfarbe im Ton des Themes.
    const kontrast = { light: t.kontrast?.light ?? {}, dark: t.kontrast?.dark ?? {} };
    return { key, name: t.name, description: t.description, light: t.light ?? {}, dark: t.dark ?? {}, kontrast };
});
// Kontrastmodus (DS19): Abweichungen hell und dunkel, nur bekannte Tokens, nur #rrggbb.
const kontrast = { light: kontrastFile.light ?? {}, dark: kontrastFile.dark ?? {} };
for (const mode of ['light', 'dark']) {
    for (const [name, value] of Object.entries(kontrast[mode])) {
        if (!known.has(name)) throw new Error(`Kontrastmodus: unbekanntes Token ${name}`);
        if (!HEX.test(value)) throw new Error(`Kontrastmodus: ${name} muss #rrggbb sein`);
    }
}
// Hover und Gedrückt des Hauptknopfs (#340): Die Fläche wird mit Weiss gemischt; bliebe die Schrift dabei unter 4,5 : 1
// (weisse Schrift auf mittlerer Hauptfarbe), mit Schwarz. Je Block berechnet, darum für jedes Theme und jeden Modus richtig.
const kanaele = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const leuchtdichte = (rgb) => {
    const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const primaryShade = (primary, schrift) => {
    const gedrueckt = leuchtdichte(kanaele(primary).map((v) => v * 0.75 + 255 * 0.25));
    const text = leuchtdichte(kanaele(schrift));
    return (Math.max(gedrueckt, text) + 0.05) / (Math.min(gedrueckt, text) + 0.05) >= 4.5 ? 'white' : 'black';
};
const mitPrimaryShade = (css) =>
    css.replace(/\{[^{}]*\}/g, (block) => {
        const wert = (name) => block.match(new RegExp(`\\n( *)--${name}: (#[0-9a-f]{6});`));
        const [flaeche, schrift] = [wert('primary'), wert('primary-foreground')];
        if (!flaeche || !schrift) return block;
        return block.replace(schrift[0], `${schrift[0]}\n${schrift[1]}--primary-shade: ${primaryShade(flaeche[2], schrift[2])};`);
    });
const fontStack = (font) => font.$value.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(', ');
const fontSans = fontStack(tokens.font.sans);
const fontMono = fontStack(tokens.font.mono);
const fontTitle = fontStack(tokens.font.title);

// Verweise wie {font.size.sm} auflösen (DTCG-Alias).
const resolve = (v) => {
    if (typeof v !== 'string' || !/^\{[^}]+\}$/.test(v)) return v;
    const t = v.slice(1, -1).split('.').reduce((o, k) => o?.[k], tokens);
    if (!t) throw new Error(`Unbekannter Verweis ${v}`);
    return resolve(t.$value);
};
const entries = (group) => Object.entries(group ?? {}).filter(([k]) => !k.startsWith("$"));
const REM = /^-?\d+(\.\d+)?rem$/;

// Basis-Tokens (#25, #26): Grössen in rem, damit 200 % Zoom und Browser-Schriftgrösse greifen (WCAG 1.4.4).
const fontSizes = entries(tokens.font.size).map(([name, t]) => {
    if (!REM.test(t.$value)) throw new Error(`font.size.${name}: Wert muss in rem sein`);
    return { name, value: t.$value, lineHeight: t.$extensions?.['ch.eduksx']?.lineHeight };
});
const weights = entries(tokens.font.weight).map(([name, t]) => ({ name, value: t.$value }));
const leadings = entries(tokens.font.leading).map(([name, t]) => ({ name, value: t.$value }));
const trackings = entries(tokens.font.tracking).map(([name, t]) => ({ name, value: t.$value }));
const radii = entries(tokens.radius).map(([name, t]) => ({ name, value: t.$value }));
const breakpoints = entries(tokens.breakpoint).map(([name, t]) => {
    if (!REM.test(t.$value)) throw new Error(`breakpoint.${name}: Wert muss in rem sein`);
    return { name, value: t.$value };
});
const containers = entries(tokens.container).map(([name, t]) => ({ name, value: t.$value }));
const durations = entries(tokens.duration).map(([name, t]) => ({ name, value: t.$value }));
const layers = entries(tokens.layer).map(([name, t]) => ({ name, value: t.$value }));
const easings = entries(tokens.easing).map(([name, t]) => ({ name, value: `cubic-bezier(${t.$value.join(', ')})` }));
const rgba = (hex) => {
    if (!/^#[0-9a-f]{8}$/.test(hex)) throw new Error(`Schattenfarbe ${hex}: #rrggbbaa erwartet`);
    const [r, g, b, a] = [1, 3, 5, 7].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return `rgb(${r} ${g} ${b} / ${Math.round((a / 255) * 100) / 100})`;
};
const shadowCss = (layers) => layers.map((l) => `${l.inset ? 'inset ' : ''}${l.offsetX} ${l.offsetY} ${l.blur} ${l.spread} ${rgba(l.color)}`).join(', ');
const shadows = entries(tokens.shadow).map(([name, t]) => ({
    name,
    light: shadowCss(t.$value),
    dark: shadowCss(t.$extensions?.['ch.eduksx']?.dark ?? t.$value),
}));
const roles = entries(tokens.typography).map(([name, t]) => ({
    name,
    size: resolve(t.$value.fontSize),
    weight: resolve(t.$value.fontWeight),
    leading: resolve(t.$value.lineHeight),
    tracking: t.$value.letterSpacing ? resolve(t.$value.letterSpacing) : 'normal',
    deskSize: t.$extensions?.['ch.eduksx']?.desk ? resolve(t.$extensions['ch.eduksx'].desk.fontSize) : undefined,
}));
// Stile (DS20, #287): nur bekannte Rundungen, Schatten und die Titelschrift, dazu Seitenfläche und Startbild. Keine Farb-Tokens.
const flaeche = (stops) => {
    for (const s of stops) if (!HEX.test(s)) throw new Error(`Stil: Fläche ${s} muss #rrggbb sein`);
    return { farbe: stops[0], bild: stops.length > 1 ? `linear-gradient(135deg, ${stops.join(', ')})` : 'none' };
};
const stile = Object.entries(stilFile).map(([key, s]) => {
    if (!/^[a-z0-9-]+$/.test(key)) throw new Error(`Stil ${key}: Schlüssel nur a-z, 0-9, -`);
    for (const k of Object.keys(s)) if (!['name', 'description', 'font', 'radius', 'shadow', 'page', 'hero', 'titleSize', 'raised', 'glass'].includes(k)) throw new Error(`Stil ${key}: unbekannter Abschnitt ${k}`);
    for (const k of Object.keys(s.radius ?? {})) if (!radii.some((r) => r.name === k)) throw new Error(`Stil ${key}: unbekannte Rundung ${k}`);
    for (const k of Object.keys(s.shadow ?? {})) if (!shadows.some((x) => x.name === k)) throw new Error(`Stil ${key}: unbekannter Schatten ${k}`);
    const flaechen = (mode) =>
        ['page', 'hero'].flatMap((n) => {
            const f = s[n] ? flaeche(s[n][mode]) : { farbe: 'var(--background)', bild: 'none' };
            return [[`stil-${n}`, f.farbe], [`stil-${n}-bild`, f.bild]];
        });
    const schatten = (mode) => shadows.map((x) => [`shadow-${x.name}`, s.shadow?.[x.name] ? shadowCss(s.shadow[x.name][mode]) : x[mode]]);
    return {
        key,
        name: s.name,
        description: s.description,
        page: s.page ?? null,
        hero: s.hero ?? null,
        titleSize: s.titleSize ?? null,
        raised: s.raised === true,
        glass: s.glass === true,
        // Volles Set, damit ein Bereich nie Werte eines äusseren Stils erbt.
        light: [['font-title', s.font?.title ? fontStack({ $value: s.font.title }) : fontTitle], ...radii.map((r) => [`radius-${r.name}`, s.radius?.[r.name] ?? r.value]), ...schatten('light'), ...flaechen('light')],
        dark: [...schatten('dark'), ...flaechen('dark')],
    };
});
/** Deckkraft im Stil Glas in Prozent: Karten über dem ruhigen Verlauf, Leisten über rollendem Inhalt */
const GLAS = { karte: 65, leiste: 82 };
const spacing = tokens.size.spacing.$value;
const mdBreakpoint = tokens.breakpoint.md.$value;

const header = '/* Erzeugt aus tokens/tokens.json – nicht von Hand ändern (npm run tokens). */\n';
const decl = (mode) => colors.map((c) => `    --${c.name}: ${c[mode]};`).join('\n');
const lines = (list) => list.join('\n');

// Alle Basis-Variablen (Name, Wert hell) – auch Grundlage für --eduksx-* der Plugins.
const baseVars = [
    ['radius', tokens.size.radius.$value],
    ['spacing', spacing],
    ['font-sans', fontSans],
    ['font-title', fontTitle],
    ['font-mono', fontMono],
    ...fontSizes.flatMap((f) => [[`text-${f.name}`, f.value], [`text-${f.name}--line-height`, String(f.lineHeight)]]),
    ...weights.map((w) => [`font-weight-${w.name}`, String(w.value)]),
    ...leadings.map((l) => [`leading-${l.name}`, String(l.value)]),
    ...trackings.map((t) => [`tracking-${t.name}`, t.value]),
    ...roles.flatMap((r) => [
        [`typo-${r.name}-size`, r.size],
        [`typo-${r.name}-weight`, String(r.weight)],
        [`typo-${r.name}-leading`, String(r.leading)],
        [`typo-${r.name}-tracking`, r.tracking],
    ]),
    ...radii.map((r) => [`radius-${r.name}`, r.value]),
    ...shadows.map((s) => [`shadow-${s.name}`, s.light]),
    ...containers.map((c) => [`container-${c.name}`, c.value]),
    ...durations.map((d) => [`duration-${d.name}`, d.value]),
    ...easings.map((e) => [`ease-${e.name}`, e.value]),
    ...layers.map((l) => [`layer-${l.name}`, String(l.value)]),
];


// Druck (#143, DS27, KONZEPT-TOKENS §5b): immer hell und schwarz auf weiss, ohne Bedienelemente, Kopf je Seite.
const printCss =
    '/* Druck (#143): hell, schwarz auf weiss, ohne Bedienung – unabhängig von Farbschema, Theme, Kontrast, Dichte. */\n' +
    '@media print {\n' +
    `    :root, :root *, .dark, .dark * {\n${decl('light').split('\n').map((l) => '    ' + l.replace(/;$/, ' !important;')).join('\n')}\n        --foreground: #000000 !important;\n        --muted-foreground: #333333 !important;\n        --background: #ffffff !important;\n        --card: #ffffff !important;\n        --border: #999999 !important;\n        color-scheme: light !important;\n    }\n` +
    '    @page {\n        margin: 15mm 12mm 18mm;\n        @bottom-right {\n            content: "Seite " counter(page) " von " counter(pages);\n            font: 9pt sans-serif;\n        }\n    }\n' +
    '    html, body {\n        background: #ffffff !important;\n        color: #000000 !important;\n        font-size: 10.5pt;\n    }\n' +
    '    *, *::before, *::after {\n        box-shadow: none !important;\n        text-shadow: none !important;\n        backdrop-filter: none !important;\n        animation: none !important;\n        transition: none !important;\n    }\n' +
    '    [data-print="hide"], [data-slot="app-header"], [data-slot="app-footer"], [data-slot="side-nav"], [data-slot="nav-menu"],\n' +
    '    [data-slot="breadcrumbs"], [data-slot="command-palette"], [data-slot="tooltip"], [data-slot="toaster"], [data-slot="workspace-taskbar"],\n' +
    '    [data-slot="dock"], [role="switch"], [role="toolbar"], [data-slot="data-table"] input, [data-slot="data-table"] select,\n' +
    '    button:not([data-accordion-trigger]):not(th button), dialog:not([open]) {\n        display: none !important;\n    }\n' +
    '    [data-print="only"] {\n        display: block !important;\n    }\n' +
    '    [data-slot="scroll-area"], [data-slot="table-container"], [data-slot="data-table"] > div, [data-slot="data-table"] [role="region"] {\n        max-height: none !important;\n        overflow: visible !important;\n    }\n' +
    '    thead {\n        display: table-header-group;\n    }\n' +
    '    tr, img, figure, [data-slot="card"], [data-slot="metric"], [data-slot="item"], [data-slot="chart"], [data-slot="code-block"] {\n        break-inside: avoid;\n    }\n' +
    '    h1, h2, h3, h4 {\n        break-after: avoid;\n    }\n' +
    '    a[href^="http"]::after {\n        content: " (" attr(href) ")";\n        font-size: 0.85em;\n        overflow-wrap: anywhere;\n    }\n' +
    '    a {\n        color: #000000 !important;\n        text-decoration: underline !important;\n    }\n' +
    '}\n\n' +
    '/* Nur im Druck sichtbar: Kopf mit Wortmarke und Titel, Druckdatum (PrintHeader). */\n' +
    '@media screen {\n    [data-print="only"] {\n        display: none !important;\n    }\n}\n';

const tokensCss = mitPrimaryShade(
    header +
    `:root {\n${decl('light')}\n${lines(baseVars.map(([n, v]) => `    --${n}: ${v};`))}\n}\n\n` +
    `.dark {\n${decl('dark')}\n${lines(shadows.map((s) => `    --shadow-${s.name}: ${s.dark};`))}\n}\n\n` +
    `/* Titel wachsen ab md (${mdBreakpoint}) auf die volle Grösse. */\n` +
    `@media (min-width: ${mdBreakpoint}) {\n    :root {\n${lines(
        roles.filter((r) => r.deskSize).map((r) => `        --typo-${r.name}-size: ${r.deskSize};`),
    )}\n    }\n}\n\n` +
    '/* Weniger Bewegung (WCAG 2.3.3): Übergänge und Animationen ohne Dauer. */\n' +
    `@media (prefers-reduced-motion: reduce) {\n    :root {\n${lines(
        durations.map((d) => `        --duration-${d.name}: 0ms;`),
    )}\n    }\n}\n` +
    '\n/* Dichte (DS21): data-dichte am Wurzelelement verschiebt das Abstandsraster. Kompakt nur mit Maus/Trackpad ab sm\n' +
    '   (nie auf Touch); data-dichte-fest an einem Bereich (z. B. öffentliche Leseseite) hält ihn auf Normal. */\n' +
    `@media (min-width: ${tokens.breakpoint.sm.$value}) and (pointer: fine) {\n    :root[data-dichte="kompakt"] {\n        --spacing: ${tokens.size.density.kompakt.$value};\n    }\n}\n\n` +
    `:root[data-dichte="komfortabel"] {\n    --spacing: ${tokens.size.density.komfortabel.$value};\n` +
    '    /* Kleinste Schrift der dichten Raster (2xs, DS34) wächst auf 12 px. */\n' +
    `    --text-2xs: ${tokens.font.size.xs.$value};\n    --text-2xs--line-height: ${tokens.font.size.xs.$extensions['ch.eduksx'].lineHeight};\n}\n\n` +
    `[data-dichte-fest] {\n    --spacing: ${spacing};\n}\n\n` +
    '/* Bewegung von Bausteinen (#193): zentral statt im Baustein, z. B. Fortschritt «läuft». */\n' +
    '@keyframes eduksx-indeterminate {\n    0% {\n        left: -33%;\n    }\n    100% {\n        left: 100%;\n    }\n}\n\n' +
    '/* Animationen reduzieren (DS22): wie prefers-reduced-motion, als Schalter der Person (data-bewegung="aus"). */\n' +
    `:root[data-bewegung="aus"] {\n${lines(durations.map((d) => `    --duration-${d.name}: 0ms;`))}\n}\n\n` +
    ':root[data-bewegung="aus"] *,\n:root[data-bewegung="aus"] *::before,\n:root[data-bewegung="aus"] *::after {\n    animation-duration: 0ms !important;\n    animation-iteration-count: 1 !important;\n    transition-duration: 0ms !important;\n    scroll-behavior: auto !important;\n}\n\n' +
    '/* Transparenz deaktivieren (DS22): kein Weichzeichnen, deckender Hintergrund hinter Dialogen (data-transparenz="aus"). */\n' +
    ':root[data-transparenz="aus"] *,\n:root[data-transparenz="aus"] *::backdrop {\n    backdrop-filter: none !important;\n}\n\n' +
    ':root[data-transparenz="aus"] dialog::backdrop {\n    background-color: color-mix(in srgb, black 70%, var(--background)) !important;\n}\n' +
    '\n/* Stile (DS20, #287): data-stil am Wurzelelement oder an einem Bereich. Formen, Schatten, Titelschrift, Seitenfläche. */\n' +
    ':root {\n    --stil-page: var(--background);\n    --stil-page-bild: none;\n    --stil-hero: var(--background);\n    --stil-hero-bild: none;\n}\n\n' +
    stile
        .map((s) => {
            const sel = `[data-stil="${s.key}"]`;
            /* Ein Bereich mit anderem Stil behält seine eigene Titelgrösse (#303) */
            const titel = `${sel} [data-slot="page-header"] h1:not(${sel} [data-stil]:not(${sel}) *)`;
            const vars = (list) => lines(list.map(([n, v]) => `    --${n}: ${v};`));
            /* Nur in diesem Stil, nicht in einem Bereich mit anderem Stil; am Wurzelelement oder darunter */
            const nurHier = (ziel) => `:root:not([data-kontrast="an"]) :is(${sel}, ${sel} *):is(${ziel}):not(${sel} [data-stil]:not(${sel}) *)`;
            const durchscheinend = (ziel) => nurHier(ziel).replace(':root', ':root:not([data-transparenz="aus"])');
            return (
                `/* Stil «${s.name}» */\n${sel} {\n${vars(s.light)}\n}\n\n` +
                `.dark${sel},\n.dark ${sel},\n${sel} .dark {\n${vars(s.dark)}\n}\n\n` +
                (s.titleSize
                    ? `${titel} {\n    font-size: ${s.titleSize.mobile};\n    line-height: ${tokens.font.leading.tight.$value};\n}\n\n` +
                      `@media (min-width: ${mdBreakpoint}) {\n    ${titel} {\n        font-size: ${s.titleSize.desk};\n    }\n}\n\n`
                    : '') +
                (s.raised
                    ? '/* Plastisch: der Schatten zeigt den Rand, die Leisten gehören zur Seite. Im Kontrastmodus und im Druck bleibt der Rand. */\n' +
                      `@media screen {\n    ${nurHier('.shadow-card.border-border, .shadow-flat')} {\n        border-color: transparent;\n    }\n\n` +
                      /* DataTable: eine Fläche wie die fixierten Spalten, plastisch wie eine Karte, ausser sie steht schon in einer */
                      `    ${nurHier('[data-slot="data-table"] > .border')}:not(.shadow-card *) {\n        border-color: transparent;\n        background-color: var(--background);\n        box-shadow: var(--shadow-card);\n    }\n\n` +
                      `    ${nurHier('[data-slot="app-header"], [data-slot="app-footer"], [data-slot="sidebar"], [data-slot="sidebar-topbar"]')} {\n        background-color: var(--stil-page);\n    }\n}\n\n`
                    : '') +
                (s.glass
                    ? '/* Glas: Flächen lassen die Seite durchscheinen. Weichgezeichnet wird nur, was über Inhalt steht (Kopf- und Pfad-Leiste), in einer eigenen\n' +
                      '   Ebene (::before): Am Element selbst würde es fest platzierte Menüs darin verschieben. Deckend im Kontrastmodus, im Druck und ohne Transparenz. */\n' +
                      `@media screen {\n    ${durchscheinend('.bg-card.shadow-card:not([data-slot="selection-bar"], .transition-colors:hover)')} {\n        background-color: color-mix(in srgb, var(--card) var(--glas-karte), transparent);\n    }\n\n` +
                      `    ${durchscheinend('[data-slot="sidebar"]')} {\n        background-color: color-mix(in srgb, var(--sidebar) var(--glas-karte), transparent);\n    }\n\n` +
                      `    ${durchscheinend('[data-slot="app-header"], [data-slot="sidebar-topbar"]')} {\n        background-color: transparent;\n    }\n\n` +
                      `    ${durchscheinend('[data-slot="app-header"], [data-slot="sidebar-topbar"]')}::before {\n        content: "";\n        position: absolute;\n        inset: 0;\n        z-index: -1;\n        background-color: color-mix(in srgb, var(--background) var(--glas-leiste), transparent);\n        backdrop-filter: blur(16px);\n    }\n\n` +
                      `    ${durchscheinend('[data-slot="app-header"]:not(.sticky)')} {\n        position: relative;\n        z-index: var(--layer-header);\n    }\n}\n\n` +
                      /* Safari und Firefox kennen die Abfrage nicht: Sie schaltet nur ab, das Glas hängt nicht davon ab */
                      `:root {\n    --glas-karte: ${GLAS.karte}%;\n    --glas-leiste: ${GLAS.leiste}%;\n}\n\n@media (prefers-reduced-transparency: reduce) {\n    :root {\n        --glas-karte: 100%;\n        --glas-leiste: 100%;\n    }\n}\n\n`
                    : '')
            );
        })
        .join('') +
    ':root[data-stil] body,\n[data-stil]:not(:root) {\n    background-color: var(--stil-page);\n    background-image: var(--stil-page-bild);\n}\n\n' +
    ':root[data-stil] body {\n    background-attachment: fixed;\n}\n\n' +
    '/* Titelschrift des Stils; die Wortmarke bleibt in jedem Stil Inter (M6). */\n' +
    '[data-stil] :is(h1, h2, h3, h4) {\n    font-family: var(--font-title);\n}\n\n' +
    '[data-stil] [data-wortmarke] {\n    font-family: var(--font-sans);\n}\n\n' +
    '/* Kontrast vor Stil: keine Verläufe, Seite in der Hintergrundfarbe. */\n' +
    ':root[data-kontrast="an"],\n:root[data-kontrast="an"] [data-stil],\n:root[data-kontrast="an"] [data-stil] .dark {\n    --stil-page: var(--background);\n    --stil-page-bild: none;\n    --stil-hero: var(--background);\n    --stil-hero-bild: none;\n}\n\n' +
    '/* Modul-Symbole Campus: helle oder dunkle Fassung je Farbschema (ModuleSymbol, #287). */\n' +
    '[data-symbol-schema="dunkel"] {\n    display: none;\n}\n\n' +
    '@media screen {\n    .dark [data-symbol-schema="hell"] {\n        display: none;\n    }\n\n    .dark [data-symbol-schema="dunkel"] {\n        display: inline;\n    }\n}\n' +
    '\n/* Standard «EduKSX - Orange» ausdrücklich, z. B. für einen Bereich in einer Seite mit anderem Theme. */\n' +
    `[data-theme="eduksx"] {\n${decl('light')}\n}\n\n` +
    `.dark[data-theme="eduksx"],\n.dark [data-theme="eduksx"],\n[data-theme="eduksx"] .dark {\n${decl('dark')}\n}\n` +
    themes
        .map((t) => {
            // Volles Farbset (Standard + Abweichungen), damit ein Bereich nie Farben eines äusseren Themes erbt.
            const vars = (mode) => lines(colors.map((c) => `    --${c.name}: ${t[mode][c.name] ?? c[mode]};`));
            const sel = `[data-theme="${t.key}"]`;
            return (
                `\n/* Theme «${t.name}» (DS11): data-theme="${t.key}" am Wurzelelement oder an einem Bereich. */\n` +
                `${sel} {\n${vars('light')}\n}\n\n` +
                `.dark${sel},\n.dark ${sel},\n${sel} .dark {\n${vars('dark')}\n}\n`
            );
        })
        .join('') +
    // Kontrastmodus nach den Themes und mit höherer Spezifität (:root), damit er über jedem Theme wirkt.
    '\n/* Kontrast erhöht (DS19): data-kontrast="an" am Wurzelelement, über jedem Theme, hell und dunkel. */\n' +
    `:root[data-kontrast="an"] {\n${lines(Object.entries(kontrast.light).map(([n, v]) => `    --${n}: ${v};`))}\n}\n\n` +
    `:root.dark[data-kontrast="an"] {\n${lines(Object.entries(kontrast.dark).map(([n, v]) => `    --${n}: ${v};`))}\n}\n\n` +
    // Kontrastmodus je Theme (#105): volles Farbset (Standard + Theme + Kontrastmodus + Abweichungen des Themes), am
    // Wurzelelement und an einem Bereich mit data-theme; höhere Spezifität als Theme und allgemeiner Kontrastmodus.
    [{ key: 'eduksx', name: 'EduKSX - Orange', light: {}, dark: {}, kontrast: { light: {}, dark: {} } }, ...themes]
        .map((t) => {
            const vars = (mode) =>
                lines(colors.map((c) => `    --${c.name}: ${t.kontrast[mode][c.name] ?? kontrast[mode][c.name] ?? t[mode][c.name] ?? c[mode]};`));
            const sel = `[data-theme="${t.key}"]`;
            return (
                `\n/* Kontrastmodus im Theme «${t.name}» (#105). */\n` +
                `:root[data-kontrast="an"]${sel},\n:root[data-kontrast="an"] ${sel} {\n${vars('light')}\n}\n\n` +
                `:root.dark[data-kontrast="an"]${sel},\n:root.dark[data-kontrast="an"] ${sel},\n:root[data-kontrast="an"] .dark ${sel},\n:root[data-kontrast="an"] ${sel} .dark {\n${vars('dark')}\n}\n`
            );
        })
        .join('') +
    '\n' +
    '/* Ohne Schatten und Transparenz, deutlicher Fokus, Links unterstrichen, gewählte Umschalter mit Ring (wie GUI-EX). */\n' +
    ':root[data-kontrast="an"] * {\n    box-shadow: none !important;\n    text-shadow: none !important;\n    backdrop-filter: none !important;\n}\n\n' +
    ':root[data-kontrast="an"] :focus-visible {\n    outline: 3px solid var(--ring) !important;\n    outline-offset: 2px !important;\n}\n\n' +
    ':root[data-kontrast="an"] a {\n    text-decoration-line: underline;\n}\n\n' +
    ':root[data-kontrast="an"] [data-slot="toggle-group"] {\n    outline: 1px solid var(--border);\n}\n\n' +
    ':root[data-kontrast="an"] [data-slot="toggle-group"] [aria-pressed="true"] {\n    box-shadow: 0 0 0 2px var(--foreground) !important;\n}\n\n' +
    printCss,
);

// Tailwind 4: Farben als Theme (bg-primary, text-muted-foreground …). Basis-Tokens als «reference»: Tailwind
// erzeugt die Klassen (text-sm, rounded-md, shadow-sm, max-w-page-optimized, ease-out …), die Werte kommen aus
// tokens.css. Breakpoints müssen fest stehen, weil Media Queries keine Variablen kennen.
const themeCss =
    header +
    '@theme inline {\n' +
    colors.map((c) => `    --color-${c.name}: var(--${c.name});`).join('\n') +
    '\n}\n\n' +
    '@theme inline reference {\n' +
    lines(
        [
            '--font-sans',
            '--font-title',
            '--font-mono',
            '--spacing',
            ...fontSizes.flatMap((f) => [`--text-${f.name}`, `--text-${f.name}--line-height`]),
            ...weights.map((w) => `--font-weight-${w.name}`),
            ...leadings.map((l) => `--leading-${l.name}`),
            ...trackings.map((t) => `--tracking-${t.name}`),
            ...radii.map((r) => `--radius-${r.name}`),
            ...shadows.map((s) => `--shadow-${s.name}`),
            ...containers.map((c) => `--container-${c.name}`),
            ...easings.map((e) => `--ease-${e.name}`),
        ].map((n) => `    ${n}: var(${n});`),
    ) +
    '\n    --default-transition-duration: var(--duration-fast);\n    --default-transition-timing-function: var(--ease-standard);\n}\n\n' +
    '@theme {\n' +
    lines(breakpoints.map((b) => `    --breakpoint-${b.name}: ${b.value};`)) +
    '\n}\n\n' +
    `/* desk: nicht Handy – ab ${tokens.breakpoint.sm.$value} Breite, ausser Handy quer (grobe Bedienung und höchstens 500 px hoch).\n` +
    '   Übernommen aus EduKSX-Glossary (#253). */\n' +
    '@custom-variant desk {\n' +
    `    @media (min-width: ${tokens.breakpoint.sm.$value}) and (pointer: fine), (min-width: ${tokens.breakpoint.sm.$value}) and (min-height: 501px) {\n        @slot;\n    }\n}\n\n` +
    '/* dark: folgt dem Farbschema-Schalter (Klasse .dark), nicht dem Betriebssystem (#436). Farben bleiben Tokens. */\n' +
    '@custom-variant dark (&:where(.dark, .dark *));\n\n' +
    '/* Textrollen: typo-h1 … typo-small (Schrift, Grösse, Gewicht, Zeilenhöhe in einem). */\n' +
    roles
        .map(
            (r) =>
                `@utility typo-${r.name} {\n    font-family: var(--font-${/^h\d$/.test(r.name) ? 'title' : 'sans'});\n    font-size: var(--typo-${r.name}-size);\n` +
                `    font-weight: var(--typo-${r.name}-weight);\n    line-height: var(--typo-${r.name}-leading);\n` +
                `    letter-spacing: var(--typo-${r.name}-tracking);\n}\n`,
        )
        .join('\n');

// Web-Komponenten der Plugins (Plugins P5): gleiche Werte mit Präfix --eduksx-*.
const eduksxCss =
    header +
    ':root, :host {\n' +
    colors.map((c) => `    --eduksx-${c.name}: var(--${c.name}, ${c.light});`).join('\n') +
    '\n' +
    lines(baseVars.map(([n, v]) => `    --eduksx-${n}: var(--${n}, ${v});`)) +
    '\n}\n';

const generated =
    '// Erzeugt aus tokens/tokens.json – nicht von Hand ändern (npm run tokens).\n' +
    `export const TOKENS = ${JSON.stringify(colors, null, 4)} as const;\n\n` +
    `export const CONTRAST_PAIRS = ${JSON.stringify(pairs, null, 4)} as const;\n\n` +
    `export const BUILTIN_THEMES = ${JSON.stringify(themes, null, 4)} as const;\n\n` +
    `/** Kontrastmodus «Kontrast erhöht» (DS19): Abweichungen hell und dunkel, wirkt über jedem Theme. */\n` +
    `export const CONTRAST_MODE = ${JSON.stringify(kontrast, null, 4)} as const;\n\n` +
    `/** Wählbare Stile (DS20, #287) mit den Flächen für die Kontrastprüfung */\n` +
    `export const STYLES = ${JSON.stringify(stile.map(({ key, name, description, page, hero }) => ({ key, name, description, page, hero })), null, 4)} as const;\n`;

// Modul-Symbole Campus (#287), Bühne und Clay: SVG-Text je Variante, im Paket eigene Dateien, die erst bei Bedarf geladen werden.
const symbole = (familie, variante) => {
    const lesen = (ordner) =>
        Object.fromEntries(
            readdirSync(join(root, 'icons', familie, ordner))
                .filter((f) => f.endsWith('-color.svg'))
                .sort()
                .map((f) => [f.replace(/^eduksx-/, '').replace(/-?color\.svg$/, '') || 'eduksx', readFileSync(join(root, 'icons', familie, ordner, f), 'utf8').trim()]),
        );
    return (
        `// Erzeugt aus icons/${familie}/ – nicht von Hand ändern (npm run tokens).\n` +
        `export const hell: Record<string, string> = ${JSON.stringify(lesen(variante))};\n` +
        `export const dunkel: Record<string, string> = ${JSON.stringify(lesen(`${variante}-dark`))};\n`
    );
};

mkdirSync(join(root, 'dist'), { recursive: true });
mkdirSync(join(root, 'src/generated'), { recursive: true });
writeFileSync(join(root, 'dist/tokens.css'), tokensCss);
writeFileSync(join(root, 'dist/theme.css'), themeCss);
writeFileSync(join(root, 'dist/eduksx.css'), eduksxCss);
writeFileSync(join(root, 'src/generated/tokens.ts'), generated);
for (const [f, v] of [['campus', '2d'], ['campus', '3d'], ['buehne', 'flach'], ['buehne', 'podest'], ['clay', '2d']]) writeFileSync(join(root, `src/generated/${f}-${v}.ts`), symbole(f, v));
// Nur für die Tests: erzeugte CSS als Text (wird nicht aus src/index.ts exportiert).
writeFileSync(
    join(root, 'src/generated/css.ts'),
    '// Erzeugt aus tokens/tokens.json – nicht von Hand ändern (npm run tokens).\n' +
        `export const TOKENS_CSS = ${JSON.stringify(tokensCss)};\n` +
        `export const THEME_CSS = ${JSON.stringify(themeCss)};\n` +
        `export const EDUKSX_CSS = ${JSON.stringify(eduksxCss)};\n`,
);
console.log(`Tokens: ${colors.length} Farben, ${themes.length} Themes, ${baseVars.length} Basis-Werte, ${roles.length} Textrollen → dist/tokens.css, dist/theme.css, dist/eduksx.css`);
