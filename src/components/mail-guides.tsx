import { useId, type ReactNode } from 'react';
import { tr, tx, useUiLanguage } from '../lib/i18n';
import { CodeBlock } from './code-block';
import { Collapsible } from './toggle';

/*
 * Anleitungen zum Einrichten des E-Mail-Versands (#518), direkt in `MailConnections`: Microsoft 365 (Graph, Senden
 * nur aus dem Absenderpostfach, oder mit angemeldetem Versandkonto, #522) und Infomaniak (SMTP). Allgemein für alle Module, ohne Angaben einzelner Schulen.
 * Beim Ändern der Befehle gilt die Anleitung von Microsoft (Link unten).
 */

export type MailGuideKind = 'microsoft' | 'microsoft-account' | 'infomaniak';

const INFOMANIAK_HOST = 'mail.infomaniak.com';
const MICROSOFT_RBAC = 'https://learn.microsoft.com/exchange/permissions-exo/application-rbac';

/** Passende Anleitung zu den Angaben im Formular, sonst null. */
export function mailGuideFor(provider: string, host: string, authMethod?: 'app' | 'account'): MailGuideKind | null {
    if (provider === 'microsoft') return authMethod === 'account' ? 'microsoft-account' : 'microsoft';
    return provider === 'smtp' && host.trim().toLowerCase() === INFOMANIAK_HOST ? 'infomaniak' : null;
}

const scopeCommands = () => `Connect-ExchangeOnline

New-ServicePrincipal -AppId "<${tr('Client-ID')}>" -ObjectId "<${tr('Objekt-ID')}>" -DisplayName "EduKSX Mail"

New-ManagementScope -Name "EduKSX Mail Absender" \`
  -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'noreply@schule.example'"

New-ManagementRoleAssignment -App "<${tr('Client-ID')}>" -Role "Application Mail.Send" \`
  -CustomResourceScope "EduKSX Mail Absender"`;

const checkCommands = () => `Test-ServicePrincipalAuthorization -Identity "<${tr('Client-ID')}>" -Resource "noreply@schule.example"
Test-ServicePrincipalAuthorization -Identity "<${tr('Client-ID')}>" -Resource "<${tr('anderes Postfach')}>"`;

const C = ({ children }: { children: ReactNode }) => <code translate="no" className="font-mono text-xs break-all">{children}</code>;

function Steps({ label, children }: { label: string; children: ReactNode }) {
    const id = useId();
    return (
        <div className="grid grid-cols-1 gap-2">
            <p id={id} className="font-medium">{label}</p>
            <ol aria-labelledby={id} className="grid list-decimal grid-cols-1 gap-2 pl-5">{children}</ol>
        </div>
    );
}

function MicrosoftGuide() {
    return (
        <div className="grid grid-cols-1 gap-4">
            <Steps label={tr('In Microsoft 365 (Informatik der Schule)')}>
                <li>{tx('Ein freigegebenes Postfach als Absender anlegen, z. B. {0}.', <C>noreply@schule.example</C>)}</li>
                <li>{tr('In Entra ID eine App registrieren, nur für den eigenen Mandanten und ohne Umleitungsadresse.')}</li>
                <li>{tx('In Entra ID die Berechtigung {0} nicht erteilen. Sie gälte für alle Postfächer und hebt die Beschränkung im nächsten Schritt auf.', <C>Mail.Send</C>)}</li>
                <li>
                    {tr('In Exchange Online PowerShell das Senden auf das Absenderpostfach beschränken. Nötig ist die Rolle «Organization Management». Die Objekt-ID steht in Entra ID unter «Unternehmensanwendungen», nicht unter «App-Registrierungen».')}
                    <CodeBlock className="mt-2" language="PowerShell" title={tr('Senden beschränken')} code={scopeCommands()} />
                </li>
                <li>
                    {tx('Prüfen: {0} muss beim Absenderpostfach {1} sein, bei jedem anderen Postfach {2}.', <C>InScope</C>, <C>True</C>, <C>False</C>)}
                    <CodeBlock className="mt-2" language="PowerShell" title={tr('Beschränkung prüfen')} code={checkCommands()} />
                </li>
                <li>{tr('Ein Clientgeheimnis erstellen und das Ablaufdatum im Kalender eintragen. Nach Ablauf werden keine E-Mails mehr verschickt.')}</li>
            </Steps>
            <Steps label={tr('Hier im Formular')}>
                <li>{tr('Vorlage «Microsoft 365» wählen.')}</li>
                <li>{tr('Mandant: Verzeichnis-ID (Mandant) der App-Registrierung.')}</li>
                <li>{tr('Client-ID: Anwendungs-ID (Client) der App-Registrierung.')}</li>
                <li>{tr('Client-Secret: Wert des Clientgeheimnisses, nicht dessen ID. Entra ID zeigt ihn nur einmal an. Nie per E-Mail, Chat oder Ticket weitergeben.')}</li>
                <li>{tr('Absender: Adresse des freigegebenen Postfachs.')}</li>
                <li>{tr('Speichern und eine Testmail senden. Bis die Berechtigung wirkt, können bis zu 2 Stunden vergehen.')}</li>
            </Steps>
            <p>{tr('Gesendete E-Mails liegen im Absenderpostfach unter «Gesendete Elemente». Die Schule legt fest, wer Zugriff hat und wann gelöscht wird.')}</p>
            <p>
                <a className="text-link underline" href={MICROSOFT_RBAC} target="_blank" rel="noreferrer">
                    {tr('Anleitung von Microsoft zur Beschränkung')} <span className="sr-only">{tr('(öffnet in neuem Tab)')}</span>
                </a>
            </p>
        </div>
    );
}

