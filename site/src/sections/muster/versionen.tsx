import { Bug, GitCommitHorizontal, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import { Badge, StageBadge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { Card, CardContent, CardHeader, PageHeader } from '../../../../src/components/card';
import { FieldGroup, SettingRow } from '../../../../src/components/field';
import { Markdown } from '../../../../src/components/markdown';
import { Switch } from '../../../../src/components/switch';
import { ExternalLinkSymbol, TagSymbol } from '../../../../src/components/symbols';
import { MusterSeite, useHinweis } from './muster-seite';

/* Seitenmuster Versionen (KONZEPT-OBERFLAECHE 3.17, #380). Erfundene Daten. */

type Ausgabe = { version: string; datum?: string; abschnitte: { titel: string; punkte: string[] }[] };

const INSTALLIERT = { version: '0.9.0', stufe: 'beta', build: '4a20da5', datum: '12.03.2027, 08:15', aenderungen: 7, geplant: '0.10.0' };
const AUSGABEN: Ausgabe[] = [
    { version: 'In Entwicklung (Ziel 0.10.0)', abschnitte: [{ titel: 'Hinzugefügt', punkte: ['**Reservieren:** Geräte lassen sich für einen Tag reservieren.'] }] },
    {
        version: '0.9.0',
        datum: '08.03.2027',
        abschnitte: [
            { titel: 'Für Mitarbeitende', punkte: ['Ausleihen verlängern geht neu direkt in der Liste.'] },
            { titel: 'Geändert', punkte: ['**Suche:** findet Geräte auch über die Inventarnummer.', 'Der Export heisst neu `geraete.csv`.'] },
        ],
    },
    { version: '0.8.0', datum: '14.02.2027', abschnitte: [{ titel: 'Behoben', punkte: ['Rückgaben am Wochenende zählen nicht mehr als verspätet.'] }] },
];

function VersionenBeispiel() {
    const [mitteilung, setMitteilung] = useState(true);
    const [hinweis, melden] = useHinweis();
    return (
        <div className="grid gap-5">
            <PageHeader title="Versionen der Geräteverwaltung" description="Was sich geändert hat und was als Nächstes kommt." />
            <Card>
                <CardContent className="grid gap-3 text-sm">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        <h2 className="flex items-center gap-2 text-lg font-semibold">
                            <TagSymbol className="size-5 text-muted-foreground" /> Version {INSTALLIERT.version}
                            <StageBadge stage={INSTALLIERT.stufe} />
                        </h2>
                        <p className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
                            <GitCommitHorizontal aria-hidden="true" className="size-4" />
                            <span>
                                Build <code className="font-mono" translate="no">{INSTALLIERT.build}</code>, {INSTALLIERT.datum}
                            </span>
                        </p>
                    </div>
                    <p className="text-muted-foreground">
                        {INSTALLIERT.aenderungen} Änderungen seit Version {INSTALLIERT.version}, noch nicht freigegeben. Geplant: {INSTALLIERT.geplant}.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => melden('«Fehler melden» gewählt')}>
                            <Bug aria-hidden="true" /> Fehler melden <ExternalLinkSymbol className="opacity-60" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => melden('«Idee vorschlagen» gewählt')}>
                            <Lightbulb aria-hidden="true" /> Idee vorschlagen <ExternalLinkSymbol className="opacity-60" />
                        </Button>
                    </div>
                    {hinweis}
                </CardContent>
            </Card>
            <FieldGroup title="Mitteilungen (nur Verwaltung)">
                <SettingRow label="Neuerungen als Mitteilung" hint="Nach einem Release erscheinen die Punkte «Für Mitarbeitende» einmal als Mitteilung.">
                    <Switch checked={mitteilung} onCheckedChange={setMitteilung} label={<span className="sr-only">Neuerungen als Mitteilung</span>} />
                </SettingRow>
            </FieldGroup>
            {AUSGABEN.map((a) => (
                <Card key={a.version}>
                    <CardHeader
                        title={
                            <span className="flex flex-wrap items-center gap-2">
                                {a.datum ? `Version ${a.version}` : a.version}
                                {a.version === INSTALLIERT.version && <Badge>aktuell</Badge>}
                            </span>
                        }
                        description={a.datum}
                    />
                    <CardContent className="grid gap-4">
                        {a.abschnitte.map((s) => (
                            <section key={s.titel} className="grid gap-2 text-sm">
                                <h3 className="font-semibold">{s.titel}</h3>
                                <Markdown source={s.punkte.map((p) => `- ${p}`).join('\n')} />
                            </section>
                        ))}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

export function MusterVersionenSeite() {
    return (
        <MusterSeite
            abschnitt="§3.17"
            beispiel={<VersionenBeispiel />}
            aufbau={[
                'Einstieg über die Version in der Fusszeile (AppFooter) und die Version-Box der Seitenleiste (SideNavVersion)',
                'Zuoberst die installierte Version mit Stufe, Build und Datum; bei Vorabversionen die Zahl der Änderungen und das Ziel',
                '«Fehler melden» und «Idee vorschlagen» öffnen das passende Formular, die Version ist schon eingetragen',
                'Schalter «Neuerungen als Mitteilung» nur für die Verwaltung, gilt sofort',
                'Je Version eine Karte mit Datum und Abschnitten aus dem CHANGELOG, neueste zuerst; die laufende trägt «aktuell»',
            ]}
            code={`
import { PageHeader, Card, CardHeader, CardContent, StageBadge, Badge, SettingRow, Switch } from '@eduksx/ui';

<PageHeader title="Versionen" description="Was sich geändert hat." />
<Card><CardContent>Version 0.9.0 <StageBadge stage="beta" /> Build 4a20da5 …</CardContent></Card>
{ausgaben.map((a) => (
  <Card><CardHeader title={<>Version {a.version} {a.version === installiert && <Badge>aktuell</Badge>}</>} description={a.datum} />…</Card>
))}
`}
            pruefen={['Die laufende Version ist auf einen Blick erkennbar («aktuell»)', 'Stufe, Build und Datum stehen zuoberst', 'Hervorhebungen und Code aus dem CHANGELOG erscheinen richtig, kein HTML']}
        />
    );
}
