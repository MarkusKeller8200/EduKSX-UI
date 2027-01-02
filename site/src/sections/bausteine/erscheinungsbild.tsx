import { useState, type CSSProperties } from 'react';
import { APPEARANCE_DEFAULTS, APPEARANCE_THEMES, AppearanceButton, AppearanceDialog, DENSITY_LABELS, type Appearance, type Density } from '../../../../src/components/appearance';
import { AppHeader } from '../../../../src/components/app-header';
import { Button } from '../../../../src/components/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../../src/components/table';
import { TOKENS_DENSITY } from './dichte-werte';
import { Example } from '../../ui';
import { MODULES } from './beispieldaten';
import { BausteinSeite } from './vorlage';

/** Ausschnitt in einer Dichte: setzt das Abstandsraster nur hier (Beispiel, die Seite selbst bleibt). */
function Ausschnitt({ dichte }: { dichte: Density }) {
    return (
        <div style={{ '--spacing': TOKENS_DENSITY[dichte] } as CSSProperties} className="min-w-0 space-y-3 rounded-md border border-border p-4">
            <p className="text-sm font-semibold">{DENSITY_LABELS[dichte]}</p>
            <div className="flex flex-wrap gap-2">
                <Button>Speichern</Button>
                <Button variant="outline">Abbrechen</Button>
            </div>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead numeric>Lektionen</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {[['Muster Anna', 24], ['Beispiel Ben', 18], ['Test Carla', 12]].map(([n, l]) => (
                        <TableRow key={n}>
                            <TableCell>{n}</TableCell>
                            <TableCell numeric>{l}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

export function ErscheinungsbildSeite() {
    // Nur Anzeige: Das Fenster im Beispiel ändert die Testseite nicht (dafür ist der Knopf in der Kopfzeile da).
    const [open, setOpen] = useState(false);
    const [wert, setWert] = useState<Appearance>(APPEARANCE_DEFAULTS);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="AppearanceDialog">
                        <div className="flex flex-wrap items-center gap-4">
                            <Button variant="outline" onClick={() => setOpen(true)}>
                                Fenster «Erscheinungsbild» öffnen
                            </Button>
                            <p className="text-sm text-muted-foreground" aria-live="polite">
                                Gewählt: {APPEARANCE_THEMES.find((t) => t.key === wert.theme)?.name}, {DENSITY_LABELS[wert.density]}
                                {wert.reduceMotion && ', Animationen reduziert'}
                                {wert.reduceTransparency && ', ohne Transparenz'}
                            </p>
                        </div>
                        <AppearanceDialog
                            open={open}
                            onOpenChange={setOpen}
                            value={wert}
                            onChange={(c) => setWert((w) => ({ ...w, ...c }))}
                            onReset={() => setWert(APPEARANCE_DEFAULTS)}
                            defaultsLabel="Beispiel: Änderungen wirken hier nur auf die Anzeige darüber."
                        />
                    </Example>
                    <Example label="Dichte im Vergleich">
                        <div className="grid gap-3 lg:grid-cols-3">
                            {(['kompakt', 'normal', 'komfortabel'] as Density[]).map((d) => (
                                <Ausschnitt key={d} dichte={d} />
                            ))}
                        </div>
                    </Example>
                    <Example label="In der Kopfzeile rechts (wirkt auf die ganze Testseite)" className="p-0">
                        <AppHeader product="Glossary" homeUrl="#/erscheinungsbild" modules={MODULES} currentModule="glossary">
                            <AppearanceButton />
                        </AppHeader>
                    </Example>
                </div>
            }
            code={`
import { AppearanceButton, colorSchemeInitScript } from '@eduksx/ui';

// <head>: <script>{colorSchemeInitScript()}</script> setzt auch Theme, Dichte, Bewegung, Transparenz (kein Aufblitzen)
//   mit CSP: nonce oder Hash am <script>. Erlaubt die CSP nur Dateien, stattdessen dist/startskript.js des Pakets (@eduksx/ui/startskript.js)
//   beim Bauen kopieren und im <head> vor dem CSS laden: <script src="/startskript.js"></script>

<AppHeader product="Glossary" modules={modules}>
    <ColorSchemeToggle … /> <ContrastToggle … /> <ViewWidthToggle … />
    <AppearanceButton
        defaults={{ theme: 'eduksx', density: 'normal', reduceMotion: false, reduceTransparency: false, stil: 'klassisch', moduleSymbols: 'stil',
            align: 'center', alignInHeader: true }}      // Ausrichtung ohne eigene Wahl (#466)
        themes={freigegebeneThemes}       // DS11: vom Admin der Organisation freigegeben
    />
</AppHeader>

// Öffentliche Leseseite: Dichte bleibt Normal
<main data-dichte-fest>…</main>
`}
            pruefen={[
                'Knopf «Erscheinungsbild» (Palette) mit Tooltip, öffnet das Fenster; Esc schliesst, Fokus kehrt zum Knopf zurück',
                'Theme, Dichte, Animationen und Transparenz wirken sofort auf die ganze Seite',
                'Kompakt / Normal / Komfortabel sichtbar an Knöpfen, Tabellen und Abständen; im Handy-Rahmen bleibt Kompakt ohne Wirkung',
                '«Animationen reduzieren»: keine Übergänge mehr (z. B. Hover, Dialog)',
                '«Transparenz deaktivieren»: Hintergrund hinter dem Dialog deckend',
                '«Auf Vorgabe zurücksetzen» stellt alles zurück; Neu laden behält die Wahl ohne Aufblitzen',
                'Schreibt die Schule «Animationen reduzieren» oder «Transparenz deaktivieren» vor, hebt die eigene Wahl das auch nach dem Neuladen auf',
                'Mit Tab und Pfeiltasten bedienbar, Optionen als Optionsfelder angesagt',
            ]}
        />
    );
}
