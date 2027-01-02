import { useState, type ReactNode } from 'react';
import { AdminFrame, AdminTable, OneTimeSecret, StepDialog, StepNotice, useAdminStep, type AdminPageProps, type AdminStepAnswer } from '../lib/admin-page';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText } from '../lib/server-time';
import { Badge } from './badge';
import { Button } from './button';
import type { DataColumn } from './data-table';
import { Checkbox, NativeSelect } from './field';
import { MoreMenu, type MenuItem } from './menu';
import { RadioGroup } from './radio-group';

/*
 * Baustein «Benutzer und Konten» (KONZEPT-BAUSTEINE 2.116, #495; KONZEPT-ADMINSEITEN A3, E2-1), zu `accounts` aus EduKSX-Core.
 * - Feste Feldliste: Name, E-Mail, Rollen, Zustand, zweiter Faktor. Nie letzte Anmeldung, Geräte, Rang oder Hinweise auf einen Schutz.
 * - Sperren nur mit festem Grund. Das eigene Konto hat keine Knöpfe. Verlangt der Server eine zweite Person, wartet der Antrag in
 *   «Warten auf eine zweite Person»; den eigenen bestätigt niemand selbst.
 * - Ein ausgestellter Code erscheint genau einmal. Suche und Filter laufen im Browser, nichts davon steht in der Adresse.
 */

export type ManagedAccountItem = {
    id: string;
    name: string;
    email: string | null;
    /** Bezeichnungen der Rollen */
    roles: string[];
    locked: boolean;
    /** Schlüssel aus `lock_reasons`; andere stehen nur als «gesperrt» da */
    lock_reason: string | null;
    second_factor: boolean;
    own: boolean;
};
export type AccountManagementData = {
    items: ManagedAccountItem[];
    pending_resets: { id: string; account_id: string; own_request: boolean; requested_at: string | null; expires_at: string }[];
    lock_reasons: Record<string, string>;
    /** Prüfweg der Identität → Text */
    request_checks: Record<string, string>;
    can: { lock: boolean; reset: boolean };
};
export type AccountManagementStep =
    | { step: 'lock'; id: string; reason: string }
    | { step: 'unlock'; id: string; check?: string }
    | { step: 'reset'; id: string; with_code: boolean; check?: string }
    | { step: 'confirm' | 'reject'; id: string };
/** Ergebnis von `reset` und `confirm` */
export type AccountResetResult = { reset: { status: 'pending' | 'issued'; code: string | null } };

/** Zusätzliche Zeile des Moduls, z. B. ein Zugang ohne Konto: nur ansehen, mit Link auf die Seite des Moduls */
export type ExtraAccountRow = { id: string; name: string; email?: string | null; /** Art, z. B. «Zugang ohne Konto» */ kind: string; href?: string };

export type AccountManagementProps = AdminPageProps<AccountManagementData> & {
    onStep: (step: AccountManagementStep) => Promise<AdminStepAnswer>;
    /** Weitere Spalten; ohne letzte Anmeldung, Geräte, Rang und Hinweise auf einen Schutz. `null` für Zeilen aus `extraRows`. */
    extraColumns?: { key: string; label: string; cell: (account: ManagedAccountItem) => ReactNode }[];
    extraRows?: ExtraAccountRow[];
    /** Weitere Einträge im Menü der Zeile, nie beim eigenen Konto, z. B. «Rollen bearbeiten» */
    rowItems?: (account: ManagedAccountItem) => MenuItem[];
};

type Zeile = { id: string; name: string; email: string; konto: ManagedAccountItem | null; extra: ExtraAccountRow | null };
type Offen = { step: 'lock' | 'unlock' | 'reset'; konto: ManagedAccountItem };

export function AccountManagement({ data, onStep, extraColumns, extraRows, rowItems, ...frame }: AccountManagementProps) {
    useUiLanguage();
    return (
        <AdminFrame data-edx="core-konten" slot="account-management" data={data} {...frame}>
            {() => <Inhalt data={data!} onStep={onStep} extraColumns={extraColumns} extraRows={extraRows} rowItems={rowItems} />}
        </AdminFrame>
    );
}

