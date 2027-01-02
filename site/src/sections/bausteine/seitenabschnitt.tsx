import { Badge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { PageHeader } from '../../../../src/components/card';
import { Field, Input } from '../../../../src/components/field';
import { PageSection, SectionNote } from '../../../../src/components/page-section';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../../src/components/table';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seite «Seitenabschnitt» (KONZEPT-BAUSTEINE §2.103). Alle Angaben sind erfunden. */

export function SeitenabschnittSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Ganze Seite mit Kopfband">
                        <div className="flex flex-col gap-6">
                            <PageHeader
                                variant="band"
                                back={<a href="#seitenabschnitt">Alle Gruppen</a>}
                                title="Fachschaft Musik"
                                badges={
                                    <>
                                        <Badge variant="success">Aktiv</Badge>
                                        <Badge variant="outline">3 Mitglieder</Badge>
                                    </>
                                }
                                description="Wer in der Gruppe ist, sieht die gemeinsamen Ordner."
                                actions={<Button>Mitglied hinzufügen</Button>}
                            />
                            <PageSection number={1} title="Angaben" id="seitenabschnitt-angaben" description="Name und Kürzel erscheinen in allen Modulen.">
                                <Field label="Name">
                                    <Input defaultValue="Fachschaft Musik" />
                                </Field>
                                <Field label="Kürzel">
                                    <Input defaultValue="FS-MU" />
                                </Field>
                            </PageSection>
                            <PageSection
                                number={2}
                                title="Mitglieder"
                                id="seitenabschnitt-mitglieder"
                                framed={false}
                                description={
                                    <>
                                        <p>Mitglieder kommen aus dem Stundenplan oder werden von Hand eingetragen.</p>
                                        <SectionNote>Wer entfernt wird, verliert den Zugriff sofort.</SectionNote>
                                    </>
                                }
                            >
                                <div className="rounded-lg border border-border bg-card">
                                    <Table scrollLabel="Mitglieder">
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Person</TableHead>
                                                <TableHead>Herkunft</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {['Person Muster A', 'Person Muster B', 'Person Muster C'].map((n, i) => (
                                                <TableRow key={n}>
                                                    <TableCell>{n}</TableCell>
                                                    <TableCell>{i === 2 ? 'von Hand' : 'Stundenplan'}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </PageSection>
                            <PageSection title="Notiz" columns={1}>
                                <Field label="Notiz für die Leitung" hint="Ohne Nummer, einspaltig.">
                                    <Input />
                                </Field>
                            </PageSection>
                        </div>
                    </Example>
                    <Example label="Seitenkopf mit Rücksprung und Kennzeichen, ohne Band">
                        <PageHeader back={<a href="#seitenabschnitt">Alle Geräte</a>} title="Laptop 01" badges={<Badge variant="info">Ausgeliehen</Badge>} actions={<Button variant="outline">Drucken</Button>} />
                    </Example>
                </div>
            }
            code={`
import { PageHeader, Badge } from '@eduksx/ui';
import { PageSection, SectionNote } from '@eduksx/ui/experimental';

// Kopfband bis an den Rand: className hebt den Innenabstand der Seite auf
<PageHeader
  variant="band"
  className="-mx-4 -mt-4 sm:-mx-6 sm:-mt-6"
  back={<Link href="/gruppen">Alle Gruppen</Link>}
  title="Fachschaft Musik"
  badges={<Badge variant="success">Aktiv</Badge>}
  actions={<Button>Mitglied hinzufügen</Button>}
/>

<PageSection number={1} title="Angaben" id="angaben" description="Name und Kürzel erscheinen in allen Modulen.">
  <Field label="Name"><Input /></Field>
  <Field label="Kürzel"><Input /></Field>
</PageSection>

// Tabelle mit eigenem Rahmen
<PageSection number={2} title="Mitglieder" framed={false} description={<SectionNote>Wer entfernt wird, verliert den Zugriff sofort.</SectionNote>}>
  <MitgliederTabelle />
</PageSection>
`}
            pruefen={[
                'Kopfband: Rücksprung, Titel, Kennzeichen und Hauptknopf rechts',
                'Ab Tablet stehen die Felder zweispaltig, auf dem Handy untereinander; nichts scrollt seitlich',
                'Trennlinie nur zwischen Abschnitten',
                'Screenreader: Jeder Abschnitt heisst wie sein Titel, die Nummer wird nicht vorgelesen',
                'Link auf «#…» springt zum Abschnitt, der Titel bleibt sichtbar',
            ]}
        />
    );
}
