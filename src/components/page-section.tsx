import { useId, type ReactNode } from 'react';
import { cn } from '../lib/cn';

/*
 * Abschnitt einer Seite (#502, KONZEPT-BAUSTEINE 2.103): Titel, wahlweise mit Nummer, Erklärung darunter, Inhalt im Rahmen
 * ein- oder zweispaltig. Für Seiten mit mehreren Schritten oder Themen unter einem `PageHeader`. `Card` ist ein einzelnes
 * Stück in einem Raster, `FieldGroup` fasst Felder innerhalb eines Formulars zusammen.
 */

export type PageSectionProps = {
    title: ReactNode;
    /** Nummer vor dem Titel, wenn die Reihenfolge zählt */
    number?: number;
    /** Erklärung unter dem Titel, auch mehrere Absätze und `SectionNote` */
    description?: ReactNode;
    children: ReactNode;
    /** `false`: Inhalt ohne Rahmen, z. B. für eine Tabelle mit eigenem Rahmen */
    framed?: boolean;
    /** Spalten im Rahmen ab «sm», Vorgabe 2 */
    columns?: 1 | 2;
    /** Sprungziel, z. B. `mitglieder` für `#mitglieder` */
    id?: string;
    /** Ebene der Überschrift, Vorgabe 2 */
    level?: 2 | 3;
    className?: string;
};

export function PageSection({ title, number, description, children, framed = true, columns = 2, id, level = 2, className }: PageSectionProps) {
    const titleId = useId();
    const H = `h${level}` as 'h2';
    return (
        <section
            id={id}
            aria-labelledby={titleId}
            data-edx="seitenabschnitt"
            data-slot="page-section"
            className={cn('flex min-w-0 scroll-mt-20 flex-col gap-3 border-border not-first-of-type:border-t not-first-of-type:pt-6', className)}
        >
            <H id={titleId} className="flex items-start gap-3 text-lg font-semibold text-foreground">
                {number !== undefined && (
                    <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground tabular-nums">
                        {number}
                    </span>
                )}
                <span className="min-w-0 wrap-anywhere">{title}</span>
            </H>
            {description && <div className="flex max-w-4xl flex-col gap-2 text-sm text-muted-foreground">{description}</div>}
            {framed ? (
                <div data-edx="seitenabschnitt" data-slot="page-section-frame" className={cn('grid min-w-0 grid-cols-1 content-start items-start gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground sm:p-5', columns === 2 && 'sm:grid-cols-2')}>
                    {children}
                </div>
            ) : (
                <div className="flex min-w-0 flex-col gap-4">{children}</div>
            )}
        </section>
    );
}

/** Wichtiger Hinweis in der Erklärung eines Abschnitts, statt einer grossen Hinweisbox über der Seite. */
export function SectionNote({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <p data-edx="seitenabschnitt" data-slot="section-note" className={cn('rounded-md border-l-4 border-l-primary-mark bg-muted px-3 py-2 wrap-anywhere text-foreground', className)}>
            {children}
        </p>
    );
}
