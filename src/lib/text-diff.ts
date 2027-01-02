/*
 * Vergleich von Texten (KONZEPT-BAUSTEINE 2.105, #499), ohne Abhängigkeit und ohne DOM. Kürzeste Folge von Änderungen nach Myers;
 * gemeinsamer Anfang und gemeinsames Ende fallen vorher weg. Der Aufwand wächst mit der Zahl der Änderungen, nicht mit dem Quadrat der Länge.
 */

export type DiffPart = { kind: 'gleich' | 'neu' | 'weg'; text: string };

/** Abschnitt: `a[a0..a1)` wurde zu `b[b0..b1)`; `same`, wenn beide gleich sind */
type Hunk = { same: boolean; a0: number; a1: number; b0: number; b1: number };

/** Mehr Änderungen rechnet der Vergleich nicht aus; der Text gilt dann als ersetzt oder wird in Absätzen verglichen. */
const MAX_EDITS = 1500;

/** `null`, wenn die Texte zu verschieden sind (mehr als `MAX_EDITS` Änderungen) */
function hunks(a: string[], b: string[]): Hunk[] | null {
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let endA = a.length;
    let endB = b.length;
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
        endA--;
        endB--;
    }
    const pairs = middle(a, b, start, endA, start, endB);
    if (!pairs) return null;
    const out: Hunk[] = [];
    let i = 0;
    let j = 0;
    const same = (x: number, y: number, n: number) => {
        if (i < x || j < y) out.push({ same: false, a0: i, a1: x, b0: j, b1: y });
        if (n) out.push({ same: true, a0: x, a1: x + n, b0: y, b1: y + n });
        i = x + n;
        j = y + n;
    };
    if (start) same(0, 0, start);
    for (const [x, y, n] of pairs) same(x, y, n);
    same(endA, endB, a.length - endA);
    return out;
}

/** Gemeinsame Läufe [x, y, Länge] zwischen den Grenzen, aufsteigend */
function middle(a: string[], b: string[], a0: number, a1: number, b0: number, b1: number): [number, number, number][] | null {
    const n = a1 - a0;
    const m = b1 - b0;
    if (!n || !m) return [];
    const limit = Math.min(n + m, MAX_EDITS);
    const v = new Int32Array(2 * limit + 3);
    const zero = limit + 1;
    const trace: Int32Array[] = [];
    for (let d = 0; d <= limit; d++) {
        trace.push(v.slice(zero - d - 1, zero + d + 2));
        for (let k = -d; k <= d; k += 2) {
            // Bei Gleichstand zuerst streichen, dann einfügen: «alt neu» liest sich besser als «neu alt»
            let x = k === -d || (k !== d && v[zero + k - 1] < v[zero + k + 1]) ? v[zero + k + 1] : v[zero + k - 1] + 1;
            let y = x - k;
            while (x < n && y < m && a[a0 + x] === b[b0 + y]) {
                x++;
                y++;
            }
            v[zero + k] = x;
            if (x >= n && y >= m) return back(trace, n, m, a0, b0);
        }
    }
    return null;
}

function back(trace: Int32Array[], n: number, m: number, a0: number, b0: number): [number, number, number][] {
    const out: [number, number, number][] = [];
    let x = n;
    let y = m;
    for (let d = trace.length - 1; d >= 0; d--) {
        const v = trace[d];
        const at = (k: number) => v[k + d + 1];
        const k = x - y;
        const from = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
        const px = d ? at(from) : 0;
        const py = d ? px - from : 0;
        // Anfang des gemeinsamen Laufs nach dem Schritt von (px, py)
        const sx = d ? (from === k + 1 ? px : px + 1) : 0;
        if (x > sx) out.push([a0 + sx, b0 + sx - k, x - sx]);
        x = px;
        y = py;
    }
    return out.reverse();
}

const words = (s: string) => s.split(/(\s+)/).filter((x) => x !== '');
const lines = (s: string) => s.split(/(?<=\n)/).filter((x) => x !== '');

