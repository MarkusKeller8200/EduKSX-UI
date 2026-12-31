import { useState } from 'react';
import { Button } from '../../../../src/components/button';
import { Agenda, CalendarView, MiniCalendar, occurrencesBetween, type CalendarEvent, type CalendarViewMode } from '../../../../src/components/calendar';
import { Availability, EventCard, EventEditor, SlotPicker, commonFreeSlots, type AvailabilityRow } from '../../../../src/components/event-editor';
import { NativeSelect } from '../../../../src/components/field';
import { PlannerTimeline, ResourcePlan, type TimelineZoom } from '../../../../src/components/planner-timeline';
import { PrintHeader } from '../../../../src/components/print';
import { PlusSymbol, PrinterSymbol } from '../../../../src/components/symbols';
import { Timetable, TIMETABLE_VIEW_LABELS, timetableFor, timetableKeys, type TimetableView } from '../../../../src/components/timetable';
import { ToggleGroup } from '../../../../src/components/toggle';
import { addDays, formatDayLong, startOfWeek, toRRule } from '../../../../src/lib/calendar';
import { Example } from '../../ui';
import { KategorienBeispiel, PlanenBeispiel } from '../bausteine/registry-runde-2';
import { BausteinSeite } from '../bausteine/vorlage';
import { AUFGABEN, BAHNEN, BUCHUNGEN, HEUTE, JETZT, LEKTIONEN, MARKEN, RESSOURCEN, STUNDENPLAN, TERMINE } from './beispieldaten';

/* Seiten der Planner-Bausteine (#150–#153, DS29). Beispiele mit erfundenen Daten, «heute» fest auf Di 16.03.2027. */

function useMeldung() {
    const [text, setText] = useState('');
    const anzeige = (
        <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
            {text}
        </p>
    );
    return [anzeige, setText] as const;
}

const KURZ: CalendarEvent[] = [0, 15, 30, 45].map((m, i) => ({ id: `kurz-${i}`, title: `Gespräch ${i + 1}`, date: HEUTE, start: `10:${String(m).padStart(2, '0')}`, end: m === 45 ? '11:00' : `10:${m + 15}`, color: 'violet' }));

/** Wünsche aus dem Planner (#483): nur ansehen, kurze Termine, alle Termine im Monat */
function NurAnsehen() {
    const [view, setView] = useState<CalendarViewMode>('woche');
    const [datum, setDatum] = useState(HEUTE);
    return <CalendarView view={view} onViewChange={setView} date={datum} onDateChange={setDatum} events={[...TERMINE, ...KURZ]} marks={MARKEN} today={HEUTE} nowTime={JETZT} views={['woche', 'monat']} monthEvents="all" hourHeight={80} weekend="auto" />;
}

