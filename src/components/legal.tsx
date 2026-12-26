import { useId, useMemo, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Badge } from './badge';
import { Input } from './field';
import { ScaleSymbol } from './symbols';
import { Tooltip } from './tooltip';
import { tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Rechtsverweis und Gesetzesansicht» (Fachbaustein Verwaltung, KONZEPT-BAUSTEINE 2.60, #183, DS32).
 * Herkunft: Prototypen EduKSX-Staffing (Hilfe und Gesetze), EduKSX-Flow (Quellen je Schritt), EduKSX-Codex.
 * - `LegalRef`: kurzer Verweis «§ 12 LPVO» oder «LPVO § 12 Abs. 2». Symbol Waage, Titel der Bestimmung im Tooltip,
 *   führt zur Bestimmung (eigene Gesetzesansicht per `#id` oder externe Quelle in neuem Tab mit Hinweis).
 * - `LawViewer`: ein Erlass mit Abschnitten, Paragrafen und Absätzen; Suche über Titel und Text mit Trefferzahl;
 *   jeder Paragraf hat eine feste id (`legalAnchor`) als Sprungziel. Aufgehobene Bestimmungen bleiben sichtbar,
 *   gedämpft und mit Text «aufgehoben». Der Text des Erlasses kommt aus dem Modul (z. B. EduKSX-Codex), nie aus dem Paket.
 */

/** Sprungziel eines Paragrafen: «lpvo-12». Gleiche Bildung in `LegalRef` und `LawViewer`. */
export function legalAnchor(law: string, nr: string): string {
    return `${law}-${nr}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

export type LegalRefProps = {
    /** Abkürzung des Erlasses, z. B. «LPVO», «VSG» */
    law: string;
    /** Nummer des Paragrafen bzw. Artikels, z. B. «12» oder «18a» */
    nr: string;
    /** Absatz, Ziffer oder Buchstabe, z. B. «Abs. 2» */
    detail?: string;
    /** Titel der Bestimmung (Tooltip und Bildschirmleser) */
    title?: string;
    /** `art` für Bundesrecht («Art. 8 BV»), Vorgabe `§` */
    kind?: 'para' | 'art';
    /** Ziel: Vorgabe `#<legalAnchor>` in der eigenen Gesetzesansicht; externe Adresse öffnet in neuem Tab */
    href?: string;
    /** statt Link: eigene Aktion (z. B. Gesetzesansicht im Seitenpanel öffnen) */
    onOpen?: () => void;
    className?: string;
};

export function LegalRef({ law, nr, detail, title, kind = 'para', href, onOpen, className }: LegalRefProps) {
    useUiLanguage();
    const text = kind === 'art' ? tr('Art. {0}{1} {2}', nr, detail ? ` ${detail}` : '', law) : `§ ${nr}${detail ? ` ${detail}` : ''} ${law}`;
    const ziel = href ?? `#${legalAnchor(law, nr)}`;
    const extern = /^https?:/.test(ziel);
    const cls = cn('inline-flex items-baseline gap-1 rounded-sm text-link underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-ring', className);
    const inhalt = (
        <>
            <ScaleSymbol className="size-3.5 shrink-0 self-center" />
            <span className="whitespace-nowrap">{text}</span>
            {title && <span className="sr-only">: {title}</span>}
            {extern && <span className="sr-only"> {tr('(öffnet in neuem Tab)')}</span>}
        </>
    );
    const el = onOpen ? (
        <button data-edx="recht" type="button" data-slot="legal-ref" className={cls} onClick={onOpen}>
            {inhalt}
        </button>
    ) : (
        <a data-edx="recht" data-slot="legal-ref" href={ziel} className={cls} {...(extern ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            {inhalt}
        </a>
    );
    return title ? (
        <Tooltip content={title} describe={false}>
            {el}
        </Tooltip>
    ) : (
        el
    );
}

export type LawParagraph = {
    nr: string;
    title?: string;
    /** Absätze; Nummerierung «1», «2» … ergibt sich aus der Reihenfolge, wenn `numbered` */
    paragraphs: string[];
    repealed?: boolean;
    /** Zusatz unter dem Paragrafen, z. B. «In EduKSX-Staffing: Pensum, Altersentlastung» */
    note?: ReactNode;
};

export type LawSection = { title: string; items: LawParagraph[] };

export type LawViewerProps = {
    /** Abkürzung, z. B. «LPVO» (für Sprungziele) */
    law: string;
    /** voller Titel, z. B. «Lehrpersonalverordnung» */
    title: string;
    /** Systematische Nummer und Stand, z. B. «LS 412.311 · Stand 1. August 2026» */
    meta?: ReactNode;
    sections: LawSection[];
    /** `art` für Bundesrecht */
    kind?: 'para' | 'art';
    /** Absätze nummerieren (Vorgabe ja) */
    numbered?: boolean;
    className?: string;
};

export function LawViewer({ law, title, meta, sections, kind = 'para', numbered = true, className }: LawViewerProps) {
    useUiLanguage();
    const [suche, setSuche] = useState('');
    const sucheId = useId();
    const w = suche.trim().toLowerCase();
    const gefiltert = useMemo(
        () =>
            sections
                .map((s) => ({ ...s, items: s.items.filter((p) => !w || `${p.nr} ${p.title ?? ''} ${p.paragraphs.join(' ')}`.toLowerCase().includes(w)) }))
                .filter((s) => s.items.length > 0),
        [sections, w],
    );
    const treffer = gefiltert.reduce((n, s) => n + s.items.length, 0);
    const zeichen = kind === 'art' ? tr('Art.') : '§';
    return (
        <section data-edx="recht" data-slot="law-viewer" aria-label={title} className={cn('grid gap-4', className)}>
            <header className="grid gap-1">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                    <ScaleSymbol className="size-5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 wrap-break-word">
                        {title} <span className="font-normal text-muted-foreground">({law})</span>
                    </span>
                </h2>
                {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
            </header>
            <div className="grid gap-1">
                <label htmlFor={sucheId} className="text-sm font-medium">
                    {tx('In {0} suchen', law)}
                </label>
                <Input id={sucheId} type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder={tr('Stichwort oder Paragraf')} className="max-w-sm" />
                <p className="text-sm text-muted-foreground" aria-live="polite">
                    {w ? tr('{0} {1} gefunden', treffer, treffer === 1 ? tr('Bestimmung') : tr('Bestimmungen')) : ''}
                </p>
            </div>
            {gefiltert.map((s) => (
                <section key={s.title} className="grid gap-3">
                    <h3 className="border-b border-border pb-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{s.title}</h3>
                    {s.items.map((p) => (
                        <article
                            key={p.nr}
                            id={legalAnchor(law, p.nr)}
                            tabIndex={-1}
                            data-repealed={p.repealed || undefined}
                            className={cn('grid scroll-mt-20 gap-1 rounded-md p-2 focus:outline-2 focus:outline-ring target:bg-accent', p.repealed && 'text-muted-foreground')}
                        >
                            <h4 className="flex flex-wrap items-baseline gap-2 font-semibold">
                                {zeichen} {p.nr}
                                {p.title && <span className="font-medium text-muted-foreground">{p.title}</span>}
                                {p.repealed && <Badge variant="outline">{tr('aufgehoben')}</Badge>}
                            </h4>
                            {p.paragraphs.map((t, i) => (
                                <p key={i} className="max-w-prose text-sm">
                                    {numbered && p.paragraphs.length > 1 && <sup className="mr-1 font-semibold">{i + 1}</sup>}
                                    {t}
                                </p>
                            ))}
                            {p.note && <p className="text-xs text-muted-foreground">{p.note}</p>}
                        </article>
                    ))}
                </section>
            ))}
            {gefiltert.length === 0 && <p className="text-sm text-muted-foreground">{tr('Keine Bestimmung enthält «')}{suche}».</p>}
        </section>
    );
}
