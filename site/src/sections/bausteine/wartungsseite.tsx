import { WARTUNGSSEITE_HTML } from '../../../../src/generated/wartungsseite';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

type Ansicht = 'hell' | 'dunkel' | 'kontrast';

/** Die Datei folgt dem Gerät. Für die Vorschau werden die Medienabfragen fest gesetzt und das Neuladen entfernt. */
function vorschau(ansicht: Ansicht) {
    return WARTUNGSSEITE_HTML.replace(/<meta http-equiv="refresh"[^>]*>\n/, '')
        .replaceAll('(prefers-color-scheme: dark)', ansicht === 'dunkel' ? 'all' : 'not all')
        .replaceAll('(prefers-contrast: more) and', 'not all and')
        .replaceAll('(prefers-contrast: more)', ansicht === 'kontrast' ? 'all' : 'not all');
}

function Rahmen({ ansicht, titel, schmal }: { ansicht: Ansicht; titel: string; schmal?: boolean }) {
    return (
        <figure className="space-y-2">
            <figcaption className="text-sm font-medium">{titel}</figcaption>
            <iframe
                title={`Wartungsseite, ${titel}`}
                sandbox=""
                srcDoc={vorschau(ansicht)}
                className={`h-[36rem] w-full rounded-lg border border-border ${schmal ? 'max-w-[22.5rem]' : ''}`}
            />
        </figure>
    );
}

/** Wartungsseite (#324): zeigt die erzeugte Datei in festen Ansichten, unabhängig von Theme und Gerät. */
export function WartungsseiteSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Wartungsseite" className="space-y-6">
                    <Rahmen ansicht="hell" titel="Hell" />
                    <Rahmen ansicht="dunkel" titel="Dunkel" />
                    <Rahmen ansicht="kontrast" titel="Kontrast erhöht" />
                    <Rahmen ansicht="hell" titel="Handy (360 px)" schmal />
                </Example>
            }
            code={`
# Datei im Paket, beim Bauen des Moduls oder für den Proxy kopieren
cp node_modules/@eduksx/ui/dist/wartungsseite.html …

# Kopfzeilen beim Ausliefern
503 Service Unavailable
Retry-After: 60
Cache-Control: no-store
Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
`}
            pruefen={['Folgt dem Gerät: hell, dunkel, Kontrast erhöht (nicht der Einstellung im Modul)', 'Deutsch zuerst, darunter kurz Englisch', 'Lädt jede Minute von selbst neu', 'Keine Angaben zu Modul, Server oder Ursache']}
        />
    );
}
