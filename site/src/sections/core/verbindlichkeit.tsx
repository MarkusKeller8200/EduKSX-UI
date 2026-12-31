import { Badge } from '../../../../src/components/badge';

/** Muss ein Modul den Baustein des Core nutzen? Gleiche Einteilung wie die Übersicht im Core (EduKSX-Core #613). */
export function Verbindlichkeit({ art, wenn }: { art: 'pflicht' | 'bedingt' | 'freiwillig'; wenn?: string }) {
    return (
        <p className="flex flex-wrap items-center gap-2 text-sm">
            <span>Für Module, die EduKSX-Core beziehen:</span>
            <Badge variant={art === 'pflicht' ? 'default' : art === 'bedingt' ? 'secondary' : 'outline'}>{art === 'pflicht' ? 'Pflicht' : art === 'bedingt' ? `Pflicht, wenn ${wenn}` : 'Freiwillig'}</Badge>
            <a className="text-link underline" href="https://markuskeller8200.github.io/EduKSX-Core/bausteine.html" target="_blank" rel="noreferrer">
                Was Core mitbringt
            </a>
        </p>
    );
}
