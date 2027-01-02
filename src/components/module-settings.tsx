import { useMemo, useState } from 'react';
import { AdminFrame, AdminTable, StepDialog, StepNotice, useAdminStep, type AdminPageProps, type AdminStepAnswer } from '../lib/admin-page';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText, type StoredTimeZone } from '../lib/server-time';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { Checkbox, Field, Input, NativeSelect } from './field';
import { PageSection } from './page-section';
import { LockSymbol } from './symbols';

/*
 * Baustein «Einstellungen» (KONZEPT-BAUSTEINE 2.115, #514; KONZEPT-ADMINSEITEN A6, E2-6, E2-7), zu `settings` aus EduKSX-Core.
 * - Jede Einstellung nennt ihre Herkunft. Werte aus der Umgebung sind gesperrt; ausser bei Schaltern, Zahlen und Auswahl steht ihr Wert nicht da.
 * - Geheimnisse erscheinen nie, nur «gesetzt». Die Eingabe lebt nur im Fenster.
 * - Letzte Änderungen: alter und neuer Wert nur bei Schaltern, Zahlen, Auswahl und Geheimnissen (gesetzt, entfernt), sonst «geändert».
 */

export type SettingValue = string | number | boolean | null;
export type SettingItem = {
    key: string;
    group: string;
    type: 'bool' | 'int' | 'choice' | 'text' | 'email' | 'url' | 'secret';
    label: string;
    hint?: string | null;
    /** Nur bei `choice`; leer liefert PHP eine Liste */
    options?: Record<string, string> | [];
    min?: number | null;
    max?: number | null;
    unit?: string | null;
    source: 'environment' | 'administration' | 'default';
    /** Name der Variablen, die den Wert festlegt */
    locked_by: string | null;
    value: SettingValue;
    /** Nur bei Geheimnissen: gesetzt? */
    set: boolean | null;
};
export type ModuleSettingsData = {
    items: SettingItem[];
    changes: { key: string; label: string | null; account_id: string | null; /** Nur, wenn das Modul ihn ergänzt */ account_name?: string | null; at: string; old?: unknown; new?: unknown }[];
};
export type ModuleSettingsStep = { step: 'save'; values: Record<string, SettingValue> } | { step: 'secret'; key: string; value: string | null };

export type ModuleSettingsProps = AdminPageProps<ModuleSettingsData> & {
    onStep: (step: ModuleSettingsStep) => Promise<AdminStepAnswer>;
    storedIn?: StoredTimeZone;
};

const HERKUNFT: Record<SettingItem['source'], () => string> = { environment: () => tr('aus der Umgebung'), administration: () => tr('hier gesetzt'), default: () => tr('Vorgabe') };

export function ModuleSettings({ data, ...rest }: ModuleSettingsProps) {
    useUiLanguage();
    const { onStep, storedIn, ...frame } = rest;
    return (
        <AdminFrame data-edx="core-einstellungen" slot="module-settings" data={data} {...frame}>
            {() => <Inhalt data={data!} onStep={onStep} storedIn={storedIn} />}
        </AdminFrame>
    );
}

