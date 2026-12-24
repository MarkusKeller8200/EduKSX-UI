import { useState } from 'react';
import { Badge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { Card, CardContent, CardHeader } from '../../../../src/components/card';
import { DEVELOPER_MODE_EVENT } from '../../../../src/components/developer-mode';
import { Dialog } from '../../../../src/components/dialog';
import { Field, Input } from '../../../../src/components/field';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

// Nur erfundene Beispieldaten (AGENTS.md).
export function EntwicklermodusSeite() {
    const [offen, setOffen] = useState(false);
    const [klicks, setKlicks] = useState(0);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Ein- und ausschalten">
                        <div className="flex flex-wrap items-center gap-4">
                            <Button onClick={() => window.dispatchEvent(new Event(DEVELOPER_MODE_EVENT))}>UI-Bausteine anzeigen oder ausblenden</Button>
                            <p className="text-sm text-muted-foreground">Im Modul über die Suche (Ctrl K): «UI-Bausteine anzeigen oder ausblenden».</p>
                        </div>
                    </Example>
                    <Example label="Beispielseite mit Bausteinen">
                        <Card>
                            <CardHeader title="Klasse 2a" description="Beispieldaten" />
                            <CardContent>
                                <div className="grid gap-4">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge>Aktiv</Badge>
                                        <Button variant="outline" onClick={() => setKlicks((n) => n + 1)}>
                                            Zählen
                                        </Button>
                                        <span className="text-sm text-muted-foreground" aria-live="polite">
                                            Geklickt: {klicks}
                                        </span>
                                        <Button variant="outline" onClick={() => setOffen(true)}>
                                            Dialog öffnen
                                        </Button>
                                    </div>
                                    <Field label="Bezeichnung">
                                        <Input defaultValue="Klasse 2a" />
                                    </Field>
                                </div>
                            </CardContent>
                        </Card>
                    </Example>
                    <Example label="Baustein des Moduls">
                        <div data-slot="stundenkarte" className="rounded-md border border-border p-3 text-sm">
                            Nicht aus @eduksx/ui: gestrichelter Rahmen mit «Modul: stundenkarte».
                        </div>
                    </Example>
                    <Dialog
                        open={offen}
                        onOpenChange={setOffen}
                        title="Bausteine in einem Dialog"
                        footer={
                            <Button variant="outline" onClick={() => setOffen(false)}>
                                Schliessen
                            </Button>
                        }
                    >
                        <Field label="Raum">
                            <Input defaultValue="A 12" />
                        </Field>
                    </Dialog>
                </div>
            }
            code={`
import { DeveloperMode, developerModeCommands } from '@eduksx/ui/experimental';

// Freigabe vom Server: nur DEV und TEST und nur mit dem Recht system.develop
<CommandPaletteButton items={[...befehle, ...developerModeCommands(darfEntwickeln)]} />
<DeveloperMode allowed={darfEntwickeln} />
`}
            pruefen={[
                'Hover, Rahmen und Liste lassen sich wechseln und beenden',
                'Die Rahmen liegen auch über einem offenen Dialog, Klicks bedienen weiterhin die Seite',
                'Alt+Klick kopiert die Kennung und löst den Knopf nicht aus',
                'Liste ganz mit der Tastatur bedienbar',
                'Eigene Bausteine des Moduls sind gestrichelt',
                'Beim Drucken fehlt die Anzeige',
            ]}
        />
    );
}
