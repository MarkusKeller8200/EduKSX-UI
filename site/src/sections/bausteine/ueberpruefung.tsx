import { useState } from 'react';
import { AccessReview, type AccessReviewData, type AccessReviewDecision, type AccessReviewResult, type ReviewItem } from '../../../../src/components/access-review';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Überprüfung der Zuweisungen (#255): erfundene Personen, Rollen und Schule. */

const zuweisung = (z: Partial<ReviewItem> & Pick<ReviewItem, 'id' | 'name'>): ReviewItem => ({
    kind: 'role', description: null, scope: null, privileged: false, valid_from: '2026-08-17', valid_until: null, granted_by: 'Person Muster A', state: 'open', decided_by: null, decided_at: null,
    blocked_from: '2027-03-02', extends_to: null, actions: ['confirm', 'decline'], ...z,
});

const DATEN: AccessReviewData = {
    organization: { name: 'Schule Beispiel' },
    due_at: '2027-01-31',
    progress: { decided: 2, total: 6 },
    people: [
        { id: 'p1', name: 'Person Muster A', self: true, items: [zuweisung({ id: 'z1', kind: 'membership', name: 'Admin', privileged: true, granted_by: 'Betrieb EduKSX', actions: [] })] },
        {
            id: 'p2', name: 'Person Muster B', self: false,
            items: [
                zuweisung({ id: 'z2', kind: 'membership', name: 'Mitglied', valid_until: '2027-07-31', extends_to: '2028-07-31' }),
                zuweisung({ id: 'z3', name: 'Schulverwaltung', description: 'Bearbeitet Personalien der Lernenden.', scope: 'Schulhaus Muster', privileged: true }),
            ],
        },
        {
            id: 'p3', name: 'Person Muster C', self: false,
            items: [
                zuweisung({ id: 'z4', kind: 'membership', name: 'Mitglied', state: 'confirmed', decided_by: 'Person Muster D', decided_at: '2026-12-21' }),
                zuweisung({ id: 'z5', name: 'Redaktion', state: 'declined', decided_by: 'Person Muster D', decided_at: '2026-12-21' }),
                zuweisung({ id: 'z6', name: 'Moderation', state: 'blocked', blocked_from: '2026-12-01', actions: [] }),
            ],
        },
    ],
};

const warten = () => new Promise((fertig) => window.setTimeout(fertig, 400));

function Ablauf() {
    const [data, setData] = useState(DATEN);
    const [result, setResult] = useState<AccessReviewResult | null>(null);
    const speichern = async (entscheide: AccessReviewDecision[]) => {
        setResult(null);
        await warten();
        let neu = 0;
        const people = data.people.map((p) => ({
            ...p,
            items: p.items.map((z) => {
                const e = entscheide.find((x) => x.id === z.id);
                if (!e) return z;
                if (z.state === 'open') neu++;
                return { ...z, state: e.decision === 'confirm' ? ('confirmed' as const) : ('declined' as const), decided_by: 'Person Muster A', decided_at: '2026-12-25' };
            }),
        }));
        setData({ ...data, people, progress: { ...data.progress, decided: data.progress.decided + neu } });
        setResult('saved');
    };
    return <AccessReview data={data} level={3} onAction={speichern} result={result} onDismissResult={() => setResult(null)} />;
}

export function UeberpruefungSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Laufende Überprüfung">
                        <Ablauf />
                    </Example>
                    <Example label="Abgewiesen: letzte Admin-Person">
                        <AccessReview
                            data={{ ...DATEN, people: [{ id: 'p9', name: 'Person Muster G', self: false, items: [zuweisung({ id: 'z9', kind: 'membership', name: 'Admin', privileged: true })] }] }}
                            level={3}
                            onAction={async () => {
                                await warten();
                                return 'last_admin';
                            }}
                        />
                    </Example>
                    <Example label="Leer: keine Überprüfung fällig">
                        <AccessReview data={{ ...DATEN, due_at: null, people: [] }} level={3} onAction={async () => 'not_possible'} />
                    </Example>
                    <Example label="Fehler: Ident nicht erreichbar">
                        <AccessReview data={null} loadProblem="unavailable" onRetry={() => {}} level={3} onAction={async () => 'unavailable'} />
                    </Example>
                </div>
            }
            code={`
import { AccessReview } from '@eduksx/ui/experimental';

// onAction erhält alle gewählten Entscheide zusammen: entweder gelten alle oder keiner
<AccessReview
    data={ueberpruefung}
    loadProblem={fehler}
    onRetry={neuLaden}
    result={ausgang}
    onAction={async (entscheide) => (await speichern(entscheide)).problem}
    toolbar={<Suche />}
    footer={<Pagination … />}
/>
`}
            pruefen={[
                'Nichts ist vorgewählt, es gibt kein «Alle bestätigen»',
                'Speichern: Der Dialog nennt jede Person und Zuweisung, nicht bestätigte zuerst',
                'Abgewiesen: Der Dialog bleibt offen, die Auswahl bleibt erhalten',
                'Eigene Person: keine Auswahl, dafür ein Hinweis',
                'Alles mit Tastatur; jede Auswahl nennt für Bildschirmleser Person und Zuweisung',
            ]}
        />
    );
}
