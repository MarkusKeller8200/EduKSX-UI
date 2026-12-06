import { StatCount, StatCountLegend, type StatValue } from '../../../../src/components/stat-count';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../../../../src/components/table';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

// Erfundene Beispieldaten, wie sie das Backend liefert: Kleinzahlen und sekundär unterdrückte Zellen kommen schon ersetzt an.
const ROWS: { schule: string; a: StatValue; b: StatValue; c: StatValue; total: StatValue }[] = [
    { schule: 'Schulhaus Nord', a: 38, b: 21, c: { suppressed: 'small' }, total: { suppressed: 'secondary' } },
    { schule: 'Schulhaus Süd', a: 44, b: { suppressed: 'secondary' }, c: { suppressed: 'small' }, total: 63 },
    { schule: 'Schulhaus West', a: 1250, b: 17, c: 0, total: 1267 },
];

export function StatCountSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Statistik mit Kleinzahlregel">
                    <Table scrollLabel="Zuteilungen">
                        <TableCaption>Zuteilungen nach Abteilung (erfundene Beispieldaten)</TableCaption>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Schulhaus</TableHead>
                                <TableHead numeric>A</TableHead>
                                <TableHead numeric>B</TableHead>
                                <TableHead numeric>C</TableHead>
                                <TableHead numeric>Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {ROWS.map((r) => (
                                <TableRow key={r.schule}>
                                    <TableCell>{r.schule}</TableCell>
                                    {[r.a, r.b, r.c, r.total].map((v, i) => (
                                        <TableCell key={i} numeric>
                                            <StatCount value={v} />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <StatCountLegend className="mt-2" />
                </Example>
            }
            code={`
import { StatCount, StatCountLegend } from '@eduksx/ui';

// Das Backend ersetzt Werte 1–4 und sekundär unterdrückte Zellen, bevor sie den Server verlassen:
// 12 → 12 · 3 → { suppressed: 'small' } · zur Rückrechnung nötig → { suppressed: 'secondary' } · 0 → 0
<TableCell numeric><StatCount value={wert} /></TableCell>
<StatCountLegend />                         // Pflicht unter jeder solchen Statistik
<StatCount value={wert} threshold={10} />   // andere Schwelle nur, wenn das Modul sie in seinem Konzept festlegt
`}
            pruefen={[
                '1–4 erscheinen als «< 5», 0 als «0», sekundär unterdrückte Zellen als «–»',
                'Bildschirmleser liest «weniger als 5» bzw. «ausgeblendet» statt der Zeichen',
                'Legende steht unter der Tabelle',
                'Zahlen rechtsbündig mit Tausender-Apostroph (1’250)',
            ]}
        />
    );
}
