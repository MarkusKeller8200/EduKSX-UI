import { useMemo, useState } from 'react';
import { CalendarDays, FileText, Settings, User } from 'lucide-react';
import { AppHeader } from '../../../../src/components/app-header';
import { Button } from '../../../../src/components/button';
import { APPEARANCE_COMMAND, CommandPalette, type CommandItem } from '../../../../src/components/command-palette';
import { Example } from '../../ui';
import { MODULES } from './beispieldaten';
import { BausteinSeite } from './vorlage';

// Nur erfundene Beispieldaten (AGENTS.md).
const PERSONEN = [
    ['Muster', 'Anna', 'Lehrperson, 2a'],
    ['Beispiel', 'Ben', 'Lehrperson, 3c'],
    ['Test', 'Carla', 'Schulverwaltung'],
    ['Probe', 'Dario', 'Lernender, 1b'],
];
const TERMINE = [
    ['Konvent', 'Mi 13:30'],
    ['Elternabend 2a', 'Do 19:00'],
    ['Pensenplanung abschliessen', 'Fr'],
];

export function SucheSeite() {
    const [open, setOpen] = useState(false);
    const [zuletzt, setZuletzt] = useState('–');
    const items = useMemo<CommandItem[]>(
        () => [
            { id: 'neu', group: 'Aktionen', label: 'Neue Absenz erfassen', icon: <FileText />, suggested: true, onSelect: () => setZuletzt('Neue Absenz erfassen') },
            { id: 'stempeln', group: 'Aktionen', label: 'Einstempeln', keywords: 'zeit stempeluhr', icon: <CalendarDays />, suggested: true, onSelect: () => setZuletzt('Einstempeln') },
            ...PERSONEN.map(([n, v, h]) => ({ id: `p-${n}`, group: 'Personen', label: `${n} ${v}`, hint: h, icon: <User />, keywords: 'person dossier', onSelect: () => setZuletzt(`${n} ${v}`) })),
            ...TERMINE.map(([t, h]) => ({ id: `t-${t}`, group: 'Termine', label: t, hint: h, icon: <CalendarDays />, keywords: 'termin', onSelect: () => setZuletzt(t) })),
            { id: 'einst', group: 'Einstellungen', label: 'Einstellungen des Moduls', icon: <Settings />, onSelect: () => setZuletzt('Einstellungen') },
            APPEARANCE_COMMAND,
        ],
        [],
    );
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="CommandPalette">
                        <div className="flex flex-wrap items-center gap-4">
                            <Button variant="outline" onClick={() => setOpen(true)}>
                                Beispiel-Suche öffnen
                            </Button>
                            <p className="text-sm text-muted-foreground" aria-live="polite">
                                Zuletzt ausgeführt: {zuletzt}
                            </p>
                        </div>
                        <CommandPalette open={open} onOpenChange={setOpen} items={items} />
                    </Example>
                    <Example label="In der Kopfzeile: Lupe vor den Umschaltern" className="p-0">
                        <AppHeader product="Staffing" homeUrl="#/suche" modules={MODULES} currentModule="staffing">
                            <Button variant="outline" onClick={() => setOpen(true)}>
                                Suchen
                                <kbd className="ml-2 rounded border border-border px-1 font-mono text-xs text-muted-foreground">Ctrl K</kbd>
                            </Button>
                        </AppHeader>
                    </Example>
                    <p className="max-w-prose text-sm text-muted-foreground">
                        Die Testseite selbst hat die Suche in der Vorschau-Leiste: Ctrl/⌘ K oder / öffnet sie auf jeder Seite (Seiten, Farbschema,
                        Themes, Erscheinungsbild).
                    </p>
                </div>
            }
            code={`
import { APPEARANCE_COMMAND, CommandPaletteButton, type CommandItem } from '@eduksx/ui';

const items: CommandItem[] = [
    { id: 'neu', group: 'Aktionen', label: 'Neue Absenz erfassen', suggested: true, onSelect: () => navigate('/absenzen/neu') },
    ...personen.map((p) => ({ id: p.id, group: 'Personen', label: p.name, hint: p.funktion, onSelect: () => navigate(p.url) })),
    APPEARANCE_COMMAND,                       // öffnet das Fenster «Erscheinungsbild»
];

<AppHeader product="Staffing" modules={modules}>
    <CommandPaletteButton items={items} />   {/* Lupe, Ctrl/⌘ K und / – einmal je Seite */}
    …
</AppHeader>
`}
            pruefen={[
                'Ctrl/⌘ K und / öffnen die Suche auf jeder Seite (/ nicht, wenn man in einem Feld schreibt); Lupe in der Kopfzeile ebenso',
                'Ohne Eingabe: Vorschläge; mit Eingabe: Treffer in Gruppen, alle Wörter müssen passen (z. B. «muster anna»)',
                '↑↓ wählt, Enter führt aus, Esc schliesst; der Fokus kehrt zum Auslöser zurück',
                'Bildschirmleser: Eingabe als Kombinationsfeld, Treffer als Liste mit gewähltem Eintrag',
                'Handy-Rahmen: Suche als Vollbild mit Knopf «Schliessen»',
                '«Erscheinungsbild …» öffnet das Fenster «Erscheinungsbild»',
            ]}
        />
    );
}
