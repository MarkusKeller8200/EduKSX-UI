/**
 * Automatische Prüfung einer Modul-Adresse (#82): öffnet die Seite in jeder Pflicht-Ansicht hell und dunkel, führt die
 * `auto`-Regeln aus dem Katalog aus und macht je ein Bildschirmfoto. Braucht Playwright mit Chromium.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ladefehler } from './fehler.mjs';
import { ANSICHTEN, DICHTEN, REGELN, SCHEMATA } from './regeln.mjs';

const require = createRequire(import.meta.url);

function axeQuelle() {
    return readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
}

/** Läuft vor jedem Skript der Seite: setzt die Wahl wie eine Person und merkt sich, ob beim ersten Zeichnen dunkel galt. */
function vorbereitung({ schema, ansicht, dichte }) {
    try {
        localStorage.setItem('eduksx:farbschema', schema);
        if (ansicht) localStorage.setItem('eduksx:ansicht', ansicht);
        if (dichte) localStorage.setItem('eduksx:dichte', dichte);
    } catch {
        /* ohne Speicher */
    }
    window.__guiTester = { dunkelBeimZeichnen: null };
    const merken = () => {
        if (window.__guiTester.dunkelBeimZeichnen === null && document.body) {
            window.__guiTester.dunkelBeimZeichnen = document.documentElement.classList.contains('dark');
        }
    };
    new MutationObserver(merken).observe(document, { childList: true, subtree: true });
}

