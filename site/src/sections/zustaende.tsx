import { useState, type ReactNode } from 'react';
import { Accordion } from '../../../src/components/accordion';
import { Alert } from '../../../src/components/alert';
import { Badge, PendingBadge } from '../../../src/components/badge';
import { Banner } from '../../../src/components/banner';
import { Button } from '../../../src/components/button';
import { Checkbox, Field, Input } from '../../../src/components/field';
import { Skeleton } from '../../../src/components/loading';
import { Switch } from '../../../src/components/switch';
import { Table, TableBody, TableEmpty, TableHead, TableHeader, TableRow } from '../../../src/components/table';
import { Tabs } from '../../../src/components/tabs';
import { Block, Code, Example } from '../ui';

/* Prüfseite Zustände (#141, DS26, KONZEPT-MARKE 5.4): jeder Zustand am echten Baustein, mit Merkmal im Code. */

function Zustand({ name, merkmal, children }: { name: string; merkmal: ReactNode; children: ReactNode }) {
    return (
        <div className="grid gap-2 rounded-md border border-border p-3" data-slot="zustand">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">{name}</h3>
                <span className="text-xs text-muted-foreground">{merkmal}</span>
            </div>
            <div className="min-w-0">{children}</div>
        </div>
    );
}

export function Zustaende() {
    const [haken, setHaken] = useState(true);
    const [schalter, setSchalter] = useState(true);
    return (
        <div className="space-y-8">
            <p className="max-w-prose">
                Neben Normal, Hover, Fokus, Gedrückt und Gesperrt kennt jeder Baustein die folgenden Zustände, soweit sie für ihn Sinn
                ergeben. Jeder ist ohne Farbe erkennbar (Form, Symbol, Text) und hat ein festes Merkmal im Code, damit Tests und der
                GUI-Tester ihn finden.
            </p>
            <Block title="Auswahl und Aufklappen">
                <Example label="Auswahl und Aufklappen" className="grid gap-3 md:grid-cols-2">
                    <Zustand name="Ausgewählt" merkmal={<Code>aria-selected · data-state="selected"</Code>}>
                        <Tabs
                            label="Ansicht"
                            defaultValue="liste"
                            tabs={[
                                { id: 'liste', title: 'Liste', content: <p className="text-sm">Reiter «Liste» ist gewählt.</p> },
                                { id: 'karten', title: 'Karten', content: <p className="text-sm">Karten</p> },
                            ]}
                        />
                    </Zustand>
                    <Zustand name="Angehakt / teilweise" merkmal={<Code>aria-checked · data-state="checked" / "indeterminate"</Code>}>
                        <div className="grid gap-2">
                            <Checkbox label="Alle Klassen" indeterminate checked={false} onChange={() => undefined} />
                            <Checkbox label="Klasse 2b" checked={haken} onChange={(e) => setHaken(e.target.checked)} />
                            <Switch label="Benachrichtigungen" checked={schalter} onCheckedChange={setSchalter} showState />
                        </div>
                    </Zustand>
                    <Zustand name="Aufgeklappt / zugeklappt" merkmal={<Code>aria-expanded · data-state="open" / "closed"</Code>}>
                        <Accordion
                            defaultOpen={['a']}
                            items={[
                                { id: 'a', title: 'Aufgeklappt', content: <p className="text-sm">Inhalt sichtbar, Pfeil gedreht.</p> },
                                { id: 'b', title: 'Zugeklappt', content: <p className="text-sm">Verborgen.</p> },
                            ]}
                        />
                    </Zustand>
                </Example>
            </Block>
            <Block title="Formularfelder">
                <Example label="Formularfelder" className="grid gap-3 md:grid-cols-2">
                    <Zustand name="Nur lesen" merkmal={<Code>readonly · data-readonly</Code>}>
                        <Field label="Kürzel" hint="Wird von der Schulverwaltung vergeben.">
                            <Input readOnly defaultValue="MUS" />
                        </Field>
                    </Zustand>
                    <Zustand name="Gesperrt" merkmal={<Code>disabled</Code>}>
                        <Field label="Schuljahr" hint="Erst nach dem Abschluss änderbar." disabled>
                            <Input defaultValue="2026/27" />
                        </Field>
                    </Zustand>
                    <Zustand name="Pflicht" merkmal={<Code>required · aria-required</Code>}>
                        <Field label="Nachname" required>
                            <Input defaultValue="" />
                        </Field>
                    </Zustand>
                    <Zustand name="Ungültig" merkmal={<Code>aria-invalid · data-invalid</Code>}>
                        <Field label="E-Mail" error="Bitte eine Adresse mit @ eingeben, z. B. lea@schule.example.">
                            <Input defaultValue="lea.schule.example" />
                        </Field>
                    </Zustand>
                </Example>
            </Block>
            <Block title="Rückmeldung">
                <Example label="Rückmeldung" className="grid gap-3 md:grid-cols-2">
                    <Zustand name="Erfolg / Warnung" merkmal={<Code>data-status="success" / "warning"</Code>}>
                        <div className="grid gap-2">
                            <Alert variant="success" title="Gespeichert">Die Klassenliste ist aktuell.</Alert>
                            <Alert variant="warning" title="Prüfen">Zwei Einträge haben dasselbe Kürzel.</Alert>
                            <div className="flex gap-2">
                                <Badge variant="success">aktiv</Badge>
                                <Badge variant="warning">läuft ab</Badge>
                            </div>
                        </div>
                    </Zustand>
                    <Zustand name="Wartet" merkmal={<Code>data-state="pending"</Code>}>
                        <p className="flex items-center gap-2 text-sm">
                            Freigabe Stundenplan <PendingBadge />
                        </p>
                    </Zustand>
                    <Zustand name="Lädt" merkmal={<Code>aria-busy · data-loading</Code>}>
                        <div className="grid gap-2">
                            <Button loading>Speichern</Button>
                            <div aria-busy="true" data-loading="" className="grid gap-1.5">
                                <Skeleton className="h-4 w-2/3" />
                                <Skeleton className="h-4 w-1/2" />
                            </div>
                        </div>
                    </Zustand>
                    <Zustand name="Leer" merkmal={<Code>data-empty</Code>}>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Klasse</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableEmpty colSpan={2}>Noch keine Personen. «Person hinzufügen» legt die erste an.</TableEmpty>
                            </TableBody>
                        </Table>
                    </Zustand>
                </Example>
            </Block>
            <Block title="Offline">
                <Example label="Offline" className="p-0">
                    <Banner variant="offline" title="Offline:">
                        Keine Verbindung. Änderungen werden gespeichert, sobald das Netz zurück ist; Senden ist gesperrt.
                    </Banner>
                </Example>
            </Block>
            <Block title="Ziehen und Ablegen" note="Live auf den Seiten Drag & Drop und FileDrop: Element anfassen bzw. Datei über die Fläche ziehen.">
                <Example label="Ziehen und Ablegen" className="grid gap-3 md:grid-cols-2">
                    <Zustand name="Wird gezogen" merkmal={<Code>data-dragging</Code>}>
                        <ul className="grid gap-1.5 text-sm" aria-label="Beispiel wird gezogen">
                            <li className="rounded-md border border-dashed border-border p-1.5 text-muted-foreground">Platzhalter an alter Stelle</li>
                            <li data-dragging="" className="rounded-md border border-primary-mark bg-card p-1.5 shadow-lg">Mathematik 2b (angehoben)</li>
                        </ul>
                    </Zustand>
                    <Zustand name="Ablageziel" merkmal={<Code>data-drop-target</Code>}>
                        <div data-drop-target="" className="grid place-items-center rounded-lg border-2 border-dashed border-ring bg-accent p-4 text-sm font-medium">
                            Hier ablegen
                        </div>
                    </Zustand>
                </Example>
            </Block>
        </div>
    );
}
