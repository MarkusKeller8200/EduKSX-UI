import { useState } from 'react';
import { AccountSearch, AdminFrame, OneTimeSecret, personText, StepDialog, StepNotice, useAdminStep, type AdminAccountHit, type AdminPageProps, type AdminPerson, type AdminStepAnswer } from '../lib/admin-page';
import { Facts } from '../lib/portal';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText } from '../lib/server-time';
import { Badge, type BadgeVariant } from './badge';
import { Button } from './button';
import { Checkbox, Field, Input, Textarea } from './field';
import { MoreMenu } from './menu';
import { PlusSymbol } from './symbols';

/*
 * Baustein «Servicekonten» (KONZEPT-BAUSTEINE 2.117, #507; KONZEPT-ADMINSEITEN A5, E2-5), zu `service_accounts` aus EduKSX-Core: Zugänge
 * für Programme anlegen, Rechte ändern, Token ausstellen, erneuern und widerrufen, Verantwortung übergeben.
 * - Der Klartext eines Tokens erscheint genau einmal. Danach steht nur sein Anfang da.
 * - Name und Zweck ohne Personennamen; wer verantwortlich ist, steht im eigenen Feld.
 * - Eine neue verantwortliche Person oder Stellvertretung nimmt selbst an, in ihrer eigenen Sitzung.
 */

export type ServiceTokenItem = { id: string; name: string; prefix: string; expires_at: string; last_used_at: string | null; revoked_at: string | null; usable: boolean };
export type ServiceAccountItem = {
    id: string;
    name: string;
    purpose: string;
    active: boolean;
    /** Ruht, weil niemand Verantwortung trägt oder die verantwortliche Person gesperrt ist */
    resting: boolean;
    scopes: string[];
    responsible: (AdminPerson & { own: boolean }) | null;
    deputy: (AdminPerson & { own: boolean }) | null;
    proposed: (AdminPerson & { own: boolean }) | null;
    tokens: ServiceTokenItem[];
};
export type ServiceAccountsData = {
    items: ServiceAccountItem[];
    /** Vorschläge an die angemeldete Person */
    proposals: { id: string; name: string; purpose: string; scopes: string[] }[];
    /** Recht → verständliche Bezeichnung */
    scopes: Record<string, string>;
    max_days: number;
};
export type ServiceAccountsStep =
    | { step: 'create'; name: string; purpose: string; scopes: string[] }
    | { step: 'token'; id: string; name: string; days: number }
    | { step: 'rotate'; id: string; days: number }
    | { step: 'scopes'; id: string; scopes: string[] }
    | { step: 'responsible' | 'deputy'; id: string; account: string }
    | { step: 'revoke' | 'enable' | 'disable' | 'deputy-remove' | 'accept'; id: string };
/** Ergebnis von `token` und `rotate` */
export type ServiceTokenResult = { token: { id: string; plain: string; expires_at: string } };

export type ServiceAccountsProps = AdminPageProps<ServiceAccountsData> & {
    onStep: (step: ServiceAccountsStep) => Promise<AdminStepAnswer>;
    /** Personen der eigenen Organisation suchen; ohne Angabe lässt sich die Verantwortung nicht übergeben */
    onFindAccount?: (query: string) => Promise<AdminAccountHit[]>;
    /** So viele Tage vor dem Ablauf steht ein Hinweis am Token; Vorgabe 30 */
    warnDays?: number;
};

type Fenster =
    | { art: 'create' }
    | { art: 'scopes' | 'token' | 'responsible' | 'deputy'; konto: ServiceAccountItem }
    | { art: 'rotate'; konto: ServiceAccountItem; token: ServiceTokenItem }
    | { art: 'frage'; step: ServiceAccountsStep; titel: string; text: string; knopf: string; gefahr?: boolean; fertig: string };

const TAG = 86_400_000;

export function ServiceAccounts({ data, onStep, onFindAccount, warnDays = 30, ...frame }: ServiceAccountsProps) {
    useUiLanguage();
    return (
        <AdminFrame data-edx="core-servicekonten" slot="service-accounts" data={data} {...frame}>
            {() => <Inhalt data={data!} onStep={onStep} onFindAccount={onFindAccount} warnDays={warnDays} />}
        </AdminFrame>
    );
}

