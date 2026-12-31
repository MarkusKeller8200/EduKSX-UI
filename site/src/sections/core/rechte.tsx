import { useState } from 'react';
import { Alert } from '../../../../src/components/alert';
import { Badge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { Field, NativeSelect } from '../../../../src/components/field';
import { RightsOverview, type RightsOverviewData } from '../../../../src/components/rights-overview';
import { RoleMapping, type RoleMappingData, type RoleMappingEntry, type RoleMappingRequest, type RoleMappingResult } from '../../../../src/components/role-mapping';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../../src/components/table';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { Verbindlichkeit } from './verbindlichkeit';

/*
 * Rechte und Rollen (#484): Zuordnung, Matrix und Rechteübersicht hängen am selben Stand im Browser. Alles erfunden,
 * nichts wird gespeichert. Die Seite nennt Funktionen und Rollen, nie Personen (KONZEPT-ADMINSEITEN ADS16). Gerechnet
 * wird hier nur für das Beispiel; in einem Modul rechnet immer der Core (KONZEPT-ROLLEN RU1).
 */

type Funktion = { name: string; basis: string | null };
type Rolle = { name: string; beschreibung: string; rechte: string[]; zweitePerson?: boolean };

/** Funktionen aus dem Rollenkatalog des Core; `basis` vererbt ihre Rollen */
const FUNKTIONEN: Funktion[] = [
    { name: 'Lehrperson', basis: null },
    { name: 'Klassenlehrperson', basis: 'Lehrperson' },
    { name: 'Schulverwaltung', basis: null },
    { name: 'Schulleitung', basis: null },
];
const ROLLEN: Rolle[] = [
    { name: 'Erfassung', beschreibung: 'Erfasst Absenzen', rechte: ['Absenzen ansehen', 'Absenzen erfassen'] },
    { name: 'Bestätigung', beschreibung: 'Bestätigt Absenzen', rechte: ['Absenzen bestätigen'] },
    { name: 'Auswertung', beschreibung: 'Erstellt Übersichten', rechte: ['Absenzen ansehen', 'Auswertung ansehen'] },
    { name: 'Zeugnisse', beschreibung: 'Prüft Arztzeugnisse', rechte: ['Arztzeugnisse ansehen'], zweitePerson: true },
];
const RECHTE = [...new Set(ROLLEN.flatMap((r) => r.rechte))];
const BESONDERS = new Set(['Arztzeugnisse ansehen']);
const rolle = (name: string) => ROLLEN.find((r) => r.name === name)!;

const eintrag = (funktion: string, modulrolle: string, state: RoleMappingEntry['state']): RoleMappingEntry => {
    const r = rolle(modulrolle);
    return { id: `${funktion}-${modulrolle}`, function_role: funktion, module_role: modulrolle, description: r.beschreibung, rights: r.rechte, new_rights: [], access_only: false, needs_approval: r.zweitePerson ?? false, state, actions: ['assign', 'omit'] };
};
const START: RoleMappingEntry[] = [
    eintrag('Lehrperson', 'Erfassung', 'assigned'),
    eintrag('Klassenlehrperson', 'Bestätigung', 'assigned'),
    eintrag('Schulverwaltung', 'Auswertung', 'proposed'),
    eintrag('Schulleitung', 'Zeugnisse', 'proposed'),
];

/** Rollen einer Funktion, zuerst die eigenen, dann die geerbten */
function rollenVon(eintraege: RoleMappingEntry[], funktion: string): { rolle: Rolle; geerbt: boolean }[] {
    const eigene = (name: string) => eintraege.filter((e) => e.function_role === name && e.state === 'assigned').map((e) => rolle(e.module_role));
    const basis = FUNKTIONEN.find((f) => f.name === funktion)?.basis;
    return [...eigene(funktion).map((r) => ({ rolle: r, geerbt: false })), ...(basis ? eigene(basis).map((r) => ({ rolle: r, geerbt: true })) : [])];
}

function herkunft(eintraege: RoleMappingEntry[], funktion: string, recht: string): 'direkt' | 'geerbt' | null {
    const treffer = rollenVon(eintraege, funktion).filter((r) => r.rolle.rechte.includes(recht));
    if (treffer.length === 0) return null;
    return treffer.some((t) => !t.geerbt) ? 'direkt' : 'geerbt';
}

function Matrix({ eintraege }: { eintraege: RoleMappingEntry[] }) {
    return (
        <Table scrollLabel="Matrix der Rechte, scrollbar" aria-label="Rechte je Funktion">
            <TableHeader>
                <TableRow>
                    <TableHead>Recht</TableHead>
                    {FUNKTIONEN.map((f) => (
                        <TableHead key={f.name}>{f.name}</TableHead>
                    ))}
                </TableRow>
            </TableHeader>
            <TableBody>
                {RECHTE.map((recht) => (
                    <TableRow key={recht}>
                        <TableHead scope="row" className="font-normal">
                            <span className="grid justify-items-start gap-1 py-1">
                                {recht}
                                {BESONDERS.has(recht) && <Badge variant="outline">besonders schützenswert</Badge>}
                            </span>
                        </TableHead>
                        {FUNKTIONEN.map((f) => {
                            const h = herkunft(eintraege, f.name, recht);
                            return (
                                <TableCell key={f.name}>
                                    {h ? (
                                        <Badge variant={h === 'direkt' ? 'success' : 'info'}>{h}</Badge>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            <span aria-hidden="true">–</span>
                                            <span className="sr-only">kein Recht</span>
                                        </span>
                                    )}
                                </TableCell>
                            );
                        })}
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}

function uebersicht(eintraege: RoleMappingEntry[], funktion: string): RightsOverviewData {
    const hat = rollenVon(eintraege, funktion).map((r) => r.rolle);
    return {
        session: 'full',
        organization: { name: 'Schule Beispiel' },
        basic_rights: ['Eigene Einstellungen ändern'],
        access_role: null,
        roles: hat.map((r) => ({ name: r.name, description: r.beschreibung, origin: 'ident', valid_from: null, valid_until: null, rights: r.rechte })),
        inactive: [],
        available: ROLLEN.filter((r) => !hat.includes(r)).map((r) => ({ name: r.name, description: r.beschreibung })),
        assigned_by: { office: 'ident', contact: null },
    };
}

const warten = () => new Promise<void>((fertig) => window.setTimeout(fertig, 400));

export function CoreRechteSeite() {
    const [eintraege, setEintraege] = useState(START);
    const [ergebnis, setErgebnis] = useState<RoleMappingResult | null>(null);
    const [funktion, setFunktion] = useState('Klassenlehrperson');
    const [runde, setRunde] = useState(0);
    const antrag = eintraege.some((e) => e.state === 'requested');

    const data: RoleMappingData = {
        organization: { name: 'Schule Beispiel' },
        modules: [{ id: 'absenzen', name: 'Beispielmodul Absenzen', purpose: 'Absenzen der Lernenden führen', shared_data: ['Vorname', 'Name'], notice_ready: true, released_at: null, released_by: null, entries: eintraege }],
    };
    const freigeben = async ({ decisions }: RoleMappingRequest) => {
        setErgebnis(null);
        await warten();
        const neu = eintraege.map((e): RoleMappingEntry => {
            const d = decisions.find((x) => x.id === e.id);
            if (!d) return e;
            if (d.decision === 'omit') return { ...e, state: 'omitted' };
            return e.needs_approval ? { ...e, state: 'requested', actions: [] } : { ...e, state: 'assigned' };
        });
        setEintraege(neu);
        setErgebnis(neu.some((e) => e.state === 'requested' && decisions.some((d) => d.id === e.id)) ? 'requested' : 'released');
    };
    const bestaetigen = () => {
        setEintraege(eintraege.map((e) => (e.state === 'requested' ? { ...e, state: 'assigned', actions: ['assign', 'omit'] } : e)));
        setErgebnis('released');
    };
    const zuruecksetzen = () => {
        setEintraege(START);
        setErgebnis(null);
        setFunktion('Klassenlehrperson');
        setRunde(runde + 1);
    };

    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="pflicht" />
                    <Alert title="Drei Ansichten, ein Stand">
                        Oben eine Zuordnung ändern und freigeben: Matrix und Rechteübersicht darunter ändern sich mit. Alle Angaben sind erfunden, erteilt wird nichts. In einem Modul prüft immer der Core.
                    </Alert>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={zuruecksetzen}>
                            Beispiel zurücksetzen
                        </Button>
                        {antrag && (
                            <Button variant="secondary" onClick={bestaetigen}>
                                Als zweite Person bestätigen (Beispiel)
                            </Button>
                        )}
                    </div>
                    <Example label="Zuordnung">
                        <RoleMapping key={runde} data={data} variant="compact" level={3} onAction={freigeben} result={ergebnis} onDismissResult={() => setErgebnis(null)} />
                    </Example>
                    <Example label="Matrix">
                        <div className="grid gap-3">
                            <h3 className="text-lg font-semibold">Wer darf was</h3>
                            <p className="max-w-prose text-sm text-muted-foreground">«direkt» kommt aus der eigenen Zuordnung, «geerbt» aus der Funktion, auf der sie aufbaut: Eine Klassenlehrperson hat auch die Rechte der Lehrperson.</p>
                            <Matrix eintraege={eintraege} />
                        </div>
                    </Example>
                    <Field label="Funktion für die Rechteübersicht" hint="Beispiel: So sieht eine Person mit dieser Funktion ihre eigenen Rechte." className="max-w-sm">
                        <NativeSelect value={funktion} onChange={(e) => setFunktion(e.target.value)}>
                            {FUNKTIONEN.map((f) => (
                                <option key={f.name}>{f.name}</option>
                            ))}
                        </NativeSelect>
                    </Field>
                    <Example label="Rechteübersicht">
                        <RightsOverview key={funktion} data={uebersicht(eintraege, funktion)} level={3} />
                    </Example>
                </div>
            }
            code={`
import { RightsOverview, RoleMapping } from '@eduksx/ui/experimental';

// Alle Daten kommen fertig gerechnet aus EduKSX-Core; das Modul rechnet keine Rechte nach.
<RoleMapping data={zuordnung} variant="compact" onAction={freigeben} result={ausgang} />

// Nur für die angemeldete Person selbst, nie als Abfrage über andere Personen
<RightsOverview data={rechte} />
`}
            pruefen={[
                'Schulverwaltung zuordnen und freigeben: Die Matrix zeigt danach «direkt» bei der Auswertung',
                'Schulleitung zuordnen: Es entsteht ein Antrag, das Recht gilt erst nach der zweiten Person',
                'Erfassung bei der Lehrperson weglassen: Auch die Klassenlehrperson verliert die geerbten Rechte',
                'Funktion wechseln: Die Rechteübersicht zeigt die Rollen dieser Funktion',
                'Die Matrix ist ohne Farbe lesbar und lässt sich auf dem Handy seitlich schieben',
                'Nach dem Neuladen oder «Beispiel zurücksetzen» steht wieder die Ausgangslage',
            ]}
        />
    );
}
