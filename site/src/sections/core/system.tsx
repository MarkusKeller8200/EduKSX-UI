import { useState } from 'react';
import { SystemStatus, type SystemStatusCheck, type SystemStatusData } from '../../../../src/components/system-status';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { Verbindlichkeit } from './verbindlichkeit';

/* Systemzustand (#479, #484): alles erfunden, nichts wird abgefragt oder gespeichert. */

type Lage = 'ok' | 'warnung' | 'fehler';

const pruefungen = (lage: Lage): SystemStatusCheck[] => [
    { area: 'Anwendung', name: 'Adresse der Anwendung', status: 'ok' },
    { area: 'Anwendung', name: 'Fehleranzeige ausgeschaltet', status: 'ok' },
    lage === 'fehler'
        ? { area: 'Daten', name: 'Datenbank erreichbar', status: 'error', hint: 'Verbindung prüfen. Einzelheiten stehen im Protokoll auf dem Server.' }
        : { area: 'Daten', name: 'Datenbank erreichbar', status: 'ok' },
    { area: 'Daten', name: 'Speicher beschreibbar', status: 'ok' },
    lage === 'ok'
        ? { area: 'Betrieb', name: 'E-Mail-Versand eingerichtet', status: 'ok' }
        : { area: 'Betrieb', name: 'E-Mail-Versand eingerichtet', status: 'warning', hint: 'Die Verbindung ist noch nicht geprüft. In der Administration eine Testmail senden.' },
    { area: 'Betrieb', name: 'Warteschlange', status: 'ok' },
];

const daten = (lage: Lage): SystemStatusData => ({
    module: 'Beispielmodul',
    version: '1.4.0',
    core_version: '0.15.0',
    php: '8.5.1',
    stage: 'test',
    checks: pruefungen(lage),
    update: lage === 'warnung' ? { enabled: true, latest: '1.5.0', newer: true, url: 'https://github.com/MarkusKeller8200/EduKSX-Core/releases' } : { enabled: lage === 'ok', latest: lage === 'ok' ? '1.4.0' : null, newer: false, url: null },
});

const LAGEN: [Lage, string][] = [
    ['ok', 'Alles in Ordnung'],
    ['warnung', 'Warnung und neue Version'],
    ['fehler', 'Fehler (nach «Erneut prüfen» behoben)'],
];

const warten = () => new Promise<void>((fertig) => window.setTimeout(fertig, 400));

export function CoreSystemSeite() {
    const [lage, setLage] = useState<Lage>('warnung');
    const [minute, setMinute] = useState(20);
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="freiwillig" />
                    <fieldset className="flex flex-wrap gap-4 text-sm">
                        <legend className="mb-2 font-medium">Lage im bedienbaren Beispiel</legend>
                        {LAGEN.map(([wert, text]) => (
                            <label key={wert} className="inline-flex min-h-6 items-center gap-2">
                                <input type="radio" name="system-lage" value={wert} checked={lage === wert} onChange={() => setLage(wert)} className="size-4 accent-primary-mark" />
                                {text}
                            </label>
                        ))}
                    </fieldset>
                    <Example label="Zum Bedienen">
                        <SystemStatus
                            data={daten(lage)}
                            level={3}
                            checkedAt={`16.03.2027, 10:${String(minute % 60).padStart(2, '0')}`}
                            onRecheck={async () => {
                                await warten();
                                setMinute((m) => m + 1);
                                if (lage === 'fehler') setLage('ok');
                            }}
                        />
                    </Example>
                    <Example label="Fehler">
                        <SystemStatus data={daten('fehler')} level={3} checkedAt="16.03.2027, 10:20" />
                    </Example>
                    <Example label="Nicht geladen">
                        <SystemStatus data={null} loadProblem level={3} onRecheck={warten} />
                    </Example>
                </div>
            }
            code={`
import { SystemStatus } from '@eduksx/ui/experimental';

// Nur diese Felder an den Browser geben, nie die ganze Antwort des Core: keine Werte der Umgebung (ADS8).
// Hinweise sind feste Texte ohne Hostname, Adresse oder Zugangsdaten. Die Seite braucht ein eigenes Recht (ADS1).
<SystemStatus
    data={{ module, version, core_version, php, stage, checks, update }}
    checkedAt="16.03.2027, 10:20"
    loadProblem={fehler}
    onRecheck={neuPruefen}
/>
`}
            pruefen={[
                'Lage wechseln: Der oberste Hinweis nennt immer den schlechtesten Zustand',
                'Zustand ist ohne Farbe verständlich (Text und Symbol)',
                'Fehler wählen und «Erneut prüfen»: Danach ist alles in Ordnung und die Zeit neu',
                'Was zu tun ist, steht nur bei Warnung und Fehler; Werte der Umgebung erscheinen nie',
                'Nach dem Neuladen steht wieder die Ausgangslage',
            ]}
        />
    );
}
