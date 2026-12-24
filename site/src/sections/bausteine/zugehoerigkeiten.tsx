import { useState } from 'react';
import { Memberships, type MembershipRequest, type MembershipResult, type MembershipsData } from '../../../../src/components/memberships';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Zugehörigkeiten und Übersicht der Organisation (#255): erfundene Personen, Rollen und Schule. */

const DATEN: MembershipsData = {
    organization: { name: 'Schule Beispiel' },
    proposals: [
        { id: 'v1', name: 'Person Muster D', email: null, login: 'edulog', source: 'edulog', role: 'member', proposed_at: '2026-12-21', expires_at: '2027-01-20', actions: ['confirm', 'reject'] },
        { id: 'v2', name: 'Person Muster E', email: 'muster.e@schule.example', login: 'school_account', source: 'request', role: 'member', proposed_at: '2026-12-22', expires_at: '2027-01-21', actions: ['confirm', 'reject'] },
        { id: 'v3', name: 'Person Muster F', email: null, login: 'edulog', source: 'edulog', role: 'admin', proposed_at: '2026-12-23', expires_at: '2027-01-22', actions: ['confirm', 'reject'] },
    ],
    members: [
        {
            id: 'm1', name: 'Person Muster A', email: null, login: 'passkey', self: true, role: 'admin', admin_pending: false, since: '2026-08-01', until: null, granted_by: 'Betrieb EduKSX', actions: [],
            roles: [],
        },
        {
            id: 'm2', name: 'Person Muster B', email: null, login: 'edulog', self: false, role: 'member', admin_pending: true, since: '2026-08-17', until: null, granted_by: 'Person Muster A', actions: ['revoke'],
            roles: [
                { role: 'editor', name: 'Redaktion', state: 'active', valid_from: '2026-08-17', valid_until: null, granted_by: 'Person Muster A' },
                { role: 'subject_lead', name: 'Fachleitung', state: 'pending', valid_from: null, valid_until: '2027-07-31', granted_by: null },
            ],
        },
        {
            id: 'm3', name: 'Person Muster C', email: null, login: 'school_account', self: false, role: 'member', admin_pending: false, since: '2026-10-01', until: '2027-07-31', granted_by: 'Person Muster A', actions: ['revoke'],
            roles: [{ role: 'moderator', name: 'Moderation', state: 'suspended', valid_from: '2026-10-01', valid_until: '2027-07-31', granted_by: 'Person Muster A' }],
        },
    ],
};

const warten = () => new Promise((fertig) => window.setTimeout(fertig, 400));

function Ablauf() {
    const [data, setData] = useState(DATEN);
    const [result, setResult] = useState<MembershipResult | null>(null);
    const ausfuehren = async (r: MembershipRequest) => {
        setResult(null);
        await warten();
        const v = data.proposals.find((p) => p.id === r.id);
        const rest = data.proposals.filter((p) => p.id !== r.id);
        if (r.action === 'confirm' && v) {
            const neu = { id: `m-${v.id}`, name: v.name, email: v.email, login: v.login, self: false, role: 'member' as const, admin_pending: r.role === 'admin', since: '2026-12-24', until: null, granted_by: 'Person Muster A', roles: [], actions: ['revoke' as const] };
            setData({ ...data, proposals: rest, members: [...data.members, neu] });
            setResult(r.role === 'admin' ? 'requested' : 'confirmed');
        } else if (r.action === 'reject') {
            setData({ ...data, proposals: rest });
            setResult('rejected');
        } else {
            setData({ ...data, members: data.members.filter((m) => m.id !== r.id) });
            setResult('revoked');
        }
    };
    return <Memberships data={data} level={3} onAction={ausfuehren} result={result} onDismissResult={() => setResult(null)} />;
}

export function ZugehoerigkeitenSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Vorschläge und Übersicht">
                        <Ablauf />
                    </Example>
                    <Example label="Abgewiesen: letzte Admin-Person">
                        <Memberships
                            data={{ ...DATEN, members: [{ ...DATEN.members[0]!, id: 'm9', name: 'Person Muster G', self: false, actions: ['revoke'] }] }}
                            sections={['members']}
                            level={3}
                            onAction={async () => {
                                await warten();
                                return 'last_admin';
                            }}
                        />
                    </Example>
                    <Example label="Leer: keine Vorschläge, keine Personen">
                        <Memberships data={{ ...DATEN, proposals: [], members: [] }} level={3} onAction={async () => 'not_possible'} />
                    </Example>
                    <Example label="Fehler: Ident nicht erreichbar">
                        <Memberships data={null} loadProblem="unavailable" onRetry={() => {}} level={3} onAction={async () => 'unavailable'} />
                    </Example>
                </div>
            }
            code={`
import { Memberships } from '@eduksx/ui/experimental';

// data: genau eine Organisation. onAction: Schritt ausführen; verlangt Ident eine frische Anmeldung, Seite wechseln
<Memberships
    data={zugehoerigkeiten}
    loadProblem={fehler}
    onRetry={neuLaden}
    result={ausgang}
    onAction={async (anfrage) => (await ausfuehren(anfrage)).problem}
    toolbar={<Suche />}
/>
`}
            pruefen={[
                'Bestätigen: «Mitglied» ist vorgewählt; «Admin» wird ein Antrag mit zweiter Person',
                'Ablehnen und Entziehen: Der Dialog nennt die Folge, der Knopf ist rot',
                'Eigene Person: kein Knopf, dafür ein Hinweis',
                'Alles mit Tastatur; jeder Knopf nennt für Bildschirmleser die Person',
                'Nie sichtbar: Kennung des Anbieters, Anmeldezeit, andere Schulen; E-Mail nur bei gleichnamigen Personen',
            ]}
        />
    );
}
