import { Fragment, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Funktionendiagramm» (Fachbaustein Zuständigkeit, KONZEPT-BAUSTEINE 2.65, #185, DS32).
 * Herkunft: Prototypen EduKSX-Flow (Funktionendiagramm, Zuordnung Schritt ↔ Aufgabe), EduKSX-Codex (Zuständigkeiten
 * nach Gemeindeordnung). Zeilen = Aufgaben, Spalten = Rollen/Gremien, Zelle = Kürzel.
 * - Kürzel nach Schweizer Verwaltungspraxis, Vorgabe: **A** Antrag, **E** Entscheid, **V** Vollzug, **M** Mitsprache
 *   (`codes` übersteuerbar, z. B. I Information). Legende ist Pflicht und steht über der Tabelle.
 * - Kürzel immer als Text, Farbe nur zusätzlich; leere Zelle «–» mit «keine Zuständigkeit» für Bildschirmleser.
 * - Bearbeiten (`onChange`): Zelle ist ein Knopf; Klick bzw. Leertaste schaltet zum nächsten Kürzel (Reihenfolge der
 *   Legende, danach leer). Regel im Modul: je Aufgabe genau ein E (prüft das Modul, z. B. mit `CheckResults`).
 * - Kopfzeile und erste Spalte bleiben beim Scrollen stehen; auf dem Handy waagrecht scrollen.
 */

export type ResponsibilityCode = { code: string; label: string };

export const DEFAULT_RESPONSIBILITY_CODES: ResponsibilityCode[] = texts([
    { code: 'A', label: 'Antrag' },
    { code: 'E', label: 'Entscheid' },
    { code: 'V', label: 'Vollzug' },
    { code: 'M', label: 'Mitsprache' },
]);

export type ResponsibilityMatrixProps = {
    caption: ReactNode;
    roles: { id: string; label: string; short?: string }[];
    tasks: { id: string; label: ReactNode; group?: string }[];
    /** Zuordnung `values[taskId][roleId] = 'E'` (mehrere Kürzel als «A,M») */
    values: Record<string, Record<string, string | undefined>>;
    codes?: ResponsibilityCode[];
    onChange?: (taskId: string, roleId: string, value: string | undefined) => void;
    className?: string;
};

const TON: Record<string, string> = {
    E: 'bg-primary text-primary-foreground',
    A: 'bg-info-soft text-foreground',
    V: 'bg-success-soft text-foreground',
    M: 'bg-warning-soft text-foreground',
};

export function ResponsibilityMatrix({ caption, roles, tasks, values, codes = DEFAULT_RESPONSIBILITY_CODES, onChange, className }: ResponsibilityMatrixProps) {
    useUiLanguage();
    const name = (c: string) => codes.find((x) => x.code === c)?.label ?? c;
    const weiter = (v: string | undefined) => {
        const i = v ? codes.findIndex((c) => c.code === v) : -1;
        return i + 1 < codes.length ? codes[i + 1].code : undefined;
    };
    let letzteGruppe: string | undefined;
    return (
        <div data-edx="funktionendiagramm" data-slot="responsibility-matrix" className={cn('grid gap-2', className)}>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label={tr('Legende')}>
                {codes.map((c) => (
                    <span key={c.code} className="inline-flex items-center gap-1">
                        <span className={cn('inline-flex size-5 items-center justify-center rounded font-semibold', TON[c.code] ?? 'bg-muted')}>{c.code}</span>
                        {c.label}
                    </span>
                ))}
            </p>
            <div className="relative max-h-[32rem] overflow-auto rounded-lg border border-border" tabIndex={0} role="region" aria-label={tr('Funktionendiagramm, scrollbar')}>
                <table className="w-full border-collapse text-sm">
                    <caption className="sr-only">{caption}</caption>
                    <thead className="sticky top-0 z-(--layer-raised) bg-card">
                        <tr>
                            <th scope="col" className="sticky left-0 z-(--layer-raised) bg-card p-2 text-left font-semibold">
                                {tr('Aufgabe')}
                            </th>
                            {roles.map((r) => (
                                <th key={r.id} scope="col" className="min-w-14 p-2 text-center text-xs font-semibold" title={r.label}>
                                    {r.short ?? r.label}
                                    {r.short && <span className="sr-only"> ({r.label})</span>}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {tasks.map((t) => {
                            const kopf = t.group && t.group !== letzteGruppe;
                            letzteGruppe = t.group;
                            return [
                                kopf && (
                                    <tr key={`g-${t.group}`}>
                                        <th scope="colgroup" colSpan={roles.length + 1} className="sticky left-0 bg-muted px-2 py-1 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            {t.group}
                                        </th>
                                    </tr>
                                ),
                                <tr key={t.id} className="border-t border-border">
                                    <th scope="row" className="sticky left-0 bg-card p-2 text-left font-normal">
                                        {t.label}
                                    </th>
                                    {roles.map((r) => {
                                        const v = values[t.id]?.[r.id];
                                        const inhalt = v ? (
                                            <span className="inline-flex gap-0.5">
                                                {v.split(',').map((c) => (
                                                    <Fragment key={c}>
                                                        <span className={cn('inline-flex size-6 items-center justify-center rounded font-semibold', TON[c] ?? 'bg-muted')} title={name(c)}>
                                                            {c}
                                                            <span className="sr-only"> {name(c)}</span>
                                                        </span>{' '}
                                                    </Fragment>
                                                ))}
                                            </span>
                                        ) : (
                                            <span className="text-muted-foreground">
                                                –<span className="sr-only">{tr('keine Zuständigkeit')}</span>
                                            </span>
                                        );
                                        return (
                                            <td key={r.id} className="p-1 text-center" data-value={v}>
                                                {onChange ? (
                                                    <button
                                                        type="button"
                                                        className="inline-flex min-h-8 min-w-10 items-center justify-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                                                        aria-label={tr('{0}: {1}. Ändern', r.label, v ? [...v.split(','), ...v.split(',').map(name)].join(', ') : tr('keine Zuständigkeit'))}
                                                        onClick={() => onChange(t.id, r.id, weiter(v?.split(',')[0]))}
                                                    >
                                                        {inhalt}
                                                    </button>
                                                ) : (
                                                    inhalt
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>,
                            ];
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
