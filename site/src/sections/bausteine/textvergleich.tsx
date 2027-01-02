import { TextComparison } from '../../../../src/components/text-comparison';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seite «Textfassungen vergleichen» (KONZEPT-BAUSTEINE §2.105). Die Texte sind erfunden. */

const ALT = `# Benützung der Turnhalle

## Zeiten

Die Turnhalle steht Vereinen von Montag bis Freitag ab 18 Uhr offen. Gesuche sind zehn Tage im Voraus einzureichen.

Während der Schulferien bleibt die Halle geschlossen.

## Ordnung

Die Halle ist sauber zu verlassen.

Strassenschuhe sind nicht erlaubt.

## Schlüssel

Der Schlüssel liegt im Sekretariat.`;

const NEU = `# Benützung der Turnhalle

## Zeiten

Die Turnhalle steht Vereinen von Montag bis Samstag ab 17 Uhr offen. Gesuche sind zehn Tage im Voraus einzureichen.

## Ordnung

Die Halle ist sauber zu verlassen.

Strassenschuhe sind nicht erlaubt.

Schäden sind am gleichen Tag zu melden.

## Schlüssel

Der Schlüssel liegt im Sekretariat.`;

export function TextvergleichSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Ganzer Text">
                        <TextComparison title="Fassung 2027 gegenüber 2026" before={ALT} after={NEU} />
                    </Example>
                    <Example label="Nur Änderungen">
                        <TextComparison title="Fassung 2027 gegenüber 2026" before={ALT} after={NEU} defaultView="changes" />
                    </Example>
                    <Example label="Ohne Unterschied">
                        <TextComparison title="Zweimal dieselbe Fassung" before="Der Schlüssel liegt im Sekretariat." after="Der Schlüssel liegt im Sekretariat." />
                    </Example>
                </div>
            }
            code={`
import { TextComparison } from '@eduksx/ui/experimental';

// Der Baustein vergleicht selbst
<TextComparison title="Fassung 2027 gegenüber 2026" before={alt} after={neu} />

// Oder er nimmt fertige Änderungen vom Server; die Absätze müssen gleich gezählt sein
<TextComparison
  title="Fassung 2027 gegenüber 2026"
  after={absaetze}              // string[]
  changes={delta.aenderungen}   // { op: '+', i } | { op: '~', i, teile } | { op: '-', vor, text }
  headingOf={(p) => (p.startsWith('### ') ? p.slice(4) : null)}
  renderParagraph={(p) => <MitFussnoten text={p} />}
  defaultView="changes"
/>

// Nur rechnen, ohne Anzeige
import { compareTexts } from '@eduksx/ui/experimental';
const aenderungen = compareTexts(alt, neu);
`}
            pruefen={[
                'Neu, Gestrichen und Geändert stehen als Wort am Absatz; die Seite ist auch in Graustufen verständlich',
                '«Nur Änderungen» blendet unveränderte Absätze aus und zeigt die Überschrift der Stelle',
                'Bildschirmleser sagt im Satz «eingefügt» und «entfernt»',
            ]}
        />
    );
}
