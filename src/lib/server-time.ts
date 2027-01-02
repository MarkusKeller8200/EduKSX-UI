import { uiLanguage } from './i18n';

/*
 * Zeiten vom Server anzeigen (#508, #509). Core liefert meist ISO 8601 mit Zone; einzelne Felder kommen direkt aus der Datenbank
 * («2027-01-02 14:05:00») ohne Zone. Für diese sagt das Modul mit `storedIn`, in welcher Zeit sie gespeichert sind.
 */

/** Zeit, in der das Modul Zeitpunkte ohne Zone speichert (`app.timezone`) */
export type StoredTimeZone = 'Europe/Zurich' | 'UTC';

const WITHOUT_ZONE = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?$/;

/** «02.01.2027, 14:05» in Schweizer Zeit; `null`, wenn der Wert kein Zeitpunkt ist */
export function serverTimeText(value: string | null | undefined, storedIn: StoredTimeZone = 'Europe/Zurich', dateOnly = false): string | null {
    if (!value) return null;
    const plain = WITHOUT_ZONE.exec(value);
    // Schon Schweizer Zeit: nicht umrechnen, sonst hinge das Ergebnis vom Gerät ab
    if (plain && storedIn === 'Europe/Zurich') return `${plain[3]}.${plain[2]}.${plain[1]}${dateOnly ? '' : `, ${plain[4]}:${plain[5]}`}`;
    const date = new Date(plain ? `${value.replace(' ', 'T')}Z` : value);
    if (Number.isNaN(date.getTime())) return null;
    const day = { day: '2-digit', month: '2-digit', year: 'numeric' } as const;
    return new Intl.DateTimeFormat(uiLanguage() === 'en' ? 'en-GB' : 'de-CH', { timeZone: 'Europe/Zurich', ...day, ...(dateOnly ? {} : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) })
        .format(date)
        .replaceAll('/', '.');
}
