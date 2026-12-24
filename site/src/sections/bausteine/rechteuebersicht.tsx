import { RightsOverview, type RightsOverviewData } from '../../../../src/components/rights-overview';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Rechteübersicht der Person (#262): erfundene Rollen und Schule, Form der Daten wie EduKSX-Core #506 und #509. */

const MITARBEITEND: RightsOverviewData = {
    session: 'full',
    organization: { name: 'Schule Beispiel' },
    basic_rights: ['Eigene Beiträge schreiben', 'Eigene Einstellungen ändern'],
    access_role: { name: 'Mitglied', description: 'Zugang ohne weitere Rechte' },
    roles: [
        { name: 'Redaktion', description: 'Prüft und veröffentlicht Beiträge', origin: 'ident', valid_from: '2026-08-01', valid_until: null, rights: ['Beiträge prüfen', 'Beiträge veröffentlichen', 'Kategorien pflegen'] },
        { name: 'Projektleitung', description: 'Leitet ein befristetes Projekt', origin: 'local', valid_from: '2027-02-01', valid_until: '2027-07-31', rights: ['Projekt bearbeiten'] },
        { name: 'Bildpflege', description: 'Pflegt die Bildersammlung', origin: 'module', valid_from: '2026-12-01', valid_until: '2027-07-31', rights: ['Bilder hochladen', 'Bilder löschen'] },
    ],
    inactive: [
        { name: 'Moderation', description: 'Moderiert Kommentare', reason: 'linked', since: '2026-12-23', valid_from: null, valid_until: null },
        { name: 'Stellvertretung', description: 'Vertritt die Redaktion', reason: 'expired', since: null, valid_from: '2026-08-01', valid_until: '2027-01-31' },
        { name: 'Archivpflege', description: 'Ordnet ältere Beiträge', reason: 'not_yet_valid', since: null, valid_from: '2027-08-01', valid_until: null },
    ],
    suspended: [{ name: 'Kursleitung', description: 'Leitet interne Kurse', since: '2027-01-04', until: '2027-01-29' }],
    available: [
        { name: 'Fachleitung', description: 'Betreut die Beiträge eines Fachs' },
        { name: 'Lektorat', description: 'Korrigiert Beiträge vor der Veröffentlichung', in_module: true },
    ],
    assigned_by: { office: 'ident', contact: { type: 'email', value: 'rechte@schule.example' } },
};

const NUR_EIGENES: RightsOverviewData = { ...MITARBEITEND, access_role: null, roles: [], inactive: [], suspended: [], available: [], assigned_by: null };

export function RechteuebersichtSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Mitarbeitende mit eigenen, ruhenden und weiteren Rollen">
                        <RightsOverview data={MITARBEITEND} level={3} />
                    </Example>
                    <Example label="Ohne Rolle, nur Grundrechte">
                        <RightsOverview data={NUR_EIGENES} level={3} />
                    </Example>
                    <Example label="Lokale Sitzung eines verknüpften Kontos">
                        <RightsOverview data={{ ...NUR_EIGENES, session: 'local_linked', organization: null }} identLoginHref="#rechteuebersicht" level={3} />
                    </Example>
                </div>
            }
            code={`
import { RightsOverview } from '@eduksx/ui/experimental';

// data: unverändert aus dem Baustein «Rechteübersicht» im EduKSX-Core, im Modul nichts nachrechnen oder ergänzen
<RightsOverview data={rechte} identLoginHref="/anmelden/ident" />
`}
            pruefen={[
                'Eigene, ruhende und ausgegraute Rollen sind ohne Farbe unterscheidbar (Text, Symbol, gestrichelter Rand)',
                'Rechte je Rolle mit Tab und Eingabetaste auf- und zuklappen; der Knopf nennt die Rolle',
                'Im Modul ausgesetzte Rolle: Datum, Ende und Stelle, kein Grund und kein Name',
                'Ausgegraute Rollen nennen die Stelle, nie eine Person, und haben keinen Knopf «beantragen»',
                'Verknüpftes Konto in lokaler Sitzung: nur Hinweis und Grundrechte',
            ]}
        />
    );
}
