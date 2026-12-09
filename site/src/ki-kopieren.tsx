import { useEffect, useState } from 'react';
import { Check, ClipboardCopy, Eye } from 'lucide-react';
import { Button, IconButton } from '../../src/components/button';
import { Dialog } from '../../src/components/dialog';
import { useEntry } from './entry-context';
import { kennung, kiAnweisung, kopieren, useKiCodeRef } from './ki';
import type { Entry } from './registry';

type Zustand = 'bereit' | 'kopiert' | 'fehler';

/** Kopieren mit Rückmeldung; klappt es nicht, öffnet sich die Anweisung zum Markieren. */
function useKopieren(text: () => string) {
    const [zustand, setZustand] = useState<Zustand>('bereit');
    const [offen, setOffen] = useState(false);
    useEffect(() => {
        if (zustand !== 'kopiert') return;
        const t = setTimeout(() => setZustand('bereit'), 2500);
        return () => clearTimeout(t);
    }, [zustand]);
    const los = async () => {
        const ok = await kopieren(text());
        setZustand(ok ? 'kopiert' : 'fehler');
        if (!ok) setOffen(true);
    };
    return { zustand, los, offen, setOffen };
}

function AnweisungDialog({ open, onOpenChange, titel, text, fehler }: { open: boolean; onOpenChange: (o: boolean) => void; titel: string; text: string; fehler?: boolean }) {
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            size="lg"
            title={`KI-Anweisung: ${titel}`}
            description={fehler ? 'Kopieren hat nicht geklappt: Text markieren und mit Ctrl/⌘ C kopieren.' : 'Diesen Text in den Chat des Modul-Projekts einfügen.'}
        >
            <pre tabIndex={0} aria-label="KI-Anweisung" className="max-h-[60dvh] overflow-auto rounded-lg border border-border bg-muted p-4 text-sm whitespace-pre-wrap select-all focus-visible:outline-2 focus-visible:outline-ring">
                {text}
            </pre>
        </Dialog>
    );
}

/** Rückmeldung für Bildschirmleser und sichtbar (WCAG 4.1.3). */
function Meldung({ zustand }: { zustand: Zustand }) {
    return (
        <span role="status" className="text-sm text-muted-foreground">
            {zustand === 'kopiert' ? 'Kopiert' : zustand === 'fehler' ? 'Nicht kopiert' : ''}
        </span>
    );
}

/** Seitenkopf: Kennung der Seite, «Für KI kopieren» und «Anweisung ansehen» (#191). */
export function KiSeite({ entry }: { entry: Entry }) {
    const ref = useKiCodeRef();
    const text = () => kiAnweisung({ entry, code: ref.current });
    const { zustand, los, offen, setOffen } = useKopieren(text);
    const [ansehen, setAnsehen] = useState(false);
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2" data-ki-kennung={kennung(entry.id)}>
            <span className="text-sm text-muted-foreground">Kennung</span>
            <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-sm">{kennung(entry.id)}</code>
            <Button size="sm" variant="outline" icon={zustand === 'kopiert' ? <Check aria-hidden="true" /> : <ClipboardCopy aria-hidden="true" />} onClick={los}>
                Für KI kopieren
            </Button>
            <Button size="sm" variant="ghost" icon={<Eye aria-hidden="true" />} onClick={() => setAnsehen(true)}>
                Anweisung ansehen
            </Button>
            <Meldung zustand={zustand} />
            {(ansehen || offen) && (
                <AnweisungDialog
                    open
                    onOpenChange={(o) => {
                        if (!o) {
                            setAnsehen(false);
                            setOffen(false);
                        }
                    }}
                    titel={kennung(entry.id)}
                    text={text()}
                    fehler={offen}
                />
            )}
        </div>
    );
}

/** Kopfzeile eines beschrifteten Beispiels: Beschriftung, Kennung und Kopier-Knopf (#191). */
export function KiBeispiel({ label }: { label: string }) {
    const entry = useEntry();
    const ref = useKiCodeRef();
    const k = entry ? kennung(entry.id, label) : '';
    const { zustand, los, offen, setOffen } = useKopieren(() => (entry ? kiAnweisung({ entry, code: ref.current, beispiel: label }) : ''));
    if (!entry) return <p className="text-xs font-medium text-muted-foreground">{label}</p>;
    return (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1" data-ki-kennung={k}>
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-xs text-muted-foreground">{k}</code>
            <IconButton
                size="icon-sm"
                label={zustand === 'kopiert' ? `Kopiert: ${k}` : `Für KI kopieren: ${k}`}
                icon={zustand === 'kopiert' ? <Check aria-hidden="true" /> : <ClipboardCopy aria-hidden="true" />}
                onClick={los}
            />
            <Meldung zustand={zustand} />
            {offen && <AnweisungDialog open onOpenChange={(o) => !o && setOffen(false)} titel={k} text={kiAnweisung({ entry, code: ref.current, beispiel: label })} fehler />}
        </div>
    );
}
