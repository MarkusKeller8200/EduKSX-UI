import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Facts, PortalHead, useResultFocus, useStep, type Outcome } from '../lib/portal';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { EmptyState } from './card';
import { Dialog } from './dialog';
import { Checkbox } from './field';
import { RadioGroup } from './radio-group';
import { day } from './rights-overview';
import { CheckSymbol, ChevronDownSymbol, ChevronRightSymbol, ClockSymbol, MinusSymbol } from './symbols';
import { texts, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Rollen und Zuordnung» für das Portal von EduKSX-Ident (KONZEPT-BAUSTEINE 2.76, #255;
 * EduKSX-Architektur KONZEPT-IDENT §3b VS2, KONZEPT-ROLLEN §8j GR2, GR3, GR6–GR8, §8k, §8c EA1).
 * - Zeigt je Modul, welche Funktion der Schule welche Rolle im Modul ergibt. Das Modul schlägt vor, die Schule
 *   entscheidet je Funktion: zuordnen oder weglassen. Nichts ist vorgewählt, und es gibt kein «Alle zuordnen».
 * - Vor der Freigabe stehen Aufgabe, Rechte und die Angaben, die an das Modul gehen (GR3).
 * - Weitreichende Zuordnungen werden ein Antrag mit zweiter Person (EA1); neue Rechte gelten erst nach der Freigabe (FS4).
 * - Zwei Darstellungen, das Modul wählt (`variant`): `detailed` zeigt alles, `compact` eine Zeile je Funktion mit
 *   zugeklappten Einzelheiten. Vor der Freigabe nennt der Dialog in beiden die Rechte.
 * - Der Baustein entscheidet nichts: Ident prüft jeden Schritt. Er zeigt keine Personen, exportiert und speichert nichts.
 */

export type MappingDecision = 'assign' | 'omit';
export type RoleMappingProblem = 'not_possible' | 'notice_missing' | 'changed' | 'unavailable';
export type RoleMappingResult = 'released' | 'requested' | 'cancelled' | RoleMappingProblem;

export type RoleMappingEntry = {
    /** Kennung der Zuordnung in Ident; geht unverändert an `onAction` zurück */
    id: string;
    /** Funktion an der Schule, z. B. «Schulverwaltung» */
    function_role: string;
    module_role: string;
    description: string | null;
    /** Rechte der Rolle im Modul in Worten */
    rights: string[];
    /** Mit einem Update neu dazugekommen, noch nicht freigegeben und darum ohne Wirkung (FS4) */
    new_rights: string[];
    /** Zugangsrolle: gibt nur ein Konto im Modul, keine Rechte (GR1) */
    access_only: boolean;
    /** Weitreichend: Zuordnen und neue Rechte brauchen eine zweite Person */
    needs_approval: boolean;
    /** `proposed`: vom Modul vorgeschlagen, noch nicht entschieden; `requested`: wartet auf die zweite Person */
    state: 'proposed' | 'assigned' | 'omitted' | 'requested';
    /** Mögliche Entscheide; leer, wenn nichts zu tun ist */
    actions: MappingDecision[];
};

export type RoleMappingModule = {
    id: string;
    name: string;
    /** Aufgabe der Schule, der das Modul dient */
    purpose: string;
    /** Angaben, die bei der Anmeldung an das Modul gehen, z. B. «Vorname, Name» */
    shared_data: string[];
    /** Der Datenschutzhinweis der Schule nennt das Modul; sonst lässt sich nichts zuordnen */
    notice_ready: boolean;
    released_at: string | null;
    released_by: string | null;
    entries: RoleMappingEntry[];
};

/** Daten einer Organisation (VS6: nie mehrere). Tage als `JJJJ-MM-TT`. */
export type RoleMappingData = {
    organization: { name: string };
    modules: RoleMappingModule[];
};

/** Alle gewählten Entscheide eines Moduls; `staff_informed` nur, wenn etwas zugeordnet wird */
export type RoleMappingRequest = {
    module: string;
    decisions: { id: string; decision: MappingDecision }[];
    staff_informed?: true;
    /** Nur bei Zugangsrollen: Die Funktion hat keine Lernenden (GR7) */
    no_pupils?: true;
};

export const ROLE_MAPPING_LABELS = texts({
    title: 'Rollen und Zuordnung',
    school: 'Schule',
    intro: 'Welche Funktion an der Schule ergibt welche Rolle in einem Modul? Das Modul schlägt vor, die Schule entscheidet.',
    noneTitle: 'Keine Module mit Rollen',
    none: 'Sobald die Schule ein Modul mit Rollen nutzt, erscheint es hier.',
    noEntries: 'Dieses Modul schlägt keine Zuordnung vor.',
    purpose: 'Aufgabe',
    shared: 'Angaben an das Modul',
    released: 'Zuletzt freigegeben',
    releasedBy: 'durch',
    never: 'noch nie',
    noticeTitle: 'Datenschutzhinweis ergänzen',
    notice: 'Der Datenschutzhinweis der Schule nennt dieses Modul noch nicht. Zuordnen ist erst danach möglich, weglassen jederzeit.',
    functionRole: 'Funktion an der Schule',
    moduleRole: 'Rolle im Modul',
    gives: 'ergibt',
    rights: 'Rechte',
    accessOnly: 'Nur ein Konto im Modul, keine Rechte.',
    accessOnlyShort: 'nur Konto',
    newRightsShort: 'neue Rechte',
    state: 'Stand',
    details: 'Einzelheiten',
    newRights: 'Neu mit einem Update, gilt erst nach der Freigabe',
    needsApproval: 'zweite Person nötig',
    proposed: 'Vorschlag',
    assigned: 'zugeordnet',
    omitted: 'weggelassen',
    requested: 'Antrag offen',
    question: 'Für diese Schule',
    assign: 'Zuordnen',
    assignNew: 'Zuordnen, mit den neuen Rechten',
    omit: 'Weglassen',
    omitHint: 'Zugang aus dieser Funktion endet sofort',
    noChoice: 'keine Wahl',
    selected: 'Ausgewählt',
    nothingSelected: 'Noch nichts ausgewählt.',
    release: 'Freigeben',
    reset: 'Auswahl verwerfen',
    dialogTitle: 'Zuordnung freigeben?',
    dialogOmit: 'Wird weggelassen',
    dialogOmitText: 'Wer die Rolle nur über diese Funktion hat, verliert sie sofort. Offene Sitzungen im Modul enden.',
    dialogAssign: 'Wird zugeordnet',
    dialogRequest: 'Wird ein Antrag',
    dialogRequestText: 'Diese Zuordnung gilt erst, wenn eine zweite Person sie bestätigt.',
    staffInformed: 'Die Mitarbeitenden sind über die Nutzung des Moduls informiert.',
    noPupils: 'Die Funktionen mit einem Konto im Modul vergibt die Schule nicht an Lernende.',
    confirmMissing: 'Zum Freigeben dieses Feld ankreuzen.',
    freshLogin: 'Liegt die Anmeldung schon länger zurück, fragt Ident zuerst nochmals nach dem Passkey.',
    cancel: 'Abbrechen',
    loading: 'Zuordnung wird geladen',
    loadTitle: 'Zuordnung nicht verfügbar',
    retry: 'Erneut versuchen',
    problemTitle: 'Nichts geändert',
    problemNotPossible: 'Das ist hier nicht möglich. Eine andere Admin-Person der Schule oder der Betrieb hilft weiter.',
    problemNotice: 'Der Datenschutzhinweis der Schule nennt dieses Modul noch nicht. Zuerst den Hinweis ergänzen.',
    problemChanged: 'Der Vorschlag des Moduls hat sich inzwischen geändert. Die Seite neu laden und nochmals auswählen.',
    problemUnavailable: 'Ident ist zurzeit nicht erreichbar. Bitte später nochmals versuchen.',
    resultReleased: 'Zuordnung freigegeben. Sie gilt ab der nächsten Anmeldung im Modul.',
    resultRequested: 'Gespeichert. Weitreichende Zuordnungen warten auf eine zweite Person.',
    resultCancelled: 'Abgebrochen. Es wurde nichts geändert.',
});
export type RoleMappingLabels = typeof ROLE_MAPPING_LABELS;

export type RoleMappingProps = {
    /** `null`, solange geladen wird oder wenn das Laden scheiterte */
    data: RoleMappingData | null;
    /** Laden gescheitert: Hinweis statt Liste, auch wenn noch alte Daten da sind */
    loadProblem?: RoleMappingProblem | null;
    onRetry?: () => void;
    /**
     * Entscheide eines Moduls zusammen speichern: Es gelten alle oder keiner. Ohne Rückgabewert schliesst der Dialog;
     * eine Ablehnung (oder ein abgelehntes Promise) erscheint im Dialog, die Auswahl bleibt.
     */
    onAction: (request: RoleMappingRequest) => Promise<RoleMappingProblem | void>;
    /** Ausgang des letzten Schritts; erhält den Fokus, damit er vorgelesen wird */
    result?: RoleMappingResult | null;
    onDismissResult?: () => void;
    /**
     * Darstellung: `detailed` zeigt Rechte und Folgen gleich, `compact` eine Zeile je Funktion mit zugeklappten
     * Einzelheiten, geeignet bei vielen Funktionen
     */
    variant?: 'detailed' | 'compact';
    /** Ebene der Hauptüberschrift, die Module liegen eine tiefer */
    level?: 2 | 3;
    labels?: Partial<RoleMappingLabels>;
    className?: string;
};

type Picked = { entry: RoleMappingEntry; decision: MappingDecision };

function problemText(problem: string, t: RoleMappingLabels): string {
    switch (problem) {
        case 'notice_missing':
            return t.problemNotice;
        case 'changed':
            return t.problemChanged;
        case 'unavailable':
            return t.problemUnavailable;
        default:
            return t.problemNotPossible;
    }
}

function outcomeOf(result: RoleMappingResult, t: RoleMappingLabels): Outcome {
    if (result === 'released') return { variant: 'success', text: t.resultReleased };
    if (result === 'requested') return { variant: 'info', text: t.resultRequested };
    if (result === 'cancelled') return { variant: 'info', text: t.resultCancelled };
    return { variant: 'warning', title: t.problemTitle, text: problemText(result, t) };
}

/** Geltender Entscheid; `null`, solange offen oder wenn neue Rechte auf eine Freigabe warten */
function current(entry: RoleMappingEntry): MappingDecision | null {
    if (entry.state === 'omitted') return 'omit';
    return entry.state === 'assigned' && entry.new_rights.length === 0 ? 'assign' : null;
}

/** Zuordnen geht nur, wenn der Datenschutzhinweis das Modul nennt (GR3) */
const offered = (module: RoleMappingModule, entry: RoleMappingEntry) =>
    (['assign', 'omit'] as const).filter((d) => entry.actions.includes(d) && (d === 'omit' || module.notice_ready));

const allRights = (entry: RoleMappingEntry) => [...entry.rights, ...entry.new_rights];

function StateBadge({ entry, t }: { entry: RoleMappingEntry; t: RoleMappingLabels }) {
    if (entry.state === 'assigned') {
        return (
            <Badge variant="success">
                <CheckSymbol /> {t.assigned}
            </Badge>
        );
    }
    return (
        <Badge variant="outline">
            {entry.state === 'omitted' ? <MinusSymbol /> : <ClockSymbol />} {t[entry.state]}
        </Badge>
    );
}

/** Übersicht und Bestätigungen; wird mit jedem Öffnen neu angelegt, darum bleibt kein Haken stehen. */
function ReleaseForm({ module, picked, t, formId, onSubmit }: { module: RoleMappingModule; picked: Picked[]; t: RoleMappingLabels; formId: string; onSubmit: (request: RoleMappingRequest) => void }) {
    const [informed, setInformed] = useState(false);
    const [noPupils, setNoPupils] = useState(false);
    const [missing, setMissing] = useState(false);
    const omit = picked.filter((p) => p.decision === 'omit');
    const assign = picked.filter((p) => p.decision === 'assign' && !p.entry.needs_approval);
    const request = picked.filter((p) => p.decision === 'assign' && p.entry.needs_approval);
    const gives = assign.length + request.length > 0;
    const asksPupils = picked.some((p) => p.decision === 'assign' && p.entry.access_only);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if ((gives && !informed) || (asksPupils && !noPupils)) {
            setMissing(true);
            return;
        }
        onSubmit({
            module: module.id,
            decisions: picked.map((p) => ({ id: p.entry.id, decision: p.decision })),
            ...(gives ? { staff_informed: true as const } : {}),
            ...(asksPupils ? { no_pupils: true as const } : {}),
        });
    };
    const list = (title: string, entries: Picked[], text?: string) =>
        entries.length > 0 && (
            <div className="grid gap-1">
                <p className="font-medium">
                    {title} ({entries.length})
                </p>
                <ul className="list-disc pl-5">
                    {entries.map(({ entry, decision }) => (
                        <li key={entry.id} className="break-words">
                            {entry.function_role} {t.gives} {entry.module_role}
                            {decision === 'assign' && !entry.access_only && allRights(entry).length > 0 && (
                                <span className="block text-muted-foreground">
                                    {t.rights}: {allRights(entry).join(', ')}
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
                {text && <p className="text-muted-foreground">{text}</p>}
            </div>
        );
    return (
        <form id={formId} noValidate onSubmit={submit} className="grid gap-4 text-sm">
            <p className="font-medium" translate="no">
                {module.name}
            </p>
            {list(t.dialogOmit, omit, t.dialogOmitText)}
            {list(t.dialogAssign, assign)}
            {list(t.dialogRequest, request, t.dialogRequestText)}
            {gives && (
                <div className="grid gap-3 rounded-lg border border-border p-3">
                    <Facts
                        items={[
                            [t.purpose, module.purpose],
                            [t.shared, module.shared_data.join(', ')],
                        ]}
                    />
                    <Checkbox label={t.staffInformed} required checked={informed} error={missing && !informed ? t.confirmMissing : undefined} onChange={(e) => setInformed(e.target.checked)} />
                    {asksPupils && <Checkbox label={t.noPupils} required checked={noPupils} error={missing && !noPupils ? t.confirmMissing : undefined} onChange={(e) => setNoPupils(e.target.checked)} />}
                </div>
            )}
            <p className="text-muted-foreground">{t.freshLogin}</p>
        </form>
    );
}

export function RoleMapping({ data, loadProblem, onRetry, onAction, result, onDismissResult, variant = 'detailed', level = 2, labels, className }: RoleMappingProps) {
    useUiLanguage();
    const t = { ...ROLE_MAPPING_LABELS, ...labels };
    const HModule = `h${level + 1}` as 'h3';
    const baseId = useId();
    const formId = `${baseId}-form`;
    const [choice, setChoice] = useState<Record<string, MappingDecision>>({});
    const [expanded, setExpanded] = useState<string[]>([]);
    const resultRef = useResultFocus(result);
    const drop = (module: RoleMappingModule) => setChoice((c) => Object.fromEntries(Object.entries(c).filter(([id]) => !module.entries.some((e) => e.id === id))));
    const { step, sending, problem, open, close, submit } = useStep<string, RoleMappingRequest>(async (request) => {
        const module = data?.modules.find((m) => m.id === request.module);
        const rejected = await onAction(request);
        if (!rejected && module) drop(module);
        return rejected;
    });

    const shown = loadProblem ? null : data;
    // Nur was gezeigt, erlaubt und neu ist, zählt
    const pickedOf = (module: RoleMappingModule): Picked[] =>
        module.entries.flatMap((entry) => {
            const decision = choice[entry.id];
            return decision && offered(module, entry).includes(decision) && decision !== current(entry) ? [{ entry, decision }] : [];
        });
    const active = shown?.modules.find((m) => m.id === step) ?? null;
    const activePicked = active ? pickedOf(active) : [];

    const entryItem = (module: RoleMappingModule, entry: RoleMappingEntry) => {
        const options = offered(module, entry);
        return (
            <li key={entry.id} data-mapping-state={entry.state} className="grid gap-3 py-4 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <dl className="grid min-w-0 gap-x-3 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end">
                        <div className="min-w-0">
                            <dt className="text-xs text-muted-foreground">{t.functionRole}</dt>
                            <dd className="break-words font-medium">{entry.function_role}</dd>
                        </div>
                        <div aria-hidden="true" className="hidden text-muted-foreground sm:block">
                            <ChevronRightSymbol />
                        </div>
                        <div className="min-w-0">
                            <dt className="text-xs text-muted-foreground">{t.moduleRole}</dt>
                            <dd className="break-words font-medium">{entry.module_role}</dd>
                        </div>
                    </dl>
                    <div className="flex flex-wrap gap-2">
                        <StateBadge entry={entry} t={t} />
                        {entry.needs_approval && <Badge variant="outline">{t.needsApproval}</Badge>}
                    </div>
                </div>
                {entry.description && <p className="text-muted-foreground">{entry.description}</p>}
                {entry.access_only ? <p>{t.accessOnly}</p> : entry.rights.length > 0 && <Facts items={[[t.rights, entry.rights.join(', ')]]} />}
                {entry.new_rights.length > 0 && (
                    <Alert variant="info" title={t.newRights}>
                        {entry.new_rights.join(', ')}
                    </Alert>
                )}
                {options.length > 0 && (
                    <RadioGroup
                        orientation="horizontal"
                        legend={
                            <>
                                {t.question}
                                <span className="sr-only">{` ${module.name}: ${entry.function_role} ${t.gives} ${entry.module_role}`}</span>
                            </>
                        }
                        value={choice[entry.id] ?? current(entry)}
                        onChange={(value) => setChoice((c) => ({ ...c, [entry.id]: value as MappingDecision }))}
                        options={options.map((d) => ({
                            value: d,
                            label: d === 'omit' ? t.omit : entry.new_rights.length > 0 && entry.state === 'assigned' ? t.assignNew : t.assign,
                            hint: d === 'omit' && entry.state === 'assigned' ? t.omitHint : undefined,
                        }))}
                    />
                )}
            </li>
        );
    };

    /** Kompakt: eine Zeile, ab `sm` in Spalten; die Beschriftung der Wahl steht dann im Kopf */
    const COLUMNS = 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_10rem_2rem]';
    const entryRow = (module: RoleMappingModule, entry: RoleMappingEntry) => {
        const options = offered(module, entry);
        const detailsId = `${baseId}-${entry.id}-details`;
        const open = expanded.includes(entry.id);
        const name = `${entry.function_role} ${t.gives} ${entry.module_role}`;
        return (
            <li key={entry.id} data-mapping-state={entry.state}>
                <div className={cn('grid grid-cols-[minmax(0,1fr)_2rem] items-center gap-x-3 gap-y-1.5 px-4 py-2.5', COLUMNS)}>
                    <p className="break-words font-medium">
                        <span className="sr-only">{t.functionRole}: </span>
                        {entry.function_role}
                    </p>
                    <p className="col-span-2 row-start-2 break-words sm:col-span-1 sm:col-start-2 sm:row-start-1">
                        <span className="text-muted-foreground sm:sr-only">{t.moduleRole}: </span>
                        {entry.module_role}
                        {entry.access_only && <span className="text-muted-foreground"> ({t.accessOnlyShort})</span>}
                    </p>
                    <div className="col-span-2 row-start-3 flex flex-wrap gap-1.5 sm:col-span-1 sm:col-start-3 sm:row-start-1">
                        <StateBadge entry={entry} t={t} />
                        {entry.new_rights.length > 0 && <Badge variant="info">{t.newRightsShort}</Badge>}
                        {entry.needs_approval && <Badge variant="outline">{t.needsApproval}</Badge>}
                    </div>
                    {options.length > 0 ? (
                        <div role="radiogroup" aria-label={`${module.name}: ${name}`} className="col-span-2 row-start-4 flex flex-wrap gap-x-6 gap-y-2 sm:col-span-1 sm:col-start-4 sm:row-start-1 sm:grid sm:grid-cols-2 sm:gap-0">
                            {(['assign', 'omit'] as const).map((d) =>
                                options.includes(d) ? (
                                    <label key={d} className="flex min-h-6 cursor-pointer items-center gap-2 sm:justify-center">
                                        <input
                                            type="radio"
                                            name={`${baseId}-${entry.id}`}
                                            checked={(choice[entry.id] ?? current(entry)) === d}
                                            onChange={() => setChoice((c) => ({ ...c, [entry.id]: d }))}
                                            className="size-4 cursor-pointer accent-primary-mark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                        />
                                        <span className="sm:sr-only">{d === 'assign' ? t.assign : t.omit}</span>
                                    </label>
                                ) : (
                                    <span key={d} aria-hidden="true" className="hidden sm:block" />
                                ),
                            )}
                        </div>
                    ) : (
                        <p className="sr-only">{t.noChoice}</p>
                    )}
                    <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={detailsId}
                        onClick={() => setExpanded((ids) => (open ? ids.filter((id) => id !== entry.id) : [...ids, entry.id]))}
                        className="col-start-2 row-start-1 inline-flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring sm:col-start-5"
                    >
                        <ChevronDownSymbol className={cn('size-4 transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
                        <span className="sr-only">{`${t.details}: ${name}`}</span>
                    </button>
                </div>
                <div id={detailsId} hidden={!open} className="bg-muted px-4 py-3">
                    <div className="grid gap-1">
                        {entry.description && <p>{entry.description}</p>}
                        {entry.access_only ? (
                            <p>{t.accessOnly}</p>
                        ) : (
                            entry.rights.length > 0 && (
                                <p>
                                    <span className="text-muted-foreground">{t.rights}: </span>
                                    {entry.rights.join(', ')}
                                </p>
                            )
                        )}
                        {entry.new_rights.length > 0 && (
                            <p>
                                <span className="font-medium">{t.newRights}: </span>
                                {entry.new_rights.join(', ')}
                            </p>
                        )}
                        {options.includes('omit') && entry.state === 'assigned' && (
                            <p className="text-muted-foreground">
                                {t.omit}: {t.omitHint}
                            </p>
                        )}
                    </div>
                </div>
            </li>
        );
    };

    const compact = variant === 'compact';

    return (
        <div data-edx="rollenzuordnung" data-slot="role-mapping" data-variant={variant} className={cn('grid gap-6', className)}>
            <PortalHead
                level={level}
                organization={shown?.organization.name ?? null}
                outcome={result ? outcomeOf(result, t) : null}
                outcomeRef={resultRef}
                onDismissResult={onDismissResult}
                loadProblem={loadProblem ? problemText(loadProblem, t) : null}
                onRetry={onRetry}
                loading={!shown && !loadProblem}
                text={t}
            />

            {shown && shown.modules.length === 0 && <EmptyState title={t.noneTitle} description={t.none} />}
            {shown?.modules.map((module) => {
                const picked = pickedOf(module);
                const facts: [string, ReactNode][] = [
                    [t.purpose, module.purpose],
                    ...(module.shared_data.length > 0 ? [[t.shared, module.shared_data.join(', ')] as [string, ReactNode]] : []),
                    [t.released, day(module.released_at) ? `${day(module.released_at)}${module.released_by ? ` ${t.releasedBy} ${module.released_by}` : ''}` : t.never],
                ];
                return (
                    <section key={module.id} aria-labelledby={`${baseId}-${module.id}`} data-edx="rollenzuordnung" data-slot="role-mapping-module" className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                        <HModule id={`${baseId}-${module.id}`} className="break-words text-base font-semibold" translate="no">
                            {module.name}
                        </HModule>
                        <Facts items={facts} />
                        {!module.notice_ready && (
                            <Alert variant="warning" title={t.noticeTitle}>
                                {t.notice}
                            </Alert>
                        )}
                        {module.entries.length === 0 ? (
                            <p>{t.noEntries}</p>
                        ) : compact ? (
                            <div className="-mx-4 border-t border-border">
                                <div aria-hidden="true" className={cn('hidden gap-x-3 bg-muted px-4 py-2 text-xs font-medium text-muted-foreground sm:grid', COLUMNS)}>
                                    <span>{t.functionRole}</span>
                                    <span>{t.moduleRole}</span>
                                    <span>{t.state}</span>
                                    <span className="grid grid-cols-2 text-center">
                                        <span>{t.assign}</span>
                                        <span>{t.omit}</span>
                                    </span>
                                </div>
                                <ul className="grid divide-y divide-border sm:border-t sm:border-border">{module.entries.map((entry) => entryRow(module, entry))}</ul>
                            </div>
                        ) : (
                            <ul className="grid divide-y divide-border border-t border-border">{module.entries.map((entry) => entryItem(module, entry))}</ul>
                        )}
                        {module.entries.some((entry) => offered(module, entry).length > 0) && (
                            <div className={cn('flex flex-wrap items-center justify-between gap-3 border-t border-border', compact ? '-mx-4 -mt-3 px-4 pt-3' : 'pt-4')}>
                                <p role="status">{picked.length > 0 ? `${t.selected}: ${picked.length}` : t.nothingSelected}</p>
                                <div className="flex flex-wrap gap-2">
                                    <Button variant="outline" disabled={picked.length === 0} onClick={() => drop(module)}>
                                        {t.reset}
                                        <span className="sr-only">{`, ${module.name}`}</span>
                                    </Button>
                                    <Button disabled={picked.length === 0} onClick={() => open(module.id)}>
                                        {t.release}
                                        <span className="sr-only">{`, ${module.name}`}</span>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </section>
                );
            })}

            <Dialog
                open={active !== null && activePicked.length > 0}
                onOpenChange={(next) => {
                    if (!next) close();
                }}
                title={t.dialogTitle}
                footer={
                    <>
                        <Button variant="outline" disabled={sending} onClick={close}>
                            {t.cancel}
                        </Button>
                        <Button type="submit" form={formId} loading={sending}>
                            {t.release}
                        </Button>
                    </>
                }
            >
                {active && <ReleaseForm module={active} picked={activePicked} t={t} formId={formId} onSubmit={submit} />}
                {problem && (
                    <Alert variant="destructive" announce title={t.problemTitle}>
                        {problemText(problem, t)}
                    </Alert>
                )}
            </Dialog>
        </div>
    );
}
