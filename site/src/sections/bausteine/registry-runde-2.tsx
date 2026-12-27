import { useState } from 'react';
import { CircleHelp, GraduationCap, MessageCircle, Plane, Users } from 'lucide-react';
import { Button } from '../../../../src/components/button';
import { CalendarView, calendarDragProps, type CalendarBusy, type CalendarCategory, type CalendarEvent, type CalendarViewMode } from '../../../../src/components/calendar';
import { Metric, MetricGroup } from '../../../../src/components/card';
import { ChoiceButtons, ChoiceButtonsHint, type ChoiceOption } from '../../../../src/components/choice-buttons';
import { DataTable, type DataColumn, type DataRow } from '../../../../src/components/data-table';
import { Dialog } from '../../../../src/components/dialog';
import { Field, Input, NativeSelect } from '../../../../src/components/field';
import { FilterChips } from '../../../../src/components/filter-chips';
import { FormActions } from '../../../../src/components/form-page';
import { HelpSheet } from '../../../../src/components/help-sheet';
import { CountProgress, CountProgressList } from '../../../../src/components/progress';
import { StatusBadge, type WorkStatus } from '../../../../src/components/status-badge';
import { WorklistBar, WorklistItem } from '../../../../src/components/worklist';
import { formatDayLong, minutesOf, timeOf } from '../../../../src/lib/calendar';
import { useWorklist } from '../../../../src/lib/worklist';
import { Example } from '../../ui';
import { HEUTE, JETZT, MARKEN } from '../planner/beispieldaten';
import { BausteinSeite } from './vorlage';

/* Beispiele zu den Wünschen aus der Registry, Runde 2 (#448–#458). Alle Namen und Werte erfunden. */

export function StatusBeispiel() {
    return (
        <Example label="Bearbeitungsstand" className="flex flex-wrap items-center gap-2">
            {(['open', 'planned', 'active', 'done', 'due', 'overdue'] as WorkStatus[]).map((s) => (
                <StatusBadge key={s} status={s} />
            ))}
            <StatusBadge status="active" icon={<CircleHelp />}>
                Mit Rückfrage
            </StatusBadge>
            <StatusBadge status="done">Bestätigt</StatusBadge>
        </Example>
    );
}

export function AnzahlBeispiel() {
    const [wert, setWert] = useState(180);
    return (
        <>
            <Example label="Erledigte mit Anzahl" className="grid gap-3">
                <CountProgress label="Gespräche" value={wert} max={240} showPercent />
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setWert(0)}>
                        0
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setWert(180)}>
                        180
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setWert(240)}>
                        Alle 240
                    </Button>
                </div>
            </Example>
            <Example label="Mehrere Zeilen ausgerichtet">
                <CountProgressList label="Stand nach Schulhaus">
                    <CountProgress label="Schulhaus Nord" value={96} max={96} />
                    <CountProgress label="Schulhaus Süd" value={84} max={120} />
                    <CountProgress label="Kindergarten am Bach" value={0} max={24} />
                </CountProgressList>
            </Example>
        </>
    );
}

type Kind = DataRow & { name: string; klasse: string; stand: string };
const KINDER: Kind[] = [
    ['Anna Muster', '6a', 'offen'],
    ['Ben Beispiel', '6a', 'bestätigt'],
    ['Chiara Rossi', '6b', 'offen'],
    ['Dario Keller', '6b', 'mit Rückfrage'],
    ['Elif Yilmaz', '6a', 'bestätigt'],
].map(([name, klasse, stand], i) => ({ id: `k${i}`, name: name!, klasse: klasse!, stand: stand! }));
const KINDER_SPALTEN: DataColumn<Kind>[] = [
    { key: 'name', label: 'Name' },
    { key: 'klasse', label: 'Klasse' },
    { key: 'stand', label: 'Stand' },
];

export function KennzahlFilterBeispiel() {
    const [stand, setStand] = useState<string | null>(null);
    const zeigen = KINDER.filter((k) => stand === null || k.stand === stand);
    return (
        <Example label="Kennzahlen als Filter" className="grid gap-3">
            <MetricGroup label="Nach Stand filtern">
                {['offen', 'mit Rückfrage', 'bestätigt', 'abgelehnt'].map((s) => (
                    <Metric key={s} label={s.charAt(0).toUpperCase() + s.slice(1)} value={KINDER.filter((k) => k.stand === s).length} pressed={stand === s} onPressedChange={(an) => setStand(an ? s : null)} />
                ))}
            </MetricGroup>
            <FilterChips filters={stand ? [{ id: 'stand', label: 'Stand', value: stand }] : []} onRemove={() => setStand(null)} onClear={() => setStand(null)} />
            <DataTable caption="Kinder nach Stand" columns={KINDER_SPALTEN} rows={zeigen} filterable={false} columnPicker={false} exportable={false} filtered={stand !== null} onResetFilters={() => setStand(null)} />
        </Example>
    );
}

