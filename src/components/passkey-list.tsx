import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { passkeyFailureText, type PasskeyFailure } from '../lib/passkey';
import { tr, useUiLanguage } from '../lib/i18n';
import { Alert } from './alert';
import { usePasskeySupport } from './auth';
import { Button } from './button';
import { AlertDialog, Dialog } from './dialog';
import { Field, Input } from './field';
import { StepUpDialog, useStepUp, type StepUpDialogProps } from './step-up-dialog';
import { KeySymbol } from './symbols';

/*
 * Eigene Passkeys (#498, KONZEPT-BAUSTEINE 2.101, DS44): sehen, einrichten, umbenennen und entfernen. Nur für die Person
 * selbst: Das Datum der letzten Nutzung sieht nie die Verwaltung (PK4). Sperren hier sind nur Anzeige, es entscheidet der
 * Server (PK7).
 */

export type PasskeyEntry = {
    id: string;
    /** Bezeichnung der Person, z. B. «Laptop Büro» */
    name: string;
    /** Tag der Einrichtung, `JJJJ-MM-TT` in Schweizer Zeit */
    createdOn: string;
    /** Tag der letzten Nutzung; `null`: noch nicht verwendet. Weglassen, wenn das Modul ihn nicht zeigt */
    lastUsedOn?: string | null;
    /** Nicht entfernbar, mit Grund, z. B. «Der letzte Passkey lässt sich nicht entfernen.» */
    locked?: string;
};

/** Ergebnis einer Aktion des Moduls. Die Fehler von `createPasskey` lassen sich unverändert weitergeben. */
export type PasskeyActionResult = { status: 'ok' } | PasskeyFailure;

export type PasskeyListProps = {
    passkeys: readonly PasskeyEntry[];
    /** Richtet einen Passkey ein: `createPasskey`, danach die Antwort mit der Bezeichnung an den Server */
    onCreate: (name: string) => Promise<PasskeyActionResult>;
    onRemove: (passkey: PasskeyEntry) => Promise<PasskeyActionResult>;
    /** Fehlt sie, lässt sich die Bezeichnung nicht ändern */
    onRename?: (passkey: PasskeyEntry, name: string) => Promise<PasskeyActionResult>;
    /**
     * Meldet eine Aktion `step-up`, fragt die Liste hiermit nach dem zweiten Faktor. Entfernen und Umbenennen laufen danach von
     * selbst weiter; zum Einrichten braucht es einen neuen Klick, sonst fragt Safari das Gerät nicht.
     */
    stepUp?: Pick<StepUpDialogProps, 'onConfirm' | 'onPasskey' | 'recovery'>;
    /** Ersetzt den Hinweis zu geteilten Geräten, z. B. für Lernende ohne den Weg übers Telefon (PL3) */
    sharedDeviceHint?: ReactNode;
    /** Bei nur einem Passkey einen zweiten empfehlen (PP3, Vorgabe). Für Lernende ausschalten */
    recommendSecond?: boolean;
    /** Ebene der Überschriften (Vorgabe 2) */
    level?: 2 | 3;
    className?: string;
};

const MAX = 40;

/** Nur der Tag, ohne Umrechnung: «2027-01-02» → «02.01.2027» */
const day = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');

const SHARED_DEVICE_HINT = 'Auf Geräten, die mehrere Personen nutzen, keinen Passkey speichern. Stattdessen das eigene Telefon oder einen Sicherheitsschlüssel wählen.';

