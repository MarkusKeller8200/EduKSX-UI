import { useState } from 'react';
import { RoleMapping, type RoleMappingData, type RoleMappingEntry, type RoleMappingProps, type RoleMappingRequest, type RoleMappingResult } from '../../../../src/components/role-mapping';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Rollen und Zuordnung (#255): erfundene Funktionen, Rollen und Schule. */

const zuordnung = (z: Partial<RoleMappingEntry> & Pick<RoleMappingEntry, 'id' | 'function_role' | 'module_role'>): RoleMappingEntry => ({
    description: null, rights: [], new_rights: [], access_only: false, needs_approval: false, state: 'proposed', actions: ['assign', 'omit'], ...z,
});

const DATEN: RoleMappingData = {
    organization: { name: 'Schule Beispiel' },
    modules: [
        {
            id: 'glossary', name: 'EduKSX-Glossary', purpose: 'Begriffe der Schule gemeinsam pflegen', shared_data: ['Vorname', 'Name'], notice_ready: true, released_at: '2026-11-30', released_by: 'Person Muster B',
            entries: [
                zuordnung({ id: 'g1', function_role: 'Lehrperson', module_role: 'Mitglied', access_only: true, state: 'assigned' }),
                zuordnung({ id: 'g2', function_role: 'Fachverantwortung', module_role: 'Redaktion', rights: ['Begriffe bearbeiten', 'Vorschläge prüfen'], new_rights: ['Begriffe veröffentlichen'], state: 'assigned' }),
                zuordnung({ id: 'g3', function_role: 'Schulverwaltung', module_role: 'Mitglied', access_only: true }),
            ],
        },
        {
            id: 'registry', name: 'EduKSX-Registry', purpose: 'Personalien der Lernenden führen', shared_data: ['Vorname', 'Name', 'E-Mail'], notice_ready: true, released_at: null, released_by: null,
            entries: [
                zuordnung({ id: 'r1', function_role: 'Fachbereich Lernende', module_role: 'Personalien bearbeiten', rights: ['Personalien lesen und ändern'], needs_approval: true }),
                zuordnung({ id: 'r2', function_role: 'Schulleitung', module_role: 'Personalien lesen', rights: ['Personalien lesen'], needs_approval: true, state: 'requested', actions: [] }),
            ],
        },
    ],
};
const OHNE_HINWEIS: RoleMappingData = {
    ...DATEN,
    modules: [{ ...DATEN.modules[0], notice_ready: false, entries: DATEN.modules[0].entries.slice(0, 1) }],
};

const warten = () => new Promise((fertig) => window.setTimeout(fertig, 400));

function Ablauf({ variant }: Pick<RoleMappingProps, 'variant'>) {
    const [data, setData] = useState(DATEN);
    const [result, setResult] = useState<RoleMappingResult | null>(null);
    const freigeben = async ({ module, decisions }: RoleMappingRequest) => {
        setResult(null);
        await warten();
        let antrag = false;
        const entscheiden = (z: RoleMappingEntry): RoleMappingEntry => {
            const e = decisions.find((d) => d.id === z.id);
            if (!e) return z;
            if (e.decision === 'omit') return { ...z, state: 'omitted' };
            if (z.needs_approval) {
                antrag = true;
                return { ...z, state: 'requested', actions: [] };
            }
            return { ...z, state: 'assigned', rights: [...z.rights, ...z.new_rights], new_rights: [] };
        };
        const modules = data.modules.map((m) => (m.id === module ? { ...m, released_at: '2026-12-25', released_by: 'Person Muster A', entries: m.entries.map(entscheiden) } : m));
        setData({ ...data, modules });
        setResult(antrag ? 'requested' : 'released');
    };
    return <RoleMapping data={data} variant={variant} level={3} onAction={freigeben} result={result} onDismissResult={() => setResult(null)} />;
}

export function RollenzuordnungSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Ausführlich (Vorgabe)">
                        <Ablauf />
                    </Example>
                    <Example label="Kompakt">
                        <Ablauf variant="compact" />
                    </Example>
                    <Example label="Datenschutzhinweis fehlt, abgewiesen">
                        <RoleMapping
                            data={OHNE_HINWEIS}
                            variant="compact"
                            level={3}
                            onAction={async () => {
                                await warten();
                                return 'changed';
                            }}
                        />
                    </Example>
                    <Example label="Leer: keine Module">
                        <RoleMapping data={{ ...DATEN, modules: [] }} level={3} onAction={async () => 'not_possible'} />
                    </Example>
                    <Example label="Fehler: Ident nicht erreichbar">
                        <RoleMapping data={null} loadProblem="unavailable" onRetry={() => {}} level={3} onAction={async () => 'unavailable'} />
                    </Example>
                </div>
            }
            code={`
import { RoleMapping } from '@eduksx/ui/experimental';

// variant: 'detailed' (Vorgabe) oder 'compact'. onAction: alle Entscheide eines Moduls zusammen, alle oder keiner
<RoleMapping
    data={zuordnung}
    variant="compact"
    loadProblem={fehler}
    onRetry={neuLaden}
    result={ausgang}
    onAction={async (freigabe) => (await freigeben(freigabe)).problem}
/>
`}
            pruefen={[
                'Vorschläge und neue Rechte: nichts ist vorgewählt, es gibt kein «Alle zuordnen»',
                'Freigeben: Der Dialog nennt Weggelassenes zuerst und beim Zuordnen die Rechte; die Haken sind Pflicht',
                'Weitreichende Zuordnung: wird ein Antrag und gilt erst nach der zweiten Person',
                'Ohne Datenschutzhinweis: nur «Weglassen» ist möglich',
                'Kompakt: Einzelheiten sind zugeklappt, «neue Rechte» ist trotzdem sichtbar',
                'Alles mit Tastatur; jede Auswahl nennt für Bildschirmleser Modul, Funktion und Rolle',
            ]}
        />
    );
}