function Inhalt({ data, onStep, storedIn }: { data: ModuleSettingsData } & Pick<ModuleSettingsProps, 'onStep' | 'storedIn'>) {
    const step = useAdminStep(onStep);
    const [entwurf, setEntwurf] = useState<Record<string, SettingValue>>({});
    const [geheim, setGeheim] = useState<{ item: SettingItem; entfernen: boolean } | null>(null);
    const [meldung, setMeldung] = useState('');
    const gruppen = useMemo(() => [...new Set(data.items.map((i) => i.group))], [data.items]);
    // Was wieder dem gespeicherten Wert entspricht, gilt nicht als geändert
    const geaendert = Object.fromEntries(data.items.filter((i) => i.key in entwurf && entwurf[i.key] !== i.value).map((i) => [i.key, entwurf[i.key]]));
    const anzahl = Object.keys(geaendert).length;
    const fehler = Object.fromEntries(data.items.map((i) => [i.key, i.key in geaendert ? zahlFehler(i, geaendert[i.key]) : '']));
    const speichern = async () => {
        if (!anzahl || Object.values(fehler).some(Boolean)) return;
        if (!(await step.run({ step: 'save', values: geaendert }))) return;
        setEntwurf({});
        setMeldung(tr('Gespeichert.'));
    };
    const setzen = (key: string, value: SettingValue) => {
        setMeldung('');
        setEntwurf((e) => ({ ...e, [key]: value }));
    };
    return (
        <>
            <form
                noValidate
                className="grid gap-6"
                onSubmit={(e) => {
                    e.preventDefault();
                    void speichern();
                }}
            >
                {gruppen.map((g) => (
                    <PageSection key={g} title={g} level={3} columns={1}>
                        {data.items
                            .filter((i) => i.group === g)
                            .map((i) => (
                                <Einstellung key={i.key} item={i} value={i.key in entwurf ? entwurf[i.key] : i.value} error={fehler[i.key]} onChange={(v) => setzen(i.key, v)} onSecret={(entfernen) => setGeheim({ item: i, entfernen })} />
                            ))}
                    </PageSection>
                ))}
                <div role="alert" className="empty:hidden">
                    {step.problem && <Alert variant="destructive">{step.problem}</Alert>}
                </div>
                <StepNotice text={meldung} />
                {data.items.some((i) => i.type !== 'secret' && i.locked_by === null) && (
                    <div className="flex flex-wrap items-center justify-end gap-3">
                        {anzahl > 0 && <span className="text-sm text-muted-foreground">{anzahl === 1 ? tr('1 Änderung') : tr('{0} Änderungen', anzahl)}</span>}
                        {anzahl > 0 && (
                            <Button type="button" variant="outline" onClick={() => setEntwurf({})}>
                                {tr('Verwerfen')}
                            </Button>
                        )}
                        <Button type="submit" disabled={!anzahl} loading={step.busy}>
                            {tr('Speichern')}
                        </Button>
                    </div>
                )}
            </form>
            <Verlauf data={data} storedIn={storedIn} />
            {geheim && (
                <Geheimnis
                    key={geheim.item.key}
                    {...geheim}
                    onStep={onStep}
                    onClose={(fertig) => {
                        setGeheim(null);
                        if (fertig) setMeldung(geheim.entfernen ? tr('«{0}» ist entfernt.', geheim.item.label) : tr('«{0}» ist gesetzt.', geheim.item.label));
                    }}
                />
            )}
        </>
    );
}

function zahlFehler(i: SettingItem, value: SettingValue): string {
    if (i.type !== 'int') return '';
    if (typeof value !== 'number' || !Number.isInteger(value)) return tr('Bitte eine ganze Zahl eingeben.');
    if (i.min != null && value < i.min) return tr('Mindestens {0}.', i.min);
    if (i.max != null && value > i.max) return tr('Höchstens {0}.', i.max);
    return '';
}

function Einstellung({ item: i, value, error, onChange, onSecret }: { item: SettingItem; value: SettingValue; error: string; onChange: (value: SettingValue) => void; onSecret: (entfernen: boolean) => void }) {
    const gesperrt = i.locked_by !== null;
    const herkunft = (
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {gesperrt ? (
                <span>
                    <LockSymbol className="mr-1 inline size-3.5 align-text-bottom" />
                    {tr('Festgelegt durch die Umgebung:')} <code className="font-mono break-all">{i.locked_by}</code>
                </span>
            ) : (
                <span>
                    {tr('Herkunft')}: {(HERKUNFT[i.source] ?? (() => tr('unbekannt')))()}
                </span>
            )}
        </p>
    );
    if (i.type === 'secret')
        return (
            <div className="grid gap-1.5">
                <p className="text-sm font-medium">{i.label}</p>
                {i.hint && <p className="text-sm text-muted-foreground">{i.hint}</p>}
                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={i.set ? 'success' : 'outline'}>{i.set ? tr('gesetzt') : tr('nicht gesetzt')}</Badge>
                    {!gesperrt && (
                        <Button type="button" variant="outline" size="sm" aria-label={i.set ? tr('Ersetzen: {0}', i.label) : tr('Setzen: {0}', i.label)} onClick={() => onSecret(false)}>
                            {i.set ? tr('Ersetzen') : tr('Setzen')}
                        </Button>
                    )}
                    {!gesperrt && i.set && (
                        <Button type="button" variant="ghost" size="sm" aria-label={tr('Entfernen: {0}', i.label)} onClick={() => onSecret(true)}>
                            {tr('Entfernen')}
                        </Button>
                    )}
                </div>
                {herkunft}
            </div>
        );
    const verborgen = gesperrt && (value === null || !['bool', 'int', 'choice'].includes(i.type));
    if (i.type === 'bool' && !verborgen)
        return (
            <div className="grid gap-1.5">
                <Checkbox label={i.label} hint={i.hint} disabled={gesperrt} checked={value === true} onChange={(e) => onChange(e.target.checked)} />
                <div className="pl-6">{herkunft}</div>
            </div>
        );
    return (
        <div className="grid gap-1.5">
            {verborgen ? (
                <>
                    <p className="text-sm font-medium">{i.label}</p>
                    <p className="text-sm text-muted-foreground">{tr('Der Wert steht hier nicht.')}</p>
                </>
            ) : (
                <Field label={i.unit ? `${i.label} (${i.unit})` : i.label} hint={i.hint} error={error} disabled={gesperrt}>
                    {i.type === 'choice' ? (
                        <NativeSelect value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
                            {Object.entries(i.options ?? {}).map(([key, text]) => (
                                <option key={key} value={key}>
                                    {text}
                                </option>
                            ))}
                        </NativeSelect>
                    ) : i.type === 'int' ? (
                        <Input type="number" inputMode="numeric" min={i.min ?? undefined} max={i.max ?? undefined} value={value === null ? '' : String(value)} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
                    ) : (
                        <Input type={i.type} autoComplete="off" value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
                    )}
                </Field>
            )}
            {herkunft}
        </div>
    );
}

