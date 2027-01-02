import { useMemo, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText, type StoredTimeZone } from '../lib/server-time';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { DataTable, type DataColumn } from './data-table';
import { AlertDialog } from './dialog';
import { ClockSymbol, ErrorSymbol, EyeOffSymbol, RefreshSymbol, SuccessSymbol, TrashSymbol } from './symbols';

/*
 * Baustein «Mail-Protokoll» (KONZEPT-BAUSTEINE 2.107, #509; EduKSX-Architektur KONZEPT-ADMINSEITEN S3, E3-3, MV3), zu `MailLog::overview()`
 * aus EduKSX-Core: was wartet, was gescheitert ist, was versandt wurde.
 * - Empfänger nur, wenn der Server sie mit `empfaenger: true` freigibt. Was nicht genau wie im Core maskiert ist, bleibt ausgeblendet.
 * - Fehlerschlüssel stehen als verständlicher Satz da, unbekannte als allgemeiner Satz, nie roh.
 * - Aktionen nur, wenn das Modul sie übergibt; sie erhalten nur die Kennung des Auftrags. Kein Export, keine Suche, nichts gespeichert.
 */

/** Form wie `MailLog::overview()` im Core */
export type MailLogData = {
    /** Die Person darf Empfänger sehen (Recht `mail_recipients.read`) */
    empfaenger: boolean;
    wartend: { id: number; art: string; versuche: number; angelegt: string; naechster: string }[];
    fehlgeschlagen: { uuid: string; art: string; fehler: string; am: string }[];
    versendet: { id: number; am: string; art: string; an?: string; ergebnis: 'sent' | 'failed'; weg: string; fehler: string | null }[];
};

export type MailLogProps = {
    /** `null`, solange geladen wird oder wenn es kein Protokoll gibt (`missing`) */
    data: MailLogData | null;
    /** Das Protokoll ist im Modul nicht eingerichtet */
    missing?: boolean;
    loadProblem?: boolean;
    onReload?: () => void;
    /** «Erneut senden»; ohne Angabe fehlt der Knopf */
    onRetry?: (uuid: string) => void | Promise<unknown>;
    /** «Verwerfen», immer mit Rückfrage; ohne Angabe fehlt der Knopf */
    onDiscard?: (uuid: string) => void | Promise<unknown>;
    /** Eigene Sätze je Fehlerschlüssel, zusätzlich zu den bekannten */
    errorTexts?: Record<string, string>;
    /** Längste Aufbewahrung des Protokolls in Tagen; Vorgabe 90 wie im Core */
    retentionDays?: number;
    /** Zeit, in der das Modul Zeitpunkte ohne Zone speichert (`app.timezone`) */
    storedIn?: StoredTimeZone;
    /** Ebene der Überschriften der drei Bereiche */
    level?: 2 | 3 | 4;
    className?: string;
};

const FEHLER: Record<string, () => string> = {
    TransportException: () => tr('Der Mailserver war nicht erreichbar oder hat die Mail nicht angenommen.'),
    UnexpectedResponseException: () => tr('Der Mailserver hat die Mail abgelehnt.'),
    SendRejected: () => tr('Der Mailserver hat die Mail abgelehnt.'),
    ConnectionException: () => tr('Der Mailserver war nicht erreichbar.'),
    AuthenticationFailed: () => tr('Die Anmeldung beim Mailserver ist gescheitert. Bitte die Verbindung prüfen.'),
    MicrosoftSignInExpired: () => tr('Die Anmeldung bei Microsoft ist abgelaufen. Bitte das Konto neu anmelden.'),
    SmtpHostRefused: () => tr('Die Adresse des Mailservers ist nicht erlaubt. Bitte die Verbindung prüfen.'),
    DecryptException: () => tr('Die Zugangsdaten der Verbindung sind nicht lesbar. Bitte neu eintragen.'),
    RfcComplianceException: () => tr('Die Adresse der empfangenden Person ist ungültig.'),
    ModelNotFoundException: () => tr('Der Eintrag zu dieser Mail besteht nicht mehr.'),
    TimeoutExceededException: () => tr('Der Versand hat zu lange gedauert.'),
    MaxAttemptsExceededException: () => tr('Nach mehreren Versuchen aufgegeben.'),
};

/** Maskierte Adresse genau wie im Core (`m***@schule.example`), leer oder «–» */
const MASKIERT = /^(?:.?\*\*\*@[^@\s]*|–)?$/u;

