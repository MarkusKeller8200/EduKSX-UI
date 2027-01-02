import { useRef, useState } from 'react';
import { AccountSearch, AdminFrame, AdminTable, CaseField, caseProblem, StepDialog, useAdminStep, type AdminAccountHit, type AdminPageProps, type AdminStepAnswer } from '../lib/admin-page';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText } from '../lib/server-time';
import { Alert } from './alert';
import { Badge, type BadgeVariant } from './badge';
import { Button } from './button';
import { Checkbox, Field, Input, NativeSelect } from './field';
import { MorePages } from './more-pages';
import { PageSection } from './page-section';
import { RadioGroup } from './radio-group';
import { DownloadSymbol } from './symbols';

/*
 * Baustein «Sicherheitsprotokoll» (KONZEPT-BAUSTEINE 2.118, #515; KONZEPT-ADMINSEITEN S4, E3-5), zu `security_log` aus EduKSX-Core.
 * - Ohne Zweck und Geschäftsnummer gibt es keine Einträge. Beides geht mit jeder Abfrage mit, steht nur im Speicher der Seite und ist beim
 *   Verlassen oder mit «Abfrage beenden» weg, samt den Einträgen.
 * - Personen erscheinen als «Person 1», «Person 2» …, in der Reihenfolge ihres Auftretens. So lassen sich Einträge verbinden, ohne dass
 *   eine Kennung dasteht. Kennungen kürzen ginge nicht: Ihr Anfang ist ein Zeitstempel und bei mehreren Konten gleich.
 * - Nach einer Person sucht nur die Auskunft. Der Export braucht ein eigenes Recht und eine Begründung, Anmeldungen sind ab Werk nicht dabei.
 */

export type SecurityLogData = { /** Zwecke: `incident`, `subject_access`, `supervision` */ purposes: string[]; can: { export: boolean } };
export type SecurityLogEntry = {
    event_id: string;
    occurred_at: string;
    action: string;
    category: string;
    actor_type: string;
    actor_id: string | null;
    target_type: string | null;
    target_id: string | null;
    result: string | null;
};
export type SecurityLogFilter = { action?: string; result?: string; /** `JJJJ-MM-TT` */ from?: string; to?: string };
type Zweck = { purpose: string; case: string };
export type SecurityLogStep =
    | ({ step: 'entries'; page: number } & Zweck & SecurityLogFilter)
    | ({ step: 'subject'; account: string } & Zweck)
    | ({ step: 'export'; reason: string; sign_ins: boolean } & Zweck & SecurityLogFilter);
/** Ergebnis von `entries` */
export type SecurityLogPage = { entries: SecurityLogEntry[]; page: number; more: boolean };
/** Ergebnis von `subject` */
export type SecurityLogSubject = {
    subject: {
        entries: { occurred_at: string; action: string; role: string; result: string | null; repeated?: number; window_from?: string; last_at?: string }[];
        complete: boolean;
        unlinked: boolean;
        ambiguous: boolean;
        proposals?: { role: string; previous_role: string | null; state: string; created_at: string }[];
    };
};

export type SecurityLogViewProps = AdminPageProps<SecurityLogData> & {
    /** Bei `export` lädt das Modul die Datei herunter und gibt nur einen Fehler zurück */
    onStep: (step: SecurityLogStep) => Promise<AdminStepAnswer>;
    /** Verständliche Namen je Aktion, z. B. `{ 'accounts.locked': 'Konto gesperrt' }`; ohne Angabe steht der feste Schlüssel da */
    actionLabels?: Record<string, string>;
    /** Verständliche Namen je Art des Ziels */
    targetLabels?: Record<string, string>;
    /** Personen der eigenen Organisation suchen; ohne Angabe fehlt die Auskunft zu einer Person */
    onFindAccount?: (query: string) => Promise<AdminAccountHit[]>;
};

