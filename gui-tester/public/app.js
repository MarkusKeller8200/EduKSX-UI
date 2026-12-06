// GUI-Tester (#82): Oberfläche ohne Framework. Texte der geprüften Seite immer als Text einsetzen (textContent).
const $ = (id) => document.getElementById(id);
const STATUS = { ok: 'erfüllt', fehler: 'Fehler', warnung: 'Warnung', hand: 'von Hand prüfen', 'nicht-geprueft': 'nicht geprüft', 'hand-ok': 'von Hand erfüllt', 'hand-offen': 'von Hand nicht erfüllt' };
const el = (tag, attrs = {}, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') e.className = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kinder.flat()) if (k != null) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return e;
};

// Farbschema und Ansicht wie in jedem Modul (DS8, DS15, DS16, #72)
function umschalter(gruppe, schluessel, optionen, vorgabe, anwenden) {
    let wert = vorgabe;
    try { wert = localStorage.getItem(schluessel) ?? vorgabe; } catch {}
    if (!optionen.some((o) => o.wert === wert)) wert = vorgabe;
    const zeichnen = () => {
        gruppe.replaceChildren(...optionen.map((o) => el('button', { type: 'button', 'aria-label': o.titel, title: o.titel, 'aria-pressed': String(o.wert === wert), onclick: () => { wert = o.wert; try { localStorage.setItem(schluessel, wert); } catch {} anwenden(wert); zeichnen(); } }, o.zeichen)));
    };
    anwenden(wert);
    zeichnen();
}
const dunkel = (s) => s === 'dark' || (s === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
umschalter($('farbschema'), 'eduksx:farbschema', [{ wert: 'light', titel: 'Hell', zeichen: '☀' }, { wert: 'dark', titel: 'Dunkel', zeichen: '☾' }, { wert: 'system', titel: 'Wie System', zeichen: '◐' }], 'system', (s) => {
    document.documentElement.classList.toggle('dark', dunkel(s));
    document.documentElement.style.colorScheme = dunkel(s) ? 'dark' : 'light';
});
umschalter($('ansicht'), 'eduksx:ansicht', [{ wert: 'mobile', titel: 'Mobil', zeichen: '▯' }, { wert: 'optimized', titel: 'Darstellungsoptimiert', zeichen: '▭' }, { wert: 'wide', titel: 'Breit', zeichen: '↔' }, { wert: 'full', titel: 'Voll (ganze Breite)', zeichen: '⤡' }], 'optimized', (a) => {
    document.documentElement.dataset.ansicht = a;
});
$('vollbild').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()));

let katalog;
let bericht = null;
const hand = {};

function regelnZeichnen() {
    const zeilen = [];
    for (const [bid, btitel] of Object.entries(katalog.bereiche)) {
        zeilen.push(el('tr', {}, el('th', { colspan: '4', class: 'bereich', scope: 'colgroup' }, btitel)));
        for (const r of katalog.regeln.filter((x) => x.bereich === bid)) {
            let st = r.art === 'hand' ? 'hand' : 'nicht-geprueft';
            if (bericht) st = r.art === 'hand' ? (hand[r.id] === true ? 'hand-ok' : hand[r.id] === false ? 'hand-offen' : 'hand') : (bericht.ergebnisse[r.id]?.status ?? 'nicht-geprueft');
            const funde = bericht?.ergebnisse[r.id]?.funde ?? [];
            const zelle = el('td', {}, el('span', {}, r.titel), r.nur === 'desktop' ? el('span', { class: 'klein' }, ' (nur Desktop)') : null);
            if (funde.length) zelle.append(el('ul', {}, funde.slice(0, 14).map((f) => el('li', {}, `${f.ansicht} · ${f.schema}: ${f.detail}`))));
            if (r.art === 'hand' && bericht) {
                const name = `hand-${r.id}`;
                const wahl = (wert, text) => el('label', {}, el('input', { type: 'radio', name, checked: hand[r.id] === wert, onchange: () => { hand[r.id] = wert; regelnZeichnen(); } }), text);
                zelle.append(el('div', { class: 'hand-wahl' }, wahl(true, 'erfüllt'), wahl(false, 'nicht erfüllt')));
            }
            zeilen.push(el('tr', {}, el('td', {}, el('span', { class: `st ${st}` }, STATUS[st])), zelle, el('td', {}, r.art === 'auto' ? 'automatisch' : 'von Hand'), el('td', {}, r.quelle)));
        }
    }
    $('regeln').replaceChildren(...zeilen);
}

