/*
 * Anordnung für das Diagramm des Datenbankschemas (#481), ohne Fremdpaket: Tabellen stehen in Spalten, eine Tabelle rechts von
 * jenen, auf die sie verweist. Einheiten sind Sechzehntel eines `rem`, damit das Diagramm mit der Schriftgrösse wächst.
 */

export type SchemaBoxInput = { name: string; /** Tabellen, auf die sie verweist */ references: string[]; /** Zeilen im Kasten */ rows: number };
export type SchemaBox = { name: string; x: number; y: number; height: number };
export type SchemaLayout = { boxes: Map<string, SchemaBox>; width: number; height: number };

export const SCHEMA_BOX = { width: 224, head: 36, row: 24, gapX: 88, gapY: 24, margin: 16 } as const;

const hoehe = (rows: number) => SCHEMA_BOX.head + rows * SCHEMA_BOX.row + (rows > 0 ? 8 : 0);

export function schemaLayout(tables: SchemaBoxInput[], maxHeight = 1200): SchemaLayout {
    const nach = new Map(tables.map((t) => [t.name, t]));
    const ebene = new Map<string, number>();
    const offen = new Set<string>();
    // Ebene = längster Weg zu einer Tabelle ohne Verweise; Verweise im Kreis und auf sich selbst zählen nicht
    const tiefe = (name: string): number => {
        const fertig = ebene.get(name);
        if (fertig !== undefined) return fertig;
        offen.add(name);
        const ziele = (nach.get(name)?.references ?? []).filter((r) => nach.has(r) && !offen.has(r));
        const n = ziele.length ? Math.max(...ziele.map(tiefe)) + 1 : 0;
        offen.delete(name);
        ebene.set(name, n);
        return n;
    };
    tables.forEach((t) => tiefe(t.name));
    const verbunden = new Set(tables.flatMap((t) => (t.references.some((r) => nach.has(r)) ? [t.name, ...t.references] : [])));
    const spalten: SchemaBoxInput[][] = [];
    for (const t of tables.filter((x) => verbunden.has(x.name))) (spalten[ebene.get(t.name)!] ??= []).push(t);
    const einzeln = tables.filter((t) => !verbunden.has(t.name));
    if (einzeln.length) spalten.push(einzeln);

    const boxes = new Map<string, SchemaBox>();
    const { width, gapX, gapY, margin } = SCHEMA_BOX;
    let x: number = margin;
    let unten = 0;
    for (const spalte of spalten.filter(Boolean)) {
        // nahe bei den Tabellen, auf die verwiesen wird: weniger gekreuzte Linien
        const mitte = (t: SchemaBoxInput) => {
            const ys = t.references.flatMap((r) => boxes.get(r)?.y ?? []);
            return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0;
        };
        const sortiert = spalte.map((t, i) => ({ t, i, m: mitte(t) })).sort((a, b) => a.m - b.m || a.i - b.i);
        let y: number = margin;
        for (const { t } of sortiert) {
            const h = hoehe(t.rows);
            if (y > margin && y + h > maxHeight) {
                x += width + gapX;
                y = margin;
            }
            boxes.set(t.name, { name: t.name, x, y, height: h });
            y += h + gapY;
            unten = Math.max(unten, y - gapY);
        }
        x += width + gapX;
    }
    return { boxes, width: Math.max(x - gapX + margin, 0), height: unten + margin };
}

/** Linie von der verweisenden Zeile (`fromRow`) zum Kopf der anderen Tabelle. */
export function schemaPath(from: SchemaBox, to: SchemaBox, fromRow: number): string {
    const { width, head, row } = SCHEMA_BOX;
    const y1 = from.y + head + 4 + fromRow * row + row / 2;
    const y2 = to.y + head / 2;
    const rechts = from.x + width;
    if (to.x + width < from.x) {
        const x2 = to.x + width;
        const m = Math.max(28, (from.x - x2) / 2);
        return `M${from.x} ${y1}C${from.x - m} ${y1} ${x2 + m} ${y2} ${x2} ${y2}`;
    }
    if (to.x > rechts) {
        const m = Math.max(28, (to.x - rechts) / 2);
        return `M${rechts} ${y1}C${rechts + m} ${y1} ${to.x - m} ${y2} ${to.x} ${y2}`;
    }
    // gleiche Spalte oder Verweis auf sich selbst: Bogen auf der rechten Seite
    return `M${rechts} ${y1}C${rechts + 44} ${y1} ${rechts + 44} ${y2} ${rechts} ${y2}`;
}
