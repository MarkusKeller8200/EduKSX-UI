import { useState } from 'react';
import { AccessRequests, type AccessRequest, type AccessRequestDecision, type AccessRequestResult, type AccessRequestsData } from '../../../../src/components/access-requests';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Anträge mit zweiter Person (#255): erfundene Personen, Rollen und Schule. */

const antrag = (a: Partial<AccessRequest> & Pick<AccessRequest, 'id' | 'person'>): AccessRequest => ({
    kind: 'assign', person_self: false, role: null, description: null, scope: null, valid_from: null, valid_until: null, requested_by: 'Person Muster B', requested_self: false,
    requested_at: '2026-12-22', expires_at: '2027-01-21', approve_from: null, holders: null, actions: ['approve', 'reject'], ...a,
});

const DATEN: AccessRequestsData = {
    organization: { name: 'Schule Beispiel' },
    second_person_available: true,
    requests: [
        antrag({ id: 'a1', person: 'Person Muster C', role: 'Schulverwaltung', description: 'Bearbeitet Personalien der Lernenden.', scope: 'Schulhaus Muster', valid_from: '2027-01-05', valid_until: '2027-07-31' }),
        antrag({ id: 'a2', person: 'Person Muster D', role: 'Datenschutz', description: 'Liest das Sicherheitsprotokoll und setzt einen Halt.', valid_until: '2027-07-31', holders: ['Person Muster E', 'Person Muster F'] }),
        antrag({ id: 'a3', person: 'Person Muster G', kind: 'admin', approve_from: '2026-12-29', actions: ['reject'] }),
        antrag({ id: 'a5', person: 'Fachbereich Lernende', kind: 'mapping', role: 'EduKSX-Registry: Personalien bearbeiten', description: 'Personalien lesen und ändern.' }),
        antrag({ id: 'a6', person: '', kind: 'invite_list', scope: 'Lehrperson', people: Array.from({ length: 62 }, (_, i) => `person-${i + 1}@schule.example`) }),
        antrag({ id: 'a7', person: '', kind: 'revoke_list', people: ['Person Muster I', 'Person Muster J', 'Person Muster K', 'Person Muster L', 'Person Muster M', 'Person Muster N'] }),
        antrag({ id: 'a4', person: 'Person Muster H', kind: 'suspend', role: 'Redaktion', valid_from: '2027-01-05', valid_until: '2027-04-30', requested_by: 'Person Muster A', requested_self: true, actions: ['withdraw'] }),
    ],
};

const warten = () => new Promise((fertig) => window.setTimeout(fertig, 400));

function Ablauf() {
    const [data, setData] = useState(DATEN);
    const [result, setResult] = useState<AccessRequestResult | null>(null);
    const ausfuehren = async (d: AccessRequestDecision) => {
        setResult(null);
        await warten();
        setData({ ...data, requests: data.requests.filter((r) => r.id !== d.id) });
        setResult(({ approve: 'approved', reject: 'rejected', withdraw: 'withdrawn' } as const)[d.action]);
    };
    return <AccessRequests data={data} level={3} onAction={ausfuehren} result={result} onDismissResult={() => setResult(null)} />;
}

export function AntraegeSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Zu entscheiden und eigener Antrag">
                        <Ablauf />
                    </Example>
                    <Example label="Zweite Person fehlt">
                        <AccessRequests
                            data={{ ...DATEN, second_person_available: false, requests: [antrag({ id: 'b1', person: 'Person Muster C', role: 'Schulverwaltung', requested_by: 'Person Muster A', requested_self: true, actions: ['withdraw'] })] }}
                            level={3}
                            onAction={async () => {
                                await warten();
                                return 'changed';
                            }}
                        />
                    </Example>
                    <Example label="Leer: keine Anträge">
                        <AccessRequests data={{ ...DATEN, requests: [] }} level={3} onAction={async () => 'not_possible'} />
                    </Example>
                    <Example label="Fehler: Ident nicht erreichbar">
                        <AccessRequests data={null} loadProblem="unavailable" onRetry={() => {}} level={3} onAction={async () => 'unavailable'} />
                    </Example>
                </div>
            }
            code={`
import { AccessRequests } from '@eduksx/ui/experimental';

// data: genau eine Organisation. onAction: Schritt ausführen; verlangt Ident eine frische Anmeldung, Seite wechseln
<AccessRequests
    data={antraege}
    loadProblem={fehler}
    onRetry={neuLaden}
    result={ausgang}
    onAction={async (entscheid) => (await ausfuehren(entscheid)).problem}
/>
`}
            pruefen={[
                'Eigener Antrag und Antrag zum eigenen Konto: kein «Bestätigen» und kein «Ablehnen»',
                '«Datenschutz»: Der Dialog nennt, wer das Recht schon hat, und verlangt den Haken',
                'Ganze Listen («62 Einladungen», «6 Personen»): Der Dialog zeigt, wen es betrifft',
                'Wartefrist: Datum statt «Bestätigen»',
                'Ohne zweite Person bleibt der Antrag offen, mit Hinweis',
                'Alles mit Tastatur; jeder Knopf nennt für Bildschirmleser Person und Rolle',
            ]}
        />
    );
}
