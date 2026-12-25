import { useState } from 'react';
import { Block, Code, Example } from '../ui';

// Prüfseite zu Entscheid M7 (#97: früher eigene HTML-Datei docs/pruefseiten/schriftgewichte.html).
// Hell und dunkel nebeneinander über den Vergleich in der Vorschau-Leiste.

function Fliesstext({ gewicht, rueckfall = false }: { gewicht: number; rueckfall?: boolean }) {
    return (
        <div className="space-y-3" style={{ fontWeight: gewicht, fontFamily: rueckfall ? 'system-ui, sans-serif' : undefined }}>
            <p>
                <span className="text-term-underline underline decoration-term-underline underline-offset-4">Lehrplan 21</span> ist der
                gemeinsame Lehrplan der 21 deutsch- und mehrsprachigen Kantone. Er beschreibt die Kompetenzen, die Schülerinnen und
                Schüler bis zum Ende der Volksschule erwerben, gegliedert in drei Zyklen.
            </p>
            <p className="text-sm text-muted-foreground">
                Zuletzt geändert am 22.11.2026, 14:32 · Quelle: Bildungsdirektion · ID <Code>glossary.term.4711</Code>
            </p>
            <p>
                Verwandte Begriffe: <a href="#/schriftgewichte" className="text-link underline underline-offset-2">Zyklus</a>,{' '}
                <a href="#/schriftgewichte" className="text-link underline underline-offset-2">Kompetenzbereich</a>
            </p>
        </div>
    );
}

function Titel({ h1, h2, text }: { h1: number; h2: number; text: number }) {
    return (
        <div className="space-y-2">
            <h3 className="text-2xl leading-tight" style={{ fontWeight: h1 }}>Systematische Rechtssammlung</h3>
            <p className="text-sm text-muted-foreground" style={{ fontWeight: text }}>EduKSX-Codex · 148 Erlasse, 12 in Vernehmlassung</p>
            <h4 className="text-lg leading-snug" style={{ fontWeight: h2 }}>Personalreglement der Schule</h4>
            <p style={{ fontWeight: text }}>Gültig ab 01.08.2026. Ersetzt die Fassung vom 01.08.2022.</p>
        </div>
    );
}

function Paar({ links, rechts }: { links: [string, React.ReactNode]; rechts: [string, React.ReactNode] }) {
    return (
        <div className="grid gap-4 md:grid-cols-2">
            {[links, rechts].map(([titel, inhalt]) => (
                <div key={titel} className="min-w-0 space-y-2">
                    <p className="text-sm font-medium">{titel}</p>
                    <Example>{inhalt}</Example>
                </div>
            ))}
        </div>
    );
}

export function Schriftgewichte() {
    const [groesse, setGroesse] = useState(16);
    return (
        <div className="space-y-10" style={{ fontSize: `${groesse}px` }}>
            <p className="max-w-prose">
                Vergleich für Entscheid M7 (entschieden 22.11.2026: 400/500/600/700, keine Zwischengewichte). Hell und dunkel
                nebeneinander mit dem Vergleich-Knopf in der Vorschau-Leiste.
            </p>
            <label className="flex max-w-sm items-center gap-3 text-sm">
                Schriftgrösse
                <input type="range" min={13} max={20} step={1} value={groesse} onChange={(e) => setGroesse(Number(e.target.value))} className="flex-1 accent-primary-mark" />
                <output className="w-12 tabular-nums">{groesse} px</output>
            </label>
            <Block title="1 · Fliesstext" note="Wirkt 450 am Bildschirm ruhiger und satter, ohne fett zu werden? Achte auf Sekundärtext und dunkle Fläche.">
                <Paar links={['Heute · Text 400', <Fliesstext gewicht={400} />]} rechts={['Geprüft · Text 450', <Fliesstext gewicht={450} />]} />
            </Block>
            <Block title="2 · Titel" note="Titel 600, Zwischentitel 500 gegen 550 für beide. Die Wortmarke bleibt bei 600–700.">
                <Paar links={['Heute · Titel 600 · Zwischentitel 500', <Titel h1={600} h2={500} text={400} />]} rechts={['Geprüft · Titel 550 · Text 450', <Titel h1={550} h2={550} text={450} />]} />
            </Block>
            <Block title="3 · Rückfall ohne Inter" note="Gleicher Text mit system-ui. Statische Systemschriften runden 450 auf 400 oder 500 und 550 auf 600.">
                <Paar links={['system-ui · 400', <Fliesstext gewicht={400} rueckfall />]} rechts={['system-ui · 450', <Fliesstext gewicht={450} rueckfall />]} />
            </Block>
            <ul className="max-w-prose list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                <li><strong className="font-semibold text-foreground">Lesbarkeit:</strong> 450 verstärkt den Strich um etwa ein Achtel, vor allem bei 13–15 px und auf Windows sichtbar.</li>
                <li><strong className="font-semibold text-foreground">Kontrast:</strong> Die Farbwerte und damit das WCAG-Verhältnis ändern sich nicht.</li>
                <li><strong className="font-semibold text-foreground">Voraussetzung:</strong> 450 und 550 nur mit Inter Variable (selbst gehostet).</li>
            </ul>
        </div>
    );
}