function empfaenger(an: string | undefined): string {
    const teile = (an ?? '').split(',').map((t) => (MASKIERT.test(t.trim()) ? t.trim() : tr('ausgeblendet')));
    return teile.filter(Boolean).join(', ') || '–';
}

type Versand = { id: string; zeit: string; am: string; art: string; an: string; ok: boolean; weg: string; grund: string };

export function MailLog({ data, missing = false, loadProblem = false, onReload, onRetry, onDiscard, errorTexts, retentionDays = 90, storedIn, level = 3, className }: MailLogProps) {
    const sprache = useUiLanguage();
    const H = `h${level}` as 'h3';
    const [verwerfen, setVerwerfen] = useState<{ uuid: string; art: string } | null>(null);
    const [sendet, setSendet] = useState<string | null>(null);
    const [problem, setProblem] = useState(false);
    const grund = (fehler: string | null) => {
        if (fehler && errorTexts && Object.hasOwn(errorTexts, fehler)) return errorTexts[fehler];
        return fehler && Object.hasOwn(FEHLER, fehler) ? FEHLER[fehler]() : tr('Der Versand ist gescheitert. Einzelheiten kennt der Betrieb.');
    };
    const zeit = (wert: string) => serverTimeText(wert, storedIn) ?? tr('unbekannt');
    const mitAdresse = data?.empfaenger === true;
    const zeilen = useMemo<Versand[]>(
        () =>
            (data?.versendet ?? []).map((m) => {
                const ok = m.ergebnis === 'sent';
                return { id: String(m.id), zeit: zeit(m.am), am: m.am, art: m.art, an: mitAdresse ? empfaenger(m.an) : '', ok, weg: m.weg || '–', grund: ok ? '' : grund(m.fehler) };
            }),
        [data, mitAdresse, storedIn, errorTexts, sprache],
    );
    const spalten = useMemo<DataColumn<Versand>[]>(
        () => [
            { key: 'art', label: tr('Mail'), card: 'title' },
            {
                key: 'ok',
                label: tr('Ergebnis'),
                wrap: true,
                sortValue: (m) => (m.ok ? tr('versandt') : tr('gescheitert')),
                cell: (m) => (
                    <span className="grid justify-items-start gap-1">
                        <Badge variant={m.ok ? 'success' : 'destructive'} colored>
                            {m.ok ? <SuccessSymbol /> : <ErrorSymbol />} {m.ok ? tr('versandt') : tr('gescheitert')}
                        </Badge>
                        {m.grund && <span className="text-muted-foreground">{m.grund}</span>}
                    </span>
                ),
            },
            ...(mitAdresse ? ([{ key: 'an', label: tr('Empfänger'), wrap: true }] satisfies DataColumn<Versand>[]) : []),
            { key: 'weg', label: tr('Verbindung') },
            { key: 'zeit', label: tr('Zeitpunkt'), sortValue: (m) => m.am },
        ],
        [mitAdresse, sprache],
    );

    if (loadProblem || missing || !data)
        return (
            <div data-edx="core-mail-protokoll" data-slot="mail-log" className={className}>
                {loadProblem ? (
                    <Alert
                        variant="destructive"
                        title={tr('Mail-Protokoll nicht verfügbar')}
                        action={
                            onReload && (
                                <Button variant="outline" size="sm" onClick={onReload}>
                                    {tr('Nochmals versuchen')}
                                </Button>
                            )
                        }
                    >
                        {tr('Das Protokoll liess sich nicht laden. Bitte später nochmals versuchen.')}
                    </Alert>
                ) : missing ? (
                    <Alert title={tr('Kein Mail-Protokoll eingerichtet')}>{tr('Dieses Modul zeichnet den Versand nicht auf.')}</Alert>
                ) : (
                    <p role="status" className="text-sm text-muted-foreground">
                        {tr('Mail-Protokoll wird geladen')}
                    </p>
                )}
            </div>
        );

    const erneut = async (uuid: string) => {
        if (sendet) return;
        setSendet(uuid);
        setProblem(false);
        try {
            await onRetry?.(uuid);
        } catch {
            setProblem(true);
        } finally {
            setSendet(null);
        }
    };
    return (
        <div data-edx="core-mail-protokoll" data-slot="mail-log" className={cn('grid min-w-0 grid-cols-1 gap-6', className)}>
            <div className="grid max-w-prose gap-1 text-sm text-muted-foreground">
                <p>{tr('Das Protokoll enthält weder Inhalt noch Betreff. Einträge zu versandten Mails werden spätestens nach {0} Tagen gelöscht.', retentionDays)}</p>
                {!mitAdresse && (
                    <p className="flex items-start gap-2">
                        <EyeOffSymbol className="mt-0.5 size-4 shrink-0" />
                        {tr('Die Empfänger sind ausgeblendet. Sie zu sehen braucht ein eigenes Recht.')}
                    </p>
                )}
            </div>
            <div role="alert" className="empty:hidden">
                {problem && <Alert variant="destructive">{tr('Das hat nicht geklappt. Es hat sich nichts geändert.')}</Alert>}
            </div>
            <Bereich H={H} titel={tr('Gescheitert')} anzahl={data.fehlgeschlagen.length} leer={tr('Keine gescheiterten Mails.')}>
                {data.fehlgeschlagen.map((m) => (
                    <li key={m.uuid} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 p-3">
                        <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
                            <p className="font-medium break-words">{m.art}</p>
                            <p className="flex items-start gap-1.5">
                                <ErrorSymbol className="mt-0.5 size-4 shrink-0 text-destructive-foreground" />
                                <span className="min-w-0">{grund(m.fehler)}</span>
                            </p>
                            <p className="text-muted-foreground">{zeit(m.am)}</p>
                        </div>
                        {(onRetry || onDiscard) && (
                            <div className="flex flex-wrap gap-2">
                                {onRetry && (
                                    <Button variant="outline" size="sm" icon={<RefreshSymbol />} loading={sendet === m.uuid} aria-label={tr('Erneut senden: {0}, {1}', m.art, zeit(m.am))} onClick={() => void erneut(m.uuid)}>
                                        {tr('Erneut senden')}
                                    </Button>
                                )}
                                {onDiscard && (
                                    <Button variant="ghost" size="sm" icon={<TrashSymbol />} aria-label={tr('Verwerfen: {0}, {1}', m.art, zeit(m.am))} onClick={() => setVerwerfen(m)}>
                                        {tr('Verwerfen')}
                                    </Button>
                                )}
                            </div>
                        )}
                    </li>
                ))}
            </Bereich>
            <Bereich H={H} titel={tr('Wartend')} anzahl={data.wartend.length} leer={tr('Keine Mails in der Warteschlange.')}>
                {data.wartend.map((m) => (
                    <li key={m.id} className="grid gap-0.5 p-3">
                        <p className="font-medium break-words">{m.art}</p>
                        <p className="flex items-start gap-1.5 text-muted-foreground">
                            <ClockSymbol className="mt-0.5 size-4 shrink-0" />
                            <span className="min-w-0">
                                {m.versuche === 1 ? tr('1 Versuch bisher, nächster {0}', zeit(m.naechster)) : m.versuche > 1 ? tr('{0} Versuche bisher, nächster {1}', m.versuche, zeit(m.naechster)) : tr('Versand ab {0}', zeit(m.naechster))}
                            </span>
                        </p>
                    </li>
                ))}
            </Bereich>
            <section className="grid min-w-0 grid-cols-1 gap-2">
                <H className="text-base font-semibold">{tr('Zuletzt versandt')}</H>
                {zeilen.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tr('Noch keine Mails protokolliert.')}</p>
                ) : (
                    <DataTable key={String(mitAdresse)} caption={tr('Zuletzt versandt')} columns={spalten} rows={zeilen} exportable={false} searchable={false} filterable={false} columnPicker={false} scroll="page" />
                )}
            </section>
            <AlertDialog
                open={verwerfen !== null}
                onOpenChange={(o) => !o && setVerwerfen(null)}
                title={tr('«{0}» verwerfen?', verwerfen?.art ?? '')}
                description={tr('Die Mail wird nicht mehr gesendet. Das lässt sich nicht rückgängig machen.')}
                confirmLabel={tr('Verwerfen')}
                onConfirm={() => (verwerfen ? onDiscard?.(verwerfen.uuid) : undefined)}
            />
        </div>
    );
}

function Bereich({ H, titel, anzahl, leer, children }: { H: 'h3'; titel: string; anzahl: number; leer: string; children: ReactNode }) {
    return (
        <section className="grid gap-2">
            <H className="text-base font-semibold">
                {titel} ({anzahl})
            </H>
            {anzahl === 0 ? <p className="text-sm text-muted-foreground">{leer}</p> : <ul className="divide-y divide-border rounded-lg border border-border bg-card text-sm">{children}</ul>}
        </section>
    );
}