const ZWECK: Record<string, () => string> = {
    incident: () => tr('Vorfall oder Missbrauch aufklären'),
    subject_access: () => tr('Auskunft an eine betroffene Person'),
    supervision: () => tr('Nachweis gegenüber der Aufsicht'),
};
const ERGEBNIS: Record<string, { variant: BadgeVariant; label: () => string }> = {
    ok: { variant: 'success', label: () => tr('ausgeführt') },
    denied: { variant: 'warning', label: () => tr('abgewiesen') },
    failed: { variant: 'destructive', label: () => tr('gescheitert') },
};
/** Handelnde mit Konto werden nummeriert, die übrigen stehen mit ihrer Art da */
const PERSONEN = ['user', 'account', 'admin', 'editor'];
const STELLE: Record<string, () => string> = {
    guest: () => tr('ohne Anmeldung'),
    service: () => tr('Servicekonto'),
    module: () => tr('Modul'),
    operator: () => tr('Betrieb'),
    console: () => tr('Befehl auf dem Server'),
    system: () => tr('System'),
};

const label = (map: Record<string, string>, key: string) => (Object.hasOwn(map, key) ? map[key] : key);

function Ergebnis({ wert }: { wert: string | null }) {
    if (!wert) return '–';
    const e = Object.hasOwn(ERGEBNIS, wert) ? ERGEBNIS[wert] : null;
    return <Badge variant={e?.variant ?? 'outline'}>{e ? e.label() : tr('unbekannt')}</Badge>;
}

export function SecurityLogView({ data, onStep, actionLabels, targetLabels, onFindAccount, ...frame }: SecurityLogViewProps) {
    useUiLanguage();
    return (
        <AdminFrame data-edx="core-sicherheitsprotokoll" slot="security-log" data={data} {...frame}>
            {() => <Inhalt data={data!} onStep={onStep} actionLabels={actionLabels} targetLabels={targetLabels} onFindAccount={onFindAccount} />}
        </AdminFrame>
    );
}

type Teile = Pick<SecurityLogViewProps, 'onStep' | 'actionLabels' | 'targetLabels' | 'onFindAccount'>;

function Inhalt({ data, ...rest }: { data: SecurityLogData } & Teile) {
    const step = useAdminStep(rest.onStep);
    const [zweck, setZweck] = useState('');
    const [nummer, setNummer] = useState('');
    const [geprueft, setGeprueft] = useState(false);
    const [offen, setOffen] = useState<{ zweck: Zweck; seite: SecurityLogPage } | null>(null);
    const oeffnen = async () => {
        setGeprueft(true);
        if (!zweck || caseProblem(nummer)) return;
        const z = { purpose: zweck, case: nummer.trim() };
        const r = await step.run({ step: 'entries', page: 1, ...z });
        if (r) setOffen({ zweck: z, seite: r as SecurityLogPage });
    };
    if (offen)
        return (
            <Eintraege
                start={offen.seite}
                zweck={offen.zweck}
                darfExport={data.can.export}
                {...rest}
                onEnde={() => {
                    setOffen(null);
                    setZweck('');
                    setNummer('');
                    setGeprueft(false);
                }}
            />
        );
    return (
        <form
            noValidate
            className="grid max-w-prose gap-4"
            onSubmit={(e) => {
                e.preventDefault();
                void oeffnen();
            }}
        >
            <p className="text-sm text-muted-foreground">{tr('Das Protokoll enthält Angaben über Personen. Jede Abfrage braucht einen Zweck und eine Geschäftsnummer und wird selbst protokolliert.')}</p>
            <RadioGroup legend={tr('Zweck')} required options={data.purposes.map((p) => ({ value: p, label: Object.hasOwn(ZWECK, p) ? ZWECK[p]() : p }))} value={zweck} onChange={setZweck} error={geprueft && !zweck ? tr('Bitte einen Zweck wählen.') : undefined} />
            <CaseField value={nummer} onChange={setNummer} error={geprueft ? caseProblem(nummer) : ''} />
            <div role="alert" className="empty:hidden">
                {step.problem && <Alert variant="destructive">{step.problem}</Alert>}
            </div>
            <div>
                <Button type="submit" loading={step.busy}>
                    {tr('Protokoll öffnen')}
                </Button>
            </div>
        </form>
    );
}