export function KalenderSeite() {
    const [view, setView] = useState<CalendarViewMode>('monat');
    const [datum, setDatum] = useState(HEUTE);
    const [mini, setMini] = useState(HEUTE);
    const [meldung, melden] = useMeldung();
    const tageMitTermin = occurrencesBetween(TERMINE, addDays(mini, -45), addDays(mini, 45)).map((o) => o.date);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Kalender mit Jahr (Schuljahr), Monat, Woche, Tag">
                        <CalendarView
                            view={view}
                            onViewChange={setView}
                            date={datum}
                            onDateChange={setDatum}
                            events={TERMINE}
                            marks={MARKEN}
                            today={HEUTE}
                            nowTime={JETZT}
                            onEventSelect={(o) => melden(`«${o.event.title}» am ${formatDayLong(o.date)} gewählt (öffnet die Terminkarte)`)}
                            actions={
                                <Button size="sm" onClick={() => melden('«Neuer Termin» gewählt (öffnet den Termin-Dialog)')}>
                                    <PlusSymbol /> Neuer Termin
                                </Button>
                            }
                        />
                        {meldung}
                    </Example>
                    <PlanenBeispiel />
                    <KategorienBeispiel />
                    <Example label="Nur ansehen: Woche und Monat, alle Termine, Wochenende bei Bedarf">
                        <NurAnsehen />
                    </Example>
                    <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
                        <Example label="Mini-Kalender">
                            <MiniCalendar value={mini} onChange={setMini} eventDays={tageMitTermin} marks={MARKEN} today={HEUTE} />
                        </Example>
                        <Example label="Agenda (nächste 14 Tage ab gewähltem Tag)">
                            <Agenda events={TERMINE} from={mini} days={14} marks={MARKEN} onEventSelect={(o) => melden(`«${o.event.title}» gewählt`)} />
                        </Example>
                    </div>
                </div>
            }
            code={`
import { CalendarView, MiniCalendar, Agenda } from '@eduksx/ui';

<CalendarView view={ansicht} onViewChange={setAnsicht} date={tag} onDateChange={setTag}
  events={termine} marks={ferienUndFeiertage} onEventSelect={(o) => oeffnen(o.event)}
  actions={<Button><PlusSymbol /> Neuer Termin</Button>} />
// Planen: Klick, Ziehen und immer auch ein Formular
<CalendarView … categories={kategorien} busy={belegt} onSlotSelect={(s) => formular(s)} onEventSelect={(o) => formular(o.event)}
  onEventMove={verschieben} onExternalDrop={setzen} />
<li {...calendarDragProps({ id, title, minutes: 45 })}>…</li>   // @eduksx/ui/experimental
// nur ansehen: ohne onEventSelect sind Termine Text; Kopf, Ansichten und Höhe wählbar
<CalendarView … views={['woche', 'monat']} monthEvents="all" hourHeight={80} weekend="auto" header={false} />
<MiniCalendar value={tag} onChange={setTag} eventDays={tageMitTermin} marks={ferienUndFeiertage} />
<Agenda events={termine} from={tag} days={14} marks={ferienUndFeiertage} />
`}
            pruefen={[
                'Jahr zeigt das Schuljahr (1. August bis 31. Juli) mit Ferien, Feiertagen und Tagen mit Terminen',
                'Woche beginnt am Montag, Kalenderwoche links; Wochenende ruhiger, Ferien/Feiertage mit Fläche und Text',
                'Monat: Pfeile, Bild auf/ab, Pos1/Ende bewegen den Tag, Enter öffnet den Tag',
                'Woche und Tag: Termine nach Zeit, Überschneidungen nebeneinander, Jetzt-Linie rot',
                'Woche planen: Klick in eine freie Stelle nennt die Zeit, Ziehen zeigt sie gestrichelt, «+» und Termin öffnen dasselbe Formular',
                'Monat: mehrtägige Termine als Balken, Fortsetzung mit Pfeil, Kategorien mit Symbol in der Legende',
                'Nur ansehen: nur Woche und Monat zur Wahl, Termine sind keine Knöpfe, der Monat zeigt am 16.03. alle Termine ohne «+ weitere»',
                'Nur ansehen, Woche: Termine von 15 Minuten sind lesbar und überdecken sich nicht, das Wochenende erscheint nur mit Terminen',
                'Auf dem Handy zeigt «Woche» eine Liste nach Tagen',
            ]}
        />
    );
}

const ROWS: AvailabilityRow[] = [
    { id: 'lp', name: 'Anna Muster', hint: 'Klassenlehrperson', busy: [{ start: '13:30', end: '14:15', label: 'Unterricht' }, { start: '15:10', end: '15:40' }] },
    { id: 'shp', name: 'Fabio Fiktiv', hint: 'Schulische Heilpädagogik', busy: [{ start: '14:00', end: '15:00', label: 'Förderung' }] },
    { id: 'raum', name: 'Zimmer 12', hint: 'Raum', busy: [{ start: '16:30', end: '17:00', label: 'Reinigung' }] },
];

