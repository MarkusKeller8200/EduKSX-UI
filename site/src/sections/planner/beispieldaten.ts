import type { CalendarEvent } from '../../../../src/components/calendar';
import type { Resource, ResourceBooking, TimelineItem, TimelineLane } from '../../../../src/components/planner-timeline';
import type { TimetableEntry, TimetablePeriod } from '../../../../src/components/timetable';
import type { DayMark } from '../../../../src/lib/calendar';

/*
 * Erfundene Beispieldaten für die Planner-Seiten (#150–#153). Fester «heute» und feste Uhrzeit, damit Bildvergleich
 * und Bilder gleich bleiben (TESTSEITE §5d). Ferien und Feiertage als Beispiel, nicht die eines Kantons.
 */

export const HEUTE = '2027-03-16';
export const JETZT = '10:20';

export const MARKEN: DayMark[] = [
    { start: '2026-10-03', end: '2026-10-18', label: 'Herbstferien', kind: 'ferien' },
    { start: '2026-12-24', end: '2027-01-10', label: 'Weihnachtsferien', kind: 'ferien' },
    { start: '2027-02-06', end: '2027-02-21', label: 'Sportferien', kind: 'ferien' },
    { start: '2027-03-19', label: 'Weiterbildung', kind: 'schulfrei' },
    { start: '2027-03-26', label: 'Karfreitag', kind: 'feiertag' },
    { start: '2027-03-29', label: 'Ostermontag', kind: 'feiertag' },
    { start: '2027-04-10', end: '2027-04-25', label: 'Frühlingsferien', kind: 'ferien' },
    { start: '2027-05-06', end: '2027-05-07', label: 'Auffahrt', kind: 'feiertag' },
    { start: '2027-05-17', label: 'Pfingstmontag', kind: 'feiertag' },
    { start: '2027-07-03', end: '2027-08-15', label: 'Sommerferien', kind: 'ferien' },
];

export const TERMINE: CalendarEvent[] = [
    { id: 'konferenz', title: 'Lehrerkonferenz', date: '2027-03-01', start: '16:30', end: '18:00', location: 'Aula', color: 'violet', recurrence: { freq: 'WEEKLY', interval: 2, byDay: [0], until: '2027-07-02' } },
    { id: 'team', title: 'Teamsitzung Zyklus 2', date: '2027-03-04', start: '07:30', end: '08:00', location: 'Lehrerzimmer', color: 'slate', recurrence: { freq: 'WEEKLY', byDay: [3], exdates: ['2027-03-25'] } },
    { id: 'eltern', title: 'Elterngespräche 2a', date: '2027-03-16', start: '13:30', end: '17:00', location: 'Zimmer 12', color: 'sky' },
    { id: 'sl', title: 'Schulleitung', date: '2027-03-16', start: '14:00', end: '15:00', location: 'Büro SL', color: 'amber' },
    { id: 'exkursion', title: 'Exkursion Naturmuseum', date: '2027-03-17', start: '08:00', end: '12:00', location: 'Naturmuseum', color: 'emerald' },
    { id: 'sporttag', title: 'Sporttag', date: '2027-03-18', color: 'orange', tentative: true },
    { id: 'projektwoche', title: 'Projektwoche «Wasser»', date: '2027-03-22', endDate: '2027-03-24', color: 'teal' },
    { id: 'noten', title: 'Notenabgabe Semester', date: '2027-03-25', color: 'rose' },
    { id: 'sitzung', title: 'Planung Schuljahr 27/28', date: '2027-03-25', start: '13:30', end: '15:00', location: 'Aula', color: 'indigo' },
    { id: 'besuch', title: 'Schulbesuch Behörde', date: '2027-03-30', start: '09:00', end: '11:00', color: 'cyan' },
];

export const BAHNEN: TimelineLane[] = [
    { id: 'de', label: 'Deutsch', color: 'sky' },
    { id: 'ma', label: 'Mathematik', color: 'violet' },
    { id: 'projekt', label: 'Projekt «Wasser»', color: 'teal' },
];

export const AUFGABEN: TimelineItem[] = [
    { id: 'lesen', lane: 'de', title: 'Lesekiste', start: '2027-03-08', end: '2027-03-19', progress: 70 },
    { id: 'aufsatz', lane: 'de', title: 'Aufsatz schreiben', start: '2027-03-22', end: '2027-04-02', progress: 10 },
    { id: 'bruch', lane: 'ma', title: 'Brüche', start: '2027-03-01', end: '2027-03-17', progress: 90 },
    { id: 'test', lane: 'ma', title: 'Prüfung Brüche', start: '2027-03-18', kind: 'meilenstein', dependsOn: ['bruch'] },
    { id: 'dezimal', lane: 'ma', title: 'Dezimalzahlen', start: '2027-03-17', end: '2027-04-02', progress: 0, dependsOn: ['test'] },
    { id: 'vorb', lane: 'projekt', title: 'Vorbereitung', start: '2027-03-10', end: '2027-03-19', progress: 60 },
    { id: 'woche', lane: 'projekt', title: 'Projektwoche', start: '2027-03-22', end: '2027-03-24', dependsOn: ['vorb'] },
    { id: 'praes', lane: 'projekt', title: 'Präsentation', start: '2027-03-31', kind: 'meilenstein', dependsOn: ['woche'] },
];

export const RESSOURCEN: Resource[] = [
    { id: 'aula', name: 'Aula', kind: 'raum', capacity: 1 },
    { id: 'turnhalle', name: 'Turnhalle', kind: 'raum', capacity: 2, unit: 'Hälften' },
    { id: 'laptops', name: 'Laptopwagen A', kind: 'geraet', capacity: 24, unit: 'Geräte' },
    { id: 'hauswart', name: 'Hauswartung', kind: 'person', capacity: 8, unit: 'h' },
];

