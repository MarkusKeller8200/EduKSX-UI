import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
    Agenda,
    CalendarView,
    EventEditor,
    MiniCalendar,
    PlannerTimeline,
    ResourcePlan,
    SlotPicker,
    Timetable,
    brokenDependencies,
    commonFreeSlots,
    describeRecurrence,
    expandRecurrence,
    isoWeek,
    monthWeeks,
    occurrencesBetween,
    parseRRule,
    timetableConflicts,
    timetableFor,
    toRRule,
    validateEvent,
    type CalendarEvent,
    type CalendarViewMode,
    type TimelineZoom,
} from '../src';
import { AUFGABEN, BAHNEN, BUCHUNGEN, LEKTIONEN, MARKEN, RESSOURCEN, STUNDENPLAN, TERMINE } from '../site/src/sections/planner/beispieldaten';
import { expectAccessible } from './a11y';

describe('Kalender-Hilfen (#150, #151)', () => {
    it('rechnet Kalenderwochen nach ISO und Monate ab Montag', () => {
        expect(isoWeek('2027-01-01')).toBe(53);
        expect(isoWeek('2027-03-16')).toBe(11);
        const w = monthWeeks(2027, 3);
        expect(w[0][0]).toBe('2027-03-01');
        expect(w.every((r) => r.length === 7)).toBe(true);
    });

    it('liest und schreibt die iCalendar-Regel und beschreibt sie in Worten', () => {
        const r = { freq: 'WEEKLY' as const, interval: 2, byDay: [3, 0], until: '2028-06-30' };
        expect(toRRule(r)).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;UNTIL=20280630');
        expect(parseRRule('RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;UNTIL=20280630')).toEqual({ freq: 'WEEKLY', interval: 2, byDay: [0, 3], until: '2028-06-30' });
        expect(describeRecurrence(r)).toBe('Alle 2 Wochen am Montag und Donnerstag, bis 30.06.2028');
        expect(describeRecurrence({ freq: 'MONTHLY', count: 5 }, '2027-01-31')).toBe('Monatlich am 31., 5-mal');
        expect(parseRRule('FREQ=HOURLY')).toBeNull();
    });

    it('löst Wiederholungen mit Ende, Anzahl und Ausnahmen auf', () => {
        expect(expandRecurrence('2027-03-01', { freq: 'WEEKLY', interval: 2, byDay: [0] }, '2027-03-01', '2027-04-01')).toEqual(['2027-03-01', '2027-03-15', '2027-03-29']);
        expect(expandRecurrence('2027-03-04', { freq: 'WEEKLY', byDay: [3], exdates: ['2027-03-11'], count: 3 }, '2027-03-01', '2027-12-31')).toEqual(['2027-03-04', '2027-03-18']);
        expect(expandRecurrence('2027-01-31', { freq: 'MONTHLY' }, '2027-01-01', '2027-05-31')).toEqual(['2027-01-31', '2027-03-31', '2027-05-31']);
        expect(expandRecurrence('2027-03-01', { freq: 'DAILY', until: '2027-03-03' }, '2027-01-01', '2027-12-31')).toHaveLength(3);
    });

    it('verteilt mehrtägige Termine auf jeden Tag', () => {
        const occ = occurrencesBetween(TERMINE, '2027-03-22', '2027-03-24').filter((o) => o.event.id === 'projektwoche');
        expect(occ.map((o) => o.date)).toEqual(['2027-03-22', '2027-03-23', '2027-03-24']);
    });
});

