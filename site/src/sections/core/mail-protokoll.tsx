import { useState } from 'react';
import { MailLog, type MailLogData } from '../../../../src/components/mail-log';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { Verbindlichkeit } from './verbindlichkeit';

/* Mail-Protokoll (#509): alles erfunden, nichts wird gesendet. */

const PROTOKOLL: MailLogData = {
    empfaenger: true,
    wartend: [{ id: 41, art: 'Einladung', versuche: 1, angelegt: '2027-03-16T09:10:00+01:00', naechster: '2027-03-16T09:25:00+01:00' }],
    fehlgeschlagen: [
        { uuid: 'beispiel-1', art: 'Erinnerung an offene Aufgaben', fehler: 'TransportException', am: '2027-03-16 08:00:00' },
        { uuid: 'beispiel-2', art: 'Testmail', fehler: 'AuthenticationFailed', am: '2027-03-15 16:40:00' },
    ],
    versendet: [
        { id: 12, am: '2027-03-16 09:05:00', art: 'Einladung', an: 'm***@schule.example', ergebnis: 'sent', weg: 'Schule', fehler: null },
        { id: 11, am: '2027-03-15 16:40:00', art: 'Testmail', an: '–', ergebnis: 'failed', weg: 'Microsoft 365', fehler: 'AuthenticationFailed' },
        { id: 10, am: '2027-03-15 10:12:00', art: 'Freigabe erteilt', an: 's***@schule.example, l***@schule.example', ergebnis: 'sent', weg: 'Schule', fehler: null },
    ],
};
const OHNE_RECHT: MailLogData = { ...PROTOKOLL, empfaenger: false, versendet: PROTOKOLL.versendet.map(({ an: _, ...m }) => m) };

export function CoreMailProtokollSeite() {
    const [daten, setDaten] = useState(PROTOKOLL);
    const weg = (uuid: string) => setDaten((d) => ({ ...d, fehlgeschlagen: d.fehlgeschlagen.filter((m) => m.uuid !== uuid) }));
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="freiwillig" />
                    <Example label="Mit dem Recht, Empfänger zu sehen (zum Bedienen)">
                        <MailLog
                            data={daten}
                            onRetry={(uuid) => {
                                const m = daten.fehlgeschlagen.find((f) => f.uuid === uuid);
                                weg(uuid);
                                if (m) setDaten((d) => ({ ...d, wartend: [...d.wartend, { id: d.wartend.length + 100, art: m.art, versuche: 0, angelegt: m.am, naechster: '2027-03-16T09:30:00+01:00' }] }));
                            }}
                            onDiscard={weg}
                        />
                    </Example>
                    <Example label="Ohne dieses Recht, nur ansehen">
                        <MailLog data={OHNE_RECHT} />
                    </Example>
                    <Example label="Nicht eingerichtet">
                        <MailLog data={null} missing />
                    </Example>
                </div>
            }
            code={`
import { MailLog } from '@eduksx/ui/experimental';

// Daten aus EduKSX-Core: MailLog::overview(), auf der Seite «E-Mail» mail.log. null = kein Protokoll eingerichtet.
// Empfänger liefert der Core nur mit dem Recht mail_recipients.read; es gehört nie zu administration.access.
// Aktionen nur mit eigenem Recht übergeben; der Server prüft Konto und Datensatz vor dem Wiederholen (E3-7).
<MailLog
    data={mail.log}
    missing={mail.log === null}
    onRetry={darfVerwalten ? (uuid) => erneutSenden(uuid) : undefined}
    onDiscard={darfVerwalten ? (uuid) => verwerfen(uuid) : undefined}
    storedIn="Europe/Zurich"   // app.timezone des Moduls
/>
`}
            pruefen={[
                'Ohne das Recht steht nirgends eine Adresse, ein Satz sagt warum',
                'Jede gescheiterte Mail nennt einen verständlichen Grund, nie einen Fehlerschlüssel',
                '«Erneut senden» verschiebt die Mail zu «Wartend»; «Verwerfen» fragt zuerst nach',
                'Handy: versandte Mails als Karten, Knöpfe gut zu treffen',
            ]}
        />
    );
}