export const BUCHUNGEN: ResourceBooking[] = [
    { resource: 'aula', date: '2027-03-15', amount: 1, label: 'Konferenz' },
    { resource: 'aula', date: '2027-03-18', amount: 2, label: 'Sporttag Ausweichort, Theaterprobe' },
    { resource: 'turnhalle', date: '2027-03-15', amount: 2, label: 'Sport 2a, 3b' },
    { resource: 'turnhalle', date: '2027-03-16', amount: 1, label: 'Sport 1a' },
    { resource: 'turnhalle', date: '2027-03-18', amount: 2, label: 'Sporttag' },
    { resource: 'laptops', date: '2027-03-16', amount: 22, label: 'Prüfung 3a' },
    { resource: 'laptops', date: '2027-03-17', amount: 12, label: 'Recherche 2a' },
    { resource: 'laptops', date: '2027-03-19', amount: 6, label: 'Weiterbildung' },
    { resource: 'hauswart', date: '2027-03-15', amount: 6, label: 'Reinigung' },
    { resource: 'hauswart', date: '2027-03-18', amount: 10, label: 'Sporttag Aufbau' },
];

export const LEKTIONEN: TimetablePeriod[] = [
    { nr: 1, start: '07:30', end: '08:15' },
    { nr: 2, start: '08:20', end: '09:05' },
    { pause: true, label: 'Pause', start: '09:05', end: '09:25' },
    { nr: 3, start: '09:25', end: '10:10' },
    { nr: 4, start: '10:15', end: '11:00' },
    { nr: 5, start: '11:05', end: '11:50' },
    { pause: true, label: 'Mittag', start: '11:50', end: '13:30' },
    { nr: 6, start: '13:30', end: '14:15' },
    { nr: 7, start: '14:20', end: '15:05' },
];

const L = (id: string, day: number, period: number, subject: string, className: string, teacher: string, room: string, color: TimetableEntry['color'], extra: Partial<TimetableEntry> = {}): TimetableEntry => ({ id, day, period, subject, className, teacher, room, color, ...extra });

export const STUNDENPLAN: TimetableEntry[] = [
    L('a1', 0, 1, 'Deutsch', '2a', 'Anna Muster', 'Zimmer 12', 'sky'),
    L('a2', 0, 2, 'Mathematik', '2a', 'Beat Beispiel', 'Zimmer 12', 'violet'),
    L('a3', 0, 3, 'Natur, Mensch, Gesellschaft', '2a', 'Anna Muster', 'Zimmer 12', 'emerald', { span: 2 }),
    L('a4', 0, 6, 'Sport', '2a', 'Clara Probe', 'Turnhalle', 'orange', { span: 2 }),
    L('a5', 1, 1, 'Englisch', '2a', 'Dario Demo', 'Zimmer 14', 'rose'),
    L('a6', 1, 2, 'Deutsch', '2a', 'Anna Muster', 'Zimmer 12', 'sky'),
    L('a7', 1, 3, 'Mathematik', '2a', 'Beat Beispiel', 'Zimmer 12', 'violet'),
    L('a8', 1, 4, 'Gestalten', '2a', 'Clara Probe', 'Werkraum', 'amber', { span: 2, note: 'nur gerade Wochen' }),
    L('a9', 2, 1, 'Mathematik', '2a', 'Beat Beispiel', 'Zimmer 12', 'violet'),
    L('a10', 2, 2, 'Deutsch', '2a', 'Anna Muster', 'Zimmer 12', 'sky'),
    L('a11', 2, 3, 'Musik', '2a', 'Dario Demo', 'Musikzimmer', 'indigo'),
    L('a12', 2, 4, 'Englisch', '2a', 'Dario Demo', 'Zimmer 14', 'rose', { cancelled: true }),
    L('a13', 3, 1, 'Deutsch', '2a', 'Anna Muster', 'Zimmer 12', 'sky'),
    L('a14', 3, 3, 'Mathematik', '2a', 'Beat Beispiel', 'Zimmer 12', 'violet'),
    L('a15', 3, 4, 'Natur, Mensch, Gesellschaft', '2a', 'Anna Muster', 'Zimmer 12', 'emerald'),
    L('a16', 3, 6, 'Sport', '2a', 'Clara Probe', 'Turnhalle', 'orange'),
    L('a17', 4, 1, 'Mathematik', '2a', 'Beat Beispiel', 'Zimmer 12', 'violet'),
    L('a18', 4, 2, 'Deutsch', '2a', 'Anna Muster', 'Zimmer 12', 'sky'),
    L('a19', 4, 3, 'Klassenstunde', '2a', 'Anna Muster', 'Zimmer 12', 'slate'),
    L('b1', 0, 1, 'Mathematik', '1a', 'Beat Beispiel', 'Zimmer 8', 'violet'),
    L('b2', 0, 2, 'Deutsch', '1a', 'Eva Exempel', 'Zimmer 8', 'sky'),
    L('b3', 1, 6, 'Sport', '1a', 'Clara Probe', 'Turnhalle', 'orange', { span: 2 }),
    L('b4', 2, 3, 'Mathematik', '1a', 'Beat Beispiel', 'Zimmer 8', 'violet'),
    L('b5', 3, 3, 'Mathematik', '1a', 'Beat Beispiel', 'Zimmer 8', 'violet'),
    L('b6', 4, 1, 'Deutsch', '1a', 'Eva Exempel', 'Zimmer 8', 'sky'),
    L('b7', 4, 2, 'Werken', '1a', 'Clara Probe', 'Werkraum', 'amber', { span: 2 }),
];
