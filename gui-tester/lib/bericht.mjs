/**
 * Bericht des GUI-Testers (#82): JSON und eigenständige HTML-Seite im Ordner der Prüfung, dazu ein vorbefüllter Link
 * für ein GitHub-Issue mit den offenen Punkten. Alle Texte aus der geprüften Seite werden maskiert.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Hinweis } from './fehler.mjs';
import { BEREICHE, REGELN } from './regeln.mjs';

export const STATUS_TEXT = {
    ok: 'erfüllt',
    fehler: 'Fehler',
    warnung: 'Warnung',
    hand: 'von Hand prüfen',
    'nicht-geprueft': 'nicht geprüft',
    'hand-ok': 'von Hand erfüllt',
    'hand-offen': 'von Hand nicht erfüllt',
};

export function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** Status einer Regel inkl. Handprüfung (`hand`: { [regelId]: true|false }). */
export function statusVon(regel, ergebnis, hand = {}) {
    if (regel.art === 'hand') return hand[regel.id] === true ? 'hand-ok' : hand[regel.id] === false ? 'hand-offen' : 'hand';
    return ergebnis?.status ?? 'nicht-geprueft';
}

export function offenePunkte(bericht) {
    return REGELN.map((r) => ({ regel: r, status: statusVon(r, bericht.ergebnisse[r.id], bericht.hand) })).filter((x) =>
        ['fehler', 'warnung', 'hand-offen'].includes(x.status),
    );
}

/** Vorbefüllter Link «Neues Issue» im gewählten Repo (Owner/Repo), Text gekürzt auf GitHub-taugliche Länge. */
export function issueLink(bericht, repo = 'MarkusKeller8200/EduKSX-UI') {
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Hinweis('Repo als «Owner/Name» angeben.');
    const offen = offenePunkte(bericht);
    const host = new URL(bericht.adresse).host;
    const zeilen = [
        `GUI-Tester (${bericht.zeit}): ${offen.length} offene Punkte für ${bericht.adresse}.`,
        '',
        'Zum Testen abhaken:',
        ...offen.map(({ regel, status }) => {
            const f = bericht.ergebnisse[regel.id]?.funde?.[0];
            return `- [ ] ${regel.titel} (${STATUS_TEXT[status]}, ${regel.quelle})${f ? ` – ${f.ansicht}/${f.schema}: ${f.detail}` : ''}`;
        }),
        '',
        `Bericht: gui-tester/berichte/${bericht.id}/bericht.html (lokal)`,
    ];
    let body = zeilen.join('\n');
    if (body.length > 6000) body = `${body.slice(0, 5900)}\n… (gekürzt, siehe Bericht)`;
    const titel = `GUI-Tester: ${offen.length} offene Punkte (${host})`;
    return `https://github.com/${repo}/issues/new?title=${encodeURIComponent(titel)}&body=${encodeURIComponent(body)}`;
}

export function berichtSchreiben(ordner, bericht) {
    writeFileSync(join(ordner, 'bericht.json'), JSON.stringify(bericht, null, 2));
    writeFileSync(join(ordner, 'bericht.html'), berichtHtml(bericht));
}

const FARBE = { ok: '#1a7f37', 'hand-ok': '#1a7f37', fehler: '#c62828', 'hand-offen': '#c62828', warnung: '#9a6700', hand: '#555', 'nicht-geprueft': '#555' };

function berichtHtml(b) {
    const zeilen = Object.entries(BEREICHE)
        .map(([bid, btitel]) => {
            const regeln = REGELN.filter((r) => r.bereich === bid);
            return `<tr><th colspan="4" class="bereich">${esc(btitel)}</th></tr>${regeln
                .map((r) => {
                    const st = statusVon(r, b.ergebnisse[r.id], b.hand);
                    const funde = (b.ergebnisse[r.id]?.funde ?? []).map((f) => `<li>${esc(f.ansicht)} · ${esc(f.schema)}: ${esc(f.detail)}</li>`).join('');
                    return `<tr><td><span class="st" style="color:${FARBE[st]}">${esc(STATUS_TEXT[st])}</span></td><td>${esc(r.titel)}${funde ? `<ul>${funde}</ul>` : ''}</td><td>${esc(r.art === 'auto' ? 'automatisch' : 'von Hand')}</td><td>${esc(r.quelle)}</td></tr>`;
                })
                .join('')}`;
        })
        .join('');
    const fotos = b.fotos.map((f) => `<figure><img src="${esc(f.datei)}" alt="${esc(`${f.ansicht}, ${f.schema}`)}" loading="lazy"><figcaption>${esc(f.ansicht)} · ${esc(f.schema)}</figcaption></figure>`).join('');
    const abbr = (b.ergebnisse._abbrueche ?? []).map((a) => `<li>${esc(a)}</li>`).join('');
    const z = b.zaehler;
    return `<!doctype html>
<html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>GUI-Tester – Bericht ${esc(b.id)}</title>
<style>
body{font:14px/1.5 Inter,system-ui,sans-serif;margin:24px;color:#222;max-width:1280px}
h1{font-size:24px;margin:0 0 4px} table{border-collapse:collapse;width:100%;margin:16px 0}
td,th{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left;vertical-align:top}
th.bereich{background:#f2f5f8;font-size:13px} .st{font-weight:600;white-space:nowrap} ul{margin:4px 0 0 16px;padding:0;color:#444;font-size:12px}
.fotos{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px} figure{margin:0} img{width:100%;border:1px solid #ddd;border-radius:6px}
figcaption{font-size:12px;color:#555} .zahl{display:inline-block;margin-right:16px}
</style></head><body>
<h1>GUI-Tester – Bericht</h1>
<p>Adresse: <strong>${esc(b.adresse)}</strong> · Zeit: ${esc(b.zeit)} · Umgebung: ${esc(b.umgebung)}</p>
<p><span class="zahl">Fehler: <strong>${z.fehler}</strong></span><span class="zahl">Warnungen: <strong>${z.warnung}</strong></span><span class="zahl">Erfüllt: <strong>${z.ok}</strong></span><span class="zahl">Von Hand offen: <strong>${z.hand}</strong></span></p>
${abbr ? `<p><strong>Nicht geladen:</strong></p><ul>${abbr}</ul>` : ''}
<table><thead><tr><th>Status</th><th>Regel</th><th>Prüfart</th><th>Quelle</th></tr></thead><tbody>${zeilen}</tbody></table>
<h2>Bildschirmfotos</h2><div class="fotos">${fotos}</div>
</body></html>`;
}

export function zaehlen(ergebnisse, hand = {}) {
    const z = { ok: 0, fehler: 0, warnung: 0, hand: 0 };
    for (const r of REGELN) {
        const st = statusVon(r, ergebnisse[r.id], hand);
        if (st === 'ok' || st === 'hand-ok') z.ok++;
        else if (st === 'fehler' || st === 'hand-offen') z.fehler++;
        else if (st === 'warnung') z.warnung++;
        else if (st === 'hand') z.hand++;
    }
    return z;
}
