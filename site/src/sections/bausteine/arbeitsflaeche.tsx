import { useState } from 'react';
import { Button } from '../../../../src/components/button';
import { VIEW_WIDTH_LABELS, type ViewWidth } from '../../../../src/components/view-width-toggle';
import { Workspace, useDesk, workspaceAvailable, type WorkspaceWindow } from '../../../../src/components/workspace';
import { useSettings, type Ansicht } from '../../settings';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/** Ansicht der Vorschau-Leiste als Ansicht eines Moduls (Handy und Tablet zählen nicht als Breit/Voll). */
const ANSICHT_ZU_VIEW: Record<Ansicht, ViewWidth> = { handy: 'mobile', tablet: 'optimized', optimiert: 'optimized', breit: 'wide', voll: 'full' };

// Nur erfundene Beispieldaten (AGENTS.md).
const FENSTER: WorkspaceWindow[] = [
    {
        id: 'klasse-2a',
        title: 'Klasse 2a – Stundenplan',
        x: 24,
        y: 24,
        width: 380,
        height: 230,
        children: (
            <ul className="space-y-1">
                <li>Mo 08:00 Mathematik, Zimmer 12</li>
                <li>Mo 09:00 Deutsch, Zimmer 12</li>
                <li>Di 10:15 Sport, Halle B</li>
            </ul>
        ),
    },
    {
        id: 'klasse-2b',
        title: 'Klasse 2b – Stundenplan',
        x: 430,
        y: 48,
        width: 380,
        height: 230,
        children: (
            <ul className="space-y-1">
                <li>Mo 08:00 Englisch, Zimmer 14</li>
                <li>Mo 09:00 Mathematik, Zimmer 14</li>
                <li>Di 10:15 Werken, Atelier</li>
            </ul>
        ),
    },
    {
        id: 'notizen',
        title: 'Notizen',
        x: 140,
        y: 290,
        width: 320,
        height: 180,
        children: <p>Sport 2a und Werken 2b liegen gleichzeitig – Halle B ist frei.</p>,
    },
];

function Grund({ view, desk }: { view: ViewWidth; desk: boolean }) {
    if (workspaceAvailable(view, desk)) return <>Arbeitsfläche aktiv (Desktop, Ansicht {VIEW_WIDTH_LABELS[view]}).</>;
    if (!desk) return <>Arbeitsfläche aus: keine Desktop-Bedienung (Handy oder Handy quer) – Inhalte untereinander.</>;
    return <>Arbeitsfläche aus: Ansicht {VIEW_WIDTH_LABELS[view]} – erst in Breit oder Voll. Sonst gelten Tabs und Detailspalte.</>;
}

export function ArbeitsflaecheSeite() {
    const { ansicht } = useSettings();
    const view = ANSICHT_ZU_VIEW[ansicht];
    const desk = useDesk();
    const [runde, setRunde] = useState(0);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <p className="max-w-prose text-sm" aria-live="polite">
                        <strong>Stand:</strong> <Grund view={view} desk={desk} /> Ansicht in der Vorschau-Leiste umstellen (Darstellungsoptimiert,
                        Breit, Voll, Handy, Tablet).
                    </p>
                    <Example label="Arbeitsfläche mit drei Fenstern">
                        <Workspace key={runde} view={view} windows={FENSTER} label="Arbeitsfläche Stundenpläne" />
                        <Button className="mt-3" variant="outline" size="sm" onClick={() => setRunde((r) => r + 1)}>
                            Beispiel zurücksetzen
                        </Button>
                    </Example>
                    <Example label="Ersatz in schmalen Ansichten (vom Modul vorgegeben, hier fest auf Darstellungsoptimiert)">
                        <Workspace
                            view="optimized"
                            windows={FENSTER}
                            fallback={<p className="text-sm text-muted-foreground">Hier zeigt das Modul Tabs (§3.5) und die Detailspalte (§3.6).</p>}
                        />
                    </Example>
                </div>
            }
            code={`
import { Workspace, useViewWidth } from '@eduksx/ui';

const [view] = useViewWidth();
<Workspace
    view={view}                          // nur in Breit/Voll und auf dem Desktop (desk) aktiv
    label="Arbeitsfläche Stundenpläne"
    windows={[{ id: '2a', title: 'Klasse 2a', children: <Stundenplan klasse="2a" /> }, …]}
    fallback={<Dossier … />}             // sonst: Tabs und Detailspalte
    onClose={(id) => …}
/>
`}
            pruefen={[
                'Nur Desktop in Breit oder Voll: Arbeitsfläche sichtbar; Darstellungsoptimiert, Handy und Tablet zeigen den Ersatz',
                'Maus: Fenster an der Titelleiste ziehen, unten rechts vergrössern, Klick bringt das Fenster nach vorne',
                'Tastatur: Tab erreicht Griffe und Knöpfe; Griff «verschieben» bzw. «Grösse ändern» mit Pfeiltasten (Shift = grössere Schritte)',
                'Tastatur: Alt+Bild↓ / Alt+Bild↑ wechselt das Fenster, × schliesst, − minimiert, Taskleiste holt es zurück',
                '«Anordnen» legt alle offenen Fenster in ein Raster',
                'Bildschirmleser: Fenster als Dialog mit Titel (nicht modal), Änderungen werden angesagt',
            ]}
        />
    );
}
