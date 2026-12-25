import { Bell, CalendarDays, Clock, FileSignature, Home, ListChecks, Search, User } from 'lucide-react';
import { Button } from '../../../../src/components/button';
import { ProgressRing, TrendLine } from '../../../../src/components/cockpit';
import { Dock, Tile, TileGrid } from '../../../../src/components/tile';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

// Nur erfundene Beispieldaten (AGENTS.md).
export function StartseiteSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Kacheln">
                        <TileGrid label="Heute">
                            <Tile title="Stempeluhr" icon={<Clock />} action={<Button>Ausstempeln</Button>}>
                                <p className="text-2xl font-semibold tabular-nums">06:42</p>
                                <p className="text-muted-foreground">eingestempelt seit 07:15, Soll heute 8:24</p>
                            </Tile>
                            <Tile title="Nächster Termin" icon={<CalendarDays />} href="#/startseite">
                                <p className="font-medium">Konvent</p>
                                <p className="text-muted-foreground">Mittwoch 13:30, Aula</p>
                            </Tile>
                            <Tile title="Zu signieren" icon={<FileSignature />} href="#/startseite">
                                <p className="text-2xl font-semibold tabular-nums">3</p>
                                <p className="text-muted-foreground">Dokumente warten auf dich</p>
                            </Tile>
                            <Tile title="Aufgaben diese Woche" icon={<ListChecks />} span={2}>
                                <ul className="space-y-1">
                                    <li>Pensenplanung abschliessen – Freitag</li>
                                    <li>Zeugnisnoten 2a eintragen – nächste Woche</li>
                                </ul>
                            </Tile>
                        </TileGrid>
                    </Example>
                    <Example label="Dock (auf dem Handy fest unten, hier als Vorschau)" className="max-sm:px-0!">
                        <div className="max-w-sm">
                            <Dock
                                preview
                                actions={[
                                    { label: 'Start', icon: <Home />, href: '#/startseite', current: true },
                                    { label: 'Suchen', icon: <Search />, onClick: () => undefined },
                                    { label: 'Stempeln', icon: <Clock />, onClick: () => undefined },
                                    { label: 'Meldungen', icon: <Bell />, href: '#/startseite' },
                                    { label: 'Ich', icon: <User />, href: '#/startseite' },
                                ]}
                            />
                        </div>
                    </Example>
                    <Example label="Cockpit">
                        <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
                            <div className="flex flex-wrap justify-center gap-6">
                                <ProgressRing value={82} label="Stellenplan" detail="82 von 100 Stellenprozenten" />
                                <ProgressRing value={5} max={8} label="Aufgaben" valueText="5/8" detail="5 von 8 erledigt" />
                                <ProgressRing value={2} max={3} label="Signaturen" valueText="2/3" detail="1 offen" />
                            </div>
                            <TrendLine label="Arbeitszeit diese Woche" values={[8.1, 8.6, 7.9, 9.2, 6.5]} labels={['Mo', 'Di', 'Mi', 'Do', 'Fr']} target={8.4} unit="h" />
                        </div>
                    </Example>
                </div>
            }
            code={`
import { Tile, TileGrid, Dock, ProgressRing, TrendLine } from '@eduksx/ui';

<TileGrid label="Heute">
    <Tile title="Stempeluhr" icon={<Clock />} action={<Button>Ausstempeln</Button>}>…</Tile>
    <Tile title="Nächster Termin" icon={<CalendarDays />} href="/termine/42">…</Tile>
</TileGrid>
<Dock actions={[{ label: 'Start', icon: <Home />, href: '/', current: true }, …]} />   {/* nur Handy */}

<ProgressRing value={82} label="Stellenplan" detail="82 von 100 Stellenprozenten" />
<TrendLine label="Arbeitszeit" values={[8.1, 8.6, 7.9]} target={8.4} unit="h" labels={['Mo', 'Di', 'Mi']} />
`}
            pruefen={[
                'Kacheln: Desktop mehrspaltig, Handy einspaltig; ganze Kachel mit Link klickbar, Fokus sichtbar',
                'Dock: drei bis fünf Aktionen, Ziele mind. 44 px, aktuelle Seite hervorgehoben (nicht nur Farbe: fett)',
                'Cockpit hell, dunkel, Kontrast und in jedem Theme lesbar – kein fester Dunkel-Stil',
                'Ringe und Kurve: jeder Wert steht auch als Text (im Ring, darunter, «Werte als Text»)',
                '«Animationen reduzieren»: Ringe springen ohne Übergang',
            ]}
        />
    );
}