export function TermineSeite() {
    const [termin, setTermin] = useState<CalendarEvent>({ id: 'neu', title: 'Elterngespräch Familie Beispiel', date: HEUTE, start: '15:00', end: '15:30', location: 'Zimmer 12', color: 'sky', recurrence: null });
    const [notiz, setNotiz] = useState('');
    const [slot, setSlot] = useState<string | null>(null);
    const [meldung, melden] = useMeldung();
    const slots = commonFreeSlots(ROWS, '13:30', '17:00', 30);
    const gewaehlt = slots.find((s) => s.start === slot);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Terminkarten" className="grid gap-3 md:grid-cols-3">
                        <EventCard event={TERMINE[2]} actions={<Button size="sm" variant="outline">Bearbeiten</Button>} />
                        <EventCard event={TERMINE[0]} date="2027-03-15">
                            <span className="text-muted-foreground">Ganzes Kollegium, Traktanden folgen.</span>
                        </EventCard>
                        <EventCard event={TERMINE[5]} />
                    </Example>
                    <Example label="Termin bearbeiten mit Wiederholung" className="max-w-xl">
                        <EventEditor
                            value={termin}
                            onChange={setTermin}
                            notes={notiz}
                            onNotesChange={setNotiz}
                            onSave={(e) => melden(`Gespeichert: «${e.title}»${e.recurrence ? `, Regel ${toRRule(e.recurrence)}` : ''}`)}
                            onCancel={() => melden('Abgebrochen')}
                            onDelete={() => melden('«Löschen» gewählt (fragt nach)')}
                        />
                        {meldung}
                    </Example>
                    <Example label="Zeitfenster und Verfügbarkeit (Frei/Besetzt)" className="space-y-4">
                        <Availability rows={ROWS} from="13:30" to="17:00" caption={`Belegung am ${formatDayLong(HEUTE)}`} highlight={gewaehlt} />
                        <SlotPicker label="Gemeinsames Zeitfenster für das Gespräch (30 Minuten)" slots={slots} value={slot} onChange={setSlot} />
                        <p className="text-sm" aria-live="polite">
                            {gewaehlt ? `Gewählt: ${gewaehlt.start}–${gewaehlt.end}` : 'Noch kein Zeitfenster gewählt.'}
                        </p>
                    </Example>
                </div>
            }
            code={`
import { EventCard, EventEditor, SlotPicker, Availability, commonFreeSlots, toRRule } from '@eduksx/ui';

<EventEditor value={termin} onChange={setTermin} onSave={speichern} onCancel={schliessen} onDelete={loeschenFragen} />
// Wiederholung speichern: toRRule(termin.recurrence) → "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO"
const slots = commonFreeSlots(personenUndRaeume, '13:30', '17:00', 30);
<Availability rows={personenUndRaeume} from="13:30" to="17:00" caption="Belegung am …" />
<SlotPicker label="Zeitfenster" slots={slots} value={slot} onChange={setSlot} />
`}
            pruefen={[
                'Terminkarte: Tag, Zeit, Ort und Wiederholung als Text; provisorisch gestrichelt mit Text',
                'Speichern ohne Titel zeigt den Fehler am Feld; «Bis» vor «Von» wird abgelehnt',
                'Wiederholung: Vorlagen und «Eigene …» mit Tagen, Ende nie/am Datum/nach Anzahl; Beschreibung in Worten',
                'Zeitfenster: besetzte sichtbar, aber nicht wählbar; «teilweise frei» nennt, wie viele frei sind; Pfeiltasten',
                'Belegung: Balken mit Text für Bildschirmleser, frei/besetzt nicht nur als Farbe',
            ]}
        />
    );
}