/** Prüfungen im Browser; bekommt die Ansicht und gibt je Regel { ok, detail } zurück. */
function imBrowser({ ansicht, schema }) {
    const r = {};
    const sichtbar = (el) => {
        const s = getComputedStyle(el);
        const b = el.getBoundingClientRect();
        return s.visibility !== 'hidden' && s.display !== 'none' && b.width > 2 && b.height > 2; // sr-only (1 × 1) gilt als unsichtbar
    };
    const text = document.body ? document.body.innerText : '';

    const lang = document.documentElement.getAttribute('lang') || '';
    r.sprache = { ok: lang === 'de-CH', detail: lang ? `lang="${lang}"` : 'lang fehlt' };
    r.seitentitel = { ok: document.title.trim().length > 0, detail: document.title || 'kein Titel' };

    // Touch-Ziele (WCAG 2.5.8: Links im Fliesstext ausgenommen)
    const klein = [];
    document.querySelectorAll('button, [role="button"], input:not([type="hidden"]), select, textarea, a[href], [role="tab"], [role="checkbox"], [role="switch"]').forEach((el) => {
        if (!sichtbar(el)) return;
        if (el.tagName === 'A' && el.closest('p, li, td, dd, figcaption')) return;
        const b = el.getBoundingClientRect();
        if (b.width < 24 || b.height < 24) klein.push(`${el.tagName.toLowerCase()}${el.getAttribute('aria-label') ? ` «${el.getAttribute('aria-label')}»` : el.textContent ? ` «${el.textContent.trim().slice(0, 30)}»` : ''} ${Math.round(b.width)}×${Math.round(b.height)}`);
    });
    r['touch-ziele'] = { ok: klein.length === 0, detail: klein.length ? `${klein.length} zu klein: ${klein.slice(0, 5).join('; ')}` : 'alle ≥ 24 × 24 px' };

    // Schrift
    const familie = getComputedStyle(document.body).fontFamily;
    r['schrift-inter'] = { ok: /^\s*"?Inter/i.test(familie), detail: familie };
    let kleinste = 99;
    let kleinstesEl = '';
    document.querySelectorAll('body *').forEach((el) => {
        if (!el.childNodes.length || !sichtbar(el)) return;
        const hatText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!hatText || el.closest('.sr-only')) return;
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (px < kleinste) {
            kleinste = px;
            kleinstesEl = el.textContent.trim().slice(0, 30);
        }
    });
    r['schrift-min'] = { ok: kleinste >= 12, detail: kleinste === 99 ? 'kein Text' : `kleinste ${kleinste} px («${kleinstesEl}»)` };

    // Aufbau
    r.kopfzeile = { ok: !!document.querySelector('header, [role="banner"]'), detail: document.querySelector('header, [role="banner"]') ? 'vorhanden' : 'fehlt' };
    const main = document.querySelector('main, [role="main"]');
    r.hauptbereich = { ok: !!main, detail: main ? 'vorhanden' : 'kein <main>' };

    // Umschalter
    const gruppe = (name) => [...document.querySelectorAll('[role="group"]')].find((g) => (g.getAttribute('aria-label') || '').toLowerCase() === name);
    const fs = gruppe('farbschema');
    const fsKnoepfe = fs ? [...fs.querySelectorAll('button')].filter(sichtbar).map((b) => b.getAttribute('aria-label') || b.textContent.trim()) : [];
    r['farbschema-umschalter'] = { ok: fsKnoepfe.length === 3, detail: fs ? fsKnoepfe.join(', ') || 'nicht sichtbar' : 'Gruppe «Farbschema» fehlt' };
    if (!ansicht.mobil) {
        const an = gruppe('ansicht');
        const anKnoepfe = an ? [...an.querySelectorAll('button')].filter(sichtbar).map((b) => b.getAttribute('aria-label') || b.textContent.trim()) : [];
        const noetig = [['Mobil', /mobil|handy/i], ['Darstellungsoptimiert', /darstellungsoptimiert/i], ['Breit', /^breit/i], ['Voll', /^voll/i]];
        const fehlt = noetig.filter(([, re]) => !anKnoepfe.some((k) => re.test(k))).map(([n]) => n);
        r['ansicht-umschalter'] = { ok: !!an && fehlt.length === 0, detail: an ? `${anKnoepfe.join(', ')}${fehlt.length ? ` – fehlt: ${fehlt.join(', ')}` : ''}` : 'Gruppe «Ansicht» fehlt' };
        const voll = [...document.querySelectorAll('button')].some((b) => sichtbar(b) && /vollbild/i.test(b.getAttribute('aria-label') || b.textContent));
        r.vollbild = { ok: voll, detail: voll ? 'vorhanden' : 'kein Knopf «Vollbild»' };
        if (main) {
            // Breite des Inhalts: breitestes direktes Kind von <main> (dort sitzt die max-w-Klasse), sonst <main> selbst
            const breite = main.getBoundingClientRect().width;
            const max = { optimized: 1152, wide: 1536, full: Infinity }[ansicht.ansicht];
            const innen = [...main.children].filter(sichtbar).map((c) => c.getBoundingClientRect().width);
            const gemessen = Math.round(innen.length ? Math.min(breite, Math.max(...innen)) : breite);
            const ok = ansicht.ansicht === 'full' ? gemessen > 1536 : gemessen <= max + 1;
            r.seitenbreite = { ok, detail: `Inhalt ${gemessen} px, erwartet ${ansicht.ansicht === 'full' ? '> 1536 px' : `≤ ${max} px`}` };
        } else {
            r.seitenbreite = { ok: false, detail: 'ohne <main> nicht messbar' };
        }
    }

    // Speicher
    const fremd = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (['view-width', 'appearance', 'registry:ansicht'].includes(k)) fremd.push(k);
    }
    const fsWert = localStorage.getItem('eduksx:farbschema');
    const anWert = localStorage.getItem('eduksx:ansicht');
    const gueltig = ['light', 'dark', 'system'].includes(fsWert) && (anWert === null || ['mobile', 'optimized', 'wide', 'full'].includes(anWert));
    r.speicher = { ok: fremd.length === 0 && gueltig, detail: `eduksx:farbschema=${fsWert}, eduksx:ansicht=${anWert}${fremd.length ? `; alte Schlüssel: ${fremd.join(', ')}` : ''}` };

    // Aufblitzen (nur dunkel aussagekräftig)
    if (schema === 'dark') {
        const beim = window.__guiTester?.dunkelBeimZeichnen;
        r.aufblitzen = { ok: beim === true, detail: beim === true ? 'dunkel ab dem ersten Zeichnen' : 'beim ersten Zeichnen noch hell' };
    }

    // Lesebreite
    const breit = [...document.querySelectorAll('main p, article p')].filter((p) => sichtbar(p) && p.textContent.trim().length > 120).filter((p) => {
        const fsPx = parseFloat(getComputedStyle(p).fontSize);
        return p.getBoundingClientRect().width > fsPx * 45; // ≈ 75ch (1ch ≈ 0,6 em bei Inter)
    });
    r.lesebreite = { ok: breit.length === 0, detail: breit.length ? `${breit.length} Absätze breiter als ≈ 75 Zeichen` : 'eingehalten' };

    // Texte
    const sz = (text.match(/[^\s]*ß[^\s]*/g) || []).filter((w) => !/^«?ß»?$/.test(w)); // «ß» als Zeichen in Erklärungen ausgenommen
    r['kein-sz'] = { ok: sz.length === 0, detail: sz.length ? `«${[...new Set(sz)].slice(0, 5).join('», «')}»` : 'kein ß' };
    const sj = [];
    for (const m of text.matchAll(/(Schuljahr\s+)?\b(20\d\d)\s*\/\s*(\d{2,4})\b/g)) if (!m[1]) sj.push(m[0]);
    for (const m of text.matchAll(/\bSJ\s*20\d\d\b|\bSchuljahr\s+\d\d\s*\/|\b\d\d\/\d\d\b(?=\s|$)/g)) {
        const davor = text.slice(Math.max(0, m.index - 3), m.index);
        if (!/SJ\s?$/.test(davor)) sj.push(m[0]);
    }
    r.schuljahr = { ok: sj.length === 0, detail: sj.length ? `prüfen: «${[...new Set(sj)].slice(0, 5).join('», «')}»` : 'keine abweichende Schreibweise gefunden' };
    const ok = [...document.querySelectorAll('button, [role="button"], input[type="submit"]')].filter((b) => /^(ok|ja|nein)$/i.test((b.textContent || b.value || '').trim()));
    r.knopftexte = { ok: ok.length === 0, detail: ok.length ? `${ok.length} Knöpfe «OK/Ja/Nein»` : 'eingehalten' };

    return r;
}

