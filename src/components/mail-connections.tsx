import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
    MAIL_ENCRYPTION_LABELS,
    MAIL_PROVIDER_LABELS,
    MAIL_SECRET_LABELS,
    MICROSOFT_SIGN_IN_LABELS,
    MailProblem,
    clearMicrosoftSignIn,
    isSignInUrl,
    readMicrosoftSignIn,
    type MailAuthMethod,
    type MailClient,
    type MailConnection,
    type MailConnectionInput,
    type MailEncryption,
    type MailOverview,
    type MailProvider,
    type MailSecret,
} from '../lib/core-mail';
import { formatDateTime } from '../lib/format';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { AlertDialog, Dialog } from './dialog';
import { Checkbox, Field, Input, NativeSelect, Textarea } from './field';
import { CopyField } from './input-group';
import { MailGuide, mailGuideFor } from './mail-guides';
import { RadioGroup } from './radio-group';
import { Table, TableBody, TableCaption, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from './table';
import { texts, tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Gemeinsames Formular «E-Mail-Versand» (#129, Core #85 Punkt 3): Verbindungen mit Standard und aktiv/inaktiv,
 * SMTP, Microsoft 365 (Graph) und Google Workspace (Gmail-API), Signatur, Antwortadresse und Testmail. Daten über
 * einen `MailClient` (z. B. `createCoreMailClient`); Recht und Seite legt das Modul fest. Zugangsdaten werden nie
 * angezeigt: nur «gesetzt», leer lassen = behalten. Die Anleitungen für Microsoft 365 und
 * Infomaniak (`MailGuide`, #518) stehen unter der Tabelle und im Formular.
 *
 * «Mit Microsoft anmelden» (#522, Core #695): Mit `auth_method` = `account` meldet sich das Versandkonto bei Microsoft
 * an. Die Seite wechselt zu Microsoft, Core leitet mit `?mail_sign_in=<Ergebnis>&connection=<ID>` zurück; der Baustein
 * liest das Ergebnis beim Öffnen und nimmt es aus der Adresse. Das Token bleibt im Core.
 */

export type MailConnectionsProps = {
    client: MailClient;
    /** Überschrift der Tabelle */
    title?: string;
    /** Vorschlag für den Empfänger der Testmail, z. B. Adresse der angemeldeten Person */
    testRecipient?: string;
    /**
     * Was gilt ohne geprüfte Standard-Verbindung (#189): `none` (Vorgabe) = es werden keine E-Mails verschickt;
     * `server` = das Modul versendet dann über die Einstellung des Servers (MAIL_*).
     */
    fallback?: 'none' | 'server';
    /** Eigener Text der Meldung «Versand noch nicht eingerichtet»; ersetzt den Text aus `fallback` */
    notConfiguredText?: ReactNode;
    /** Nach jeder erfolgreichen Änderung (Anlegen, Ändern, Löschen, Standard, aktiv/inaktiv, Testmail), mit der neuen Übersicht */
    onChange?: (overview: MailOverview) => void;
    /** Seite zu Microsoft wechseln (#522); Vorgabe `window.location.assign` */
    navigate?: (url: string) => void;
    className?: string;
};

type Draft = {
    name: string;
    provider: MailProvider;
    from_address: string;
    from_name: string;
    reply_to: string;
    signature: string;
    signature_format: 'text' | 'html';
    host: string;
    port: string;
    encryption: MailEncryption;
    username: string;
    password: string;
    tenant_id: string;
    client_id: string;
    client_secret: string;
    service_account: string;
    /** Nur Microsoft 365; fehlt bei einem Core ohne «Mit Microsoft anmelden» */
    auth_method?: MailAuthMethod;
    remove_secrets: MailSecret[];
};

const EMPTY: Draft = {
    name: '',
    provider: 'smtp',
    from_address: '',
    from_name: '',
    reply_to: '',
    signature: '',
    signature_format: 'text',
    host: '',
    port: '587',
    encryption: 'starttls',
    username: '',
    password: '',
    tenant_id: '',
    client_id: '',
    client_secret: '',
    service_account: '',
    remove_secrets: [],
};

function draftOf(c: MailConnection): Draft {
    return {
        ...EMPTY,
        name: c.name,
        provider: c.provider,
        from_address: c.from_address,
        from_name: c.from_name ?? '',
        reply_to: c.reply_to ?? '',
        signature: c.signature ?? '',
        signature_format: c.signature_format,
        host: c.host ?? '',
        port: c.port ? String(c.port) : EMPTY.port,
        encryption: c.encryption ?? EMPTY.encryption,
        username: c.username ?? '',
        tenant_id: c.tenant_id ?? '',
        client_id: c.provider === 'microsoft' ? (c.client_id ?? '') : '',
        auth_method: c.auth_method ?? undefined,
    };
}

/** Nur die Felder des Anbieters; leere Zugangsdaten werden weggelassen (= behalten). */
export function mailInputOf(d: Draft, lockVersion?: number): MailConnectionInput {
    const input: MailConnectionInput = {
        name: d.name.trim(),
        provider: d.provider,
        from_address: d.from_address.trim(),
        from_name: d.from_name.trim(),
        reply_to: d.reply_to.trim(),
        signature: d.signature,
        signature_format: d.signature_format,
    };
    if (d.provider === 'smtp') {
        Object.assign(input, { host: d.host.trim(), port: Number(d.port), encryption: d.encryption, username: d.username.trim() });
        if (d.password !== '') input.password = d.password;
    } else if (d.provider === 'microsoft') {
        Object.assign(input, { tenant_id: d.tenant_id.trim(), client_id: d.client_id.trim() });
        if (d.client_secret !== '') input.client_secret = d.client_secret;
        if (d.auth_method) input.auth_method = d.auth_method;
    } else if (d.provider === 'google' && d.service_account.trim() !== '') {
        input.service_account = d.service_account;
    }
    if (d.remove_secrets.length > 0) input.remove_secrets = d.remove_secrets;
    if (lockVersion !== undefined) input.lock_version = lockVersion;
    return input;
}

function message(e: unknown): string {
    return e instanceof Error ? e.message : tr('Unbekannter Fehler.');
}

const usesAccount = (c: MailConnection) => c.provider === 'microsoft' && c.auth_method === 'account';
/** Anmeldung nötig, bevor über diese Verbindung etwas hinausgeht */
const needsSignIn = (c: MailConnection) => usesAccount(c) && c.sign_in_required === true;

const openPage = (url: string) => window.location.assign(url);

type Notice = { variant: 'success' | 'warning' | 'destructive'; text: string; /** Verbindung, für die ein Admin zustimmen muss */ consentFor?: string };

/** Status einer Verbindung als Text (nie nur Farbe). */
function StatusText({ c }: { c: MailConnection }) {
    useUiLanguage();
    const parts = [c.is_default ? tr('Standard') : c.is_active ? tr('aktiv') : tr('inaktiv'), c.verified_at ? tr('geprüft {0}', formatDateTime(c.verified_at)) : tr('nicht geprüft')];
    if (usesAccount(c) && !needsSignIn(c)) parts.push(tr('Konto angemeldet'));
    return (
        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{parts.join(', ')}</span>
            {needsSignIn(c) && <Badge variant="warning">{c.secrets_set.includes('refresh_token') ? tr('Anmeldung abgelaufen') : tr('Konto nicht angemeldet')}</Badge>}
        </span>
    );
}

/** Verwaltung der Verbindungen für den E-Mail-Versand (MailConnections). */
const NOT_CONFIGURED: Record<'none' | 'server', string> = texts({
    none: 'Eine Standard-Verbindung anlegen und mit einer Testmail prüfen. Bis dahin werden keine E-Mails verschickt.',
    server: 'Eine Standard-Verbindung anlegen und mit einer Testmail prüfen. Bis dahin wird über die Einstellung des Servers (MAIL_*) versendet.',
});

export function MailConnections({ client, title = tr('Verbindungen für den E-Mail-Versand'), testRecipient = '', fallback = 'none', notConfiguredText, onChange, navigate = openPage, className }: MailConnectionsProps) {
    useUiLanguage();
    const [data, setData] = useState<MailOverview | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [notice, setNotice] = useState<Notice | null>(null);
    const [editing, setEditing] = useState<MailConnection | 'neu' | null>(null);
    const [testing, setTesting] = useState<MailConnection | null>(null);
    const [deleting, setDeleting] = useState<MailConnection | null>(null);
    const [signingIn, setSigningIn] = useState<{ connection: MailConnection; adminConsent: boolean } | null>(null);
    const [signingOut, setSigningOut] = useState<MailConnection | null>(null);
    const [returned, setReturned] = useState(() => (typeof window === 'undefined' ? null : readMicrosoftSignIn(window.location.search)));
    const [busy, setBusy] = useState<string | null>(null);

    const load = useCallback(async (): Promise<MailOverview | null> => {
        try {
            const o = await client.overview();
            setData(o);
            setLoadError(null);
            return o;
        } catch (e) {
            setLoadError(message(e));
            return null;
        }
    }, [client]);

    /** Nach einer erfolgreichen Änderung neu laden und das Modul benachrichtigen (#189) */
    const changed = useCallback(async () => {
        const o = await load();
        if (o) onChange?.(o);
    }, [load, onChange]);

    useEffect(() => {
        void load();
    }, [load]);

    useEffect(() => {
        if (returned) clearMicrosoftSignIn();
    }, [returned]);

    // Rückkehr von Microsoft: das Ergebnis melden, sobald die Verbindungen da sind
    useEffect(() => {
        if (!data || !returned) return;
        setReturned(null);
        const c = data.connections.find((x) => x.id === returned.connection);
        const { result } = returned;
        // Die Adresse lässt sich von Hand schreiben: Erfolg nur melden, wenn Core ihn bestätigt
        if (result === 'connected' && (!c || !usesAccount(c) || needsSignIn(c))) return;
        setNotice({
            variant: result === 'connected' ? 'success' : result === 'failed' || result === 'wrong_account' ? 'destructive' : 'warning',
            text: c ? `«${c.name}»: ${MICROSOFT_SIGN_IN_LABELS[result]}` : MICROSOFT_SIGN_IN_LABELS[result],
            consentFor: result === 'admin_consent_required' && c ? c.id : undefined,
        });
    }, [data, returned]);

    async function act(key: string, run: () => Promise<unknown>, success: string) {
        setBusy(key);
        try {
            await run();
            setNotice({ variant: 'success', text: success });
            await changed();
        } catch (e) {
            setNotice({ variant: 'destructive', text: message(e) });
        } finally {
            setBusy(null);
        }
    }

    if (loadError && !data) {
        return (
            <Alert data-edx="core-mail" variant="destructive" title={tr('Verbindungen nicht geladen')} action={<Button variant="outline" size="sm" onClick={() => void load()}>{tr('Erneut versuchen')}</Button>} className={className}>
                {loadError}
            </Alert>
        );
    }
    if (!data) return <p data-edx="core-mail" className={className} role="status" aria-live="polite" aria-busy="true">{tr('Verbindungen werden geladen …')}</p>;

    const canSignIn = Boolean(client.microsoftSignIn) && Boolean(data.microsoft?.redirect_uri);
    const startSignIn = (connection: MailConnection, adminConsent = false) => setSigningIn({ connection, adminConsent });
    const expiredDefault = data.connections.find((c) => c.is_default && needsSignIn(c));
    const consentFor = canSignIn ? data.connections.find((c) => c.id === notice?.consentFor && usesAccount(c)) : undefined;

    return (
        <div data-edx="core-mail" data-slot="mail-connections" className={['grid gap-4', className].filter(Boolean).join(' ')}>
            {data.locked ? (
                <Alert variant="info" title={tr('Über die Umgebung eingestellt')}>
                    {tr('Der Versand ist auf dem Server über die Umgebung eingestellt (MAIL_*). Verbindungen lassen sich hier nicht ändern.')}
                </Alert>
            ) : data.configured ? (
                <Alert variant="success" title={tr('Versand eingerichtet')}>{tr('Die Standard-Verbindung ist aktiv und geprüft.')}</Alert>
            ) : expiredDefault ? (
                <Alert variant="warning" title={tr('Anmeldung bei Microsoft nötig')}
                    action={canSignIn ? <Button variant="outline" size="sm" onClick={() => startSignIn(expiredDefault)}>{tr('Mit Microsoft anmelden')}</Button> : undefined}>
                    {tr('Das Versandkonto der Standard-Verbindung «{0}» ist bei Microsoft nicht angemeldet. Bis dahin gehen darüber keine E-Mails hinaus.', expiredDefault.name)}
                </Alert>
            ) : (
                <Alert variant="warning" title={tr('Versand noch nicht eingerichtet')}>
                    {notConfiguredText ?? NOT_CONFIGURED[fallback]}
                </Alert>
            )}
            {notice && (
                <Alert variant={notice.variant} announce onDismiss={() => setNotice(null)}
                    action={consentFor ? <Button variant="outline" size="sm" onClick={() => startSignIn(consentFor, true)}>{tr('Als Microsoft-Admin zustimmen')}</Button> : undefined}>
                    {notice.text}
                </Alert>
            )}
            {!data.locked && (
                <>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button onClick={() => setEditing('neu')}>{tr('Verbindung hinzufügen')}</Button>
                    </div>
                    <Table scrollLabel={title}>
                        <TableCaption>{title}</TableCaption>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{tr('Bezeichnung')}</TableHead>
                                <TableHead>{tr('Anbieter')}</TableHead>
                                <TableHead>{tr('Absender')}</TableHead>
                                <TableHead>{tr('Status')}</TableHead>
                                <TableHead>{tr('Aktionen')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.connections.length === 0 && <TableEmpty colSpan={5}>{tr('Noch keine Verbindung.')}</TableEmpty>}
                            {data.connections.map((c) => (
                                <TableRow key={c.id}>
                                    <TableCell className="font-medium">{c.name}</TableCell>
                                    <TableCell>{MAIL_PROVIDER_LABELS[c.provider]}</TableCell>
                                    <TableCell className="break-all">{c.from_address}</TableCell>
                                    <TableCell><StatusText c={c} /></TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {needsSignIn(c) && canSignIn && (
                                                <Button size="sm" onClick={() => startSignIn(c)} aria-label={tr('{0} mit Microsoft anmelden', c.name)}>{tr('Mit Microsoft anmelden')}</Button>
                                            )}
                                            <Button size="sm" variant="outline" onClick={() => setEditing(c)} aria-label={tr('{0} bearbeiten', c.name)}>{tr('Bearbeiten')}</Button>
                                            <Button size="sm" variant="outline" onClick={() => setTesting(c)} aria-label={tr('Testmail über {0}', c.name)}>{tr('Testmail')}</Button>
                                            {!c.is_default && (
                                                <Button size="sm" variant="ghost" loading={busy === `d${c.id}`} aria-label={tr('{0} zum Standard machen', c.name)}
                                                    onClick={() => void act(`d${c.id}`, () => client.makeDefault(c.id), tr('«{0}» ist jetzt der Standard.', c.name))}>
                                                    {tr('Zum Standard')}
                                                </Button>
                                            )}
                                            {!c.is_default && (
                                                <Button size="sm" variant="ghost" loading={busy === `a${c.id}`} aria-label={`${c.name} ${c.is_active ? tr('ausschalten') : tr('einschalten')}`}
                                                    onClick={() => void act(`a${c.id}`, () => client.setActive(c.id, !c.is_active), tr('«{0}» ist jetzt {1}.', c.name, c.is_active ? tr('inaktiv') : tr('aktiv')))}>
                                                    {c.is_active ? tr('Ausschalten') : tr('Einschalten')}
                                                </Button>
                                            )}
                                            {usesAccount(c) && c.secrets_set.includes('refresh_token') && client.microsoftSignOut && (
                                                <Button size="sm" variant="ghost" onClick={() => setSigningOut(c)} aria-label={tr('{0} von Microsoft trennen', c.name)}>{tr('Trennen')}</Button>
                                            )}
                                            <Button size="sm" variant="ghost" onClick={() => setDeleting(c)} aria-label={tr('{0} löschen', c.name)}>{tr('Löschen')}</Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <section aria-label={tr('Anleitungen')} className="grid min-w-0 grid-cols-1 gap-2">
                        <MailGuide kind="microsoft" />
                        {canSignIn && <MailGuide kind="microsoft-account" sharedApp={data.microsoft?.shared_app} />}
                        <MailGuide kind="infomaniak" />
                    </section>
                </>
            )}
            {editing && (
                <ConnectionDialog
                    connection={editing === 'neu' ? null : editing}
                    presets={data.presets}
                    microsoft={client.microsoftSignIn ? data.microsoft : undefined}
                    client={client}
                    onClose={() => setEditing(null)}
                    onSaved={(c, created) => {
                        setEditing(null);
                        if (needsSignIn(c) && canSignIn) {
                            setNotice({ variant: 'success', text: tr('«{0}» gespeichert. Jetzt das Versandkonto mit Microsoft anmelden.', c.name) });
                            startSignIn(c);
                        } else setNotice({ variant: 'success', text: created ? tr('«{0}» angelegt. Jetzt mit einer Testmail prüfen.', c.name) : tr('«{0}» gespeichert. Bitte erneut mit einer Testmail prüfen.', c.name) });
                        void changed();
                    }}
                />
            )}
            {testing && (
                <TestDialog connection={testing} client={client} initial={testRecipient} onClose={() => setTesting(null)} onSent={(c, to) => {
                    setTesting(null);
                    setNotice({ variant: 'success', text: tr('Testmail über «{0}» an {1} gesendet.', c.name, to) });
                    void changed();
                }} />
            )}
            {signingIn && <SignInDialog connection={signingIn.connection} initialConsent={signingIn.adminConsent} client={client} navigate={navigate} onClose={() => setSigningIn(null)} />}
            <AlertDialog
                open={signingOut !== null}
                onOpenChange={(o) => !o && setSigningOut(null)}
                title={tr('«{0}» von Microsoft trennen?', signingOut?.name ?? '')}
                description={tr('Bis zur nächsten Anmeldung gehen über diese Verbindung keine E-Mails hinaus. Gelöscht wird nur die hier gespeicherte Anmeldung. Die App bleibt in Microsoft 365 eingetragen, dort entfernt sie ein Admin.')}
                confirmLabel={tr('Trennen')}
                onConfirm={async () => {
                    const c = signingOut;
                    if (!c) return;
                    await act(`t${c.id}`, async () => client.microsoftSignOut?.(c.id), tr('«{0}» ist von Microsoft getrennt.', c.name));
                    setSigningOut(null);
                }}
            />
            <AlertDialog
                open={deleting !== null}
                onOpenChange={(o) => !o && setDeleting(null)}
                title={tr('«{0}» löschen?', deleting?.name ?? '')}
                description={tr('Die Verbindung und ihre Zugangsdaten werden gelöscht. Das lässt sich nicht rückgängig machen.')}
                confirmLabel={tr('Löschen')}
                onConfirm={async () => {
                    const c = deleting;
                    if (!c) return;
                    let ok = false;
                    try {
                        await client.remove(c.id);
                        setNotice({ variant: 'success', text: tr('«{0}» gelöscht.', c.name) });
                        ok = true;
                    } catch (e) {
                        setNotice({ variant: 'destructive', text: message(e) });
                    }
                    setDeleting(null);
                    if (ok) await changed();
                    else await load();
                }}
            />
        </div>
    );
}

function ConnectionDialog({ connection, presets, microsoft, client, onClose, onSaved }: {
    connection: MailConnection | null;
    presets: MailOverview['presets'];
    /** Angaben zu «Mit Microsoft anmelden»; fehlt, wenn Core oder der Client es nicht kennen */
    microsoft: MailOverview['microsoft'];
    client: MailClient;
    onClose: () => void;
    onSaved: (c: MailConnection, created: boolean) => void;
}) {
    useUiLanguage();
    const [d, setD] = useState<Draft>(connection ? draftOf(connection) : EMPTY);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [preset, setPreset] = useState('');
    const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
    const has = (s: MailSecret) => connection !== null && connection.provider === d.provider && connection.secrets_set.includes(s);
    const account = d.provider === 'microsoft' && d.auth_method === 'account';
    // Client-ID und Client-Secret braucht es, ausser der Betrieb stellt die App-Registrierung
    const ownApp = !account || !microsoft?.shared_app || d.client_id.trim() !== '';
    const guide = mailGuideFor(d.provider, d.host, d.auth_method);
    const formId = connection ? `mail-form-${connection.id}` : 'mail-form-neu';

    function applyPreset(name: string) {
        setPreset(name);
        const p = presets[name];
        if (!p) return;
        setD((x) => ({
            ...x,
            name: x.name || name,
            provider: p.provider,
            host: p.host ?? (p.provider === 'smtp' ? '' : x.host),
            port: p.port ? String(p.port) : x.port,
            encryption: p.encryption ?? x.encryption,
        }));
    }

    async function submit(e: FormEvent) {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            const input = mailInputOf(d, connection?.lock_version);
            const saved = connection ? await client.update(connection.id, input) : await client.create(input);
            onSaved(saved, connection === null);
        } catch (err) {
            if (err instanceof MailProblem) setErrors(err.fieldErrors());
            setError(message(err));
        } finally {
            setSaving(false);
        }
    }

    const secretField = (key: 'password' | 'client_secret', label: string) => (
        <Field label={label} error={errors[key]} hint={has(key) ? tr('Gesetzt. Leer lassen = behalten.') : undefined} required={key === 'client_secret' && ownApp && !has(key)}>
            <Input type="password" autoComplete="new-password" value={d[key]} onChange={(e) => set(key, e.target.value)} />
        </Field>
    );
    const removeBox = (key: MailSecret) =>
        has(key) && (
            <Checkbox
                label={tr('{0} entfernen', MAIL_SECRET_LABELS[key])}
                checked={d.remove_secrets.includes(key)}
                onChange={(e) => set('remove_secrets', e.target.checked ? [...d.remove_secrets, key] : d.remove_secrets.filter((s) => s !== key))}
            />
        );

    return (
        <Dialog
            open
            onOpenChange={(o) => !o && onClose()}
            size="lg"
            title={connection ? tr('«{0}» bearbeiten', connection.name) : tr('Verbindung hinzufügen')}
            description={tr('Zugangsdaten werden verschlüsselt gespeichert und nie angezeigt.')}
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>{tr('Abbrechen')}</Button>
                    <Button type="submit" form={formId} loading={saving}>{tr('Speichern')}</Button>
                </>
            }
        >
            <form id={formId} onSubmit={(e) => void submit(e)} className="grid gap-4" noValidate>
                {error && <Alert variant="destructive" announce>{error}</Alert>}
                {!connection && (
                    <Field label={tr('Vorlage')} hint={(account ? undefined : presets[preset]?.hint) ?? tr('Füllt Anbieter, Server und Port vor.')}>
                        <NativeSelect value={preset} placeholder={tr('Keine Vorlage')} onChange={(e) => applyPreset(e.target.value)}>
                            {Object.keys(presets).map((p) => <option key={p} value={p}>{p}</option>)}
                        </NativeSelect>
                    </Field>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={tr('Bezeichnung')} error={errors.name} required>
                        <Input value={d.name} onChange={(e) => set('name', e.target.value)} maxLength={100} />
                    </Field>
                    <Field label={tr('Anbieter')} error={errors.provider} required>
                        <NativeSelect value={d.provider} onChange={(e) => set('provider', e.target.value as MailProvider)}>
                            {(Object.keys(MAIL_PROVIDER_LABELS) as MailProvider[]).map((p) => <option key={p} value={p}>{MAIL_PROVIDER_LABELS[p]}</option>)}
                        </NativeSelect>
                    </Field>
                </div>
                {d.provider === 'microsoft' && (microsoft || account) && (
                    <RadioGroup
                        legend={tr('Zugriff bei Microsoft')}
                        value={account ? 'account' : 'app'}
                        onChange={(v) => set('auth_method', v as MailAuthMethod)}
                        error={errors.auth_method}
                        required
                        options={[
                            { value: 'app', label: tr('App mit Client-Secret'), hint: tr('Die App sendet selbst. In Exchange auf das Absenderpostfach beschränken.') },
                            {
                                value: 'account',
                                label: tr('Mit dem Versandkonto anmelden'),
                                hint: microsoft?.redirect_uri || account
                                    ? tr('Das Konto meldet sich einmal bei Microsoft an, gesendet wird nur als dieses Konto. Mit geteilten Postfächern und Aliassen geht das nicht.')
                                    : tr('In diesem Modul noch nicht eingerichtet: Die Adresse für die Rückkehr von Microsoft fehlt.'),
                                disabled: !microsoft?.redirect_uri && !account,
                            },
                        ]}
                    />
                )}
                {guide && <MailGuide key={guide} kind={guide} sharedApp={microsoft?.shared_app} />}
                {d.provider === 'smtp' && (
                    <fieldset className="grid gap-4 sm:grid-cols-2">
                        <legend className="sr-only">{tr('Server')}</legend>
                        <Field label={tr('Server')} error={errors.host} required className="sm:col-span-2">
                            <Input value={d.host} onChange={(e) => set('host', e.target.value)} placeholder="smtp.schule.example" autoComplete="off" />
                        </Field>
                        <Field label="Port" error={errors.port} required>
                            <Input type="number" inputMode="numeric" min={1} max={65535} value={d.port} onChange={(e) => set('port', e.target.value)} />
                        </Field>
                        <Field label={tr('Verschlüsselung')} error={errors.encryption} required>
                            <NativeSelect value={d.encryption} onChange={(e) => set('encryption', e.target.value as MailEncryption)}>
                                {(Object.keys(MAIL_ENCRYPTION_LABELS) as MailEncryption[]).map((v) => <option key={v} value={v}>{MAIL_ENCRYPTION_LABELS[v]}</option>)}
                            </NativeSelect>
                        </Field>
                        <Field label={tr('Benutzername')} error={errors.username}>
                            <Input value={d.username} onChange={(e) => set('username', e.target.value)} autoComplete="off" />
                        </Field>
                        {secretField('password', tr('Passwort'))}
                        {removeBox('password')}
                    </fieldset>
                )}
                {d.provider === 'microsoft' && (
                    <fieldset className="grid gap-4 sm:grid-cols-2">
                        <legend className="sr-only">Microsoft 365</legend>
                        <Field label={tr('Mandant (Tenant-ID)')} error={errors.tenant_id} required={!account} className={account ? 'sm:col-span-2' : undefined}
                            hint={account ? tr('Nötig bei einer App nur für die eigene Organisation oder wenn das Konto einen anderen Anmeldenamen als die Absenderadresse hat.') : undefined}>
                            <Input value={d.tenant_id} onChange={(e) => set('tenant_id', e.target.value)} placeholder="schule.example" autoComplete="off" />
                        </Field>
                        <Field label="Client-ID" error={errors.client_id} required={ownApp} hint={account && microsoft?.shared_app ? tr('Leer lassen = App des Betriebs') : tr('UUID der App-Registrierung')}>
                            <Input value={d.client_id} onChange={(e) => set('client_id', e.target.value)} autoComplete="off" />
                        </Field>
                        {secretField('client_secret', 'Client-Secret')}
                        {removeBox('client_secret')}
                        {account && ownApp && microsoft?.redirect_uri && (
                            <Field label={tr('Umleitungs-URI für die App-Registrierung')} hint={tr('In Entra ID bei der Plattform «Web» eintragen.')} className="sm:col-span-2">
                                <CopyField value={microsoft.redirect_uri} />
                            </Field>
                        )}
                    </fieldset>
                )}
                {d.provider === 'google' && (
                    <fieldset className="grid gap-4">
                        <legend className="sr-only">Google Workspace</legend>
                        <Field label={tr('Schlüssel des Dienstkontos (JSON)')} error={errors.service_account} required={!has('private_key')}
                            hint={has('private_key') ? tr('Gesetzt{0}. Leer lassen = behalten.', connection?.client_id ? ` (${connection.client_id})` : '') : tr('Inhalt der JSON-Datei des Dienstkontos.')}>
                            <Textarea rows={4} value={d.service_account} onChange={(e) => set('service_account', e.target.value)} spellCheck={false} className="font-mono" />
                        </Field>
                        {removeBox('private_key')}
                    </fieldset>
                )}
                <fieldset className="grid gap-4 sm:grid-cols-2">
                    <legend className="sr-only">{tr('Absender')}</legend>
                    <Field label={tr('Absender (E-Mail)')} error={errors.from_address} required>
                        <Input type="email" value={d.from_address} onChange={(e) => set('from_address', e.target.value)} placeholder="noreply@schule.example" />
                    </Field>
                    <Field label={tr('Absendername')} error={errors.from_name}>
                        <Input value={d.from_name} onChange={(e) => set('from_name', e.target.value)} />
                    </Field>
                    <Field label={tr('Antwortadresse')} error={errors.reply_to} hint={tr('Antworten gehen hierhin statt an den Absender.')} className="sm:col-span-2">
                        <Input type="email" value={d.reply_to} onChange={(e) => set('reply_to', e.target.value)} />
                    </Field>
                </fieldset>
                <Field label={tr('Signatur')} error={errors.signature} hint={tr('Wird unter jede E-Mail gesetzt. HTML wird auf sichere Elemente gekürzt.')}>
                    <Textarea rows={4} value={d.signature} onChange={(e) => set('signature', e.target.value)} maxLength={5000} />
                </Field>
                <Checkbox label={tr('Signatur ist HTML')} checked={d.signature_format === 'html'} onChange={(e) => set('signature_format', e.target.checked ? 'html' : 'text')} />
            </form>
        </Dialog>
    );
}

/** Vor dem Wechsel zu Microsoft: mit welchem Konto, und ob zuerst ein Admin zustimmt (#522). */
function SignInDialog({ connection, initialConsent, client, navigate, onClose }: {
    connection: MailConnection;
    initialConsent: boolean;
    client: MailClient;
    navigate: (url: string) => void;
    onClose: () => void;
}) {
    useUiLanguage();
    const [adminConsent, setAdminConsent] = useState(initialConsent);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    // «Zurück» bei Microsoft zeigt die Seite aus dem Zwischenspeicher des Browsers: der Knopf muss wieder gehen
    useEffect(() => {
        const shown = () => setBusy(false);
        window.addEventListener('pageshow', shown);
        return () => window.removeEventListener('pageshow', shown);
    }, []);

    async function start() {
        setBusy(true);
        setError(null);
        try {
            const url = (await client.microsoftSignIn?.(connection.id, { adminConsent }))?.url;
            if (!isSignInUrl(url)) throw new Error(tr('Der Server hat keine gültige Adresse für die Anmeldung geliefert.'));
            navigate(url);   // «lädt» bleibt, bis die Seite wechselt
        } catch (e) {
            setError(message(e));
            setBusy(false);
        }
    }

    return (
        <Dialog
            open
            onOpenChange={(o) => !o && onClose()}
            title={tr('«{0}» mit Microsoft anmelden', connection.name)}
            description={tr('Die Seite wechselt zu Microsoft und kommt danach hierher zurück.')}
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>{tr('Abbrechen')}</Button>
                    <Button loading={busy} onClick={() => void start()}>{tr('Weiter zu Microsoft')}</Button>
                </>
            }
        >
            <div className="grid gap-4">
                {error && <Alert variant="destructive" announce>{error}</Alert>}
                <p className="text-sm">
                    {tx('Bei Microsoft das Versandkonto {0} wählen, nicht das eigene Konto.', <strong className="break-all">{connection.from_address}</strong>)}
                </p>
                <Checkbox
                    label={tr('Als Microsoft-Admin zustimmen')}
                    hint={tr('Nur nötig, wenn Microsoft 365 die Zustimmung eines Admins verlangt. Zuerst meldet sich der Admin an, danach gleich das Versandkonto.')}
                    checked={adminConsent}
                    onChange={(e) => setAdminConsent(e.target.checked)}
                />
            </div>
        </Dialog>
    );
}

function TestDialog({ connection, client, initial, onClose, onSent }: {
    connection: MailConnection;
    client: MailClient;
    initial: string;
    onClose: () => void;
    onSent: (c: MailConnection, to: string) => void;
}) {
    useUiLanguage();
    const [to, setTo] = useState(initial);
    const [error, setError] = useState<string | null>(null);
    const [sending, setSending] = useState(false);
    const formId = `mail-test-${connection.id}`;

    async function submit(e: FormEvent) {
        e.preventDefault();
        setSending(true);
        setError(null);
        try {
            onSent(await client.test(connection.id, to.trim()), to.trim());
        } catch (err) {
            setError(err instanceof MailProblem ? (err.fieldErrors().to ?? err.message) : message(err));
        } finally {
            setSending(false);
        }
    }

    return (
        <Dialog
            open
            onOpenChange={(o) => !o && onClose()}
            size="sm"
            title={tr('Testmail über «{0}»', connection.name)}
            description={tr('Die Adresse wird nicht gespeichert.')}
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>{tr('Abbrechen')}</Button>
                    <Button type="submit" form={formId} loading={sending}>{tr('Senden')}</Button>
                </>
            }
        >
            <form id={formId} onSubmit={(e) => void submit(e)} noValidate>
                <Field label={tr('Empfänger')} error={error ?? undefined} required>
                    <Input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@schule.example" />
                </Field>
            </form>
        </Dialog>
    );
}