export function OhneTrefferBeispiel() {
    const [suche, setSuche] = useState('Zimmer 999');
    return (
        <Example label="Ohne Treffer zurücksetzen">
            <DataTable caption="Kinder ohne Treffer" columns={KINDER_SPALTEN} rows={KINDER} search={suche} onSearchChange={setSuche} columnPicker={false} exportable={false} />
        </Example>
    );
}

const STUFEN: ChoiceOption<'A' | 'B' | 'C'>[] = [
    { value: 'A', label: 'A', name: 'A, erweiterte Anforderungen' },
    { value: 'B', label: 'B', name: 'B, mittlere Anforderungen' },
    { value: 'C', label: 'C', name: 'C, grundlegende Anforderungen' },
];

export function AuswahlKnoepfeBeispiel() {
    const [wahl, setWahl] = useState<Record<string, 'A' | 'B' | 'C' | null>>({ k0: 'A', k3: 'B' });
    return (
        <Example label="Auswahl als Knöpfe" className="grid gap-3">
            <ChoiceButtonsHint />
            <ul className="divide-y divide-border rounded-lg border border-border">
                {KINDER.map((k, i) => (
                    <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                        {k.name}
                        <ChoiceButtons
                            label={`Einteilung für ${k.name}`}
                            set="einteilung"
                            clearable
                            options={i === 1 ? STUFEN.map((o) => (o.value === 'A' ? { ...o, disabledReason: 'Für A fehlt die Beurteilung in Mathematik.' } : o)) : STUFEN}
                            disabledReason={i === 3 ? 'Der Entscheid ist bestätigt und kann nicht mehr geändert werden.' : undefined}
                            value={wahl[k.id] ?? null}
                            onChange={(v) => setWahl((alt) => ({ ...alt, [k.id]: v }))}
                        />
                    </li>
                ))}
            </ul>
        </Example>
    );
}

export function HilfeBeispiel() {
    const [text, setText] = useState('');
    return (
        <Example label="Hilfe im Seitenpanel">
            <div className="flex items-end gap-1">
                <Field id="hilfe-beurteilung" label="Beurteilung" className="max-w-sm flex-1">
                    <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Eingabe bleibt stehen" />
                </Field>
                <HelpSheet label="Beurteilungskriterien anzeigen" title="Beurteilungskriterien" href="#/seitenpanel">
                    <div className="grid gap-3 text-sm">
                        <p>Beurteilt werden Sachkompetenz, Arbeitsweise und Lernverhalten über das ganze Semester. Beispieltext.</p>
                        <ul className="list-disc space-y-1 pl-5">
                            <li>Beobachtungen aus mindestens drei Fächern</li>
                            <li>Gespräch mit den Eltern</li>
                        </ul>
                    </div>
                </HelpSheet>
            </div>
        </Example>
    );
}

export function LeisteFusszeileBeispiel() {
    return (
        <Example label="Angeheftete Leiste über der Fusszeile" className="p-0">
            <div tabIndex={0} role="region" aria-label="Langes Formular" className="h-80 overflow-y-auto [--app-footer-height:2.75rem] focus-visible:outline-2 focus-visible:outline-ring">
                <div className="grid gap-4 p-4">
                    {['Name', 'Vorname', 'Adresse', 'Ort', 'Telefon', 'Bemerkung'].map((f) => (
                        <Field key={f} id={`lang-${f}`} label={f}>
                            <Input />
                        </Field>
                    ))}
                    <FormActions sticky dirty onSave={() => undefined} onCancel={() => undefined} />
                </div>
                <div className="sticky bottom-0 z-(--layer-raised) flex h-11 items-center border-t border-border bg-background px-4 text-xs text-muted-foreground">Fusszeile des Moduls (klebend)</div>
            </div>
        </Example>
    );
}

export const KATEGORIEN: CalendarCategory[] = [
    { id: 'uebertritt', label: 'Übertritt', color: 'ci-violet', icon: <GraduationCap /> },
    { id: 'eltern', label: 'Elterngespräch', color: 'sky', icon: <MessageCircle /> },
    { id: 'team', label: 'Team', color: 'slate', icon: <Users /> },
    { id: 'anlass', label: 'Anlass', color: 'teal', icon: <Plane /> },
];