function reflowImBrowser() {
    const zuBreit = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    return { ok: !zuBreit, detail: zuBreit ? `Seite ${document.documentElement.scrollWidth} px breit bei 320 px` : 'kein waagrechtes Scrollen' };
}

/**
 * Prüft eine Adresse. `fortschritt(text, anteil)` meldet den Stand. Gibt { ergebnisse, laeufe, fotos } zurück.
 * ergebnisse[regelId] = { status: 'ok'|'fehler'|'warnung'|'hand'|'nicht-geprueft', funde: [{ansicht, schema, detail}] }
 */
export async function pruefen(adresse, ordner, fortschritt = () => {}, erlaubt = () => true, browserArgs = []) {
    const { chromium } = require('playwright');
    const browser = await chromium.launch({ args: browserArgs });
    const axe = axeQuelle();
    const laeufe = [];
    const fotos = [];
    const gesamt = ANSICHTEN.length * SCHEMATA.length + DICHTEN.length + 1;
    let n = 0;
    async function einLauf(ansicht, schema, dichte) {
        n++;
        fortschritt(`${ansicht.titel} · ${schema.titel}${dichte ? ` · ${dichte.titel}` : ''}`, n / gesamt);
        const kontext = await browser.newContext({
            viewport: { width: ansicht.breite, height: ansicht.hoehe },
            isMobile: !!ansicht.mobil,
            hasTouch: !!ansicht.mobil,
            colorScheme: schema.wert,
            locale: 'de-CH',
            timezoneId: 'Europe/Zurich',
            bypassCSP: true, // nur damit axe-core in die geprüfte Seite geladen werden kann
        });
        await kontext.addInitScript(vorbereitung, { schema: schema.wert, ansicht: ansicht.ansicht ?? null, dichte: dichte?.id ?? null });
        await schuetzen(kontext, erlaubt);
        const seite = await kontext.newPage();
        const ursprung = new URL(adresse).origin;
        const fremdeSchriften = new Set();
        seite.on('request', (req) => {
            const u = req.url();
            if ((req.resourceType() === 'font' || /fonts\.(googleapis|gstatic)\.com|use\.typekit|fonts\.bunny/.test(u)) && !u.startsWith(ursprung)) {
                fremdeSchriften.add(new URL(u).host);
            }
        });
        const lauf = { ansicht: dichte ? `${ansicht.id}-${dichte.id}` : ansicht.id, schema: schema.id, ergebnisse: {}, fehler: null };
        try {
            await seite.goto(adresse, { waitUntil: 'networkidle', timeout: 30000 });
            await seite.evaluate(() => document.fonts && document.fonts.ready);
            lauf.ergebnisse = await seite.evaluate(imBrowser, { ansicht, schema: schema.wert });
            if (dichte) {
                const gesetzt = await seite.evaluate(() => document.documentElement.getAttribute('data-dichte'));
                lauf.ergebnisse.dichte = { ok: gesetzt === dichte.id, detail: gesetzt === dichte.id ? `data-dichte="${gesetzt}"` : `eduksx:dichte=${dichte.id} gespeichert, data-dichte fehlt` };
                await seite.keyboard.press('Control+k');
                await seite.waitForTimeout(300);
                const suche = await seite.evaluate(() => !!document.querySelector('dialog[open] [role="combobox"], [role="dialog"] [role="combobox"]'));
                lauf.ergebnisse.suche = { ok: suche, detail: suche ? 'Ctrl+K öffnet die Suche' : 'Ctrl+K öffnet keine Suche (Kombinationsfeld im Dialog)' };
                await seite.keyboard.press('Escape');
            }
            lauf.ergebnisse['schrift-fremd'] = { ok: fremdeSchriften.size === 0, detail: fremdeSchriften.size ? `Abrufe bei ${[...fremdeSchriften].join(', ')}` : 'nur eigene Schriften' };
            const cookies = (await kontext.cookies()).map((c) => c.name).filter((c) => /appearance|farbschema|ansicht|view-width|theme/i.test(c));
            if (cookies.length) lauf.ergebnisse.speicher = { ok: false, detail: `Cookie: ${cookies.join(', ')}` };
            await seite.addScriptTag({ content: axe });
            const axeErg = await seite.evaluate(async () => {
                // eslint-disable-next-line no-undef
                const res = await axe.run(document, { resultTypes: ['violations'] });
                // Wortmarke = Logo: keine Kontrastanforderung (WCAG 1.4.3, KONZEPT-MARKE 5.1, #86)
                const logo = (n) => n.target.some((t) => typeof t === 'string' && document.querySelector(t)?.closest('[data-wortmarke]'));
                return res.violations
                    .map((v) => ({ ...v, nodes: v.id === 'color-contrast' ? v.nodes.filter((n) => !logo(n)) : v.nodes }))
                    .filter((v) => v.nodes.length)
                    .map((v) => ({ id: v.id, impact: v.impact, hilfe: v.help, anzahl: v.nodes.length }));
            });
            const block = axeErg.filter((v) => v.impact === 'serious' || v.impact === 'critical');
            const rest = axeErg.filter((v) => !(v.impact === 'serious' || v.impact === 'critical'));
            const fmt = (l) => l.map((v) => `${v.id} (${v.impact}, ${v.anzahl}×): ${v.hilfe}`).join('; ');
            lauf.ergebnisse['axe-blockierend'] = { ok: block.length === 0, detail: block.length ? fmt(block) : 'keine' };
            lauf.ergebnisse['axe-hinweise'] = { ok: rest.length === 0, detail: rest.length ? fmt(rest) : 'keine' };
            const datei = `${lauf.ansicht}-${schema.id}.png`;
            await seite.screenshot({ path: join(ordner, datei) });
            fotos.push({ datei, ansicht: dichte ? `${ansicht.titel} · ${dichte.titel}` : ansicht.titel, schema: schema.titel });
        } catch (e) {
            lauf.fehler = ladefehler(e);
        }
        laeufe.push(lauf);
        await kontext.close();
    }
    try {
        for (const ansicht of ANSICHTEN) {
            for (const schema of SCHEMATA) await einLauf(ansicht, schema, null);
        }
        const desktop = ANSICHTEN.find((a) => a.id === 'desktop-optimiert');
        for (const dichte of DICHTEN) await einLauf(desktop, SCHEMATA[0], dichte);
        n++;
        fortschritt('Reflow 320 px', n / gesamt);
        const kontext = await browser.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, locale: 'de-CH' });
        await schuetzen(kontext, erlaubt);
        const seite = await kontext.newPage();
        const lauf = { ansicht: 'reflow-320', schema: 'hell', ergebnisse: {}, fehler: null };
        try {
            await seite.goto(adresse, { waitUntil: 'networkidle', timeout: 30000 });
            lauf.ergebnisse.reflow = await seite.evaluate(reflowImBrowser);
            await seite.screenshot({ path: join(ordner, 'reflow-320.png') });
            fotos.push({ datei: 'reflow-320.png', ansicht: '320 px (Reflow)', schema: 'Hell' });
        } catch (e) {
            lauf.fehler = ladefehler(e);
        }
        laeufe.push(lauf);
        await kontext.close();
    } finally {
        await browser.close();
    }
    return { ergebnisse: zusammenfassen(laeufe), laeufe, fotos };
}