/** Wörter oder Zeilen zweier Texte vergleichen; zusammengesetzt ergeben «gleich» und «neu» genau den neuen Text. */
export function diffWords(before: string, after: string, mode: 'woerter' | 'zeilen' = 'woerter'): DiffPart[] {
    const out: DiffPart[] = [];
    const add = (kind: DiffPart['kind'], text: string) => {
        if (!text) return;
        const last = out[out.length - 1];
        if (last?.kind === kind) last.text += text;
        else out.push({ kind, text });
    };
    const split = mode === 'zeilen' ? lines : words;
    const run = (x: string, y: string, parts: (s: string) => string[], fallback: (() => void) | null) => {
        const a = parts(x);
        const b = parts(y);
        const found = hunks(a, b);
        if (!found) {
            if (fallback) return fallback();
            add('weg', x);
            return add('neu', y);
        }
        for (const h of found) {
            const alt = a.slice(h.a0, h.a1).join('');
            const neu = b.slice(h.b0, h.b1).join('');
            if (h.same) add('gleich', neu);
            else if (parts === lines && mode === 'woerter' && alt && neu) run(alt, neu, words, null);
            else {
                add('weg', alt);
                add('neu', neu);
            }
        }
    };
    // Zu viele geänderte Wörter für einen Durchgang: zuerst Zeilen suchen, darin Wörter
    run(before, after, split, mode === 'woerter' ? () => run(before, after, lines, null) : null);
    return out;
}

/**
 * Änderung an einem Absatz. Gleiches Format, wie es EduKSX-Codex auf dem Server berechnet:
 * `+` Absatz `i` der neuen Fassung ist neu, `~` Absatz `i` ist geändert, `-` gestrichener Absatz, der vor Absatz `vor` stand.
 * `teile`: Wörter in Reihenfolge, `=` gleich, `-` gestrichen, `+` neu.
 */
export type TextChange = { op: '+'; i: number } | { op: '~'; i: number; teile: [string, string][] } | { op: '-'; vor: number; text: string };

/** Absätze eines Textes: getrennt durch eine leere Zeile */
export function textParagraphs(text: string): string[] {
    return text
        .replace(/\r\n?/g, '\n')
        .split(/\n[ \t]*\n/)
        .map((p) => p.replace(/^\n+|\n+$/g, ''))
        .filter((p) => p.trim() !== '');
}

/** Ab diesem Anteil gemeinsamer Wörter gilt ein Absatz als geändert, darunter als gestrichen und neu */
const SIMILAR = 0.35;

function changedWords(before: string, after: string): [string, string][] | null {
    const a = before.split(/\s+/);
    const b = after.split(/\s+/);
    const found = hunks(a, b);
    if (!found) return null;
    const common = found.reduce((sum, h) => sum + (h.same ? h.a1 - h.a0 : 0), 0);
    if ((2 * common) / (a.length + b.length) < SIMILAR) return null;
    return found.flatMap((h): [string, string][] => {
        const neu = b.slice(h.b0, h.b1).join(' ');
        if (h.same) return [['=', neu]];
        const alt = a.slice(h.a0, h.a1).join(' ');
        return [...(alt ? ([['-', alt]] as [string, string][]) : []), ...(neu ? ([['+', neu]] as [string, string][]) : [])];
    });
}

/** Zwei Fassungen Absatz für Absatz vergleichen, geänderte Absätze Wort für Wort */
export function compareTexts(before: string | string[], after: string | string[]): TextChange[] {
    const a = Array.isArray(before) ? before : textParagraphs(before);
    const b = Array.isArray(after) ? after : textParagraphs(after);
    const plain = (p: string) => p.trim().replace(/\s+/g, ' ');
    const found = hunks(a.map(plain), b.map(plain)) ?? [{ same: false, a0: 0, a1: a.length, b0: 0, b1: b.length }];
    const out: TextChange[] = [];
    for (const h of found) {
        if (h.same) continue;
        const pairs = Math.min(h.a1 - h.a0, h.b1 - h.b0);
        for (let k = 0; k < pairs; k++) {
            const teile = changedWords(plain(a[h.a0 + k]), plain(b[h.b0 + k]));
            if (teile) out.push({ op: '~', i: h.b0 + k, teile });
            else out.push({ op: '-', vor: h.b0 + k, text: a[h.a0 + k] }, { op: '+', i: h.b0 + k });
        }
        for (let k = h.a0 + pairs; k < h.a1; k++) out.push({ op: '-', vor: h.b1, text: a[k] });
        for (let k = h.b0 + pairs; k < h.b1; k++) out.push({ op: '+', i: k });
    }
    return out;
}
