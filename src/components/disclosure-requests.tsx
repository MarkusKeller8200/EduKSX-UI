import { useState } from 'react';
import { AccountSearch, AdminFrame, CaseField, caseProblem, personText, StepDialog, StepNotice, useAdminStep, type AdminAccountHit, type AdminPageProps, type AdminPerson, type AdminStepAnswer } from '../lib/admin-page';
import { Facts } from '../lib/portal';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText } from '../lib/server-time';
import { Badge, type BadgeVariant } from './badge';
import { Button } from './button';
import { Checkbox } from './field';
import { RadioGroup } from './radio-group';
import { DownloadSymbol, PlusSymbol } from './symbols';

/*
 * Baustein «Auskunft» (KONZEPT-BAUSTEINE 2.119, #516; KONZEPT-ADMINSEITEN A7, E4-1 bis E4-5), zu `disclosure` aus EduKSX-Core: Gesuch einer
 * Person um Auskunft über ihre Daten erfassen, freigeben, ausgeben, Übergabe festhalten.
 * - Erst nach geprüfter Identität und nur mit Geschäftsnummer. Was die Datei enthält, steht nie auf der Seite.
 * - Zurückgehaltene Angaben: Ohne das Recht dazu gibt es weder Knopf noch Hinweis, sonst verriete die Seite eine Sperre (AS4).
 */

export type DisclosureItem = {
    id: string;
    person: AdminPerson | null;
    case: string;
    /** Schlüssel aus `checks` */
    check: string | null;
    status: string;
    requested_by: AdminPerson | null;
    requested_at: string | null;
    confirmed_by: AdminPerson | null;
    expires_at: string;
    /** `null`, auch wenn die Person ihn nicht sehen darf */
    decision: string | null;
    handover: string | null;
    can_release: boolean;
    can_reject: boolean;
    can_export: boolean;
    can_export_withheld: boolean;
    can_decide: boolean;
};
export type DisclosureRequestsData = {
    items: DisclosureItem[];
    checks: { key: string; label: string }[];
    decisions: Record<string, string>;
    handovers: Record<string, string>;
    /** Anleitung aus dem Core, feste Texte */
    hints: string[];
};
export type DisclosureStep =
    | { step: 'find'; query: string }
    | { step: 'create'; account: string; case: string; check: string }
    | { step: 'release' | 'reject'; id: string }
    | { step: 'export'; id: string; withheld: boolean }
    | { step: 'decide'; id: string; decision: string; handover: string };

export type DisclosureRequestsProps = AdminPageProps<DisclosureRequestsData> & {
    /** `find` gibt `{ result: { accounts } }` zurück; bei `export` lädt das Modul die Datei herunter und gibt nur einen Fehler zurück */
    onStep: (step: DisclosureStep) => Promise<AdminStepAnswer>;
};

const STAND: Record<string, { variant: BadgeVariant; label: () => string }> = {
    pending: { variant: 'warning', label: () => tr('wartet auf eine zweite Person') },
    ready: { variant: 'info', label: () => tr('bereit zur Ausgabe') },
    exported: { variant: 'info', label: () => tr('ausgegeben, Entscheid offen') },
    closed: { variant: 'success', label: () => tr('abgeschlossen') },
    rejected: { variant: 'secondary', label: () => tr('abgelehnt') },
    expired: { variant: 'outline', label: () => tr('verfallen') },
};

type Offen = { step: 'release' | 'reject' | 'export' | 'withheld' | 'decide'; item: DisclosureItem };

export function DisclosureRequests({ data, onStep, ...frame }: DisclosureRequestsProps) {
    useUiLanguage();
    return (
        <AdminFrame data-edx="core-auskunft" slot="disclosure-requests" data={data} {...frame}>
            {() => <Inhalt data={data!} onStep={onStep} />}
        </AdminFrame>
    );
}