/** Seitenwechsel (auch Weiterleitungen) nur zu erlaubten Adressen – der Tester ist kein Sprungbrett (SSRF). */
async function schuetzen(kontext, erlaubt) {
    await kontext.route('**/*', (route) => {
        const req = route.request();
        if (req.isNavigationRequest() && !erlaubt(req.url())) return route.abort('blockedbyclient');
        return route.continue();
    });
}

/** Fasst die Läufe je Regel zusammen. */
export function zusammenfassen(laeufe) {
    const out = {};
    for (const regel of REGELN) {
        if (regel.art === 'hand') {
            out[regel.id] = { status: 'hand', funde: [] };
            continue;
        }
        const funde = [];
        let geprueft = false;
        for (const lauf of laeufe) {
            const e = lauf.ergebnisse?.[regel.id];
            if (!e) continue;
            geprueft = true;
            if (!e.ok) funde.push({ ansicht: lauf.ansicht, schema: lauf.schema, detail: e.detail });
        }
        out[regel.id] = { status: !geprueft ? 'nicht-geprueft' : funde.length ? regel.schwere : 'ok', funde };
    }
    const abbrueche = laeufe.filter((l) => l.fehler).map((l) => `${l.ansicht}/${l.schema}: ${l.fehler}`);
    if (abbrueche.length) out._abbrueche = abbrueche;
    return out;
}
