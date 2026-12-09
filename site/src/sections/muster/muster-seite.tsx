import { useEffect, useState, type ReactNode } from 'react';
import { useEntry } from '../../entry-context';
import { useKiCode } from '../../ki';
import { Block, Example, docUrl } from '../../ui';

/*
 * Gerüst einer Seitenmuster-Seite (DS28, #146–#149): Beispiel als ganze Seite in <Example> (hell/dunkel, Vergleich,
 * Geräte der Vorschau-Leiste), darunter Aufbau, Verwendung und «Zum Prüfen». Muster sind Vorlagen aus den Bausteinen
 * von @eduksx/ui (O11), keine eigenen Seitenbausteine.
 */
export function MusterSeite({ beispiel, aufbau, code, pruefen, abschnitt }: { beispiel: ReactNode; aufbau: string[]; code: string; pruefen: string[]; abschnitt: string }) {
    const entry = useEntry();
    useKiCode(code);
    return (
        <div className="space-y-8">
            <div data-slot="baustein-beispiele">
                <Block title="Beispiel" note="Erfundene Daten. Knöpfe und Filter funktionieren, gespeichert wird nichts.">
                    <Example label={entry?.title ?? 'Seitenmuster'}>{beispiel}</Example>
                </Block>
            </div>
            <Block title="Aufbau">
                <ul className="max-w-prose list-disc space-y-1 pl-5">
                    {aufbau.map((a) => (
                        <li key={a}>{a}</li>
                    ))}
                </ul>
                <p className="text-sm text-muted-foreground">
                    Regeln:{' '}
                    <a className="text-link underline" href={docUrl('docs/KONZEPT-OBERFLAECHE.md')}>
                        KONZEPT-OBERFLAECHE {abschnitt}
                    </a>
                </p>
            </Block>
            <Block title="Verwendung">
                <pre tabIndex={0} aria-label="Beispielcode" className="overflow-x-auto rounded-lg border border-border bg-muted p-4 text-sm focus-visible:outline-2 focus-visible:outline-ring">
                    <code>{code.trim()}</code>
                </pre>
            </Block>
            <Block title="Zum Prüfen" note="Hell, dunkel, Kontrast und alle Themes; Handy und Tablet hoch/quer; nur mit Tastatur.">
                <ul className="max-w-prose list-disc space-y-1 pl-5">
                    {[...pruefen, 'Bedienung nur mit Tastatur, Fokus immer sichtbar', 'GUI-Tester ohne Fehler (axe-core)', 'Handy und Tablet hoch/quer: nichts läuft über'].map((p) => (
                        <li key={p}>{p}</li>
                    ))}
                </ul>
            </Block>
        </div>
    );
}

/** Breite Ansicht (ab 64rem): Liste und Detail nebeneinander; schmal als eigene Seiten (KONZEPT-OBERFLAECHE 3.10). */
export function useBreit(query = '(min-width: 64rem)'): boolean {
    const get = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
    const [breit, setBreit] = useState(get);
    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return;
        const mq = window.matchMedia(query);
        const on = () => setBreit(mq.matches);
        mq.addEventListener?.('change', on);
        return () => mq.removeEventListener?.('change', on);
    }, [query]);
    return breit;
}

/** Ansage für Bildschirmleser und sichtbarer Text (z. B. «Gespeichert»), ersetzt in den Beispielen echte Aktionen. */
export function useHinweis() {
    const [text, setText] = useState('');
    const anzeige = (
        <p className="min-h-5 text-sm text-muted-foreground" role="status">
            {text}
        </p>
    );
    return [anzeige, setText] as const;
}

/* Erfundene Beispieldaten (AGENTS.md: keine echten Personen). */
export type Geraet = { id: string; name: string; art: 'Laptop' | 'Tablet' | 'Beamer'; ort: string; zustand: 'bereit' | 'ausgeliehen' | 'defekt'; inventar: string; gekauft: string; notiz?: string };

export const GERAETE: Geraet[] = [
    { id: 'g1', name: 'Laptop 01', art: 'Laptop', ort: 'Schulhaus Nord, Zimmer 12', zustand: 'bereit', inventar: 'INV-2023-001', gekauft: '14.08.2023' },
    { id: 'g2', name: 'Laptop 02', art: 'Laptop', ort: 'Schulhaus Nord, Zimmer 12', zustand: 'ausgeliehen', inventar: 'INV-2023-002', gekauft: '14.08.2023', notiz: 'Ladegerät fehlt' },
    { id: 'g3', name: 'Tablet A', art: 'Tablet', ort: 'Schulhaus Süd, Bibliothek', zustand: 'bereit', inventar: 'INV-2024-017', gekauft: '02.02.2024' },
    { id: 'g4', name: 'Tablet B', art: 'Tablet', ort: 'Schulhaus Süd, Bibliothek', zustand: 'defekt', inventar: 'INV-2024-018', gekauft: '02.02.2024', notiz: 'Display gesprungen' },
    { id: 'g5', name: 'Beamer Aula', art: 'Beamer', ort: 'Schulhaus Nord, Aula', zustand: 'bereit', inventar: 'INV-2021-004', gekauft: '30.06.2021' },
    { id: 'g6', name: 'Laptop 03', art: 'Laptop', ort: 'Schulhaus Süd, Zimmer 3', zustand: 'ausgeliehen', inventar: 'INV-2023-003', gekauft: '14.08.2023' },
    { id: 'g7', name: 'Tablet C', art: 'Tablet', ort: 'Schulhaus Nord, Zimmer 8', zustand: 'bereit', inventar: 'INV-2024-019', gekauft: '02.02.2024' },
    { id: 'g8', name: 'Laptop 04', art: 'Laptop', ort: 'Schulhaus Nord, Zimmer 12', zustand: 'bereit', inventar: 'INV-2023-004', gekauft: '14.08.2023' },
    { id: 'g9', name: 'Beamer Zimmer 3', art: 'Beamer', ort: 'Schulhaus Süd, Zimmer 3', zustand: 'defekt', inventar: 'INV-2020-002', gekauft: '11.09.2020', notiz: 'Lampe ersetzen' },
    { id: 'g10', name: 'Tablet D', art: 'Tablet', ort: 'Schulhaus Süd, Zimmer 5', zustand: 'ausgeliehen', inventar: 'INV-2024-020', gekauft: '02.02.2024' },
    { id: 'g11', name: 'Laptop 05', art: 'Laptop', ort: 'Schulhaus Süd, Zimmer 5', zustand: 'bereit', inventar: 'INV-2025-001', gekauft: '18.08.2025' },
    { id: 'g12', name: 'Laptop 06', art: 'Laptop', ort: 'Schulhaus Süd, Zimmer 5', zustand: 'bereit', inventar: 'INV-2025-002', gekauft: '18.08.2025' },
];

export const ZUSTAND_TEXT: Record<Geraet['zustand'], string> = { bereit: 'Bereit', ausgeliehen: 'Ausgeliehen', defekt: 'Defekt' };
export const ZUSTAND_VARIANTE: Record<Geraet['zustand'], 'success' | 'info' | 'destructive'> = { bereit: 'success', ausgeliehen: 'info', defekt: 'destructive' };