export function PasskeyList({ passkeys, onCreate, onRemove, onRename, stepUp, sharedDeviceHint, recommendSecond = true, level = 2, className }: PasskeyListProps) {
    useUiLanguage();
    const H = `h${level}` as 'h2';
    const supported = usePasskeySupport();
    const confirm = useStepUp();
    const hintId = useId();
    const [name, setName] = useState('');
    const [busy, setBusy] = useState<string | null>(null);
    const [outcome, setOutcome] = useState<{ ok: boolean; text: string } | null>(null);
    const [removing, setRemoving] = useState<PasskeyEntry | null>(null);
    const [renaming, setRenaming] = useState<{ passkey: PasskeyEntry; name: string } | null>(null);
    const result = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLElement | null>(null);
    const [cancelled, setCancelled] = useState(0);

    // Nach dem Entfernen gibt es den Knopf nicht mehr: Der Fokus geht auf die Meldung, damit sie vorgelesen wird
    useEffect(() => {
        if (outcome) result.current?.focus();
    }, [outcome]);

    // Abgebrochen: Der gesperrte Knopf hat den Fokus verloren. Er bekommt ihn zurück, sobald er wieder bedienbar ist
    useEffect(() => {
        if (cancelled) trigger.current?.focus();
    }, [cancelled]);

    const act = async (key: string, action: () => Promise<PasskeyActionResult>, done: string): Promise<boolean> => {
        if (busy) return false;
        setBusy(key);
        setOutcome(null);
        let r: PasskeyActionResult | null;
        try {
            if (stepUp && key === 'new') {
                r = await action();
                if (r.status === 'step-up') {
                    r = null;
                    if (await confirm.request()) {
                        setBusy(null);
                        setOutcome({ ok: true, text: tr('Bestätigt. Jetzt nochmals «Passkey einrichten» wählen.') });
                        return false;
                    }
                }
            } else r = stepUp ? await confirm.run(action, (x) => x.status === 'step-up') : await action();
        } catch {
            r = { status: 'error', message: tr('Das hat nicht geklappt. Bitte später nochmals versuchen.') };
        }
        setBusy(null);
        const text = !r ? undefined : r.status === 'ok' ? done : passkeyFailureText(r);
        if (text) setOutcome({ ok: r?.status === 'ok', text });
        else setCancelled((n) => n + 1);
        return r?.status === 'ok';
    };

    const create = async (e: FormEvent) => {
        e.preventDefault();
        const n = name.trim();
        trigger.current = (e.nativeEvent as SubmitEvent).submitter ?? null;
        if (n && (await act('new', () => onCreate(n), tr('Passkey «{0}» ist eingerichtet.', n)))) setName('');
    };
    const rename = (e: FormEvent) => {
        e.preventDefault();
        const n = renaming?.name.trim();
        if (!renaming || !n || !onRename) return;
        const { passkey } = renaming;
        setRenaming(null);
        if (n !== passkey.name) void act(passkey.id, () => onRename(passkey, n), tr('Der Passkey heisst jetzt «{0}».', n));
    };

    return (
        <section data-edx="passkeys" data-slot="passkey-list" className={cn('grid grid-cols-1 gap-6', className)}>
            <div className="grid grid-cols-1 gap-3">
                <H className="text-lg font-semibold">{tr('Ihre Passkeys')}</H>
                {outcome && (
                    <div ref={result} tabIndex={-1} className="outline-none">
                        <Alert variant={outcome.ok ? 'success' : 'destructive'}>{outcome.text}</Alert>
                    </div>
                )}
                {passkeys.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tr('Noch kein Passkey eingerichtet.')}</p>
                ) : (
                    <ul className="divide-y divide-border rounded-lg border border-border">
                        {passkeys.map((p) => (
                            <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                                <div className="min-w-0 text-sm">
                                    <p className="font-medium wrap-anywhere">{p.name}</p>
                                    <p className="text-muted-foreground">
                                        {tr('Eingerichtet am {0}', day(p.createdOn))}
                                        {p.lastUsedOn !== undefined && <>, {p.lastUsedOn ? tr('zuletzt verwendet am {0}', day(p.lastUsedOn)) : tr('noch nicht verwendet')}</>}
                                    </p>
                                    {p.locked && (
                                        <p id={`${hintId}-${p.id}`} className="text-muted-foreground">
                                            {p.locked}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {onRename && (
                                        <Button variant="ghost" size="sm" disabled={busy !== null} aria-label={tr('Passkey «{0}» umbenennen', p.name)} onClick={(e) => {
                                                trigger.current = e.currentTarget;
                                                setRenaming({ passkey: p, name: p.name });
                                            }}>
                                            {tr('Umbenennen')}
                                        </Button>
                                    )}
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        loading={busy === p.id}
                                        disabled={busy !== null || Boolean(p.locked)}
                                        aria-label={tr('Passkey «{0}» entfernen', p.name)}
                                        aria-describedby={p.locked ? `${hintId}-${p.id}` : undefined}
                                        onClick={(e) => {
                                            trigger.current = e.currentTarget;
                                            setRemoving(p);
                                        }}
                                    >
                                        {tr('Entfernen')}
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
                {recommendSecond && passkeys.length === 1 && <p className="text-sm">{tr('Empfohlen: einen zweiten Passkey auf einem anderen Gerät einrichten, falls dieses Gerät verloren geht.')}</p>}
            </div>

            <div className="grid grid-cols-1 gap-3">
                <H className="text-lg font-semibold">{tr('Neuen Passkey einrichten')}</H>
                {supported ? (
                    <form onSubmit={create} className="grid grid-cols-1 gap-4">
                        <p className="text-sm">{tr('Anmelden mit Fingerabdruck, Gesicht oder PIN des Geräts, ohne Code. Fingerabdruck und Gesicht bleiben auf dem Gerät.')}</p>
                        <Alert id={hintId}>{sharedDeviceHint ?? tr(SHARED_DEVICE_HINT)}</Alert>
                        <p className="text-sm text-muted-foreground">{tr('Synchronisierte Passkeys liegen beim Anbieter des Geräts oder des Passwort-Tresors.')}</p>
                        <Field label={tr('Bezeichnung')} required hint={tr('Damit Sie das Gerät wiedererkennen, z. B. «Laptop Büro». Keine Namen von Personen.')}>
                            <Input name="passkey-name" autoComplete="off" maxLength={MAX} value={name} onChange={(e) => setName(e.target.value)} />
                        </Field>
                        <Button type="submit" className="justify-self-start" icon={<KeySymbol />} loading={busy === 'new'} disabled={busy !== null || !name.trim()} aria-describedby={hintId}>
                            {tr('Passkey einrichten')}
                        </Button>
                    </form>
                ) : (
                    <Alert variant="warning">{tr('Dieser Browser unterstützt keine Passkeys. Bitte einen aktuellen Browser verwenden.')}</Alert>
                )}
            </div>

            <AlertDialog
                open={removing !== null}
                onOpenChange={(o) => !o && setRemoving(null)}
                title={tr('Passkey «{0}» entfernen?', removing?.name)}
                description={tr('Damit können Sie sich nicht mehr anmelden. Löschen Sie ihn danach auch auf dem Gerät oder im Passwort-Tresor.')}
                confirmLabel={tr('Entfernen')}
                onConfirm={() => {
                    if (removing) void act(removing.id, () => onRemove(removing), tr('Passkey «{0}» ist entfernt.', removing.name));
                }}
            />
            <Dialog open={renaming !== null} onOpenChange={(o) => !o && setRenaming(null)} title={tr('Passkey umbenennen')} size="sm">
                <form onSubmit={rename} className="grid grid-cols-1 gap-4">
                    <Field label={tr('Bezeichnung')} required>
                        <Input name="passkey-name" autoComplete="off" maxLength={MAX} data-autofocus value={renaming?.name ?? ''} onChange={(e) => setRenaming((r) => r && { ...r, name: e.target.value })} />
                    </Field>
                    <Button type="submit" className="justify-self-end" disabled={!renaming?.name.trim()}>
                        {tr('Speichern')}
                    </Button>
                </form>
            </Dialog>
            {stepUp && <StepUpDialog {...stepUp} {...confirm.dialog} />}
        </section>
    );
}