function tokenStand(t: ServiceTokenItem, warnDays: number): { variant: BadgeVariant; text: string } {
    if (t.revoked_at) return { variant: 'outline', text: tr('widerrufen') };
    const tage = Math.ceil((Date.parse(t.expires_at) - Date.now()) / TAG);
    if (tage <= 0) return { variant: 'destructive', text: tr('abgelaufen') };
    if (!t.usable) return { variant: 'outline', text: tr('zurzeit nicht nutzbar') };
    if (tage <= warnDays) return { variant: 'warning', text: tage === 1 ? tr('läuft in 1 Tag ab') : tr('läuft in {0} Tagen ab', tage) };
    return { variant: 'success', text: tr('gültig') };
}

function Inhalt({ data, onStep, onFindAccount, warnDays }: { data: ServiceAccountsData; warnDays: number } & Pick<ServiceAccountsProps, 'onStep' | 'onFindAccount'>) {
    const [fenster, setFenster] = useState<Fenster | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [meldung, setMeldung] = useState('');
    const recht = (s: string) => (Object.hasOwn(data.scopes, s) ? data.scopes[s] : s);
    const fertig = (text: string, ergebnis?: unknown) => {
        setFenster(null);
        setMeldung(text);
        const klar = (ergebnis as ServiceTokenResult | undefined)?.token?.plain;
        if (klar) setToken(klar);
    };
    return (
        <>
            <StepNotice text={meldung} />
            {data.proposals.length > 0 && (
                <section className="grid gap-2">
                    <h3 className="text-base font-semibold">{tr('Ihnen vorgeschlagen')}</h3>
                    <ul className="divide-y divide-border rounded-lg border border-border bg-card text-sm">
                        {data.proposals.map((p) => (
                            <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 p-3">
                                <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
                                    <p className="font-medium break-words">{p.name}</p>
                                    <p className="break-words text-muted-foreground">{p.purpose}</p>
                                    <p className="break-words text-muted-foreground">{p.scopes.map(recht).join(', ') || tr('keine Rechte')}</p>
                                </div>
                                <Button
                                    size="sm"
                                    aria-label={tr('Verantwortung annehmen: {0}', p.name)}
                                    onClick={() =>
                                        setFenster({
                                            art: 'frage',
                                            step: { step: 'accept', id: p.id },
                                            titel: tr('Verantwortung für «{0}» annehmen?', p.name),
                                            text: tr('Übernehmen Sie die ganze Verantwortung, sind alle bisherigen Token danach widerrufen und müssen neu ausgestellt werden. Als Stellvertretung bleiben sie gültig.'),
                                            knopf: tr('Annehmen'),
                                            fertig: tr('Sie haben die Verantwortung für «{0}» angenommen.', p.name),
                                        })
                                    }
                                >
                                    {tr('Annehmen')}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="max-w-prose text-sm text-muted-foreground">{tr('Ein Servicekonto ist ein Zugang für ein Programm, nicht für eine Person. Jedes hat eine verantwortliche Person.')}</p>
                <Button icon={<PlusSymbol />} onClick={() => setFenster({ art: 'create' })}>
                    {tr('Servicekonto anlegen')}
                </Button>
            </div>
            {data.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr('Keine Servicekonten.')}</p>
            ) : (
                <ul className="grid grid-cols-1 gap-4">
                    {data.items.map((k) => (
                        <li key={k.id} className="grid min-w-0 grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                            <div className="flex items-start justify-between gap-2">
                                <div className="grid min-w-0 gap-1">
                                    <h3 className="text-base font-semibold break-words">{k.name}</h3>
                                    <p className="break-words text-muted-foreground">{k.purpose}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    <Badge variant={!k.active ? 'destructive' : k.resting ? 'warning' : 'success'}>{!k.active ? tr('gesperrt') : k.resting ? tr('ruht') : tr('aktiv')}</Badge>
                                    <MoreMenu
                                        label={tr('Aktionen für {0}', k.name)}
                                        items={[
                                            { id: 'scopes', label: tr('Rechte ändern'), onSelect: () => setFenster({ art: 'scopes', konto: k }) },
                                            ...(onFindAccount
                                                ? [
                                                      { id: 'responsible', label: tr('Verantwortung übergeben'), onSelect: () => setFenster({ art: 'responsible', konto: k }) },
                                                      { id: 'deputy', label: tr('Stellvertretung vorschlagen'), onSelect: () => setFenster({ art: 'deputy', konto: k }) },
                                                  ]
                                                : []),
                                            ...(k.deputy
                                                ? [
                                                      {
                                                          id: 'deputy-remove',
                                                          label: tr('Stellvertretung entfernen'),
                                                          onSelect: () =>
                                                              setFenster({
                                                                  art: 'frage',
                                                                  step: { step: 'deputy-remove', id: k.id },
                                                                  titel: tr('Stellvertretung entfernen?'),
                                                                  text: tr('Ist die verantwortliche Person gesperrt, ruht das Servicekonto danach.'),
                                                                  knopf: tr('Entfernen'),
                                                                  fertig: tr('Die Stellvertretung ist entfernt.'),
                                                              }),
                                                      },
                                                  ]
                                                : []),
                                            k.active
                                                ? {
                                                      id: 'disable',
                                                      label: tr('Sperren'),
                                                      destructive: true,
                                                      onSelect: () =>
                                                          setFenster({
                                                              art: 'frage',
                                                              step: { step: 'disable', id: k.id },
                                                              titel: tr('«{0}» sperren?', k.name),
                                                              text: tr('Programme mit einem Token dieses Servicekontos haben danach keinen Zugang mehr.'),
                                                              knopf: tr('Sperren'),
                                                              gefahr: true,
                                                              fertig: tr('«{0}» ist gesperrt.', k.name),
                                                          }),
                                                  }
                                                : {
                                                      id: 'enable',
                                                      label: tr('Entsperren'),
                                                      onSelect: () =>
                                                          setFenster({
                                                              art: 'frage',
                                                              step: { step: 'enable', id: k.id },
                                                              titel: tr('«{0}» entsperren?', k.name),
                                                              text: tr('Gültige Token dieses Servicekontos haben danach wieder Zugang.'),
                                                              knopf: tr('Entsperren'),
                                                              fertig: tr('«{0}» ist entsperrt.', k.name),
                                                          }),
                                                  },
                                        ]}
                                    />
                                </div>
                            </div>
                            {k.active && k.resting && <p className="text-muted-foreground">{tr('Ruht, weil zurzeit niemand die Verantwortung wahrnehmen kann. Programme haben solange keinen Zugang.')}</p>}
                            <Facts
                                items={[
                                    [tr('Verantwortlich'), personText(k.responsible)],
                                    [tr('Stellvertretung'), personText(k.deputy)],
                                    ...(k.proposed ? ([[tr('Vorgeschlagen, noch nicht angenommen'), personText(k.proposed)]] as [string, string][]) : []),
                                    [tr('Rechte'), k.scopes.map(recht).join(', ') || tr('keine')],
                                ]}
                            />
                            <div className="grid gap-2 border-t border-border pt-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h4 className="font-semibold">{tr('Token')}</h4>
                                    {k.active && (
                                        <Button variant="outline" size="sm" icon={<PlusSymbol />} aria-label={tr('Token ausstellen für {0}', k.name)} onClick={() => setFenster({ art: 'token', konto: k })}>
                                            {tr('Token ausstellen')}
                                        </Button>
                                    )}
                                </div>
                                {k.tokens.length === 0 && <p className="text-muted-foreground">{tr('Noch keine Token.')}</p>}
                                <ul className="grid">
                                    {k.tokens.map((t) => {
                                        const s = tokenStand(t, warnDays);
                                        return (
                                            <li key={t.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-t border-border py-2 first:border-t-0">
                                                <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
                                                    <p className="flex flex-wrap items-center gap-2">
                                                        <span className="font-medium break-words">{t.name}</span>
                                                        <code className="font-mono text-xs text-muted-foreground">{t.prefix}…</code>
                                                        <Badge variant={s.variant}>{s.text}</Badge>
                                                    </p>
                                                    <p className="text-muted-foreground">{tr('Gültig bis {0}, zuletzt genutzt: {1}', serverTimeText(t.expires_at, undefined, true) ?? '–', serverTimeText(t.last_used_at, undefined, true) ?? tr('noch nie'))}</p>
                                                </div>
                                                {!t.revoked_at && Date.parse(t.expires_at) > Date.now() && (
                                                    <div className="flex flex-wrap gap-2">
                                                        {t.usable && (
                                                            <Button variant="outline" size="sm" aria-label={tr('Erneuern: {0}', t.name)} onClick={() => setFenster({ art: 'rotate', konto: k, token: t })}>
                                                                {tr('Erneuern')}
                                                            </Button>
                                                        )}
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            aria-label={tr('Widerrufen: {0}', t.name)}
                                                            onClick={() =>
                                                                setFenster({
                                                                    art: 'frage',
                                                                    step: { step: 'revoke', id: t.id },
                                                                    titel: tr('Token «{0}» widerrufen?', t.name),
                                                                    text: tr('Das Programm mit diesem Token hat sofort keinen Zugang mehr. Das lässt sich nicht rückgängig machen.'),
                                                                    knopf: tr('Widerrufen'),
                                                                    gefahr: true,
                                                                    fertig: tr('Das Token «{0}» ist widerrufen.', t.name),
                                                                })
                                                            }
                                                        >
                                                            {tr('Widerrufen')}
                                                        </Button>
                                                    </div>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {fenster?.art === 'frage' && <Frage fenster={fenster} onStep={onStep} onClose={(ok) => (ok ? fertig(fenster.fertig) : setFenster(null))} />}
            {(fenster?.art === 'create' || fenster?.art === 'scopes') && <Rechte konto={fenster.art === 'scopes' ? fenster.konto : null} scopes={data.scopes} onStep={onStep} onClose={(text) => (text ? fertig(text) : setFenster(null))} />}
            {(fenster?.art === 'token' || fenster?.art === 'rotate') && (
                <NeuesToken konto={fenster.konto} alt={fenster.art === 'rotate' ? fenster.token : null} maxDays={data.max_days} onStep={onStep} onClose={(r) => (r ? fertig(tr('Das Token ist ausgestellt.'), r) : setFenster(null))} />
            )}
            {onFindAccount && (fenster?.art === 'responsible' || fenster?.art === 'deputy') && (
                <Uebergabe art={fenster.art} konto={fenster.konto} onFindAccount={onFindAccount} onStep={onStep} onClose={(ok) => (ok ? fertig(tr('Der Vorschlag ist gemacht. Er gilt, sobald die Person ihn annimmt.')) : setFenster(null))} />
            )}
            <OneTimeSecret secret={token} onClose={() => setToken(null)} title={tr('Neues Token')} description={tr('Jetzt im Programm oder im Passwort-Tresor ablegen, nie per Mail oder Chat weitergeben.')} label={tr('Token')} />
        </>
    );
}

type Senden = Pick<ServiceAccountsProps, 'onStep'>;

function Frage({ fenster: f, onStep, onClose }: { fenster: Extract<Fenster, { art: 'frage' }>; onClose: (ok: boolean) => void } & Senden) {
    const step = useAdminStep(onStep);
    return <StepDialog open onClose={() => onClose(false)} title={f.titel} description={f.text} confirmLabel={f.knopf} tone={f.gefahr ? 'destructive' : 'default'} step={step} onSubmit={() => void step.run(f.step).then((r) => r && onClose(true))} size="sm" />;
}

function Rechte({ konto, scopes, onStep, onClose }: { konto: ServiceAccountItem | null; scopes: Record<string, string>; onClose: (text: string | null) => void } & Senden) {
    const step = useAdminStep(onStep);
    const [name, setName] = useState('');
    const [zweck, setZweck] = useState('');
    const [wahl, setWahl] = useState<string[]>(konto?.scopes ?? []);
    const [geprueft, setGeprueft] = useState(false);
    const senden = async () => {
        setGeprueft(true);
        if (!konto && (!name.trim() || !zweck.trim())) return;
        const r = await step.run(konto ? { step: 'scopes', id: konto.id, scopes: wahl } : { step: 'create', name: name.trim(), purpose: zweck.trim(), scopes: wahl });
        if (r) onClose(konto ? tr('Die Rechte von «{0}» sind geändert.', konto.name) : tr('«{0}» ist angelegt. Jetzt lässt sich ein Token ausstellen.', name.trim()));
    };
    return (
        <StepDialog open onClose={() => onClose(null)} title={konto ? tr('Rechte von «{0}» ändern', konto.name) : tr('Servicekonto anlegen')} confirmLabel={konto ? tr('Speichern') : tr('Anlegen')} step={step} onSubmit={() => void senden()}>
            {!konto && (
                <>
                    <Field label={tr('Name')} hint={tr('Name des Programms, kein Personenname')} required error={geprueft && !name.trim() ? tr('Bitte einen Namen eingeben.') : undefined}>
                        <Input value={name} maxLength={120} autoComplete="off" onChange={(e) => setName(e.target.value)} />
                    </Field>
                    <Field label={tr('Zweck')} hint={tr('Wozu der Zugang dient, ohne Personennamen')} required error={geprueft && !zweck.trim() ? tr('Bitte den Zweck eingeben.') : undefined}>
                        <Textarea value={zweck} maxLength={500} onChange={(e) => setZweck(e.target.value)} />
                    </Field>
                </>
            )}
            <fieldset className="grid gap-2">
                <legend className="mb-1 text-sm font-medium">{tr('Rechte')}</legend>
                <p className="text-sm text-muted-foreground">{tr('Nur was das Programm wirklich braucht.')}</p>
                {Object.entries(scopes).map(([key, text]) => (
                    <Checkbox key={key} label={text} checked={wahl.includes(key)} onChange={(e) => setWahl((w) => (e.target.checked ? [...w, key] : w.filter((s) => s !== key)))} />
                ))}
            </fieldset>
        </StepDialog>
    );
}

function NeuesToken({ konto, alt, maxDays, onStep, onClose }: { konto: ServiceAccountItem; alt: ServiceTokenItem | null; maxDays: number; onClose: (ergebnis: unknown) => void } & Senden) {
    const step = useAdminStep(onStep);
    const [name, setName] = useState('');
    const [tage, setTage] = useState(String(Math.min(180, maxDays)));
    const [geprueft, setGeprueft] = useState(false);
    const zahl = Number(tage);
    const gueltig = Number.isInteger(zahl) && zahl >= 1 && zahl <= maxDays;
    const senden = async () => {
        setGeprueft(true);
        if (!gueltig || (!alt && !name.trim())) return;
        const r = await step.run(alt ? { step: 'rotate', id: alt.id, days: zahl } : { step: 'token', id: konto.id, name: name.trim(), days: zahl });
        if (r) onClose(r);
    };
    return (
        <StepDialog
            open
            onClose={() => onClose(null)}
            title={alt ? tr('Token «{0}» erneuern', alt.name) : tr('Token für «{0}» ausstellen', konto.name)}
            description={alt ? tr('Das bisherige Token gilt noch kurze Zeit weiter, damit Sie das Programm umstellen können. Bei Verdacht auf Missbrauch widerrufen statt erneuern.') : tr('Das Token erscheint danach genau einmal.')}
            confirmLabel={alt ? tr('Erneuern') : tr('Ausstellen')}
            hold
            step={step}
            onSubmit={() => void senden()}
        >
            {!alt && (
                <Field label={tr('Name des Tokens')} hint={tr('Wo es eingesetzt wird, ohne Personennamen')} required error={geprueft && !name.trim() ? tr('Bitte einen Namen eingeben.') : undefined}>
                    <Input value={name} maxLength={120} autoComplete="off" onChange={(e) => setName(e.target.value)} />
                </Field>
            )}
            <Field label={tr('Gültig für Tage')} hint={tr('Höchstens {0}', maxDays)} required error={geprueft && !gueltig ? tr('Bitte eine ganze Zahl von 1 bis {0} eingeben.', maxDays) : undefined}>
                <Input type="number" inputMode="numeric" min={1} max={maxDays} value={tage} onChange={(e) => setTage(e.target.value)} />
            </Field>
        </StepDialog>
    );
}

function Uebergabe({ art, konto, onFindAccount, onStep, onClose }: { art: 'responsible' | 'deputy'; konto: ServiceAccountItem; onFindAccount: NonNullable<ServiceAccountsProps['onFindAccount']>; onClose: (ok: boolean) => void } & Senden) {
    const step = useAdminStep(onStep);
    const [person, setPerson] = useState<string | null>(null);
    const [fehlt, setFehlt] = useState(false);
    const senden = async () => {
        if (!person) return setFehlt(true);
        if (await step.run({ step: art, id: konto.id, account: person })) onClose(true);
    };
    return (
        <StepDialog
            open
            onClose={() => onClose(false)}
            title={art === 'deputy' ? tr('Stellvertretung für «{0}» vorschlagen', konto.name) : tr('Verantwortung für «{0}» übergeben', konto.name)}
            description={art === 'deputy' ? tr('Die Person nimmt den Vorschlag selbst an. Die Token bleiben gültig.') : tr('Die Person nimmt den Vorschlag selbst an. Danach sind alle bisherigen Token widerrufen.')}
            confirmLabel={tr('Vorschlagen')}
            step={step}
            onSubmit={() => void senden()}
        >
            <AccountSearch onFind={onFindAccount} value={person} onChange={setPerson} />
            {fehlt && !person && (
                <p role="alert" className="text-sm text-destructive-foreground">
                    {tr('Bitte eine Person suchen und wählen.')}
                </p>
            )}
        </StepDialog>
    );
}