function Geheimnis({ item, entfernen, onStep, onClose }: { item: SettingItem; entfernen: boolean; onStep: ModuleSettingsProps['onStep']; onClose: (fertig: boolean) => void }) {
    const step = useAdminStep(onStep);
    const [wert, setWert] = useState('');
    const [fehlt, setFehlt] = useState(false);
    const senden = async () => {
        if (!entfernen && !wert) return setFehlt(true);
        const gesendet = entfernen ? null : wert;
        if (await step.run({ step: 'secret', key: item.key, value: gesendet })) onClose(true);
        // Abgelehnt: nicht stehen lassen, wie bei einem Passwort
        else setWert('');
    };
    return (
        <StepDialog
            open
            onClose={() => onClose(false)}
            title={entfernen ? tr('«{0}» entfernen?', item.label) : tr('«{0}» setzen', item.label)}
            description={entfernen ? tr('Was diesen Wert braucht, geht danach nicht mehr.') : tr('Der Wert wird verschlüsselt gespeichert und lässt sich danach nicht mehr anzeigen.')}
            confirmLabel={entfernen ? tr('Entfernen') : tr('Setzen')}
            tone={entfernen ? 'destructive' : 'default'}
            step={step}
            onSubmit={() => void senden()}
        >
            {entfernen ? null : (
                <Field label={tr('Neuer Wert')} required error={fehlt && !wert ? tr('Bitte einen Wert eingeben.') : undefined}>
                    <Input type="password" autoComplete="new-password" spellCheck={false} value={wert} onChange={(e) => setWert(e.target.value)} />
                </Field>
            )}
        </StepDialog>
    );
}

function Verlauf({ data, storedIn }: { data: ModuleSettingsData; storedIn?: StoredTimeZone }) {
    const arten = new Map(data.items.map((i) => [i.key, i]));
    const wert = (i: SettingItem, v: unknown): string => {
        if (v === null || v === undefined) return '–';
        if (i.type === 'bool') return v === true ? tr('ein') : v === false ? tr('aus') : '–';
        if (i.type === 'secret') return v === 'gesetzt' ? tr('gesetzt') : v === 'erneuert' ? tr('erneuert') : v === 'entfernt' ? tr('entfernt') : tr('geändert');
        if (i.type === 'choice') return (i.options as Record<string, string> | undefined)?.[String(v)] ?? tr('unbekannt');
        return typeof v === 'number' ? String(v) : tr('geändert');
    };
    const aenderung = (c: ModuleSettingsData['changes'][number]) => {
        const i = arten.get(c.key);
        if (!i || !['bool', 'int', 'choice', 'secret'].includes(i.type)) return tr('geändert');
        return i.type === 'secret' ? wert(i, c.new) : `${wert(i, c.old)} → ${wert(i, c.new)}`;
    };
    return (
        <section className="grid min-w-0 grid-cols-1 gap-3">
            <h3 className="text-base font-semibold">{tr('Letzte Änderungen')}</h3>
            <AdminTable
                caption={tr('Letzte Änderungen')}
                empty={tr('Noch keine Änderungen.')}
                rows={data.changes.map((c, n) => ({ id: String(n), label: c.label ?? tr('frühere Einstellung'), was: aenderung(c), wer: c.account_name ?? (c.account_id ? tr('ein Konto') : tr('System')), zeit: serverTimeText(c.at, storedIn) ?? tr('unbekannt'), at: c.at }))}
                columns={[
                    { key: 'label', label: tr('Einstellung'), card: 'title', wrap: true },
                    { key: 'was', label: tr('Änderung'), wrap: true },
                    { key: 'wer', label: tr('Geändert von'), wrap: true },
                    { key: 'zeit', label: tr('Zeitpunkt'), sortValue: (z) => z.at },
                ]}
            />
        </section>
    );
}