export function ZeitstrahlSeite() {
    const [zoom, setZoom] = useState<TimelineZoom>('2wochen');
    const [meldung, melden] = useMeldung();
    const von = zoom === 'monat' ? '2027-03-08' : startOfWeek(HEUTE);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Zeitstrahl mit Bahnen, Meilensteinen und Abhängigkeiten">
                        <PlannerTimeline caption="Klasse 2a · Quartalsplanung" lanes={BAHNEN} items={AUFGABEN} from={von} zoom={zoom} onZoomChange={setZoom} today={HEUTE} onItemSelect={(i) => melden(`«${i.title}» gewählt (öffnet die Detailspalte)`)} />
                        {meldung}
                    </Example>
                    <Example label="Ressourcen und Kapazität">
                        <ResourcePlan caption="Räume, Geräte und Personen · KW 11" resources={RESSOURCEN} bookings={BUCHUNGEN} from={startOfWeek(HEUTE)} days={5} onCellSelect={(r, d) => melden(`${r.name} am ${formatDayLong(d)} gewählt`)} />
                    </Example>
                </div>
            }
            code={`
import { PlannerTimeline, ResourcePlan } from '@eduksx/ui';

<PlannerTimeline caption="Klasse 2a" lanes={bahnen} items={aufgaben} from={montag} zoom={zoom} onZoomChange={setZoom} onItemSelect={details} />
// Meilenstein: { kind: 'meilenstein', start }, Abhängigkeit: { dependsOn: ['vorgaenger-id'] }
<ResourcePlan caption="Räume und Geräte" resources={ressourcen} bookings={buchungen} from={montag} days={5} />
`}
            pruefen={[
                'Zoom Woche / 2 Wochen / Monat; Jetzt-Linie rot; Wochenende schraffiert',
                'Aufgaben mit Fortschritt in %, Meilensteine als Raute mit Titel',
                'Abhängigkeit als Linie; verletzte Abhängigkeit gestrichelt, mit Warnung als Text oben',
                'Bahnen ein- und ausblenden; auf dem Handy eine Liste nach Datum',
                'Ressourcen: Auslastung «belegt/Kapazität» mit Balken, «fast voll» und «überbucht» als Text',
            ]}
        />
    );
}

export function StundenplanSeite() {
    const [sicht, setSicht] = useState<TimetableView>('klasse');
    const [wahl, setWahl] = useState<Record<TimetableView, string>>({ klasse: '2a', lehrperson: 'Beat Beispiel', raum: 'Zimmer 12' });
    const [meldung, melden] = useMeldung();
    const schluessel = timetableKeys(STUNDENPLAN, sicht);
    const titel = `${TIMETABLE_VIEW_LABELS[sicht]} ${wahl[sicht]} · SJ 26/27, 2. Semester`;
    return (
        <BausteinSeite
            beispiele={
                <Example label="Stundenplan mit Klassen-, Lehrpersonen- und Raumsicht" className="space-y-3">
                    <div className="flex flex-wrap items-end gap-3" data-print="hide">
                        <ToggleGroup
                            label="Sicht"
                            value={sicht}
                            onChange={setSicht}
                            options={(Object.keys(TIMETABLE_VIEW_LABELS) as TimetableView[]).map((v) => ({ value: v, label: TIMETABLE_VIEW_LABELS[v] }))}
                        />
                        <label className="grid gap-1 text-sm font-medium">
                            {TIMETABLE_VIEW_LABELS[sicht]}
                            <NativeSelect value={wahl[sicht]} onChange={(e) => setWahl({ ...wahl, [sicht]: e.target.value })} className="w-48">
                                {schluessel.map((k) => (
                                    <option key={k}>{k}</option>
                                ))}
                            </NativeSelect>
                        </label>
                        <Button variant="outline" className="ml-auto" onClick={() => window.print()}>
                            <PrinterSymbol /> Drucken
                        </Button>
                    </div>
                    <PrintHeader title={titel} suffix="Planner" />
                    <Timetable periods={LEKTIONEN} entries={timetableFor(STUNDENPLAN, sicht, wahl[sicht])} view={sicht} caption={titel} onEntrySelect={(e) => melden(`«${e.subject}» gewählt`)} />
                    {meldung}
                </Example>
            }
            code={`
import { Timetable, timetableFor, timetableKeys, PrintHeader } from '@eduksx/ui';

<PrintHeader title="Klasse 2a · SJ 26/27" suffix="Planner" />
<Timetable periods={lektionen} entries={timetableFor(alle, 'klasse', '2a')} view="klasse" caption="Klasse 2a · SJ 26/27" />
`}
            pruefen={[
                'Lektionen × Tage, Pausen als eigene Zeile, Doppellektionen über zwei Zeilen',
                'Sicht Klasse / Lehrperson / Raum aus denselben Daten; jede Zelle nennt die beiden anderen Angaben',
                'Lehrperson «Beat Beispiel»: Konflikt am Donnerstag mit Symbol und Text',
                'Ausfall durchgestrichen mit «fällt aus»',
                'Drucken: hell, A4 quer, Wortmarke und Titel oben, ohne Bedienung; Handy: je Tag eine Liste',
            ]}
        />
    );
}
