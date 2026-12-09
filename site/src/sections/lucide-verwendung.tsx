import { useEffect, useState, type ComponentType, type SVGProps } from 'react';
import { Badge } from '../../../src/components/badge';
import MODULE from '../../../scripts/verwendung-module.json';
import VERWENDUNG from '../lucide-verwendung.json';
import { Block, Code, Example } from '../ui';

// Lucide-Bediensymbole je Modul (#195, DS35, KONZEPT-MARKE §6.2): Daten aus scripts/verwendung.mjs (wöchentlich per
// Workflow «Verwendet in»), Module melden nichts von Hand.
type Fund = { seite: string; weg: 'ui' | 'direkt' };
type Daten = Record<string, Record<string, Fund[]>>;
type Symbole = Record<string, ComponentType<SVGProps<SVGSVGElement>>>;
type Geladen = { alle: Symbole; aktuell: Set<string> };

const DATEN = VERWENDUNG as Daten;
const MODULE_NAMEN = (MODULE as { modul: string }[]).map((m) => m.modul);

/** In wie vielen Modulen ein Symbol vorkommt. */
function modulAnzahl(symbol: string) {
    return Object.values(DATEN).filter((s) => symbol in s).length;
}

function Symbol({ name, symbole }: { name: string; symbole: Geladen | null }) {
    const S = symbole?.alle[name];
    return S ? <S aria-hidden="true" className="size-4 shrink-0" /> : <span aria-hidden="true" className="inline-block size-4 shrink-0 rounded-sm bg-muted" />;
}

export function LucideVerwendung() {
    const [symbole, setSymbole] = useState<Geladen | null>(null);
    useEffect(() => {
        let aktiv = true;
        void import('./lucide-alle').then((m) => aktiv && setSymbole({ alle: m.alle as unknown as Symbole, aktuell: new Set(Object.keys(m.icons)) }));
        return () => {
            aktiv = false;
        };
    }, []);

    return (
        <Block
            title="Lucide-Bediensymbole je Modul"
            note={
                <>
                    Module beziehen Bediensymbole über <Code>@eduksx/ui/lucide</Code> (DS35) und melden nichts von Hand: das Skript{' '}
                    <Code>scripts/verwendung.mjs</Code> erfasst jede Woche, welches Modul welche Symbole wo nutzt. Umrandet = in mehreren
                    Modulen genutzt. «noch umstellen» = Import noch direkt aus <Code>lucide-react</Code>. «alter Name» = Lucide führt das
                    Symbol unter einem neuen Namen, beim Umstellen mitziehen.
                </>
            }
        >
            <Example label="Lucide je Modul">
                <ul className="space-y-3">
                    {MODULE_NAMEN.map((modul) => {
                        const s = DATEN[modul];
                        if (!s) {
                            return (
                                <li key={modul} className="rounded-md border border-dashed border-border p-3 text-sm">
                                    <span className="font-medium">{modul}</span> <span className="text-xs text-muted-foreground">· noch nicht erfasst (nächster Lauf «Verwendet in»)</span>
                                </li>
                            );
                        }
                        const namen = Object.keys(s);
                        const direkt = namen.filter((n) => s[n].some((f) => f.weg === 'direkt'));
                        return (
                            <li key={modul} className="rounded-md border border-border p-3">
                                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                    {modul}
                                    <span className="text-xs font-normal text-muted-foreground">
                                        · {namen.length} Symbol{namen.length === 1 ? '' : 'e'}
                                    </span>
                                    {direkt.length > 0 ? <Badge variant="warning">{direkt.length} noch umstellen</Badge> : <Badge variant="success">alle über @eduksx/ui</Badge>}
                                </p>
                                <ul className="mt-2 flex flex-wrap gap-2">
                                    {namen.map((n) => (
                                        <li
                                            key={n}
                                            className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs ${modulAnzahl(n) > 1 ? 'border border-border' : ''}`}
                                        >
                                            <Symbol name={n} symbole={symbole} />
                                            {n}
                                            {direkt.includes(n) ? <span className="text-muted-foreground">(direkt)</span> : null}
                                            {symbole && !symbole.aktuell.has(n) ? <span className="text-muted-foreground">(alter Name)</span> : null}
                                        </li>
                                    ))}
                                </ul>
                                <details className="mt-2 text-xs">
                                    <summary className="cursor-pointer text-muted-foreground">Fundstellen</summary>
                                    <ul className="mt-1 space-y-0.5">
                                        {namen.map((n) => (
                                            <li key={n}>
                                                <span className="font-medium">{n}</span>: {s[n].map((f) => (f.weg === 'direkt' ? `${f.seite} (direkt)` : f.seite)).join(', ')}
                                            </li>
                                        ))}
                                    </ul>
                                </details>
                            </li>
                        );
                    })}
                </ul>
            </Example>
        </Block>
    );
}
