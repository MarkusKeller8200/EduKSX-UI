import { OperatorDetails } from '../../../../src/components/operator-details';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seite «Angaben zur Betreiberin» (KONZEPT-BAUSTEINE §2.100). Alle Angaben sind erfunden. */

const ANGABEN = {
    name: 'Schule Musterwil',
    address: ['Schulstrasse 1', '8000 Musterwil'],
    contact: 'sekretariat@schule.example',
    privacyContact: ['Datenschutzstelle', 'datenschutz@schule.example'],
};

export function BetreiberinSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Alle Angaben">
                        <OperatorDetails operator={ANGABEN} />
                    </Example>
                    <Example label="Angaben fehlen">
                        <OperatorDetails operator={{ name: ANGABEN.name, contact: ANGABEN.contact }} missingHint="Die Administration trägt sie unter «Angaben der Schule» ein." />
                    </Example>
                    <Example label="Nur Datenschutz, eigene Bezeichnung">
                        <OperatorDetails operator={ANGABEN} fields={['name', 'privacyContact']} labels={{ name: 'Schule' }} />
                    </Example>
                </div>
            }
            code={`
import { OperatorDetails } from '@eduksx/ui/experimental';

// Die Angaben kommen aus den Einstellungen des Moduls, nie aus dem Code
<OperatorDetails
  operator={{ name, address: [strasse, ort], contact: email, privacyContact }}
  missingHint="Die Administration trägt sie unter «Angaben der Schule» ein."
/>

// Auf der Seite Datenschutz nur, was dort nötig ist
<OperatorDetails operator={operator} fields={['name', 'privacyContact']} />
`}
            pruefen={['Fehlt eine Angabe, nennt eine Warnung sie beim Namen', 'E-Mail-Adresse allein auf der Zeile öffnet das Mailprogramm', 'Handy: Bezeichnung über dem Wert, nichts scrollt seitlich', 'Impressum zeigt alle vier Angaben (GUIDELINE W8)']}
        />
    );
}