const PLANUNG: CalendarEvent[] = [
    { id: 'phase', title: 'Übertrittsgespräche', date: '2027-03-11', endDate: '2027-03-23', category: 'uebertritt' },
    { id: 'lager', title: 'Klassenlager 6b', date: '2027-03-15', endDate: '2027-03-18', category: 'anlass', location: 'Musterdorf' },
    { id: 'woche', title: 'Projektwoche', date: '2027-03-22', endDate: '2027-03-25', category: 'anlass', tentative: true },
    { id: 'g1', title: 'Familie Muster', date: '2027-03-16', start: '13:30', end: '14:15', category: 'eltern', draggable: true, location: 'Zimmer 12' },
    { id: 'g2', title: 'Familie Rossi', date: '2027-03-17', start: '16:00', end: '16:45', category: 'eltern', draggable: true, location: 'Zimmer 12' },
    { id: 'team', title: 'Teamsitzung', date: '2027-03-18', start: '07:30', end: '08:15', category: 'team', location: 'Lehrerzimmer' },
    { id: 'abend', title: 'Elternabend', date: '2027-03-18', start: '19:00', end: '20:30', category: 'uebertritt', location: 'Aula' },
];
const BELEGT: CalendarBusy[] = [
    { date: '2027-03-15', start: '08:00', end: '11:45' },
    { date: '2027-03-16', start: '08:00', end: '11:45' },
    { date: '2027-03-17', start: '13:30', end: '15:10' },
    { date: '2027-03-19', start: '08:00', end: '11:45' },
];
const OFFEN = [
    { id: 'o1', title: 'Familie Beispiel', minutes: 45 },
    { id: 'o2', title: 'Familie Yilmaz', minutes: 30 },
];

/** Woche planen: Klick, Ziehen und derselbe Weg über ein Formular (#451) */
export function PlanenBeispiel() {
    const [view, setView] = useState<CalendarViewMode>('woche');
    const [datum, setDatum] = useState(HEUTE);
    const [termine, setTermine] = useState(PLANUNG);
    const [offen, setOffen] = useState(OFFEN);
    const [form, setForm] = useState<{ id: string | null; title: string; date: string; start: string; minutes: number } | null>(null);
    const [meldung, melden] = useState('');
    const setzen = (id: string, title: string, date: string, start: string, end: string) => {
        setTermine((alt) => (alt.some((t) => t.id === id) ? alt.map((t) => (t.id === id ? { ...t, date, start, end } : t)) : [...alt, { id, title, date, start, end, category: 'eltern', draggable: true }]));
        setOffen((alt) => alt.filter((o) => o.id !== id));
        melden(`«${title}» am ${formatDayLong(date)}, ${start}–${end}`);
    };
    const speichern = () => {
        if (!form) return;
        setzen(form.id ?? `neu-${termine.length}`, form.title || 'Gespräch', form.date, form.start, timeOf(Math.min(minutesOf(form.start) + form.minutes, 24 * 60 - 1)));
        setForm(null);
    };
    return (
        <Example label="Woche planen" className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">Offene Gespräche:</span>
                {offen.length === 0 && <span className="text-muted-foreground">keine</span>}
                {offen.map((o) => (
                    <span key={o.id} {...calendarDragProps(o)} className="inline-flex cursor-grab items-center gap-1 rounded-md border border-dashed border-input bg-background py-1 pl-2.5">
                        {o.title}
                        <Button variant="ghost" size="sm" aria-label={`Termin setzen für ${o.title}`} onClick={() => setForm({ id: o.id, title: o.title, date: datum, start: '14:00', minutes: o.minutes })}>
                            Termin setzen
                        </Button>
                    </span>
                ))}
            </div>
            <CalendarView
                view={view}
                onViewChange={setView}
                date={datum}
                onDateChange={setDatum}
                events={termine}
                categories={KATEGORIEN}
                busy={BELEGT}
                today={HEUTE}
                nowTime={JETZT}
                onSlotSelect={(s) => setForm({ id: null, title: '', date: s.date, start: s.start ?? '14:00', minutes: 45 })}
                onEventSelect={({ event: e }) => (e.draggable && e.start ? setForm({ id: e.id, title: e.title, date: e.date, start: e.start, minutes: minutesOf(e.end ?? e.start) - minutesOf(e.start) || 30 }) : melden(`«${e.title}» gewählt`))}
                onEventMove={(m) => setzen(m.event.id, m.event.title, m.date, m.start, m.end)}
                onExternalDrop={(d) => setzen(d.id, OFFEN.find((o) => o.id === d.id)?.title ?? 'Gespräch', d.date, d.start, d.end)}
            />
            <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
                {meldung}
            </p>
            <Dialog
                open={form !== null}
                onOpenChange={(o) => !o && setForm(null)}
                title={form?.id ? 'Termin verschieben' : 'Neuer Termin'}
                footer={
                    <>
                        <Button variant="outline" onClick={() => setForm(null)}>
                            Abbrechen
                        </Button>
                        <Button onClick={speichern}>Speichern</Button>
                    </>
                }
            >
                {form && (
                    <div className="grid gap-4">
                        <Field id="planen-titel" label="Titel">
                            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                        </Field>
                        <Field id="planen-datum" label="Datum">
                            <Input type="date" value={form.date} onChange={(e) => e.target.value && setForm({ ...form, date: e.target.value })} />
                        </Field>
                        <Field id="planen-zeit" label="Beginn">
                            <Input type="time" step={900} value={form.start} onChange={(e) => e.target.value && setForm({ ...form, start: e.target.value })} />
                        </Field>
                    </div>
                )}
            </Dialog>
        </Example>
    );
}