function Eintraege({ start, zweck, darfExport, onStep, actionLabels = {}, targetLabels = {}, onFindAccount, onEnde }: { start: SecurityLogPage; zweck: Zweck; darfExport: boolean; onEnde: () => void } & Teile) {
    const step = useAdminStep(onStep);
    const [seite, setSeite] = useState(start);
    const [filter, setFilter] = useState<SecurityLogFilter>({});
    /** Filter der gezeigten Seite: Blättern und Export gelten ihm, nicht den noch nicht gesuchten Eingaben */
    const [aktiv, setAktiv] = useState<SecurityLogFilter>({});
    const [fenster, setFenster] = useState<'export' | 'subject' | null>(null);
    // Nummern gelten für diese Abfrage, auch beim Blättern
    const nummern = useRef(new Map<string, number>());
    const nummer = (id: string) => {
        const key = id.toLowerCase();
        if (!nummern.current.has(key)) nummern.current.set(key, nummern.current.size + 1);
        return nummern.current.get(key)!;
    };
    const wer = (e: SecurityLogEntry) => {
        if (PERSONEN.includes(e.actor_type)) return e.actor_id ? tr('Person {0}', nummer(e.actor_id)) : tr('Person ohne Kennung');
        return Object.hasOwn(STELLE, e.actor_type) ? STELLE[e.actor_type]() : tr('unbekannt');
    };
    const ziel = (e: SecurityLogEntry) => {
        if (!e.target_type) return '–';
        if (['account', 'user'].includes(e.target_type)) return e.target_id ? tr('Person {0}', nummer(e.target_id)) : tr('Person ohne Kennung');
        return label(targetLabels, e.target_type);
    };
    const laden = async (page: number, f: SecurityLogFilter) => {
        const werte = Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as SecurityLogFilter;
        const r = await step.run({ step: 'entries', page, ...zweck, ...werte });
        if (!r) return;
        setSeite(r as SecurityLogPage);
        setAktiv(werte);
    };
    const feld = (key: keyof SecurityLogFilter) => ({ value: filter[key] ?? '', onChange: (e: { target: { value: string } }) => setFilter((f) => ({ ...f, [key]: e.target.value })) });
    return (
        <>
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm">
                <p className="min-w-0 break-words">
                    {Object.hasOwn(ZWECK, zweck.purpose) ? ZWECK[zweck.purpose]() : zweck.purpose} · {zweck.case}
                </p>
                <div className="flex flex-wrap gap-2">
                    {onFindAccount && (
                        <Button variant="outline" size="sm" onClick={() => setFenster('subject')}>
                            {tr('Auskunft zu einer Person')}
                        </Button>
                    )}
                    {darfExport && (
                        <Button variant="outline" size="sm" icon={<DownloadSymbol />} onClick={() => setFenster('export')}>
                            {tr('Exportieren')}
                        </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={onEnde}>
                        {tr('Abfrage beenden')}
                    </Button>
                </div>
            </div>
            <form
                noValidate
                className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5"
                onSubmit={(e) => {
                    e.preventDefault();
                    void laden(1, filter);
                }}
            >
                <Field label={tr('Aktion')}>
                    {Object.keys(actionLabels).length ? (
                        <NativeSelect {...feld('action')}>
                            <option value="">{tr('Alle Aktionen')}</option>
                            {Object.entries(actionLabels).map(([key, text]) => (
                                <option key={key} value={key}>
                                    {text}
                                </option>
                            ))}
                        </NativeSelect>
                    ) : (
                        <Input autoComplete="off" {...feld('action')} />
                    )}
                </Field>
                <Field label={tr('Ergebnis')}>
                    <NativeSelect {...feld('result')}>
                        <option value="">{tr('Alle Ergebnisse')}</option>
                        {Object.entries(ERGEBNIS).map(([key, e]) => (
                            <option key={key} value={key}>
                                {e.label()}
                            </option>
                        ))}
                    </NativeSelect>
                </Field>
                <Field label={tr('Von')}>
                    <Input type="date" {...feld('from')} />
                </Field>
                <Field label={tr('Bis')}>
                    <Input type="date" {...feld('to')} />
                </Field>
                <Button type="submit" variant="outline" loading={step.busy}>
                    {tr('Filtern')}
                </Button>
            </form>
            <div role="alert" className="empty:hidden">
                {step.problem && <Alert variant="destructive">{step.problem}</Alert>}
            </div>
            <AdminTable
                caption={tr('Einträge des Sicherheitsprotokolls')}
                empty={tr('Keine Einträge zu dieser Abfrage.')}
                rows={seite.entries.map((e) => ({ id: e.event_id, aktion: label(actionLabels, e.action), zeit: serverTimeText(e.occurred_at) ?? tr('unbekannt'), wer: wer(e), ziel: ziel(e), e }))}
                columns={[
                    { key: 'aktion', label: tr('Aktion'), card: 'title', wrap: true },
                    { key: 'zeit', label: tr('Zeitpunkt'), sortValue: (z) => z.e.occurred_at },
                    { key: 'wer', label: tr('Ausgeführt von'), wrap: true },
                    { key: 'ziel', label: tr('Betrifft'), wrap: true },
                    { key: 'ergebnis', label: tr('Ergebnis'), sortValue: (z) => z.e.result, cell: (z) => <Ergebnis wert={z.e.result} /> },
                ]}
            />
            <p className="text-sm text-muted-foreground">{tr('Gleiche Nummer heisst gleiche Person. Die Nummern gelten nur für diese Abfrage.')}</p>
            <MorePages
                label={tr('Seiten des Protokolls')}
                page={seite.page}
                hasNext={seite.more}
                previous={{ label: tr('Neuere'), onClick: () => void laden(seite.page - 1, aktiv) }}
                next={{ label: tr('Ältere'), onClick: () => void laden(seite.page + 1, aktiv) }}
            />
            {fenster === 'export' && <Export zweck={zweck} filter={aktiv} onStep={onStep} onClose={() => setFenster(null)} />}
            {fenster === 'subject' && onFindAccount && <Auskunft zweck={zweck} onStep={onStep} onFindAccount={onFindAccount} actionLabels={actionLabels} onClose={() => setFenster(null)} />}
        </>
    );
}

function Export({ zweck, filter, onStep, onClose }: { zweck: Zweck; filter: SecurityLogFilter; onClose: () => void } & Pick<Teile, 'onStep'>) {
    const step = useAdminStep(onStep);
    const [grund, setGrund] = useState('');
    const [anmeldungen, setAnmeldungen] = useState(false);
    const [fehlt, setFehlt] = useState(false);
    const senden = async () => {
        if (!grund.trim()) return setFehlt(true);
        if (await step.run({ step: 'export', ...zweck, ...filter, reason: grund.trim(), sign_ins: anmeldungen })) onClose();
    };
    return (
        <StepDialog open onClose={onClose} title={tr('Protokoll exportieren')} description={tr('Die Datei enthält Angaben über Personen. Nur so lange aufbewahren, wie der Zweck es verlangt, und danach löschen. Der Export wird protokolliert.')} confirmLabel={tr('Exportieren')} step={step} onSubmit={() => void senden()}>
            <Field label={tr('Begründung')} hint={tr('Auftrag oder Anlass, keine Namen')} required error={fehlt && !grund.trim() ? tr('Bitte eine Begründung eingeben.') : undefined}>
                <Input value={grund} maxLength={200} autoComplete="off" onChange={(e) => setGrund(e.target.value)} />
            </Field>
            <Checkbox label={tr('Auch An- und Abmeldungen')} hint={tr('Nur, wenn der Zweck es verlangt.')} checked={anmeldungen} onChange={(e) => setAnmeldungen(e.target.checked)} />
        </StepDialog>
    );
}

function Auskunft({ zweck, onStep, onFindAccount, actionLabels = {}, onClose }: { zweck: Zweck; onFindAccount: NonNullable<Teile['onFindAccount']>; onClose: () => void } & Pick<Teile, 'onStep' | 'actionLabels'>) {
    const step = useAdminStep(onStep);
    const [person, setPerson] = useState<string | null>(null);
    const [name, setName] = useState('');
    const [fehlt, setFehlt] = useState(false);
    const [daten, setDaten] = useState<SecurityLogSubject['subject'] | null>(null);
    const senden = async () => {
        if (!person) return setFehlt(true);
        const r = (await step.run({ step: 'subject', ...zweck, account: person })) as SecurityLogSubject | null;
        if (r) setDaten(r.subject);
    };
    return (
        <StepDialog
            open
            size="lg"
            onClose={onClose}
            title={tr('Auskunft zu einer Person')}
            description={tr('Einträge zu einem Konto in dieser Organisation, ohne Angaben zu anderen Personen. Die Abfrage wird protokolliert.')}
            confirmLabel={tr('Einträge anzeigen')}
            step={step}
            onSubmit={() => void senden()}
        >
            <AccountSearch
                onFind={onFindAccount}
                value={person}
                onChange={(id, neu) => {
                    // Eine laufende Abfrage zur vorherigen Person zählt nicht mehr
                    step.clear();
                    setPerson(id);
                    setName(neu ?? '');
                    setDaten(null);
                }}
            />
            {fehlt && !person && (
                <p role="alert" className="text-sm text-destructive-foreground">
                    {tr('Bitte eine Person suchen und wählen.')}
                </p>
            )}
            {daten && (
                <PageSection title={tr('Einträge zu {0}', name)} level={3} columns={1}>
                    {!daten.complete && <Alert variant="warning">{tr('Es gibt mehr Einträge, als sich anzeigen lassen. Die Auskunft ist unvollständig.')}</Alert>}
                    {daten.unlinked && <Alert variant="warning">{tr('Die Verknüpfung mit EduKSX-Ident fehlt. Einträge unter der anderen Kennung können fehlen.')}</Alert>}
                    {daten.ambiguous && <Alert variant="warning">{tr('Das Konto war mit mehreren Personen verknüpft. Handlungen aus dieser Zeit lassen sich nicht sicher zuordnen.')}</Alert>}
                    <AdminTable
                        caption={tr('Einträge zur Person')}
                        empty={tr('Keine Einträge.')}
                        rows={daten.entries.map((e, n) => ({ id: String(n), aktion: label(actionLabels, e.action), zeit: serverTimeText(e.occurred_at) ?? tr('unbekannt'), mal: e.repeated && e.repeated > 1 ? tr('{0} Mal, zuletzt {1}', e.repeated, serverTimeText(e.last_at) ?? '–') : '', e }))}
                        columns={[
                            { key: 'aktion', label: tr('Aktion'), card: 'title', wrap: true, cell: (z) => (z.mal ? `${z.aktion} (${z.mal})` : z.aktion) },
                            { key: 'zeit', label: tr('Zeitpunkt'), sortValue: (z) => z.e.occurred_at },
                            { key: 'rolle', label: tr('Die Person war'), sortValue: (z) => z.e.role, cell: (z) => (z.e.role === 'actor' ? tr('handelnd') : ['target', 'subject'].includes(z.e.role) ? tr('betroffen') : tr('unbekannt')) },
                            { key: 'ergebnis', label: tr('Ergebnis'), sortValue: (z) => z.e.result, cell: (z) => <Ergebnis wert={z.e.result} /> },
                        ]}
                    />
                    {Boolean(daten.proposals?.length) && <p className="text-sm">{tr('Dazu {0} Vorschläge für Rollen aus der Übernahme bisheriger Rollen.', daten.proposals!.length)}</p>}
                </PageSection>
            )}
        </StepDialog>
    );
}
