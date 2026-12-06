/**
 * Schuljahr einheitlich schreiben und berechnen (#74, DS18, Guideline §6.1). Gespeichert wird nur das **Startjahr** als
 * Zahl (z. B. 2027 für das Schuljahr 2027/28). Läuft ohne EduKSX-Plattform; der Stichtag kommt aus der Einstellung des
 * Moduls (Vorgabe 1. August) oder aus einem zentralen Modul, wenn der Admin das so gewählt hat.
 * Gleiche Testfälle wie das PHP-Muster in docs/GUIDELINE.md §6.1.
 */

export type SchoolYearStyle = 'kurz' | 'lang';

/** Stichtag, ab dem ein Datum zum neuen Schuljahr gehört (Monat 1–12, Tag 1–31). */
export type SchoolYearCutoff = { month: number; day: number };

/** Vorgabe des Stichtags: 1. August. Ein Modul darf ihn ändern (Einstellung des Admins). */
export const SCHOOL_YEAR_CUTOFF_DEFAULT: SchoolYearCutoff = { month: 8, day: 1 };

const two = (n: number) => String(((n % 100) + 100) % 100).padStart(2, '0');

function checkStart(start: number): void {
    if (!Number.isInteger(start) || start < 1900 || start > 2999) throw new RangeError(`Ungültiges Startjahr: ${start}`);
}

/**
 * Schreibweise: `kurz` «SJ 27/28» für Tabellen, Namen und Knöpfe; `lang` «Schuljahr 2027/28» für Titel, Fliesstext
 * und Dokumente. Mit geschütztem Leerzeichen, damit «SJ» und die Jahre nicht getrennt werden.
 */
export function formatSchoolYear(start: number, style: SchoolYearStyle = 'kurz'): string {
    checkStart(start);
    return style === 'lang' ? `Schuljahr ${start}/${two(start + 1)}` : `SJ ${two(start)}/${two(start + 1)}`;
}

/** Startjahr des Schuljahrs, zu dem ein Datum gehört (Kalenderdatum in Europe/Zurich). */
export function schoolYearOf(date: Date, cutoff: SchoolYearCutoff = SCHOOL_YEAR_CUTOFF_DEFAULT, timeZone = 'Europe/Zurich'): number {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const y = get('year');
    const m = get('month');
    const d = get('day');
    const afterCutoff = m > cutoff.month || (m === cutoff.month && d >= cutoff.day);
    return afterCutoff ? y : y - 1;
}

/** Liest «SJ 27/28», «Schuljahr 2027/28», «2027/28» oder «2027/2028» und gibt das Startjahr zurück, sonst `null`. */
export function parseSchoolYear(text: string): number | null {
    const t = text.replace(/ /g, ' ').trim();
    const lang = /^(?:Schuljahr\s+)?(\d{4})\s*\/\s*(\d{2}|\d{4})$/i.exec(t);
    if (lang) {
        const start = Number(lang[1]);
        const end = Number(lang[2]);
        return (end % 100) === ((start + 1) % 100) ? start : null;
    }
    const kurz = /^SJ\s*(\d{2})\s*\/\s*(\d{2})$/i.exec(t);
    if (kurz) {
        const a = Number(kurz[1]);
        const b = Number(kurz[2]);
        return b === (a + 1) % 100 ? 2000 + a : null;
    }
    return null;
}
