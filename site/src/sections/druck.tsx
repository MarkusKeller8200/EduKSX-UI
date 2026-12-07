import { useState } from 'react';
import { Badge } from '../../../src/components/badge';
import { Button } from '../../../src/components/button';
import { Card, CardContent, CardHeader } from '../../../src/components/card';
import { PrintHeader, printDate } from '../../../src/components/print';
import { Switch } from '../../../src/components/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../src/components/table';
import { Block, Code, Example } from '../ui';

/* Prüfseite Druck (#143, KONZEPT-TOKENS §5b). Erfundene Daten. */

const VORNAMEN = ['Lea', 'Noah', 'Mia', 'Luca', 'Elena', 'Jonas', 'Sara', 'Leon', 'Nina', 'Tim'];
const NACHNAMEN = ['Muster', 'Beispiel', 'Probst', 'Testa', 'Demo'];
const ZEILEN = Array.from({ length: 60 }, (_, i) => ({
    nr: i + 1,
    name: `${VORNAMEN[i % VORNAMEN.length]} ${NACHNAMEN[i % NACHNAMEN.length]}`,
    klasse: `${1 + (i % 4)}${'abcd'[i % 4]}`,
    status: i % 7 === 0 ? 'offen' : 'erledigt',
}));

export function Druck() {
    const [an, setAn] = useState(true);
    return (
        <div className="space-y-8">
            <p className="max-w-prose">
                Das Paket bringt die Druckregeln mit (<Code>@media print</Code> in <Code>tokens.css</Code>): immer hell und schwarz auf
                weiss, ohne Kopfzeile, Navigation, Fusszeile, Knöpfe und Schalter; Tabellenkopf auf jeder Seite, Karten und Zeilen
                ungeteilt, Links mit Adresse, unten Seitenzahl. Eigene Bedienelemente bekommen <Code>data-print="hide"</Code>.
            </p>
            <Example label="Druckvorschau">
                <div className="flex flex-wrap items-center gap-3">
                    <Button onClick={() => window.print()}>Druckvorschau öffnen</Button>
                    <span className="text-sm text-muted-foreground">Auch im dunklen Farbschema, im Kontrastmodus und mit jedem Theme: die Vorschau ist hell.</span>
                </div>
            </Example>
            <PrintHeader title="Klassenliste (Beispiel)" date={new Date()} />
            <Block title="Was auf dem Papier erscheint" note={`Oben Wortmarke und Seitentitel (PrintHeader, nur im Druck sichtbar), unten links das Druckdatum (${printDate()}), unten rechts die Seitenzahl.`}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Card>
                        <CardHeader title="Karte bleibt ganz" description="Wird nie über zwei Seiten geteilt." level={3} />
                        <CardContent>
                            <p className="text-sm">
                                Externer Link mit Adresse im Druck: <a href="https://www.edu.ch" className="text-link underline">Bildungsportal</a>.
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader title="Bedienung fällt weg" description="Knöpfe und Schalter erscheinen nicht auf dem Papier." level={3} />
                        <CardContent className="space-y-3">
                            <Switch checked={an} onCheckedChange={setAn} label="Benachrichtigungen" showState />
                            <Button variant="outline">Bearbeiten</Button>
                        </CardContent>
                    </Card>
                </div>
            </Block>
            <Block title="Lange Tabelle" note="60 Zeilen: der Tabellenkopf wiederholt sich auf jeder gedruckten Seite, keine Zeile wird geteilt.">
                <Table scrollLabel="Klassenliste">
                    <TableHeader>
                        <TableRow>
                            <TableHead numeric>Nr.</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Klasse</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {ZEILEN.map((z) => (
                            <TableRow key={z.nr}>
                                <TableCell numeric>{z.nr}</TableCell>
                                <TableCell>{z.name}</TableCell>
                                <TableCell>{z.klasse}</TableCell>
                                <TableCell>
                                    <Badge variant={z.status === 'offen' ? 'warning' : 'success'}>{z.status}</Badge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </Block>
        </div>
    );
}