function ergebnisZeichnen() {
    $('ergebnis').hidden = false;
    $('fotos-teil').hidden = false;
    const z = bericht.zaehler;
    $('zaehler').replaceChildren(el('span', {}, 'Fehler: ', el('strong', {}, z.fehler)), el('span', {}, 'Warnungen: ', el('strong', {}, z.warnung)), el('span', {}, 'Erfüllt: ', el('strong', {}, z.ok)), el('span', {}, 'Von Hand offen: ', el('strong', {}, z.hand)));
    $('bericht-link').href = `/berichte/${encodeURIComponent(bericht.id)}/bericht.html`;
    const abbr = bericht.ergebnisse._abbrueche ?? [];
    $('abbrueche').replaceChildren(...(abbr.length ? [el('p', { class: 'stand fehler' }, 'Nicht geladen:'), el('ul', {}, abbr.map((a) => el('li', {}, a)))] : []));
    $('fotos').replaceChildren(...bericht.fotos.map((f) => el('figure', {}, el('img', { src: `/berichte/${encodeURIComponent(bericht.id)}/${encodeURIComponent(f.datei)}`, alt: `${f.ansicht}, ${f.schema}`, loading: 'lazy', width: '320', height: '200' }), el('figcaption', {}, `${f.ansicht} · ${f.schema}`))));
    regelnZeichnen();
}

async function api(pfad, opt = {}) {
    const res = await fetch(pfad, { ...opt, headers: { 'Content-Type': 'application/json', ...(opt.headers ?? {}) } });
    const daten = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(daten.fehler ?? `Fehler ${res.status}`);
    return daten;
}

function stand(text, fehler = false) {
    $('stand').textContent = text;
    $('stand').classList.toggle('fehler', fehler);
}

async function warten() {
    const balken = $('balken');
    balken.hidden = false;
    for (;;) {
        const s = await api('/api/stand');
        balken.value = s.anteil ?? 0;
        if (s.status === 'laeuft') stand(`Prüfe: ${s.schritt} …`);
        if (s.status === 'fehler') { balken.hidden = true; $('start').disabled = false; return stand(s.fehler, true); }
        if (s.status === 'fertig') {
            balken.hidden = true;
            $('start').disabled = false;
            bericht = await api(`/api/bericht/${encodeURIComponent(s.id)}`);
            Object.assign(hand, bericht.hand ?? {});
            stand(`Fertig: ${s.adresse}`);
            return ergebnisZeichnen();
        }
        await new Promise((r) => setTimeout(r, 800));
    }
}

$('testseite').addEventListener('click', () => { $('adresse').value = `${location.origin}/testseite/`; });
$('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('start').disabled = true;
    try {
        await api('/api/pruefen', { method: 'POST', body: JSON.stringify({ adresse: $('adresse').value }) });
        localStorage.setItem('eduksx-gui-tester:adresse', $('adresse').value);
        await warten();
    } catch (err) {
        $('start').disabled = false;
        stand(err.message, true);
    }
});
$('hand-speichern').addEventListener('click', async () => {
    try {
        bericht = await api(`/api/bericht/${encodeURIComponent(bericht.id)}`, { method: 'PUT', body: JSON.stringify({ hand }) });
        ergebnisZeichnen();
        stand('Handprüfung im Bericht gespeichert.');
    } catch (err) { stand(err.message, true); }
});
$('issue').addEventListener('click', async () => {
    try {
        const { link } = await api(`/api/bericht/${encodeURIComponent(bericht.id)}/issue?repo=${encodeURIComponent($('repo').value.trim())}`);
        window.open(link, '_blank', 'noopener');
    } catch (err) { stand(err.message, true); }
});

katalog = await api('/api/katalog');
$('umgebung').textContent = katalog.umgebung === 'dev' ? 'DEV' : 'lokal';
$('adresse').value = localStorage.getItem('eduksx-gui-tester:adresse') ?? `${location.origin}/testseite/`;
regelnZeichnen();
const s = await api('/api/stand');
if (s.status === 'laeuft') { $('start').disabled = true; warten(); }
