import { useState } from 'react';
import { RoleAssignments, type AssignmentRequest, type AssignmentResult, type RoleAssignmentsData } from '../../../../src/components/role-assignments';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Rollen im Modul vergeben (#264): erfundene Personen, Rollen und Schule. Ident ist nur nachgestellt. */

const DATEN: RoleAssignmentsData = {
    organization: { name: 'Schule Beispiel' },
    review_pending: false,
    limits: { earliest_end: '2027-01-15', assign_until: '2028-01-14', suspend_alone_until: '2027-02-13', suspend_until: '2027-04-14' },
    contact: { type: 'email', value: 'rechte@schule.example' },
    assignable_roles: [
        { role: 'project_lead', name: 'Projektleitung', description: 'Leitet ein befristetes Projekt', second_person: false },
        { role: 'subject_lead', name: 'Fachleitung', description: 'Betreut die Beiträge eines Fachs', second_person: true },
    ],
    people: [
        {
            id: 'p1',
            name: 'Person Muster A',
            self: false,
            assignable: ['subject_lead'],
            roles: [
                {
                    role: 'editor',
                    name: 'Redaktion',
                    description: 'Prüft und veröffentlicht Beiträge',
                    sources: [{ origin: 'function', valid_from: '2026-08-01', valid_until: null }],
                    state: 'active',
                    pending: null,
                    suspension: null,
                    actions: ['suspend'],
                },
                {
                    role: 'project_lead',
                    name: 'Projektleitung',
                    description: 'Leitet ein befristetes Projekt',
                    sources: [{ origin: 'module', valid_from: '2026-12-01', valid_until: '2027-07-31' }],
                    state: 'active',
                    pending: null,
                    suspension: null,
                    actions: ['revoke', 'suspend'],
                },
            ],
        },
        {
            id: 'p2',
            name: 'Person Muster B',
            self: false,
            assignable: ['project_lead'],
            roles: [
                {
                    role: 'moderator',
                    name: 'Moderation',
                    description: 'Moderiert Kommentare',
                    sources: [{ origin: 'function', valid_from: '2026-08-01', valid_until: null }],
                    state: 'suspended',
                    pending: null,
                    suspension: { since: '2027-01-04', until: '2027-01-29' },
                    actions: ['resume'],
                },
                {
                    role: 'subject_lead',
                    name: 'Fachleitung',
                    description: 'Betreut die Beiträge eines Fachs',
                    sources: [{ origin: 'module', valid_from: null, valid_until: '2027-07-31' }],
                    state: 'inactive',
                    pending: 'assign',
                    suspension: null,
                    actions: [],
                },
            ],
        },
        { id: 'p3', name: 'Person Muster C', self: false, assignable: ['project_lead', 'subject_lead'], roles: [] },
        {
            id: 'p5',
            name: 'Person Muster E',
            self: false,
            assignable: [],
            roles: [
                {
                    role: 'editor',
                    name: 'Redaktion',
                    description: 'Prüft und veröffentlicht Beiträge',
                    sources: [{ origin: 'function', valid_from: '2026-08-01', valid_until: null }],
                    state: 'active',
                    pending: 'suspend',
                    suspension: null,
                    actions: [],
                },
            ],
        },
        {
            id: 'p4',
            name: 'Person Muster D',
            self: true,
            assignable: [],
            roles: [
                {
                    role: 'editor',
                    name: 'Redaktion',
                    description: 'Prüft und veröffentlicht Beiträge',
                    sources: [{ origin: 'function', valid_from: '2026-08-01', valid_until: null }],
                    state: 'active',
                    pending: null,
                    suspension: null,
                    actions: [],
                },
            ],
        },
    ],
};

const warten = () => new Promise((fertig) => setTimeout(fertig, 600));
const AUSGANG: Record<AssignmentRequest['action'], AssignmentResult> = { assign: 'assigned', revoke: 'revoked', suspend: 'suspended', resume: 'resumed' };

/** Statt zu Ident zu wechseln, zeigt das Beispiel nach kurzer Zeit den Ausgang; die Daten bleiben unverändert. */
function Vergabe() {
    const [ausgang, setAusgang] = useState<AssignmentResult | null>(null);
    const [lauf, setLauf] = useState(0);
    return (
        <RoleAssignments
            key={lauf}
            data={DATEN}
            level={3}
            result={ausgang}
            onDismissResult={() => setAusgang(null)}
            onAction={async (anfrage) => {
                await warten();
                const zweitePerson = anfrage.action === 'assign' && DATEN.assignable_roles.some((r) => r.role === anfrage.role && r.second_person);
                setAusgang(zweitePerson ? 'requested' : AUSGANG[anfrage.action]);
                setLauf((n) => n + 1);
            }}
        />
    );
}

export function RollenvergabeSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Personen mit Rollen aus Funktion und Modul">
                        <Vergabe />
                    </Example>
                    <Example label="Abgewiesene Anfrage (jeder Schritt wird abgelehnt)">
                        <RoleAssignments
                            data={{ ...DATEN, people: DATEN.people.slice(2, 3) }}
                            level={3}
                            onAction={async () => {
                                await warten();
                                return 'not_possible';
                            }}
                        />
                    </Example>
                    <Example label="Sichtung ausstehend">
                        <RoleAssignments data={{ ...DATEN, review_pending: true, people: DATEN.people.slice(0, 1) }} level={3} onAction={async () => 'review_pending'} />
                    </Example>
                    <Example label="Leer: keine Person, keine Rolle freigegeben">
                        <RoleAssignments data={{ ...DATEN, people: [], assignable_roles: [] }} level={3} onAction={async () => 'not_possible'} />
                    </Example>
                    <Example label="Fehler: Ident nicht erreichbar">
                        <RoleAssignments data={null} loadProblem="unavailable" onRetry={() => {}} level={3} onAction={async () => 'unavailable'} />
                    </Example>
                </div>
            }
            code={`
import { RoleAssignments } from '@eduksx/ui/experimental';

// data: im Durchlauf von Ident geholt, im Modul nie speichern. onAction: Schritt anstossen, dann zu Ident wechseln
<RoleAssignments
    data={vergabe}
    loadProblem={fehler}
    onRetry={neuLaden}
    result={ausgang}
    onAction={async (anfrage) => {
        const antwort = await schrittAnstossen(anfrage);
        if (antwort.problem) return antwort.problem;
        window.location.assign(antwort.identUrl);
    }}
/>
`}
            pruefen={[
                'Alle Schritte mit Tastatur: Dialog öffnen, ausfüllen, mit Esc schliessen, Fokus zurück auf dem Knopf',
                'Jeder Knopf nennt für Bildschirmleser Rolle und Person',
                'Rolle aus einer Funktion hat keinen Knopf «Entziehen»; die eigene Person hat gar keine Knöpfe',
                'Abgewiesene Anfrage: Der Dialog bleibt offen und nennt den Ausweg, keinen technischen Grund',
                'Ident nicht erreichbar: keine Liste, nur Hinweis und «Erneut versuchen»',
            ]}
        />
    );
}