export function KategorienBeispiel() {
    const [view, setView] = useState<CalendarViewMode>('monat');
    const [datum, setDatum] = useState(HEUTE);
    return (
        <Example label="Monat mit Kategorien und mehrtägigen Terminen">
            <CalendarView view={view} onViewChange={setView} date={datum} onDateChange={setDatum} events={PLANUNG} categories={KATEGORIEN} marks={MARKEN} today={HEUTE} nowTime={JETZT} />
        </Example>
    );
}

export function AbarbeitenSeite() {
    const [fertig, setFertig] = useState<Record<string, string>>({});
    const liste = useWorklist();
    const offen = KINDER.filter((k) => !fertig[k.id]);
    const kind = KINDER.find((k) => k.id === liste.currentId);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Liste abarbeiten" className="grid gap-4">
                    {kind ? (
                        <>
                            <WorklistItem itemId={kind.id} title={`${kind.name}, ${kind.klasse}`} level={3}>
                                <Entscheid />
                            </WorklistItem>
                            <WorklistBar
                                sticky={false}
                                itemId={kind.id}
                                remaining={liste.remaining}
                                last={liste.nextId === null}
                                doneLabel="Bestätigen"
                                onDone={() => {
                                    setFertig((alt) => ({ ...alt, [kind.id]: 'bestätigt' }));
                                    liste.complete();
                                }}
                                onSkip={liste.skip}
                                onList={liste.stop}
                            />
                        </>
                    ) : (
                        <>
                            <ul className="divide-y divide-border rounded-lg border border-border text-sm">
                                {KINDER.map((k) => (
                                    <li key={k.id} className="flex items-center justify-between gap-2 px-3 py-2">
                                        {k.name}
                                        <StatusBadge status={fertig[k.id] ? 'done' : 'open'}>{fertig[k.id] ? 'Bestätigt' : 'Zu prüfen'}</StatusBadge>
                                    </li>
                                ))}
                            </ul>
                            <div className="flex flex-wrap gap-2">
                                <Button disabled={offen.length === 0} onClick={() => liste.start(offen.map((k) => k.id))}>
                                    {offen.length === 0 ? 'Alles geprüft' : `${offen.length} nacheinander prüfen`}
                                </Button>
                                <Button variant="outline" onClick={() => setFertig({})}>
                                    Von vorne
                                </Button>
                            </div>
                        </>
                    )}
                </Example>
            }
            code={`
import { WorklistBar, WorklistItem, useWorklist } from '@eduksx/ui/experimental';

const liste = useWorklist();
liste.start(zeilen.map((z) => z.id));            // Reihenfolge nach Filter und Sortierung
<WorklistItem itemId={kind.id} title={kind.name}>…Formular…</WorklistItem>
<WorklistBar itemId={kind.id} remaining={liste.remaining} last={liste.nextId === null} doneLabel="Bestätigen"
  onDone={async () => { await speichern(); liste.complete(); }} onSkip={liste.skip} onList={liste.stop} />

// Eine Adresse je Eintrag: Reihenfolge selbst merken und den Schritt berechnen
const { nextId, remaining } = worklistStep(ids, id, erledigte);
`}
            pruefen={[
                'Hauptaktion führt zum nächsten offenen Eintrag, beim letzten zurück zur Liste',
                'Doppelklick bestätigt nur einen Eintrag',
                'Fokus steht nach dem Wechsel auf dem Namen, die Bemerkung ist leer',
                'Handy: Knöpfe untereinander und gleich breit, Hauptaktion oben',
            ]}
        />
    );
}

function Entscheid() {
    const [text, setText] = useState('');
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <Field id="abarbeiten-stufe" label="Einteilung">
                <NativeSelect defaultValue="A">
                    <option>A</option>
                    <option>B</option>
                    <option>C</option>
                </NativeSelect>
            </Field>
            <Field id="abarbeiten-bemerkung" label="Bemerkung">
                <Input value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
        </div>
    );
}