describe('CalendarView, MiniCalendar, Agenda (#150)', () => {
    function Test({ start = 'monat' as CalendarViewMode }) {
        const [view, setView] = useState<CalendarViewMode>(start);
        const [d, setD] = useState('2027-03-16');
        return <CalendarView view={view} onViewChange={setView} date={d} onDateChange={setD} events={TERMINE} marks={MARKEN} today="2027-03-16" nowTime="10:20" />;
    }

    it('zeigt den Monat mit KW, Ferien als Text und bewegt den Tag mit Pfeiltasten', async () => {
        const user = userEvent.setup();
        const { container } = render(<Test />);
        expect(screen.getByRole('heading', { name: 'März 2027' })).toBeInTheDocument();
        const grid = screen.getByRole('grid');
        expect(within(grid).getByRole('button', { name: /Freitag, 26\. März 2027, Feiertag: Karfreitag/ })).toBeInTheDocument();
        const tag = within(grid).getByRole('button', { name: /^Dienstag, 16\. März 2027/ });
        expect(tag).toHaveAttribute('tabindex', '0');
        tag.focus();
        await user.keyboard('{ArrowDown}');
        expect(within(screen.getByRole('grid')).getByRole('button', { name: /^Dienstag, 23\. März 2027/ })).toHaveFocus();
        await user.keyboard('{Enter}');
        expect(screen.getByRole('heading', { name: 'Dienstag, 23. März 2027' })).toBeInTheDocument();
        await expectAccessible(container, 'CalendarView Tag');
    });

    it('zeigt das Schuljahr in der Jahresansicht und die Woche mit Jetzt-Linie', async () => {
        const user = userEvent.setup();
        const { container } = render(<Test start="jahr" />);
        expect(screen.getByRole('heading', { name: /^Schuljahr\s2026\/27$/ })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'August 2026 öffnen' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Juli 2027 öffnen' })).toBeInTheDocument();
        await expectAccessible(container, 'CalendarView Jahr');
        await user.click(screen.getByRole('button', { name: 'Woche' }));
        expect(screen.getByRole('heading', { name: /KW 11/ })).toBeInTheDocument();
        expect(container.querySelector('[data-slot="now-line"]')).not.toBeNull();
        // ohne `onEventSelect` ist der Termin Text statt Knopf (#483)
        expect([...container.querySelectorAll('[data-slot="calendar-event"]')].map((t) => t.textContent)).toContainEqual(expect.stringMatching(/Schulleitung.*14:00–15:00, Dienstag, 16\. März 2027/));
        await expectAccessible(container, 'CalendarView Woche');
        // Sichtbarer Text ist Teil des Namens (WCAG 2.5.3, #273)
        expect(screen.getByRole('button', { name: 'Di 16. März 2027, Tag öffnen' })).toBeInTheDocument();
    });

    it('nennt heute in der Jahresansicht mit eigener Fläche statt mit Schriftfarbe (#273)', () => {
        const { container } = render(<Test start="jahr" />);
        const heute = Array.from(container.querySelectorAll('td span')).filter((e) => e.textContent?.endsWith('(heute)') && e.classList.contains('bg-primary'));
        expect(heute).toHaveLength(1);
        expect(container.querySelector('td.text-primary')).toBeNull();
    });

    it('Mini-Kalender und Agenda', async () => {
        const onChange = vi.fn();
        const { container } = render(
            <>
                <MiniCalendar value="2027-03-16" onChange={onChange} eventDays={['2027-03-17']} marks={MARKEN} today="2027-03-16" />
                <Agenda events={TERMINE} from="2027-03-15" days={7} marks={MARKEN} />
            </>,
        );
        await userEvent.click(screen.getByRole('button', { name: /Mittwoch, 17\. März 2027, mit Terminen/ }));
        expect(onChange).toHaveBeenCalledWith('2027-03-17');
        expect(screen.getByRole('region', { name: 'Freitag, 19. März 2027' })).toHaveTextContent('Schulfrei: Weiterbildung');
        await expectAccessible(container, 'MiniCalendar/Agenda');
    });
});

describe('Termine bearbeiten (#151)', () => {
    it('prüft Pflichtfelder und Zeiten', () => {
        const e: CalendarEvent = { id: 'x', title: '', date: '2027-03-16', start: '10:00', end: '09:00' };
        expect(validateEvent(e)).toEqual({ title: 'Titel angeben.', end: '«Bis» muss nach «Von» liegen.' });
    });

    it('speichert erst mit Titel und baut eine Wiederholung', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn();
        function Test() {
            const [t, setT] = useState<CalendarEvent>({ id: 'n', title: '', date: '2027-03-16', start: '08:00', end: '09:00' });
            return <EventEditor value={t} onChange={setT} onSave={onSave} onCancel={() => undefined} />;
        }
        const { container } = render(<Test />);
        await user.click(screen.getByRole('button', { name: 'Speichern' }));
        expect(onSave).not.toHaveBeenCalled();
        expect(screen.getByText('Titel angeben.')).toBeInTheDocument();
        await user.type(screen.getByRole('textbox', { name: /Titel/ }), 'Elternabend');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Wiederholung' }), 'zweiwoechentlich');
        expect(screen.getAllByText('Alle 2 Wochen am Dienstag').length).toBeGreaterThan(0);
        await user.click(screen.getByRole('button', { name: 'Speichern' }));
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ title: 'Elternabend', recurrence: { freq: 'WEEKLY', interval: 2, byDay: [1] } }));
        await expectAccessible(container, 'EventEditor');
    });

    it('rechnet gemeinsame freie Zeitfenster; besetzte sind nicht wählbar', async () => {
        const rows = [
            { id: 'a', name: 'A', busy: [{ start: '13:30', end: '14:00' }] },
            { id: 'b', name: 'B', busy: [{ start: '13:30', end: '14:30' }] },
        ];
        const slots = commonFreeSlots(rows, '13:30', '15:00', 30);
        expect(slots.map((s) => s.status)).toEqual(['besetzt', 'teilweise', 'frei']);
        const onChange = vi.fn();
        const { container } = render(<SlotPicker label="Zeitfenster" slots={slots} value={null} onChange={onChange} />);
        expect(screen.getByRole('radio', { name: /13:30–14:00/ })).toBeDisabled();
        await userEvent.click(screen.getByRole('radio', { name: /14:30–15:00/ }));
        expect(onChange).toHaveBeenCalledWith('14:30');
        await expectAccessible(container, 'SlotPicker');
    });
});

