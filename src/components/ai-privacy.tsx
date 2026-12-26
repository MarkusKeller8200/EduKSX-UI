import { useId, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Badge } from './badge';
import { Button } from './button';
import { Checkbox } from './field';
import { Tooltip } from './tooltip';
import { GlobeSymbol, ServerSymbol, ShieldCheckSymbol, SparklesSymbol, SuccessSymbol, ErrorSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «KI: Datenschutz und Freigabe» (KI, KONZEPT-BAUSTEINE 2.59, #156). Für Schulen zentral: sichtbar, wo Daten
 * verarbeitet werden und was die KI darf.
 * - `ProcessingBadge`: wo die KI rechnet – Lokal (Schulserver oder Gerät), Schweiz, Ausland (mit Land). Immer Symbol und
 *   Text, Anbieter im Tooltip. Steht an der Eingabe jeder KI-Funktion.
 * - `pseudonymize` und `AnonymizationPreview`: was an die KI geht – Namen, E-Mail, Telefon, AHV-Nummer durch Platzhalter
 *   ersetzt («[Person 1]»), Vorschau links Original, rechts gesendeter Text.
 * - `AiApproval`: KI-Aktionen mit Wirkung (speichern, senden, löschen, ändern) erscheinen als Vorschlag; eine Person prüft
 *   und gibt frei, ändert oder lehnt ab. Freigabe erst nach Häkchen «geprüft».
 * - `AiLabel`: Kennzeichnung KI-erzeugter Inhalte «Mit KI erstellt», nach Prüfung «… · geprüft von …».
 */

/* ---------------- Ort der Verarbeitung ---------------- */

export type ProcessingLocation = 'lokal' | 'schweiz' | 'ausland';

const ORT: Record<ProcessingLocation, { text: string; icon: ReactNode; variant: 'success' | 'info' | 'warning' }> = texts({
    lokal: { text: 'Lokal verarbeitet', icon: <ServerSymbol />, variant: 'success' },
    schweiz: { text: 'In der Schweiz verarbeitet', icon: <ShieldCheckSymbol />, variant: 'info' },
    ausland: { text: 'Im Ausland verarbeitet', icon: <GlobeSymbol />, variant: 'warning' },
});

export type ProcessingBadgeProps = {
    location: ProcessingLocation;
    /** Anbieter bzw. Modell, z. B. «Schulserver (Llama 3)» */
    provider?: string;
    /** bei `ausland` Pflicht: Land, z. B. «USA», «EU (Irland)» */
    country?: string;
    className?: string;
};

export function ProcessingBadge({ location, provider, country, className }: ProcessingBadgeProps) {
    useUiLanguage();
    const o = ORT[location];
    const text = location === 'ausland' && country ? `${o.text} (${country})` : o.text;
    const badge = (
        <Badge data-edx="ki-datenschutz" variant={o.variant} data-location={location} className={cn('text-xs', className)} tabIndex={provider ? 0 : undefined}>
            {o.icon}
            {text}
            {provider && <span className="sr-only">{tr(', Anbieter:')} {provider}</span>}
        </Badge>
    );
    return provider ? (
        <Tooltip content={tr('Anbieter: {0}', provider)} describe={false}>
            {badge}
        </Tooltip>
    ) : (
        badge
    );
}

/* ---------------- Pseudonymisieren ---------------- */

export type PseudonymKind = 'person' | 'klasse' | 'ort' | 'email' | 'telefon' | 'ahv';
export type PseudonymTerm = { value: string; kind: PseudonymKind };
export type Replacement = { original: string; placeholder: string; kind: PseudonymKind };

const KIND_LABEL: Record<PseudonymKind, string> = texts({ person: 'Person', klasse: 'Klasse', ort: 'Ort', email: 'E-Mail', telefon: 'Telefon', ahv: 'AHV-Nr.' });
const MUSTER: [PseudonymKind, RegExp][] = [
    ['email', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
    ['ahv', /\b756\.\d{4}\.\d{4}\.\d{2}\b/g],
    ['telefon', /(?:\+41|0041|\b0)\s?\d{2}\s?\d{3}\s?\d{2}\s?\d{2}\b/g],
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Ersetzt bekannte Namen (`terms`, aus den Daten des Moduls) und erkannte E-Mail-Adressen, Telefonnummern und
 * AHV-Nummern durch Platzhalter «[Person 1]». Gleicher Wert → gleicher Platzhalter, nummeriert in der Reihenfolge im Text. Die Zuordnung bleibt im Modul
 * (nie an die KI), damit die Antwort zurückübersetzt werden kann (`restorePseudonyms`).
 */
export function pseudonymize(text: string, terms: PseudonymTerm[] = []): { text: string; replacements: Replacement[] } {
    const repl: Replacement[] = [];
    const zaehler: Partial<Record<PseudonymKind, number>> = {};
    const platzhalter = (original: string, kind: PseudonymKind) => {
        const da = repl.find((r) => r.original === original && r.kind === kind);
        if (da) return da.placeholder;
        zaehler[kind] = (zaehler[kind] ?? 0) + 1;
        const p = `[${KIND_LABEL[kind]} ${zaehler[kind]}]`;
        repl.push({ original, placeholder: p, kind });
        return p;
    };
    // alle Fundstellen sammeln, in der Reihenfolge im Text nummerieren; bei Überschneidung gewinnt die frühere, dann die längere
    const funde: { i: number; len: number; value: string; kind: PseudonymKind }[] = [];
    for (const [kind, re] of MUSTER) for (const m of text.matchAll(re)) funde.push({ i: m.index ?? 0, len: m[0].length, value: m[0], kind });
    for (const t of terms.filter((t) => t.value.trim()))
        for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${esc(t.value)}(?![\\p{L}\\p{N}])`, 'gu'))) funde.push({ i: m.index ?? 0, len: m[0].length, value: t.value, kind: t.kind });
    funde.sort((x, y) => x.i - y.i || y.len - x.len);
    let out = '';
    let pos = 0;
    for (const f of funde) {
        if (f.i < pos) continue;
        out += text.slice(pos, f.i) + platzhalter(f.value, f.kind);
        pos = f.i + f.len;
    }
    out += text.slice(pos);
    return { text: out, replacements: repl };
}

/** Setzt die Originale wieder ein (Antwort der KI). */
export function restorePseudonyms(text: string, replacements: Replacement[]): string {
    return replacements.reduce((s, r) => s.split(r.placeholder).join(r.original), text);
}

export type AnonymizationPreviewProps = {
    original: string;
    terms?: PseudonymTerm[];
    location: ProcessingLocation;
    country?: string;
    provider?: string;
    className?: string;
};

function markiert(text: string, replacements: Replacement[]) {
    if (!replacements.length) return text;
    const re = new RegExp(`(${replacements.map((r) => esc(r.placeholder)).join('|')})`, 'g');
    return text.split(re).map((t, i) =>
        replacements.some((r) => r.placeholder === t) ? (
            <mark key={i} className="rounded bg-info-soft px-0.5 font-medium text-foreground">
                {t}
            </mark>
        ) : (
            t
        ),
    );
}

export function AnonymizationPreview({ original, terms = [], location, country, provider, className }: AnonymizationPreviewProps) {
    useUiLanguage();
    const { text, replacements } = pseudonymize(original, terms);
    return (
        <section data-edx="ki-datenschutz" data-slot="anonymization-preview" aria-label={tr('Vorschau der gesendeten Daten')} className={cn('rounded-lg border border-border bg-card', className)}>
            <header className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
                <h4 className="mr-auto text-sm font-semibold">{tr('Das geht an die KI')}</h4>
                <ProcessingBadge location={location} country={country} provider={provider} />
            </header>
            <div className="grid gap-px bg-border md:grid-cols-2">
                <div className="bg-card p-3">
                    <p className="mb-1 text-xs font-medium text-muted-foreground">{tr('Original (bleibt hier)')}</p>
                    <p className="text-sm whitespace-pre-wrap">{original}</p>
                </div>
                <div className="bg-card p-3">
                    <p className="mb-1 text-xs font-medium text-muted-foreground">{tr('Gesendet')}</p>
                    <p className="text-sm whitespace-pre-wrap">{markiert(text, replacements)}</p>
                </div>
            </div>
            <footer className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
                {replacements.length ? (
                    <details>
                        <summary className="cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-ring">
                            {replacements.length} {replacements.length === 1 ? tr('Angabe') : tr('Angaben')} {tr('ersetzt:')} {[...new Set(replacements.map((r) => KIND_LABEL[r.kind]))].join(', ')}
                        </summary>
                        <ul className="mt-1 grid gap-0.5">
                            {replacements.map((r) => (
                                <li key={r.placeholder}>
                                    <span className="font-medium text-foreground">{r.placeholder}</span> ← {r.original}
                                </li>
                            ))}
                        </ul>
                    </details>
                ) : (
                    tr('Keine Personendaten erkannt. Bitte trotzdem prüfen.')
                )}
            </footer>
        </section>
    );
}

/* ---------------- Freigabe von KI-Aktionen ---------------- */

export type AiApprovalState = 'offen' | 'freigegeben' | 'abgelehnt';

export type AiApprovalProps = {
    /** z. B. «12 Termine in den Kalender eintragen» */
    title: string;
    /** was genau passiert, je Punkt eine Zeile */
    changes: ReactNode[];
    /** wen oder was es betrifft, z. B. «Klasse 2a, 23 Personen» */
    affects?: string;
    state: AiApprovalState;
    onApprove: () => void;
    onReject: () => void;
    /** «Bearbeiten» öffnet den Vorschlag im normalen Formular */
    onEdit?: () => void;
    /** Name der prüfenden Person nach der Entscheidung */
    decidedBy?: string;
    decidedAt?: string;
    className?: string;
};

export function AiApproval({ title, changes, affects, state, onApprove, onReject, onEdit, decidedBy, decidedAt, className }: AiApprovalProps) {
    useUiLanguage();
    const [geprueft, setGeprueft] = useState(false);
    const [fehler, setFehler] = useState(false);
    const id = useId();
    return (
        <section data-edx="ki-datenschutz" data-slot="ai-approval" data-state={state} aria-labelledby={`${id}-t`} className={cn('rounded-lg border bg-card', state === 'offen' ? 'border-primary-mark' : 'border-border', className)}>
            <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
                <SparklesSymbol className="size-4 text-primary-mark" />
                <p className="text-xs font-medium text-muted-foreground">{tr('Vorschlag der KI · braucht Freigabe')}</p>
                {state !== 'offen' && (
                    <Badge variant={state === 'freigegeben' ? 'success' : 'secondary'} className="ml-auto">
                        {state === 'freigegeben' ? <SuccessSymbol /> : <ErrorSymbol />}
                        {state === 'freigegeben' ? tr('Freigegeben') : tr('Abgelehnt')}
                    </Badge>
                )}
            </header>
            <div className="space-y-3 px-4 py-3">
                <h4 id={`${id}-t`} className="font-semibold">
                    {title}
                </h4>
                {affects && <p className="text-sm text-muted-foreground">{tr('Betrifft:')} {affects}</p>}
                <ul className="list-disc space-y-1 pl-5 text-sm">
                    {changes.map((c, i) => (
                        <li key={i}>{c}</li>
                    ))}
                </ul>
                {state === 'offen' ? (
                    <>
                        <Checkbox
                            label={tr('Ich habe den Vorschlag geprüft.')}
                            checked={geprueft}
                            onChange={(e) => {
                                setGeprueft(e.target.checked);
                                if (e.target.checked) setFehler(false);
                            }}
                            error={fehler ? tr('Bitte zuerst prüfen und das Häkchen setzen.') : undefined}
                        />
                        <div className="flex flex-wrap gap-2">
                            <Button
                                onClick={() => {
                                    if (!geprueft) return setFehler(true);
                                    onApprove();
                                }}
                            >
                                {tr('Freigeben und ausführen')}
                            </Button>
                            {onEdit && (
                                <Button variant="outline" onClick={onEdit}>
                                    {tr('Bearbeiten')}
                                </Button>
                            )}
                            <Button variant="ghost" onClick={onReject}>
                                {tr('Ablehnen')}
                            </Button>
                        </div>
                    </>
                ) : (
                    <p className="text-sm text-muted-foreground" role="status">
                        {state === 'freigegeben' ? tr('Freigegeben') : tr('Abgelehnt')}
                        {decidedBy ? tr(' von {0}', decidedBy) : ''}
                        {decidedAt ? tr(' am {0}', decidedAt) : ''}.
                    </p>
                )}
            </div>
        </section>
    );
}

/* ---------------- Kennzeichnung ---------------- */

export type AiLabelProps = {
    /** Person, die den Inhalt geprüft hat; ohne: noch nicht geprüft */
    reviewedBy?: string;
    reviewedAt?: string;
    /** Modell oder Dienst, im Tooltip */
    model?: string;
    className?: string;
};

/** Kennzeichen an KI-erzeugten Inhalten (Text, Bild, Termin, Zusammenfassung). Bleibt dauerhaft, auch nach der Prüfung. */
export function AiLabel({ reviewedBy, reviewedAt, model, className }: AiLabelProps) {
    useUiLanguage();
    const text = reviewedBy ? tr('Mit KI erstellt · geprüft von {0}{1}', reviewedBy, reviewedAt ? tr(' am {0}', reviewedAt) : '') : tr('Mit KI erstellt · nicht geprüft');
    const badge = (
        <span
            data-edx="ki-datenschutz"
            data-slot="ai-label"
            data-reviewed={reviewedBy ? 'true' : 'false'}
            tabIndex={model ? 0 : undefined}
            className={cn('inline-flex w-fit items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium', reviewedBy ? 'border-border bg-muted text-foreground' : 'border-dashed border-primary-mark/60 bg-info-soft text-foreground', className)}
        >
            <SparklesSymbol className="size-3 text-primary-mark" />
            {text}
            {model && <span className="sr-only">{tr(', Modell:')} {model}</span>}
        </span>
    );
    return model ? (
        <Tooltip content={tr('Modell: {0}', model)} describe={false}>
            {badge}
        </Tooltip>
    ) : (
        badge
    );
}
