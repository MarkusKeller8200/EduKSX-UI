import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
    MAIL_ENCRYPTION_LABELS,
    MAIL_PROVIDER_LABELS,
    MAIL_SECRET_LABELS,
    MailProblem,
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
import { Button } from './button';
import { AlertDialog, Dialog } from './dialog';
import { Checkbox, Field, Input, NativeSelect, Textarea } from './field';
import { Table, TableBody, TableCaption, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from './table';

/*
 * Gemeinsames Formular «E-Mail-Versand» (#129, Core #85 Punkt 3): Verbindungen mit Standard und aktiv/inaktiv,
 * SMTP, Microsoft 365 (Graph) und Google Workspace (Gmail-API), Signatur, Antwortadresse und Testmail. Daten über
 * einen `MailClient` (z. B. `createCoreMailClient`); Recht und Seite legt das Modul fest. Zugangsdaten werden nie
 * angezeigt: nur «gesetzt», leer lassen = behalten.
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
    } else if (d.provider === 'google' && d.service_account.trim() !== '') {
        input.service_account = d.service_account;
    }
    if (d.remove_secrets.length > 0) input.remove_secrets = d.remove_secrets;
    if (lockVersion !== undefined) input.lock_version = lockVersion;
    return input;
}

function message(e: unknown): string {
    return e instanceof Error ? e.message : 'Unbekannter Fehler.';
}

/** Status einer Verbindung als Text (nie nur Farbe). */
function StatusText({ c }: { c: MailConnection }) {
    const parts = [c.is_default ? 'Standard' : c.is_active ? 'aktiv' : 'inaktiv', c.verified_at ? `geprüft ${formatDateTime(c.verified_at)}` : 'nicht geprüft'];
    return <span>{parts.join(', ')}</span>;
}

/** Verwaltung der Verbindungen für den E-Mail-Versand (MailConnections). */
const NOT_CONFIGURED: Record<'none' | 'server', string> = {
    none: 'Eine Standard-Verbindung anlegen und mit einer Testmail prüfen. Bis dahin werden keine E-Mails verschickt.',
    server: 'Eine Standard-Verbindung anlegen und mit einer Testmail prüfen. Bis dahin wird über die Einstellung des Servers (MAIL_*) versendet.',
};

export function MailConnections({ client, title = 'Verbindungen für den E-Mail-Versand', testRecipient = '', fallback = 'none', notConfiguredText, onChange, className }: MailConnectionsProps) {
    const [data, setData] = useState<MailOverview | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [notice, setNotice] = useState<{ variant: 'success' | 'destructive'; text: string } | null>(null);
    const [editing, setEditing] = useState<MailConnection | 'neu' | null>(null);
    const [testing, setTesting] = useState<MailConnection | null>(null);
    const [deleting, setDeleting] = useState<MailConnection | null>(null);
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
            <Alert data-edx="core-mail" variant="destructive" title="Verbindungen nicht geladen" action={<Button variant="outline" size="sm" onClick={() => void load()}>Erneut versuchen</Button>} className={className}>
                {loadError}
            </Alert>
        );
    }
    if (!data) return <p data-edx="core-mail" className={className} role="status" aria-live="polite" aria-busy="true">Verbindungen werden geladen …</p>;

    return (
        <div data-edx="core-mail" data-slot="mail-connections" className={['grid gap-4', className].filter(Boolean).join(' ')}>
            {data.locked ? (
                <Alert variant="info" title="Über die Umgebung eingestellt">
                    Der Versand ist auf dem Server über die Umgebung eingestellt (MAIL_*). Verbindungen lassen sich hier nicht ändern.
                </Alert>
            ) : data.configured ? (
                <Alert variant="success" title="Versand eingerichtet">Die Standard-Verbindung ist aktiv und geprüft.</Alert>
            ) : (
                <Alert variant="warning" title="Versand noch nicht eingerichtet">
                    {notConfiguredText ?? NOT_CONFIGURED[fallback]}
                </Alert>
            )}
            {notice && (
                <Alert variant={notice.variant} announce onDismiss={() => setNotice(null)}>
                    {notice.text}
                </Alert>
            )}
            {!data.locked && (
                <>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button onClick={() => setEditing('neu')}>Verbindung hinzufügen</Button>
                    </div>
                    <Table scrollLabel={title}>
                        <TableCaption>{title}</TableCaption>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Bezeichnung</TableHead>
                                <TableHead>Anbieter</TableHead>
                                <TableHead>Absender</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Aktionen</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.connections.length === 0 && <TableEmpty colSpan={5}>Noch keine Verbindung.</TableEmpty>}
                            {data.connections.map((c) => (
                                <TableRow key={c.id}>
                                    <TableCell className="font-medium">{c.name}</TableCell>
                                    <TableCell>{MAIL_PROVIDER_LABELS[c.provider]}</TableCell>
                                    <TableCell className="break-all">{c.from_address}</TableCell>
                                    <TableCell><StatusText c={c} /></TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            <Button size="sm" variant="outline" onClick={() => setEditing(c)} aria-label={`${c.name} bearbeiten`}>Bearbeiten</Button>
                                            <Button size="sm" variant="outline" onClick={() => setTesting(c)} aria-label={`Testmail über ${c.name}`}>Testmail</Button>
                                            {!c.is_default && (
                                                <Button size="sm" variant="ghost" loading={busy === `d${c.id}`} aria-label={`${c.name} zum Standard machen`}
                                                    onClick={() => void act(`d${c.id}`, () => client.makeDefault(c.id), `«${c.name}» ist jetzt der Standard.`)}>
                                                    Zum Standard
                                                </Button>
                                            )}
                                            {!c.is_default && (
                                                <Button size="sm" variant="ghost" loading={busy === `a${c.id}`} aria-label={`${c.name} ${c.is_active ? 'ausschalten' : 'einschalten'}`}
                                                    onClick={() => void act(`a${c.id}`, () => client.setActive(c.id, !c.is_active), `«${c.name}» ist jetzt ${c.is_active ? 'inaktiv' : 'aktiv'}.`)}>
                                                    {c.is_active ? 'Ausschalten' : 'Einschalten'}
                                                </Button>
                                            )}
                                            <Button size="sm" variant="ghost" onClick={() => setDeleting(c)} aria-label={`${c.name} löschen`}>Löschen</Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </>
            )}
            {editing && (
                <ConnectionDialog
                    connection={editing === 'neu' ? null : editing}
                    presets={data.presets}
                    client={client}
                    onClose={() => setEditing(null)}
                    onSaved={(c, created) => {
                        setEditing(null);
                        setNotice({ variant: 'success', text: created ? `«${c.name}» angelegt. Jetzt mit einer Testmail prüfen.` : `«${c.name}» gespeichert. Bitte erneut mit einer Testmail prüfen.` });
                        void changed();
                    }}
                />
            )}
            {testing && (
                <TestDialog connection={testing} client={client} initial={testRecipient} onClose={() => setTesting(null)} onSent={(c, to) => {
                    setTesting(null);
                    setNotice({ variant: 'success', text: `Testmail über «${c.name}» an ${to} gesendet.` });
                    void changed();
                }} />
            )}
            <AlertDialog
                open={deleting !== null}
                onOpenChange={(o) => !o && setDeleting(null)}
                title={`«${deleting?.name ?? ''}» löschen?`}
                description="Die Verbindung und ihre Zugangsdaten werden gelöscht. Das lässt sich nicht rückgängig machen."
                confirmLabel="Löschen"
                onConfirm={async () => {
                    const c = deleting;
                    if (!c) return;
                    let ok = false;
                    try {
                        await client.remove(c.id);
                        setNotice({ variant: 'success', text: `«${c.name}» gelöscht.` });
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

function ConnectionDialog({ connection, presets, client, onClose, onSaved }: {
    connection: MailConnection | null;
    presets: MailOverview['presets'];
    client: MailClient;
    onClose: () => void;
    onSaved: (c: MailConnection, created: boolean) => void;
}) {
    const [d, setD] = useState<Draft>(connection ? draftOf(connection) : EMPTY);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [preset, setPreset] = useState('');
    const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
    const has = (s: MailSecret) => connection !== null && connection.provider === d.provider && connection.secrets_set.includes(s);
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
        <Field label={label} error={errors[key]} hint={has(key) ? 'Gesetzt. Leer lassen = behalten.' : undefined} required={key === 'client_secret' && !has(key)}>
            <Input type="password" autoComplete="new-password" value={d[key]} onChange={(e) => set(key, e.target.value)} />
        </Field>
    );
    const removeBox = (key: MailSecret) =>
        has(key) && (
            <Checkbox
                label={`${MAIL_SECRET_LABELS[key]} entfernen`}
                checked={d.remove_secrets.includes(key)}
                onChange={(e) => set('remove_secrets', e.target.checked ? [...d.remove_secrets, key] : d.remove_secrets.filter((s) => s !== key))}
            />
        );

    return (
        <Dialog
            open
            onOpenChange={(o) => !o && onClose()}
            size="lg"
            title={connection ? `«${connection.name}» bearbeiten` : 'Verbindung hinzufügen'}
            description="Zugangsdaten werden verschlüsselt gespeichert und nie angezeigt."
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>Abbrechen</Button>
                    <Button type="submit" form={formId} loading={saving}>Speichern</Button>
                </>
            }
        >
            <form id={formId} onSubmit={(e) => void submit(e)} className="grid gap-4" noValidate>
                {error && <Alert variant="destructive" announce>{error}</Alert>}
                {!connection && (
                    <Field label="Vorlage" hint={presets[preset]?.hint ?? 'Füllt Anbieter, Server und Port vor.'}>
                        <NativeSelect value={preset} placeholder="Keine Vorlage" onChange={(e) => applyPreset(e.target.value)}>
                            {Object.keys(presets).map((p) => <option key={p} value={p}>{p}</option>)}
                        </NativeSelect>
                    </Field>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Bezeichnung" error={errors.name} required>
                        <Input value={d.name} onChange={(e) => set('name', e.target.value)} maxLength={100} />
                    </Field>
                    <Field label="Anbieter" error={errors.provider} required>
                        <NativeSelect value={d.provider} onChange={(e) => set('provider', e.target.value as MailProvider)}>
                            {(Object.keys(MAIL_PROVIDER_LABELS) as MailProvider[]).map((p) => <option key={p} value={p}>{MAIL_PROVIDER_LABELS[p]}</option>)}
                        </NativeSelect>
                    </Field>
                </div>
                {d.provider === 'smtp' && (
                    <fieldset className="grid gap-4 sm:grid-cols-2">
                        <legend className="sr-only">Server</legend>
                        <Field label="Server" error={errors.host} required className="sm:col-span-2">
                            <Input value={d.host} onChange={(e) => set('host', e.target.value)} placeholder="smtp.schule.example" autoComplete="off" />
                        </Field>
                        <Field label="Port" error={errors.port} required>
                            <Input type="number" inputMode="numeric" min={1} max={65535} value={d.port} onChange={(e) => set('port', e.target.value)} />
                        </Field>
                        <Field label="Verschlüsselung" error={errors.encryption} required>
                            <NativeSelect value={d.encryption} onChange={(e) => set('encryption', e.target.value as MailEncryption)}>
                                {(Object.keys(MAIL_ENCRYPTION_LABELS) as MailEncryption[]).map((v) => <option key={v} value={v}>{MAIL_ENCRYPTION_LABELS[v]}</option>)}
                            </NativeSelect>
                        </Field>
                        <Field label="Benutzername" error={errors.username}>
                            <Input value={d.username} onChange={(e) => set('username', e.target.value)} autoComplete="off" />
                        </Field>
                        {secretField('password', 'Passwort')}
                        {removeBox('password')}
                    </fieldset>
                )}
                {d.provider === 'microsoft' && (
                    <fieldset className="grid gap-4 sm:grid-cols-2">
                        <legend className="sr-only">Microsoft 365</legend>
                        <Field label="Mandant (Tenant-ID)" error={errors.tenant_id} required>
                            <Input value={d.tenant_id} onChange={(e) => set('tenant_id', e.target.value)} placeholder="schule.example" autoComplete="off" />
                        </Field>
                        <Field label="Client-ID" error={errors.client_id} required hint="UUID der App-Registrierung">
                            <Input value={d.client_id} onChange={(e) => set('client_id', e.target.value)} autoComplete="off" />
                        </Field>
                        {secretField('client_secret', 'Client-Secret')}
                        {removeBox('client_secret')}
                    </fieldset>
                )}
                {d.provider === 'google' && (
                    <fieldset className="grid gap-4">
                        <legend className="sr-only">Google Workspace</legend>
                        <Field label="Schlüssel des Dienstkontos (JSON)" error={errors.service_account} required={!has('private_key')}
                            hint={has('private_key') ? `Gesetzt${connection?.client_id ? ` (${connection.client_id})` : ''}. Leer lassen = behalten.` : 'Inhalt der JSON-Datei des Dienstkontos.'}>
                            <Textarea rows={4} value={d.service_account} onChange={(e) => set('service_account', e.target.value)} spellCheck={false} className="font-mono" />
                        </Field>
                        {removeBox('private_key')}
                    </fieldset>
                )}
                <fieldset className="grid gap-4 sm:grid-cols-2">
                    <legend className="sr-only">Absender</legend>
                    <Field label="Absender (E-Mail)" error={errors.from_address} required>
                        <Input type="email" value={d.from_address} onChange={(e) => set('from_address', e.target.value)} placeholder="noreply@schule.example" />
                    </Field>
                    <Field label="Absendername" error={errors.from_name}>
                        <Input value={d.from_name} onChange={(e) => set('from_name', e.target.value)} />
                    </Field>
                    <Field label="Antwortadresse" error={errors.reply_to} hint="Antworten gehen hierhin statt an den Absender." className="sm:col-span-2">
                        <Input type="email" value={d.reply_to} onChange={(e) => set('reply_to', e.target.value)} />
                    </Field>
                </fieldset>
                <Field label="Signatur" error={errors.signature} hint="Wird unter jede E-Mail gesetzt. HTML wird auf sichere Elemente gekürzt.">
                    <Textarea rows={4} value={d.signature} onChange={(e) => set('signature', e.target.value)} maxLength={5000} />
                </Field>
                <Checkbox label="Signatur ist HTML" checked={d.signature_format === 'html'} onChange={(e) => set('signature_format', e.target.checked ? 'html' : 'text')} />
            </form>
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
            title={`Testmail über «${connection.name}»`}
            description="Die Adresse wird nicht gespeichert."
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>Abbrechen</Button>
                    <Button type="submit" form={formId} loading={sending}>Senden</Button>
                </>
            }
        >
            <form id={formId} onSubmit={(e) => void submit(e)} noValidate>
                <Field label="Empfänger" error={error ?? undefined} required>
                    <Input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@schule.example" />
                </Field>
            </form>
        </Dialog>
    );
}
