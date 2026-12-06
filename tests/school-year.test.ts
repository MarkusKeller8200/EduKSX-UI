import { formatSchoolYear, parseSchoolYear, schoolYearOf } from '../src';

const nb = (s: string) => s.replace(/ /g, ' ');

describe('Schuljahr (#74)', () => {
    it('schreibt kurz und lang', () => {
        expect(formatSchoolYear(2027)).toBe(nb('SJ 27/28'));
        expect(formatSchoolYear(2027, 'lang')).toBe(nb('Schuljahr 2027/28'));
        expect(formatSchoolYear(2099)).toBe(nb('SJ 99/00'));
        expect(formatSchoolYear(2099, 'lang')).toBe(nb('Schuljahr 2099/00'));
        expect(() => formatSchoolYear(27)).toThrow(RangeError);
    });

    it('rechnet das Schuljahr mit Stichtag 1. August (Vorgabe)', () => {
        expect(schoolYearOf(new Date('2027-07-31T12:00:00Z'))).toBe(2026);
        expect(schoolYearOf(new Date('2027-08-01T12:00:00Z'))).toBe(2027);
        expect(schoolYearOf(new Date('2028-01-15T12:00:00Z'))).toBe(2027);
        // Mitternacht in Zürich zählt nach Schweizer Zeit
        expect(schoolYearOf(new Date('2027-07-31T22:30:00Z'))).toBe(2027);
    });

    it('nimmt den Stichtag des Moduls', () => {
        const cutoff = { month: 8, day: 16 };
        expect(schoolYearOf(new Date('2027-08-10T12:00:00Z'), cutoff)).toBe(2026);
        expect(schoolYearOf(new Date('2027-08-16T12:00:00Z'), cutoff)).toBe(2027);
    });

    it('liest übliche Schreibweisen', () => {
        expect(parseSchoolYear('SJ 27/28')).toBe(2027);
        expect(parseSchoolYear(nb('Schuljahr 2027/28'))).toBe(2027);
        expect(parseSchoolYear('2027/2028')).toBe(2027);
        expect(parseSchoolYear('2027/29')).toBeNull();
        expect(parseSchoolYear('Herbst 2027')).toBeNull();
    });
});
