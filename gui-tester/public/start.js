// Hauptmenü des lokalen Servers (#97): Farbschema, Stand, letzte Berichte. Texte nur als Text einsetzen.
const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v);
    }
    e.append(...kinder.filter((k) => k != null).map((k) => (k instanceof Node ? k : document.createTextNode(String(k)))));
    return e;
};

const dunkel = (s) => s === 'dark' || (s === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
const optionen = [{ wert: 'light', titel: 'Hell', zeichen: '☀' }, { wert: 'dark', titel: 'Dunkel', zeichen: '☾' }, { wert: 'system', titel: 'Wie System', zeichen: '◐' }];
let schema = 'system';
try { schema = localStorage.getItem('eduksx:farbschema') ?? 'system'; } catch {}
function farbschema() {
    document.documentElement.classList.toggle('dark', dunkel(schema));
    document.documentElement.style.colorScheme = dunkel(schema) ? 'dark' : 'light';
    $('farbschema').replaceChildren(...optionen.map((o) => el('button', { type: 'button', 'aria-label': o.titel, title: o.titel, 'aria-pressed': String(o.wert === schema), onclick: () => { schema = o.wert; try { localStorage.setItem('eduksx:farbschema', schema); } catch {} farbschema(); } }, o.zeichen)));
}
farbschema();

try {
    const info = await (await fetch('/api/info')).json();
    $('umgebung').textContent = info.umgebung === 'dev' ? 'DEV' : 'lokal';
    $('stand-info').textContent = `@eduksx/ui ${info.version} · Branch ${info.branch || '–'} · Commit ${info.commit || '–'}`;
    const liste = info.berichte.map((b) =>
        el('li', {}, el('a', { href: `/berichte/${encodeURIComponent(b.id)}/bericht.html` }, b.adresse), el('span', { class: 'leise' }, ` · ${b.zeit} · Fehler ${b.zaehler.fehler}, Warnungen ${b.zaehler.warnung}`)),
    );
    $('berichte').replaceChildren(...(liste.length ? liste : [el('li', { class: 'leise' }, 'Noch keine Berichte.')]));
} catch {
    $('stand-info').textContent = 'Stand nicht verfügbar.';
}
