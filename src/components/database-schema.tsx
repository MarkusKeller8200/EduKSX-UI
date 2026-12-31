import { useId, useMemo, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';
import { SCHEMA_BOX, schemaLayout, schemaPath } from '../lib/schema-layout';
import { useHandy } from '../lib/use-handy';
import { Badge } from './badge';
import { Button, IconButton } from './button';
import { Input } from './field';
import { KeySymbol, MinusSymbol, PlusSymbol } from './symbols';
import { Switch } from './switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';
import { Tabs } from './tabs';

/*
 * Baustein «Datenbankschema» (KONZEPT-BAUSTEINE 2.98, #481, KONZEPT-ADMINSEITEN D2): Diagramm und dieselben Angaben als Tabellen.
 *
 * Das Diagramm zeichnet der Baustein selbst (SVG für die Linien, echte Knöpfe für die Tabellen): Mermaid wäre mit rund 3 MB das
 * grösste Paket der Anwendung, und seine Bilder lassen sich nicht mit der Tastatur bedienen. Es entsteht erst beim Öffnen.
 *
 * Datenschutz (ADS5, ADS12): Tabellen, Spalten, Schlüssel und Beschreibungen, nie Inhalte und keine Anzahl Zeilen; der Typ kennt
 * dafür kein Feld. Vorgabewerte gibt das Modul nur mit, wenn sie keine Inhalte verraten. Für eine öffentliche Seite gibt es nur
 * die einzeln freigegebenen Tabellen mit. Namen anderer Tabellen entfernt der Server selbst, auch aus Beschreibungen (`hidden`);
 * der Baustein blendet sie zusätzlich aus, doch was mitkommt, steht im Browser.
 */

export type SchemaColumn = {
    name: string;
    /** Datentyp, z. B. `varchar(120)` */
    type: string;
    nullable?: boolean;
    key?: 'primary' | 'unique';
    /** Verweis auf eine andere Tabelle; `hidden` für Tabellen ohne Freigabe, damit ihr Name den Server nicht verlässt */
    references?: { table: string; column?: string } | { hidden: true };
    description?: string;
    /** Vorgabewert; nur mitgeben, wenn er keine Inhalte verrät */
    default?: string;
};

export type SchemaTable = { name: string; description?: string; columns: SchemaColumn[] };

export type DatabaseSchemaProps = {
    tables: SchemaTable[];
    /** Ansicht beim Öffnen; ohne Angabe das Diagramm, auf dem Handy die Tabellen */
    defaultView?: 'diagram' | 'tables';
    /** Ebene der Überschriften je Tabelle (Vorgabe 3) */
    headingLevel?: 2 | 3 | 4;
    className?: string;
};

const ziel = (c: SchemaColumn) => (c.references && 'table' in c.references ? c.references : undefined);
const rem = (n: number) => `${n / 16}rem`;
const STUFEN = [0.5, 0.75, 1, 1.25, 1.5];

export function DatabaseSchema({ tables, defaultView, headingLevel = 3, className }: DatabaseSchemaProps) {
    useUiLanguage();
    const handy = useHandy();
    const [gewaehlt, setGewaehlt] = useState<string | undefined>(defaultView);
    const [suche, setSuche] = useState('');
    const ansicht = gewaehlt ?? (handy ? 'tables' : 'diagram');
    const treffer = useMemo(() => {
        const worte = suche.toLowerCase().split(/\s+/).filter(Boolean);
        return worte.length ? tables.filter((t) => worte.every((w) => `${t.name} ${t.description ?? ''} ${t.columns.map((c) => `${c.name} ${c.description ?? ''}`).join(' ')}`.toLowerCase().includes(w))) : tables;
    }, [tables, suche]);
    // Verweise auf Tabellen, die das Modul nicht mitgibt, nennt der Baustein nicht beim Namen
    const bekannt = useMemo(() => new Set(tables.map((t) => t.name)), [tables]);
    const leer = <p className="py-6 text-sm text-muted-foreground">{tr('Keine Treffer.')}</p>;
    return (
        <div data-edx="datenbankschema" data-slot="database-schema" className={cn('grid min-w-0 grid-cols-1 gap-4', className)}>
            <div className="flex flex-wrap items-center gap-3">
                <Input type="search" aria-label={tr('Tabelle oder Spalte suchen')} placeholder={tr('Tabelle oder Spalte suchen')} value={suche} onChange={(e) => setSuche(e.target.value)} className="max-w-xs" />
                <p role="status" className="text-sm text-muted-foreground">
                    {treffer.length === tables.length ? tr('{0} Tabellen', tables.length) : tr('{0} von {1} Tabellen', treffer.length, tables.length)}
                </p>
            </div>
            <Tabs
                label={tr('Darstellung des Schemas')}
                value={ansicht}
                onValueChange={setGewaehlt}
                tabs={[
                    { id: 'diagram', title: tr('Diagramm'), content: ansicht === 'diagram' && (treffer.length ? <Diagramm tables={treffer} bekannt={bekannt} level={headingLevel} /> : leer) },
                    {
                        id: 'tables',
                        title: tr('Tabellen'),
                        content: ansicht === 'tables' && (treffer.length ? <div className="grid grid-cols-1 gap-8">{treffer.map((t) => <Tabelle key={t.name} table={t} bekannt={bekannt} level={headingLevel} />)}</div> : leer),
                    },
                ]}
            />
        </div>
    );
}

function Diagramm({ tables, bekannt, level }: { tables: SchemaTable[]; bekannt: Set<string>; level: 2 | 3 | 4 }) {
    const pfeil = useId();
    const [alle, setAlle] = useState(false);
    const [stufe, setStufe] = useState(2);
    const [wahl, setWahl] = useState<string | null>(null);
    const zoom = STUFEN[stufe]!;
    const zeigen = useMemo(() => new Map(tables.map((t) => [t.name, alle ? t.columns : t.columns.filter((c) => c.key === 'primary' || c.references)])), [tables, alle]);
    const { boxes, width, height } = useMemo(
        () => schemaLayout(tables.map((t) => ({ name: t.name, references: t.columns.flatMap((c) => ziel(c)?.table ?? []), rows: zeigen.get(t.name)!.length }))),
        [tables, zeigen],
    );
    const linien = tables.flatMap((t) =>
        zeigen.get(t.name)!.flatMap((c, i) => {
            const von = boxes.get(t.name);
            const nach = boxes.get(ziel(c)?.table ?? '');
            return von && nach ? [{ id: `${t.name}.${c.name}`, von: t.name, nach: nach.name, d: schemaPath(von, nach, i) }] : [];
        }),
    );
    const tabelle = tables.find((t) => t.name === wahl);
    // Hervorgehobene Linien zuletzt, damit sie oben liegen
    const beteiligt = (l: { von: string; nach: string }) => l.von === wahl || l.nach === wahl;
    return (
        <div className="grid grid-cols-1 gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Switch checked={alle} onCheckedChange={setAlle} label={tr('Alle Spalten')} />
                <div role="group" aria-label={tr('Grösse')} className="flex items-center gap-1">
                    <IconButton label={tr('Verkleinern')} icon={<MinusSymbol />} variant="outline" size="icon-sm" aria-disabled={stufe === 0 || undefined} onClick={() => setStufe((s) => Math.max(0, s - 1))} />
                    <span role="status" className="min-w-14 text-center text-sm tabular-nums">
                        {tr('{0} %', zoom * 100)}
                    </span>
                    <IconButton label={tr('Vergrössern')} icon={<PlusSymbol />} variant="outline" size="icon-sm" aria-disabled={stufe === STUFEN.length - 1 || undefined} onClick={() => setStufe((s) => Math.min(STUFEN.length - 1, s + 1))} />
                </div>
                <p className="text-sm text-muted-foreground">{tr('Tabelle wählen zeigt ihre Verweise und alle Spalten.')}</p>
            </div>
            <div role="region" aria-label={tr('Diagramm des Schemas')} tabIndex={0} data-edx="datenbankschema" data-slot="schema-diagram" className="relative max-h-[70vh] overflow-auto rounded-lg border border-border bg-background focus-visible:outline-2 focus-visible:outline-ring">
                <div style={{ width: rem(width * zoom), height: rem(height * zoom) }}>
                    <div className="relative origin-top-left" style={{ width: rem(width), height: rem(height), transform: `scale(${zoom})` }}>
                        <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full text-muted-foreground">
                            <defs>
                                {['', 'text-primary-mark'].map((farbe) => (
                                    <marker key={farbe} id={`${pfeil}${farbe}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto" className={farbe}>
                                        <path d="M0 0 8 4 0 8z" fill="currentColor" />
                                    </marker>
                                ))}
                            </defs>
                            {[...linien].sort((a, b) => Number(beteiligt(a)) - Number(beteiligt(b))).map((l) => (
                                <path key={l.id} d={l.d} fill="none" stroke="currentColor" strokeWidth={beteiligt(l) ? 2.5 : 1.25} markerEnd={`url(#${pfeil}${beteiligt(l) ? 'text-primary-mark' : ''})`} className={beteiligt(l) ? 'text-primary-mark' : undefined} />
                            ))}
                        </svg>
                        <ul>
                            {tables.map((t) => {
                                const b = boxes.get(t.name)!;
                                const ziele = [...new Set(t.columns.flatMap((c) => ziel(c)?.table ?? []).filter((n) => boxes.has(n)))];
                                return (
                                    <li key={t.name} className="absolute" style={{ left: rem(b.x), top: rem(b.y), width: rem(SCHEMA_BOX.width), height: rem(b.height) }}>
                                        <button
                                            type="button"
                                            aria-pressed={wahl === t.name}
                                            onClick={() => setWahl(wahl === t.name ? null : t.name)}
                                            className={cn(
                                                'flex size-full cursor-pointer flex-col overflow-hidden rounded-md border bg-card text-left text-card-foreground hover:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                                                wahl === t.name ? 'border-ring ring-2 ring-ring' : 'border-input',
                                            )}
                                        >
                                            <span className="flex w-full shrink-0 items-center border-b border-border bg-muted px-3 font-mono text-sm font-semibold" style={{ height: rem(SCHEMA_BOX.head) }}>
                                                <span className="truncate" title={t.name}>
                                                    {t.name}
                                                </span>
                                                {/* Name aus dem sichtbaren Text, damit die Sprachsteuerung den Knopf trifft */}
                                                <span className="sr-only">{[tr(', {0} Spalten', t.columns.length), ziele.length > 0 && tr('verweist auf {0}', ziele.join(', '))].filter(Boolean).join(', ')}</span>
                                            </span>
                                            {zeigen.get(t.name)!.length > 0 && (
                                                <span aria-hidden="true" className="block w-full py-1">
                                                    {zeigen.get(t.name)!.map((c) => (
                                                        <span key={c.name} className="flex items-center gap-1.5 px-3 font-mono text-xs" style={{ height: rem(SCHEMA_BOX.row) }}>
                                                            {c.key === 'primary' ? <KeySymbol className="size-3 shrink-0" /> : <span className="w-3 shrink-0">{c.references && '→'}</span>}
                                                            <span className="truncate" title={c.name}>
                                                                {c.name}
                                                            </span>
                                                            <span className="ml-auto max-w-20 shrink-0 truncate text-muted-foreground">{c.type}</span>
                                                        </span>
                                                    ))}
                                                </span>
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
            </div>
            <div aria-live="polite">
                {tabelle && (
                    <div className="grid grid-cols-1 gap-2">
                        <Tabelle table={tabelle} bekannt={bekannt} level={level} />
                        <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setWahl(null)}>
                            {tr('Auswahl aufheben')}
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}

function Tabelle({ table, bekannt, level }: { table: SchemaTable; bekannt: Set<string>; level: 2 | 3 | 4 }) {
    const id = useId();
    const H = `h${level}` as 'h3';
    const mitVorgabe = table.columns.some((c) => c.default !== undefined);
    const mitText = table.columns.some((c) => c.description);
    return (
        <section aria-labelledby={id} data-edx="datenbankschema" data-slot="schema-table" className="grid min-w-0 grid-cols-1 gap-2">
            <div>
                <H id={id} className="font-mono text-base font-semibold break-all">
                    {table.name}
                </H>
                {table.description && <p className="max-w-prose text-sm text-muted-foreground">{table.description}</p>}
            </div>
            <Table scrollLabel={tr('Spalten von {0}', table.name)}>
                <TableHeader>
                    <TableRow>
                        <TableHead>{tr('Spalte')}</TableHead>
                        <TableHead>{tr('Datentyp')}</TableHead>
                        <TableHead>{tr('Schlüssel')}</TableHead>
                        <TableHead>{tr('Verweist auf')}</TableHead>
                        <TableHead>{tr('Darf leer sein')}</TableHead>
                        {mitVorgabe && <TableHead>{tr('Vorgabe')}</TableHead>}
                        {mitText && <TableHead>{tr('Bedeutung')}</TableHead>}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {table.columns.map((c) => (
                        <TableRow key={c.name}>
                            <TableCell className="font-mono font-medium">{c.name}</TableCell>
                            <TableCell className="font-mono">{c.type}</TableCell>
                            <TableCell>{c.key && <Schluessel art={c.key} />}</TableCell>
                            <TableCell>
                                {c.references &&
                                    (bekannt.has(ziel(c)?.table ?? '') ? (
                                        <span className="font-mono">
                                            {ziel(c)!.table}
                                            {ziel(c)!.column && `.${ziel(c)!.column}`}
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground">{tr('nicht gezeigte Tabelle')}</span>
                                    ))}
                            </TableCell>
                            <TableCell>{c.nullable ? tr('ja') : tr('nein')}</TableCell>
                            {mitVorgabe && <TableCell className="font-mono">{c.default}</TableCell>}
                            {mitText && <TableCell className="min-w-48 whitespace-normal">{c.description}</TableCell>}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </section>
    );
}

function Schluessel({ art }: { art: 'primary' | 'unique' }): ReactNode {
    return art === 'primary' ? (
        <Badge variant="secondary">
            <KeySymbol className="size-3" />
            {tr('Primär')}
        </Badge>
    ) : (
        <Badge variant="outline">{tr('Eindeutig')}</Badge>
    );
}
