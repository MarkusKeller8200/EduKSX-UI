import { useState } from 'react';
import tokens from '../../../tokens/tokens.json';
import { Button } from '../../../src/components/button';
import { Dialog } from '../../../src/components/dialog';
import { DropdownMenu } from '../../../src/components/menu';
import { ToastProvider, useToast } from '../../../src/components/toast';
import { Tooltip } from '../../../src/components/tooltip';
import { Block, Code, Example, Table } from '../ui';

/* Prüfseite Ebenen (#142, KONZEPT-TOKENS §5a): alle Ebenen übereinander, dazu ein Live-Test mit echten Bausteinen. */

const LAYERS = Object.entries(tokens.layer).filter(([k]) => !k.startsWith('$')) as [string, { $value: number; $description?: string }][];

const BEISPIEL: Record<string, string> = {
    base: 'Inhalt der Seite',
    raised: 'angehefteter Tabellenkopf',
    header: 'Kopfzeile',
    dropdown: 'Menü, Popover',
    overlay: 'Abdunkelung',
    dialog: 'Dialog, Befehlspalette',
    toast: 'Meldung',
    tooltip: 'Tooltip',
};

function LiveTest() {
    const [offen, setOffen] = useState(false);
    const { toast } = useToast();
    return (
        <div className="flex flex-wrap gap-2">
            <Button onClick={() => setOffen(true)}>Dialog öffnen</Button>
            <Dialog
                open={offen}
                onOpenChange={setOffen}
                title="Dialog über der Kopfzeile"
                description="Im Dialog: Tooltip, Menü und Meldung müssen über dem Dialog liegen."
                footer={<Button onClick={() => setOffen(false)}>Fertig</Button>}
            >
                <div className="flex flex-wrap items-center gap-2">
                    <Tooltip content="Tooltip über dem Dialog">
                        <Button variant="outline">Tooltip zeigen</Button>
                    </Tooltip>
                    <DropdownMenu
                        trigger="Menü öffnen"
                        label="Aktionen"
                        items={[
                            { id: 'a', label: 'Kopieren', onSelect: () => undefined },
                            { id: 'b', label: 'Verschieben', onSelect: () => undefined },
                        ]}
                    />
                    <Button variant="secondary" onClick={() => toast({ title: 'Meldung über allem', description: 'Auch über dem offenen Dialog.', variant: 'success' })}>
                        Meldung zeigen
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}

export function Ebenen() {
    return (
        <div className="space-y-8">
            <p className="max-w-prose">
                Überlagerungen haben eine feste Reihenfolge. Im Code steht nie ein fester <Code>z-index</Code>, sondern ein Token{' '}
                <Code>layer.*</Code>: in CSS <Code>var(--layer-dialog)</Code>, in Tailwind <Code>z-(--layer-dialog)</Code>. Ein Test
                sucht in allen Bausteinen nach festen Werten wie <Code>z-50</Code> oder <Code>z-[60]</Code> und schlägt dann fehl.
            </p>
            <Block title="Alle Ebenen übereinander" note="Jede Fläche liegt mit ihrem Token über der vorherigen; die höhere Ebene verdeckt die tiefere.">
                <Example label="Ebenen">
                    <div className="relative isolate h-[22rem] overflow-hidden [--versatz:1rem] sm:[--versatz:1.6rem]" data-slot="ebenen-stapel">
                        {LAYERS.map(([name, t], i) => (
                            <div
                                key={name}
                                data-layer={name}
                                className="absolute flex w-44 flex-col justify-between sm:w-56 rounded-md border border-border bg-card p-2 text-xs shadow-md"
                                style={{ zIndex: `var(--layer-${name})`, top: `${i * 2.4}rem`, left: `calc(var(--versatz) * ${i})`, height: '4.5rem' }}
                            >
                                <span className="font-mono font-semibold">
                                    layer.{name} · {t.$value}
                                </span>
                                <span className="text-muted-foreground">{BEISPIEL[name] ?? t.$description}</span>
                            </div>
                        ))}
                    </div>
                </Example>
            </Block>
            <Block
                title="Live-Test mit echten Bausteinen"
                note="Dialog öffnen, dann im Dialog Tooltip, Menü und Meldung auslösen. Erwartet: Dialog über der Kopfzeile, Tooltip und Menü über dem Dialog, Meldung über allem."
            >
                <Example label="Live-Test">
                    <ToastProvider>
                        <LiveTest />
                    </ToastProvider>
                </Example>
            </Block>
            <Block title="Werte">
                <Table head={['Token', 'Wert', 'CSS', 'Verwendung']} caption="Ebenen-Tokens">
                    {LAYERS.map(([name, t]) => (
                        <tr key={name}>
                            <td className="font-mono">layer.{name}</td>
                            <td className="font-mono tabular-nums">{t.$value}</td>
                            <td className="font-mono">--layer-{name}</td>
                            <td>{t.$description}</td>
                        </tr>
                    ))}
                </Table>
            </Block>
        </div>
    );
}