function Inhalt({ data, onStep, extraColumns = [], extraRows = [], rowItems }: { data: AccountManagementData } & Pick<AccountManagementProps, 'onStep' | 'extraColumns' | 'extraRows' | 'rowItems'>) {
    const [rolle, setRolle] = useState('');
    const [stand, setStand] = useState('');
    const [suche, setSuche] = useState('');
    const [offen, setOffen] = useState<Offen | null>(null);
    const [fall, setFall] = useState<{ step: 'confirm' | 'reject'; id: string; name: string } | null>(null);
    const [code, setCode] = useState<string | null>(null);
    const [meldung, setMeldung] = useState('');
    const schritt = useAdminStep(onStep);
    const rollen = [...new Set(data.items.flatMap((k) => k.roles))].sort((a, b) => a.localeCompare(b, 'de-CH'));
    const zeilen: Zeile[] = [
        ...data.items.filter((k) => (!rolle || k.roles.includes(rolle)) && (!stand || k.locked === (stand === 'locked'))).map((k) => ({ id: k.id, name: k.name, email: k.email ?? '–', konto: k, extra: null })),
        ...(rolle || stand ? [] : extraRows.map((x) => ({ id: `extra:${x.id}`, name: x.name, email: x.email ?? '–', konto: null, extra: x }))),
    ];
    const grund = (k: ManagedAccountItem) => (k.lock_reason && Object.hasOwn(data.lock_reasons, k.lock_reason) ? data.lock_reasons[k.lock_reason] : null);
    const ergebnis = (r: unknown) => {
        const reset = (r as AccountResetResult | null)?.reset;
        if (reset?.status === 'pending') return setMeldung(tr('Der Antrag wartet auf eine zweite Person. Er verfällt nach 7 Tagen.'));
        if (reset?.code) setCode(reset.code);
        setMeldung(tr('Der zweite Faktor ist zurückgesetzt. Die Person erhält eine Mail.'));
    };
    const entscheiden = async () => {
        if (!fall) return;
        const r = await schritt.run({ step: fall.step, id: fall.id });
        if (!r) return;
        setFall(null);
        if (fall.step === 'confirm') ergebnis(r);
        else setMeldung(tr('Der Antrag ist abgelehnt.'));
    };
    const spalten: DataColumn<Zeile>[] = [
        {
            key: 'name',
            label: tr('Name'),
            card: 'title',
            wrap: true,
            cell: (z) => (
                <>
                    {z.extra?.href ? (
                        <a href={z.extra.href} className="text-link underline-offset-4 hover:underline">
                            {z.name}
                        </a>
                    ) : (
                        z.name
                    )}
                    {z.konto?.own && <span className="text-muted-foreground"> ({tr('eigenes Konto')})</span>}
                </>
            ),
        },
        { key: 'email', label: tr('E-Mail'), wrap: true },
        { key: 'rollen', label: tr('Rollen'), wrap: true, sortValue: (z) => z.konto?.roles.join(', ') ?? '', cell: (z) => z.konto?.roles.join(', ') || '–' },
        {
            key: 'stand',
            label: tr('Zustand'),
            wrap: true,
            sortValue: (z) => (z.konto ? (z.konto.locked ? tr('gesperrt') : tr('aktiv')) : (z.extra?.kind ?? '')),
            cell: ({ konto: k, extra }) =>
                k ? (
                    <span className="grid justify-items-start gap-1">
                        <Badge variant={k.locked ? 'destructive' : 'success'}>{k.locked ? tr('gesperrt') : tr('aktiv')}</Badge>
                        {k.locked && grund(k) && <span className="text-muted-foreground">{grund(k)}</span>}
                    </span>
                ) : (
                    <Badge variant="outline">{extra?.kind}</Badge>
                ),
        },
        { key: 'faktor', label: tr('Zweiter Faktor'), sortValue: (z) => (z.konto ? String(z.konto.second_factor) : ''), cell: (z) => (z.konto ? (z.konto.second_factor ? tr('eingerichtet') : tr('fehlt')) : '–') },
        ...extraColumns.map((c): DataColumn<Zeile> => ({ key: `extra:${c.key}`, label: c.label, action: true, cell: (z) => (z.konto ? c.cell(z.konto) : '–') })),
        {
            key: 'aktionen',
            label: tr('Aktionen'),
            action: true,
            cell: ({ konto: k }) => {
                if (!k) return '–';
                const eintraege: MenuItem[] = [
                    ...(k.own ? [] : (rowItems?.(k) ?? [])),
                    ...(k.own
                        ? []
                        : [
                              ...(data.can.reset && k.second_factor ? [{ id: 'reset', label: tr('Zweiten Faktor zurücksetzen'), onSelect: () => setOffen({ step: 'reset', konto: k }) }] : []),
                              ...(data.can.lock ? [k.locked ? { id: 'unlock', label: tr('Entsperren'), onSelect: () => setOffen({ step: 'unlock', konto: k }) } : { id: 'lock', label: tr('Sperren'), destructive: true, onSelect: () => setOffen({ step: 'lock', konto: k }) }] : []),
                          ]),
                ];
                return eintraege.length ? <MoreMenu label={tr('Aktionen für {0}', k.name)} items={eintraege} /> : '–';
            },
        },
    ];
    const name = (id: string) => data.items.find((k) => k.id.toLowerCase() === id.toLowerCase());
    return (
        <>
            <StepNotice text={meldung} />
            {data.pending_resets.length > 0 && (
                <section className="grid gap-2">
                    <h3 className="text-base font-semibold">{tr('Warten auf eine zweite Person')}</h3>
                    <ul className="divide-y divide-border rounded-lg border border-border bg-card text-sm">
                        {data.pending_resets.map((p) => {
                            const k = name(p.account_id);
                            const wer = k?.name ?? tr('Konto ohne Namen');
                            return (
                                <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 p-3">
                                    <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
                                        <p className="font-medium break-words">{tr('Zweiten Faktor zurücksetzen: {0}', wer)}</p>
                                        <p className="text-muted-foreground">{tr('Beantragt am {0}, verfällt am {1}', serverTimeText(p.requested_at, undefined, true) ?? '–', serverTimeText(p.expires_at, undefined, true) ?? '–')}</p>
                                        {p.own_request && <p className="text-muted-foreground">{tr('Ihr Antrag: Eine andere Person bestätigt ihn.')}</p>}
                                    </div>
                                    {!k?.own && (
                                        <div className="flex flex-wrap gap-2">
                                            {!p.own_request && (
                                                <Button size="sm" aria-label={tr('Bestätigen: {0}', wer)} onClick={() => setFall({ step: 'confirm', id: p.id, name: wer })}>
                                                    {tr('Bestätigen')}
                                                </Button>
                                            )}
                                            <Button size="sm" variant="outline" aria-label={p.own_request ? tr('Zurückziehen: {0}', wer) : tr('Ablehnen: {0}', wer)} onClick={() => setFall({ step: 'reject', id: p.id, name: wer })}>
                                                {p.own_request ? tr('Zurückziehen') : tr('Ablehnen')}
                                            </Button>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
            <AdminTable
                caption={tr('Konten')}
                empty={tr('Keine Konten.')}
                rows={zeilen}
                columns={spalten}
                searchable
                search={suche}
                onSearchChange={setSuche}
                filtered={Boolean(rolle || stand)}
                onResetFilters={() => {
                    setRolle('');
                    setStand('');
                }}
                toolbarStart={
                    <>
                        <NativeSelect aria-label={tr('Nach Rolle filtern')} value={rolle} onChange={(e) => setRolle(e.target.value)} className="w-auto">
                            <option value="">{tr('Alle Rollen')}</option>
                            {rollen.map((r) => (
                                <option key={r}>{r}</option>
                            ))}
                        </NativeSelect>
                        <NativeSelect aria-label={tr('Nach Zustand filtern')} value={stand} onChange={(e) => setStand(e.target.value)} className="w-auto">
                            <option value="">{tr('Alle Zustände')}</option>
                            <option value="active">{tr('aktiv')}</option>
                            <option value="locked">{tr('gesperrt')}</option>
                        </NativeSelect>
                    </>
                }
            />
            {offen && (
                <KontoSchritt
                    key={`${offen.step}:${offen.konto.id}`}
                    offen={offen}
                    data={data}
                    onStep={onStep}
                    onClose={(r) => {
                        setOffen(null);
                        if (!r) return;
                        if (offen.step === 'reset') ergebnis(r);
                        else setMeldung(offen.step === 'lock' ? tr('{0} ist gesperrt.', offen.konto.name) : tr('{0} ist entsperrt.', offen.konto.name));
                    }}
                />
            )}
            <StepDialog
                open={fall !== null}
                onClose={() => setFall(null)}
                title={fall?.step === 'reject' ? tr('Antrag ablehnen?') : tr('Antrag bestätigen?')}
                description={fall?.step === 'reject' ? tr('Der zweite Faktor von {0} bleibt, wie er ist.', fall.name) : tr('Der zweite Faktor von {0} wird zurückgesetzt. Danach erscheint ein Code, den Sie persönlich übergeben.', fall?.name ?? '')}
                confirmLabel={fall?.step === 'reject' ? tr('Ablehnen') : tr('Bestätigen')}
                step={schritt}
                hold={fall?.step === 'confirm'}
                onSubmit={() => void entscheiden()}
                size="sm"
            />
            <OneTimeSecret
                secret={code}
                onClose={() => setCode(null)}
                title={tr('Code für die Person')}
                description={tr('Persönlich oder über einen schon bekannten Weg übergeben, nie per Mail. Er gilt einmal und ersetzt beim Einrichten das Passwort.')}
                label={tr('Code')}
            />
        </>
    );
}

function KontoSchritt({ offen: { step: art, konto }, data, onStep, onClose }: { offen: Offen; data: AccountManagementData; onStep: AccountManagementProps['onStep']; onClose: (ergebnis: unknown) => void }) {
    const step = useAdminStep(onStep);
    const [grund, setGrund] = useState('');
    const [weg, setWeg] = useState('');
    const [mitCode, setMitCode] = useState(false);
    const [fehlt, setFehlt] = useState(false);
    const senden = async () => {
        if (art === 'lock' && !grund) return setFehlt(true);
        const check = weg ? { check: weg } : {};
        const r = await step.run(art === 'lock' ? { step: 'lock', id: konto.id, reason: grund } : art === 'unlock' ? { step: 'unlock', id: konto.id, ...check } : { step: 'reset', id: konto.id, with_code: mitCode, ...check });
        if (r) onClose(r);
    };
    const wahl = (werte: Record<string, string>) => Object.entries(werte).map(([value, label]) => ({ value, label }));
    return (
        <StepDialog
            open
            onClose={() => onClose(null)}
            title={art === 'lock' ? tr('{0} sperren', konto.name) : art === 'unlock' ? tr('{0} entsperren', konto.name) : tr('Zweiten Faktor von {0} zurücksetzen', konto.name)}
            description={
                art === 'lock'
                    ? tr('Die Person ist danach abgemeldet und kann sich nicht mehr anmelden.')
                    : art === 'unlock'
                      ? tr('Die Person kann sich danach wieder anmelden.')
                      : tr('Die Person erhält eine Mail und richtet damit einen neuen zweiten Faktor ein.')
            }
            confirmLabel={art === 'lock' ? tr('Sperren') : art === 'unlock' ? tr('Entsperren') : tr('Zurücksetzen')}
            tone={art === 'lock' ? 'destructive' : 'default'}
            hold={art === 'reset'}
            step={step}
            onSubmit={() => void senden()}
        >
            {art === 'lock' ? (
                <RadioGroup legend={tr('Grund')} required options={wahl(data.lock_reasons)} value={grund} onChange={setGrund} error={fehlt && !grund ? tr('Bitte einen Grund wählen.') : undefined} />
            ) : (
                <RadioGroup legend={tr('Wie haben Sie geprüft, dass die Anfrage von der Person kommt?')} hint={tr('Anruf, Sprachnachricht oder Video allein genügen nicht.')} options={wahl(data.request_checks)} value={weg} onChange={setWeg} />
            )}
            {art === 'reset' && <Checkbox label={tr('Code statt Passwort ausstellen')} hint={tr('Wenn die Person auch ihr Passwort nicht mehr kennt. Der Code erscheint einmal.')} checked={mitCode} onChange={(e) => setMitCode(e.target.checked)} />}
        </StepDialog>
    );
}