function MicrosoftAccountGuide({ sharedApp }: { sharedApp: boolean }) {
    return (
        <div className="grid grid-cols-1 gap-4">
            <Steps label={tr('In Microsoft 365 (Informatik der Schule)')}>
                <li>{tx('Ein eigenes Konto mit Postfach nur für den Versand anlegen, z. B. {0}. Ein freigegebenes Postfach oder ein Alias genügt nicht.', <C>noreply@schule.example</C>)}</li>
                <li>{tr('Das Konto schützen: eigenes, starkes Passwort und zweiter Faktor, Zugang nur für wenige Personen.')}</li>
                {sharedApp ? (
                    <li>{tr('Die App-Registrierung stellt der Betrieb. Eine eigene ist nur nötig, wenn die Schule das verlangt.')}</li>
                ) : (
                    <>
                        <li>{tr('In Entra ID eine App nur für diesen Zweck und nur für den eigenen Mandanten registrieren, Plattform «Web», mit der Umleitungs-URI aus dem Formular.')}</li>
                        <li>{tx('Die delegierte Berechtigung {0} von Microsoft Graph hinzufügen, nicht die Anwendungsberechtigung. Sie gälte für alle Postfächer.', <C>Mail.Send</C>)}</li>
                        <li>{tr('Ein Clientgeheimnis erstellen und das Ablaufdatum im Kalender eintragen. Nach Ablauf werden keine E-Mails mehr verschickt.')}</li>
                        <li>{tr('In Entra ID bei der Unternehmensanwendung «Zuweisung erforderlich» einschalten und nur das Versandkonto und den zustimmenden Admin zuweisen.')}</li>
                    </>
                )}
            </Steps>
            <Steps label={tr('Hier im Formular')}>
                <li>{tr('Vorlage «Microsoft 365» wählen, dann «Mit dem Versandkonto anmelden».')}</li>
                {!sharedApp && <li>{tr('Mandant, Client-ID und Client-Secret der App-Registrierung eintragen.')}</li>}
                <li>{tr('Absender: Adresse des Versandkontos.')}</li>
                <li>{tr('Speichern, «Mit Microsoft anmelden» und bei Microsoft das Versandkonto wählen. Verlangt Microsoft 365 die Zustimmung eines Admins, «Als Microsoft-Admin zustimmen» ankreuzen.')}</li>
                <li>{tr('Eine Testmail senden.')}</li>
            </Steps>
            <p>{tr('Nach 90 Tagen ohne Versand läuft die Anmeldung ab. Sie endet auch, wenn jemand die Sitzungen des Kontos widerruft oder ein Admin das Passwort im Microsoft 365 Admin Center zurücksetzt. Ändert das Konto sein Passwort selbst, bleibt sie gültig. Bei Verdacht auf Missbrauch in Entra ID die Sitzungen des Versandkontos widerrufen und hier neu anmelden.')}</p>
            <p>{tr('Gesendete E-Mails liegen im Absenderpostfach unter «Gesendete Elemente». Die Schule legt fest, wer Zugriff hat und wann gelöscht wird.')}</p>
        </div>
    );
}

function InfomaniakGuide() {
    return (
        <div className="grid grid-cols-1 gap-4">
            <Steps label={tr('Bei Infomaniak')}>
                <li>{tx('Im Manager ein eigenes Postfach für den Versand anlegen, z. B. {0}, mit einem eigenen, starken Passwort.', <C>noreply@schule.example</C>)}</li>
                <li>{tr('Liegt die Domain nicht bei Infomaniak: SPF und DKIM für Infomaniak beim DNS-Anbieter eintragen, sonst können E-Mails im Spam landen.')}</li>
            </Steps>
            <Steps label={tr('Hier im Formular')}>
                <li>{tx('Vorlage «Infomaniak» wählen. Sie setzt den Server {0}, Port 465 und SSL/TLS. Ist Port 465 gesperrt: Port 587 mit STARTTLS.', <C>{INFOMANIAK_HOST}</C>)}</li>
                <li>{tr('Benutzername: vollständige E-Mail-Adresse des Postfachs.')}</li>
                <li>{tr('Passwort: Passwort des Postfachs, nicht das der Anmeldung bei Infomaniak.')}</li>
                <li>{tr('Absender: dieselbe Adresse wie beim Benutzernamen.')}</li>
                <li>{tr('Speichern und eine Testmail senden.')}</li>
            </Steps>
        </div>
    );
}

const guideTitle = (kind: MailGuideKind) =>
    kind === 'microsoft' ? tr('Anleitung: Versand über Microsoft 365')
        : kind === 'microsoft-account' ? tr('Anleitung: Microsoft 365 mit angemeldetem Versandkonto')
            : tr('Anleitung: Versand über Infomaniak');

/** Aufklappbare Anleitung, zu Beginn geschlossen. `sharedApp`: Der Betrieb stellt die App-Registrierung. */
export function MailGuide({ kind, sharedApp = false }: { kind: MailGuideKind; sharedApp?: boolean }) {
    useUiLanguage();
    return (
        <div data-edx="core-mail" data-slot="mail-guide" className="min-w-0">
            <Collapsible title={guideTitle(kind)}>
                {kind === 'microsoft' ? <MicrosoftGuide /> : kind === 'microsoft-account' ? <MicrosoftAccountGuide sharedApp={sharedApp} /> : <InfomaniakGuide />}
            </Collapsible>
        </div>
    );
}
