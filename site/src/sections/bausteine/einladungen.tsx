import { useState } from 'react';
import { Invitations, type InvitationRequest, type InvitationResult, type InvitationsData } from '../../../../src/components/invitations';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Einladungen (#255): erfundene Personen, Adressen und Schule. */

const DATEN: InvitationsData = {
    organization: { name: 'Schule Beispiel' },
    can_invite: true,
    groups: [
        { id: 'teacher', name: 'Lehrperson' },
        { id: 'administration', name: 'Verwaltung' },
        { id: 'employee', name: 'Mitarbeitende' },
        { id: 'board_member', name: 'Behördenmitglied' },
    ],
    roles: [
        { id: 'glossary.editor', name: 'Redaktion', module: 'EduKSX-Glossary' },
        { id: 'glossary.moderator', name: 'Moderation', module: 'EduKSX-Glossary' },
    ],
    open: [
        { id: 'e1', email: 'person-a@schule.example', group: 'Lehrperson', roles: ['Redaktion (EduKSX-Glossary)'], sent_at: '2026-12-22', expires_at: '2027-01-05', invited_by: 'Person Muster B', actions: ['revoke'] },
        { id: 'e2', email: 'person-b@schule.example', group: 'Verwaltung', roles: [], sent_at: '2026-12-15', expires_at: '2026-12-29', invited_by: 'Person Muster B', actions: ['revoke'] },
        { id: 'e3', email: 'person-c@behoerde.example', group: 'Behördenmitglied', roles: [], sent_at: '2026-12-14', expires_at: '2026-12-28', invited_by: 'Person Muster A', actions: ['revoke'] },
    ],
    closed: [
        { id: 'c1', outcome: 'accepted', sent_at: '2026-12-12', closed_at: '2026-12-14', invited_by: 'Person Muster B' },
        { id: 'c2', outcome: 'awaiting_confirmation', sent_at: '2026-12-11', closed_at: '2026-12-13', invited_by: 'Person Muster A' },
        { id: 'c3', outcome: 'declined', sent_at: '2026-12-04', closed_at: '2026-12-05', invited_by: 'Person Muster B' },
        { id: 'c4', outcome: 'expired', sent_at: '2026-12-01', closed_at: '2026-12-15', invited_by: 'Person Muster A' },
    ],
};

const warten = () => new Promise((fertig) => window.setTimeout(fertig, 400));

function Ablauf() {
    const [data, setData] = useState(DATEN);
    const [result, setResult] = useState<InvitationResult | null>(null);
    const handeln = async (schritt: InvitationRequest) => {
        setResult(null);
        await warten();
        if (schritt.action === 'revoke') {
            const e = data.open.find((i) => i.id === schritt.id);
            if (!e) return 'changed' as const;
            setData({ ...data, open: data.open.filter((i) => i !== e), closed: [{ id: e.id, outcome: 'revoked', sent_at: e.sent_at, closed_at: '2026-12-25', invited_by: e.invited_by }, ...data.closed] });
            setResult('revoked');
            return;
        }
        if (data.open.some((i) => i.email === schritt.email)) return 'already_invited' as const;
        const roles = data.roles.filter((r) => schritt.roles.includes(r.id)).map((r) => `${r.name} (${r.module})`);
        const group = data.groups.find((g) => g.id === schritt.group)?.name ?? '';
        setData({ ...data, open: [{ id: `n${data.open.length + data.closed.length}`, email: schritt.email, group, roles, sent_at: '2026-12-25', expires_at: '2027-01-08', invited_by: 'Person Muster A', actions: ['revoke'] }, ...data.open] });
        setResult('invited');
    };
    return <Invitations data={data} level={3} onAction={handeln} result={result} onDismissResult={() => setResult(null)} />;
}

export function EinladungenSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Offen und abgeschlossen">
                        <Ablauf />
                    </Example>
                    <Example label="Leer, Einladen wird abgewiesen">
                        <Invitations
                            data={{ ...DATEN, roles: [], open: [], closed: [] }}
                            level={3}
                            onAction={async () => {
                                await warten();
                                return 'already_member';
                            }}
                        />
                    </Example>
                    <Example label="Ohne Recht zum Einladen">
                        <Invitations data={{ ...DATEN, can_invite: false, open: DATEN.open.slice(0, 1).map((i) => ({ ...i, actions: [] })), closed: [] }} level={3} onAction={async () => 'not_possible'} />
                    </Example>
                    <Example label="Fehler: Ident nicht erreichbar">
                        <Invitations data={null} loadProblem="unavailable" onRetry={() => {}} level={3} onAction={async () => 'unavailable'} />
                    </Example>
                </div>
            }
            code={`
import { Invitations } from '@eduksx/ui/experimental';

// onAction: { action: 'invite', email, group, roles, no_pupil } oder { action: 'revoke', id }
<Invitations
    data={einladungen}
    loadProblem={fehler}
    onRetry={neuLaden}
    result={ausgang}
    onAction={async (schritt) => (await senden(schritt)).problem}
/>
`}
            pruefen={[
                'Einladen: Adresse, Gruppe und die Bestätigung «keine Lernenden» sind Pflicht; der Fokus springt zum ersten Fehler',
                'Lernende und Erziehungsberechtigte stehen nie zur Wahl',
                'Dieselbe Adresse zweimal einladen: Der Dialog bleibt mit den Eingaben offen und nennt den Ausweg',
                'Widerrufen: Die Einladung wechselt zu «Abgeschlossen», ihre Adresse ist weg',
                'Handy: jede Angabe trägt ihre Bezeichnung, nichts läuft seitlich hinaus',
            ]}
        />
    );
}