describe('Zeitstrahl und Ressourcen (#152)', () => {
    it('findet verletzte Abhängigkeiten', () => {
        expect(brokenDependencies(AUFGABEN).map((k) => `${k.before.id}>${k.item.id}`)).toEqual(['test>dezimal']);
    });

    it('zeigt Aufgaben mit Fortschritt, Meilensteine und Warnung als Text, Bahnen filterbar', async () => {
        const user = userEvent.setup();
        function Test() {
            const [zoom, setZoom] = useState<TimelineZoom>('2wochen');
            return <PlannerTimeline caption="Quartal" lanes={BAHNEN} items={AUFGABEN} from="2027-03-15" zoom={zoom} onZoomChange={setZoom} today="2027-03-16" />;
        }
        const { container } = render(<Test />);
        expect(screen.getByRole('status')).toHaveTextContent('«Dezimalzahlen» beginnt vor dem Ende von «Prüfung Brüche»');
        expect(screen.getAllByRole('button', { name: /^Lesekiste, 70 % erledigt, 08\.03\.2027 bis 19\.03\.2027/ }).length).toBeGreaterThan(0);
        expect(screen.getAllByRole('button', { name: /Prüfung Brüche, Meilenstein am Donnerstag, 18\. März 2027, nach Brüche/ }).length).toBeGreaterThan(0);
        await user.click(screen.getByRole('checkbox', { name: 'Deutsch' }));
        expect(screen.queryAllByRole('button', { name: /^Lesekiste/ })).toHaveLength(0);
        await expectAccessible(container, 'PlannerTimeline');
    });

    it('Ressourcen: Auslastung und «überbucht» als Text', async () => {
        const { container } = render(<ResourcePlan caption="KW 11" resources={RESSOURCEN} bookings={BUCHUNGEN} from="2027-03-15" onCellSelect={() => undefined} />);
        expect(screen.getByRole('button', { name: /Aula, Donnerstag, 18\. März 2027: 2\/1, überbucht, 2 von 1 belegt/ })).toBeInTheDocument();
        expect(screen.getAllByText('überbucht')).toHaveLength(2);
        await expectAccessible(container, 'ResourcePlan');
    });
});

describe('Stundenplan (#153)', () => {
    it('filtert nach Sicht und erkennt Konflikte', () => {
        expect(timetableFor(STUNDENPLAN, 'raum', 'Turnhalle').map((e) => e.id)).toEqual(['a4', 'a16', 'b3']);
        const k = timetableConflicts(timetableFor(STUNDENPLAN, 'lehrperson', 'Beat Beispiel'));
        expect(k.map(([a, b]) => `${a.id}/${b.id}`)).toEqual(['a14/b5']);
    });

    it('zeichnet Lektionen, Pausen, Doppellektionen und Konflikt', async () => {
        const { container } = render(<Timetable periods={LEKTIONEN} entries={timetableFor(STUNDENPLAN, 'lehrperson', 'Beat Beispiel')} view="lehrperson" caption="Lehrperson Beat Beispiel" />);
        const tabelle = screen.getByRole('table', { name: 'Lehrperson Beat Beispiel' });
        expect(within(tabelle).getByRole('rowheader', { name: /Pause/ })).toBeInTheDocument();
        expect(within(tabelle).getAllByText('Konflikt')).toHaveLength(2);
        expect(screen.getByRole('status')).toHaveTextContent('1 Konflikt: Donnerstag 3. Lektion');
        await expectAccessible(container, 'Timetable');
        render(<Timetable periods={LEKTIONEN} entries={timetableFor(STUNDENPLAN, 'klasse', '1a')} view="klasse" caption="Klasse 1a" />);
        expect(screen.getAllByText('Werken')[0].closest('td')).toHaveAttribute('rowspan', '3'); // Doppellektion über die Pause
    });

    it('Name der Lektion beginnt mit dem sichtbaren Text, dann Tag und Zeit (#356)', () => {
        const { container } = render(<Timetable periods={LEKTIONEN} entries={timetableFor(STUNDENPLAN, 'lehrperson', 'Beat Beispiel')} view="lehrperson" caption="Beat Beispiel" onEntrySelect={() => undefined} />);
        const knoepfe = [...container.querySelectorAll('button')];
        const woerter = (s: string) => s.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ');
        expect(knoepfe.length).toBeGreaterThan(0);
        for (const k of knoepfe) {
            const name = k.getAttribute('aria-label')!;
            expect(woerter(name).startsWith(woerter(k.textContent!))).toBe(true);
            expect(name).toMatch(/(Mon|Diens|Mitt|Donners|Frei)\S* \d\d:\d\d–\d\d:\d\d$/);
        }
        expect(knoepfe.some((k) => k.getAttribute('aria-label')!.includes(', Konflikt, Donnerstag'))).toBe(true);
    });

    it('Doppellektion ohne Pause und Ausfall', () => {
        render(<Timetable periods={LEKTIONEN} entries={timetableFor(STUNDENPLAN, 'klasse', '2a')} view="klasse" caption="Klasse 2a" />);
        expect(screen.getAllByText('Natur, Mensch, Gesellschaft')[0].closest('td')).toHaveAttribute('rowspan', '2');
        expect(screen.getAllByText('fällt aus').length).toBeGreaterThan(0);
    });
});