function Inhalt({ data, onStep }: { data: DisclosureRequestsData; onStep: DisclosureRequestsProps['onStep'] }) {
    const [offen, setOffen] = useState<Offen | null>(null);
    const [neu, setNeu] = useState(false);
    const [meldung, setMeldung] = useState('');
    const text = (map: Record<string, string>, key: string | null) => (key ? (Object.hasOwn(map, key) ? map[key] : tr('unbekannt')) : '–');
    const wege = Object.fromEntries(data.checks.map((c) => [c.key, c.label]));
    const FERTIG: Record<Offen['step'], string> = {
        release: tr('Das Gesuch ist freigegeben. Die Person, die es erfasst hat, kann die Datei ausgeben.'),
        reject: tr('Das Gesuch ist abgelehnt.'),
        export: tr('Die Datei ist ausgegeben. Prüfen Sie sie vor der Herausgabe und halten Sie danach den Entscheid fest.'),
        withheld: tr('Die Datei ist ausgegeben. Prüfen Sie sie vor der Herausgabe und halten Sie danach den Entscheid fest.'),
        decide: tr('Der Entscheid ist festgehalten. Löschen Sie jetzt die Kopie auf Ihrem Gerät.'),
    };
    return (
        <>
            <StepNotice text={meldung} />
            <section className="grid max-w-prose gap-2 text-sm">
                <h3 className="text-base font-semibold">{tr('Vor der Auskunft')}</h3>
                <ul className="grid list-disc gap-1 pl-5 text-muted-foreground">
                    {data.hints.map((h) => (
                        <li key={h}>{h}</li>
                    ))}
                </ul>
            </section>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-semibold">{tr('Gesuche')}</h3>
                <Button icon={<PlusSymbol />} onClick={() => setNeu(true)}>
                    {tr('Gesuch erfassen')}
                </Button>
            </div>
            {data.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr('Keine Gesuche.')}</p>
            ) : (
                <ul className="grid grid-cols-1 gap-3">
                    {data.items.map((g) => {
                        const s = Object.hasOwn(STAND, g.status) ? STAND[g.status] : { variant: 'outline' as const, label: () => tr('abgeschlossen') };
                        const wer = personText(g.person);
                        const knopf = (step: Offen['step'], label: string, variant: 'default' | 'outline' | 'ghost' = 'outline') => (
                            <Button size="sm" variant={variant} icon={step === 'export' || step === 'withheld' ? <DownloadSymbol /> : undefined} aria-label={`${label}: ${wer}, ${g.case}`} onClick={() => setOffen({ step, item: g })}>
                                {label}
                            </Button>
                        );
                        return (
                            <li key={g.id} className="grid min-w-0 grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-base font-semibold break-words">{wer}</p>
                                    <Badge variant={s.variant}>{s.label()}</Badge>
                                </div>
                                <Facts
                                    items={[
                                        [tr('Geschäftsnummer'), g.case],
                                        [tr('Identität geprüft'), text(wege, g.check)],
                                        [tr('Erfasst'), `${personText(g.requested_by)}, ${serverTimeText(g.requested_at, undefined, true) ?? '–'}`],
                                        [tr('Freigegeben von'), personText(g.confirmed_by)],
                                        ...(['pending', 'ready', 'exported'].includes(g.status) ? ([[tr('Verfällt am'), serverTimeText(g.expires_at, undefined, true) ?? '–']] as [string, string][]) : []),
                                        [tr('Entscheid'), g.decision === 'open' && !g.can_export_withheld ? tr('Angaben herausgegeben') : text(data.decisions, g.decision)],
                                        [tr('Übergabe'), text(data.handovers, g.handover)],
                                    ]}
                                />
                                {(g.can_release || g.can_reject || g.can_export || g.can_decide) && (
                                    <div className="flex flex-wrap gap-2">
                                        {g.can_release && knopf('release', tr('Freigeben'), 'default')}
                                        {g.can_export && knopf('export', tr('Datei ausgeben'), g.can_decide ? 'outline' : 'default')}
                                        {g.can_export_withheld && knopf('withheld', tr('Nur zurückgehaltene Angaben'))}
                                        {g.can_decide && knopf('decide', tr('Entscheid festhalten'), 'default')}
                                        {g.can_reject && knopf('reject', tr('Ablehnen'), 'ghost')}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
            {offen && (
                <Schritt
                    key={`${offen.step}:${offen.item.id}`}
                    offen={offen}
                    data={data}
                    onStep={onStep}
                    onClose={(ok) => {
                        setOffen(null);
                        if (ok) setMeldung(FERTIG[offen.step]);
                    }}
                />
            )}
            {neu && (
                <NeuesGesuch
                    data={data}
                    onStep={onStep}
                    onClose={(ok) => {
                        setNeu(false);
                        if (ok) setMeldung(tr('Das Gesuch ist erfasst.'));
                    }}
                />
            )}
        </>
    );
}

function Schritt({ offen: { step: art, item }, data, onStep, onClose }: { offen: Offen; data: DisclosureRequestsData; onStep: DisclosureRequestsProps['onStep']; onClose: (ok: boolean) => void }) {
    const step = useAdminStep(onStep);
    const [entscheid, setEntscheid] = useState('');
    const [weg, setWeg] = useState('');
    const [geprueft, setGeprueft] = useState(false);
    const [verstanden, setVerstanden] = useState(false);
    const wer = personText(item.person);
    // Ohne das Recht auf zurückgehaltene Angaben nennt auch die Auswahl sie nicht
    const entscheide: [string, string][] = item.can_export_withheld
        ? Object.entries(data.decisions)
        : Object.entries(data.decisions).flatMap(([key, label]): [string, string][] => (key === 'complete' ? [] : [[key, key === 'open' ? tr('Angaben herausgegeben') : label]]));
    const brauchtWeg = entscheid !== '' && entscheid !== 'refused';
    const senden = async () => {
        setGeprueft(true);
        if (art === 'decide' && (!entscheid || (brauchtWeg && !weg))) return;
        if (art === 'withheld' && !verstanden) return;
        const r = await step.run(
            art === 'decide'
                ? { step: 'decide', id: item.id, decision: entscheid, handover: brauchtWeg ? weg : '' }
                : art === 'export' || art === 'withheld'
                  ? { step: 'export', id: item.id, withheld: art === 'withheld' }
                  : { step: art, id: item.id },
        );
        if (r) onClose(true);
    };
    const texte: Record<Offen['step'], [string, string, string]> = {
        release: [tr('Gesuch von {0} freigeben?', wer), tr('Prüfen Sie Gesuch und Identität. Danach lässt sich die Datei mit den Daten der Person ausgeben.'), tr('Freigeben')],
        reject: [tr('Gesuch von {0} ablehnen?', wer), tr('Es wird keine Datei ausgegeben. Ein neues Gesuch ist jederzeit möglich.'), tr('Ablehnen')],
        export: [tr('Datei für {0} ausgeben', wer), tr('Die Datei enthält Angaben zur Person. Sie liegt danach nur auf Ihrem Gerät. Die Ausgabe wird protokolliert und gemeldet.'), tr('Datei ausgeben')],
        withheld: [tr('Nur die zurückgehaltenen Angaben zu {0}', wer), tr('Diese Angaben sind zum Schutz gesperrt und dürfen meist nicht herausgegeben werden. Die Datei dient Ihrer Prüfung.'), tr('Datei ausgeben')],
        decide: [tr('Entscheid zu {0} festhalten', wer), tr('Was haben Sie herausgegeben, und wie?'), tr('Festhalten')],
    };
    const wahl = (e: [string, string][]) => e.map(([value, label]) => ({ value, label }));
    return (
        <StepDialog open onClose={() => onClose(false)} title={texte[art][0]} description={texte[art][1]} confirmLabel={texte[art][2]} tone={art === 'withheld' ? 'destructive' : 'default'} step={step} onSubmit={() => void senden()}>
            {art === 'withheld' ? (
                <Checkbox label={tr('Ich gebe diese Angaben nicht ungeprüft heraus.')} checked={verstanden} onChange={(e) => setVerstanden(e.target.checked)} error={geprueft && !verstanden ? tr('Bitte bestätigen.') : undefined} />
            ) : art === 'decide' ? (
                <>
                    <RadioGroup legend={tr('Entscheid')} required options={wahl(entscheide)} value={entscheid} onChange={setEntscheid} error={geprueft && !entscheid ? tr('Bitte einen Entscheid wählen.') : undefined} />
                    {brauchtWeg && <RadioGroup legend={tr('Übergabe')} required options={wahl(Object.entries(data.handovers))} value={weg} onChange={setWeg} error={geprueft && !weg ? tr('Bitte den Weg der Übergabe wählen.') : undefined} />}
                </>
            ) : null}
        </StepDialog>
    );
}

function NeuesGesuch({ data, onStep, onClose }: { data: DisclosureRequestsData; onStep: DisclosureRequestsProps['onStep']; onClose: (ok: boolean) => void }) {
    const step = useAdminStep(onStep);
    const [person, setPerson] = useState<string | null>(null);
    const [nummer, setNummer] = useState('');
    const [weg, setWeg] = useState('');
    const [geprueft, setGeprueft] = useState(false);
    const suchen = async (query: string): Promise<AdminAccountHit[]> => {
        const a = await onStep({ step: 'find', query });
        if (a?.problem) throw new Error(a.problem);
        return (a?.result as { accounts?: AdminAccountHit[] } | null | undefined)?.accounts ?? [];
    };
    const senden = async () => {
        setGeprueft(true);
        if (!person || !weg || caseProblem(nummer)) return;
        if (await step.run({ step: 'create', account: person, case: nummer.trim(), check: weg })) onClose(true);
    };
    return (
        <StepDialog open onClose={() => onClose(false)} title={tr('Gesuch erfassen')} description={tr('Erst erfassen, wenn die Identität geprüft ist.')} confirmLabel={tr('Erfassen')} step={step} onSubmit={() => void senden()}>
            <AccountSearch onFind={suchen} value={person} onChange={setPerson} />
            {geprueft && !person && (
                <p role="alert" className="text-sm text-destructive-foreground">
                    {tr('Bitte eine Person suchen und wählen.')}
                </p>
            )}
            <CaseField value={nummer} onChange={setNummer} error={geprueft ? caseProblem(nummer) : ''} />
            <RadioGroup legend={tr('Wie wurde die Identität geprüft?')} required options={data.checks.map((c) => ({ value: c.key, label: c.label }))} value={weg} onChange={setWeg} error={geprueft && !weg ? tr('Bitte wählen.') : undefined} />
        </StepDialog>
    );
}
