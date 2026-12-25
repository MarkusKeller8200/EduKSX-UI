import { Button } from '../../../../src/components/button';

/* Beispieldateien zum Ausprobieren von «Liste einladen» und «Mit Liste vergleichen» (#293): erfundene Adressen. */

const GEMISCHT = [
    'Name;E-Mail;Schulhaus',
    'Person Muster D;person-d@schule.example;Nord',
    'Person Muster E;person-e@schule.example;Nord',
    'Person Muster F;person-f@schule.example;Süd',
    'Person Muster D;Person-D@schule.example;Nord',
    'Person Muster H;person-h@schule;Süd',
    'Person Muster I;;Süd',
    'Person Muster A;person-a@schule.example;Nord',
    'Person Muster J;person-j@schule.example;Süd',
].join('\r\n');
const GROSS = ['E-Mail', ...Array.from({ length: 60 }, (_, i) => `person-${i + 101}@schule.example`)].join('\r\n');

function herunterladen(name: string, inhalt: string) {
    const url = URL.createObjectURL(new Blob([inhalt], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ListenDateien() {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Zum Ausprobieren herunterladen:</span>
            <Button size="sm" variant="outline" onClick={() => herunterladen('liste-gemischt.csv', GEMISCHT)}>
                Liste mit Fehlern
            </Button>
            <Button size="sm" variant="outline" onClick={() => herunterladen('liste-gross.csv', GROSS)}>
                Liste mit 60 Adressen
            </Button>
        </div>
    );
}
