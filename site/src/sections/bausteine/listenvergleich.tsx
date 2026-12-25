import { useState } from 'react';
import { MembershipComparison, type ComparisonResult, type MembershipComparisonData, type MembershipComparisonOutcome, type MissingMember } from '../../../../src/components/membership-comparison';
import { Example } from '../../ui';
import { ListenDateien } from './listen-dateien';
import { BausteinSeite } from './vorlage';

/* Mit Liste vergleichen (#293, SL4): erfundene Personen, Adressen und Schule. */

const DATEN: MembershipComparisonData = { organization: { name: 'Schule Beispiel' }, max_addresses: 500, approval_above: 5, second_person_available: true };

const person = (kuerzel: string, a: Partial<MissingMember> = {}): MissingMember => ({ id: kuerzel, name: `Person Muster ${kuerzel}`, email: `person-${kuerzel.toLowerCase()}@schule.example`, since: '2025-08-01', roles: [], blocked: null, ...a });
const PERSONEN: MissingMember[] = [
    person('A', { blocked: 'self', roles: ['Admin'] }),
    person('D'),
    person('K', { roles: ['Redaktion (EduKSX-Glossary)'] }),
    ...['L', 'M', 'N', 'O', 'P'].map((k) => person(k)),
];

const warten = () => new Promise((fertig) => window.setTimeout(fertig, 400));

function Ablauf() {
    const [personen, setPersonen] = useState(PERSONEN);
    const [result, setResult] = useState<ComparisonResult | null>(null);
    return (
        <MembershipComparison
            data={DATEN}
            level={3}
            result={result}
            onDismissResult={() => setResult(null)}
            onCompare={async (emails): Promise<MembershipComparisonOutcome> => {
                setResult(null);
                await warten();
                const liste = new Set(emails.map((e) => e.toLowerCase()));
                return {
                    matched: personen.filter((p) => liste.has(p.email)).length,
                    missing: personen.filter((p) => !liste.has(p.email)),
                    not_comparable: [
                        { id: 'q', name: 'Person Muster Q', reason: 'edulog' },
                        { id: 'r', name: 'Person Muster R', reason: 'no_confirmed_address' },
                    ],
                };
            }}
            onAction={async ({ ids }) => {
                await warten();
                if (ids.length > DATEN.approval_above) {
                    setResult('requested');
                    return;
                }
                setPersonen(personen.filter((p) => !ids.includes(p.id)));
                setResult('revoked');
            }}
        />
    );
}

export function ListenvergleichSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Vergleichen und entziehen">
                        <div className="grid gap-4">
                            <ListenDateien />
                            <Ablauf />
                        </div>
                    </Example>
                    <Example label="Fehler: Ident nicht erreichbar">
                        <MembershipComparison data={null} loadProblem="unavailable" onRetry={() => {}} level={3} onCompare={async () => 'unavailable'} onAction={async () => 'unavailable'} />
                    </Example>
                </div>
            }
            code={`
import { MembershipComparison } from '@eduksx/ui/experimental';

// onCompare: erhält nur Adressen; Ident antwortet mit { matched, missing, not_comparable }
// onAction: { action: 'revoke', ids }
<MembershipComparison
    data={grenzen}
    loadProblem={fehler}
    onRetry={neuLaden}
    result={ausgang}
    onCompare={async (emails) => vergleichen(emails)}
    onAction={async (schritt) => (await senden(schritt)).problem}
/>
`}
            pruefen={[
                'Beispieldatei wählen und vergleichen: Niemand ist vorgewählt, es gibt kein «Alle wählen»',
                'Das eigene Konto ist nicht wählbar und nennt den Grund',
                'Personen über Edulog oder ohne bestätigte Adresse stehen unter «Nicht vergleichbar»',
                'Mehr als 5 Personen auswählen: Der Dialog verlangt eine zweite Person, der Knopf heisst «Antrag stellen»',
                'Nach dem Entzug ist die Liste weg, und der Ausgang wird vorgelesen',
            ]}
        />
    );
}
