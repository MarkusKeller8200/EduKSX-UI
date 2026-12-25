import { useEffect, useState } from 'react';
import { cn } from '../lib/cn';
import { useModuleSymbols, type ModuleSymbolSet } from '../lib/stil';
import { EDUKSX_ICON_NAMES, EduksxIcon } from './eduksx-icon';
import type { EduksxIconName } from './eduksx-icons.data';

type Campus = Exclude<ModuleSymbolSet, 'klar'>;
type Fassungen = { hell: Record<string, string>; dunkel: Record<string, string> };

/** Je Set eine eigene Datei, erst geladen, wenn ein Symbol daraus gezeigt wird. */
const LADEN: Record<Campus, () => Promise<Fassungen>> = {
    'campus-2d': () => import('../generated/campus-2d'),
    'campus-3d': () => import('../generated/campus-3d'),
};
const geladen: Partial<Record<Campus, Fassungen>> = {};

function useCampus(set: ModuleSymbolSet): Fassungen | undefined {
    const [, neu] = useState(0);
    useEffect(() => {
        if (set === 'klar') return;
        if (geladen[set]) {
            neu((n) => n + 1); // zwischen Rendern und Effekt von einem anderen Symbol geladen
            return;
        }
        let da = true;
        LADEN[set]()
            .then((f) => {
                geladen[set] = f;
                if (da) neu((n) => n + 1);
            })
            .catch(() => undefined); // offline: es bleibt beim klaren Symbol
        return () => {
            da = false;
        };
    }, [set]);
    return set === 'klar' ? undefined : geladen[set];
}

const alsBild = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Modulschlüssel (Modulregister) als Name eines Symbols, sonst `undefined`. */
export function moduleSymbolName(key: string): EduksxIconName | undefined {
    return (EDUKSX_ICON_NAMES as string[]).includes(key) ? (key as EduksxIconName) : undefined;
}

export type ModuleSymbolProps = {
    name: EduksxIconName;
    size?: number;
    /** Festes Set; ohne Angabe gilt die Wahl der Person im Fenster «Erscheinungsbild» */
    set?: ModuleSymbolSet;
    /** Beschriftung für Bildschirmleser; ohne `title` ist das Symbol dekorativ */
    title?: string;
    className?: string;
};

/**
 * Symbol eines Moduls im gewählten Set (#287, KONZEPT-MARKE §6): Klar (freigegebenes Set, `EduksxIcon`), Campus 2D oder
 * Campus 3D. Bis das Campus-Set geladen ist, steht das klare Symbol in derselben Grösse da.
 */
export function ModuleSymbol({ name, size = 24, set, title, className }: ModuleSymbolProps) {
    const gewaehlt = useModuleSymbols();
    const aktiv = set ?? gewaehlt;
    const f = useCampus(aktiv);
    if (!f?.hell[name]) return <EduksxIcon data-edx="stil" name={name} size={size} title={title} className={className} />;
    return (
        <span
            data-edx="stil"
            data-slot="module-symbol"
            data-set={aktiv}
            {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
            className={cn('inline-flex shrink-0', className)}
            style={{ width: size, height: size }}
        >
            <img data-symbol-schema="hell" src={alsBild(f.hell[name])} alt="" width={size} height={size} draggable={false} />
            <img data-symbol-schema="dunkel" src={alsBild(f.dunkel[name])} alt="" width={size} height={size} draggable={false} />
        </span>
    );
}
