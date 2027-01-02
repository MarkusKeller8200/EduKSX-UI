import { useId, useRef, useState } from 'react';
import { Alert } from '../../../../src/components/alert';
import { Badge, type BadgeVariant } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { NativeSelect, SettingRow } from '../../../../src/components/field';
import { ModuleSettings } from '../../../../src/components/module-settings';
import { Switch } from '../../../../src/components/switch';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { EINSTELLUNGEN } from './admin-demo';
import { Verbindlichkeit } from './verbindlichkeit';

/*
 * Einstellungen (#484): Werte mit ihrer Herkunft wie `Settings\SettingSource` im Core. Ein Wert aus der Umgebung steht nicht
 * einmal in den Daten der Seite (KONZEPT-ADMINSEITEN ADS8), ein Geheimnis nur als «gesetzt» oder «nicht gesetzt» (ADS3).
 */

type Wert = string | boolean;
type Definition = { key: string; label: string; hint: string } & (
    | { typ: 'bool'; vorgabe: boolean }
    | { typ: 'choice'; vorgabe: string; optionen: [string, string][] }
    | { typ: 'secret' }
    | { typ: 'umgebung'; variable: string }
);

const DEFINITIONEN: Definition[] = [
    { key: 'comments', label: 'Kommentare', hint: 'Mitglieder dürfen Beiträge kommentieren.', typ: 'bool', vorgabe: true },
    { key: 'idle', label: 'Abmelden bei Leerlauf', hint: 'In der Administration höchstens 30 Minuten.', typ: 'choice', vorgabe: '30', optionen: [['10', '10 Minuten'], ['20', '20 Minuten'], ['30', '30 Minuten']] },
    { key: 'start', label: 'Startseite', hint: 'Was nach der Anmeldung erscheint.', typ: 'choice', vorgabe: 'overview', optionen: [['overview', 'Übersicht'], ['search', 'Suche']] },
    { key: 'service_key', label: 'Schlüssel des Übersetzungsdienstes', hint: 'Geheim: Der Wert lässt sich ersetzen, aber nie ansehen.', typ: 'secret' },
    { key: 'update_check', label: 'Suche nach neuen Versionen', hint: 'Legt der Betrieb fest.', typ: 'umgebung', variable: 'EDUKSX_UPDATE_CHECK' },
];

type Herkunft = 'Umgebung' | 'Administration' | 'Vorgabe';
const FARBE: Record<Herkunft, BadgeVariant> = { Umgebung: 'secondary', Administration: 'info', Vorgabe: 'outline' };

function Zeile({ d, wert, setWert }: { d: Definition; wert: Wert | undefined; setWert: (wert: Wert | undefined, text: string) => void }) {
    const id = useId();
    const steuerung = useRef<HTMLDivElement>(null);
    /** Der Knopf verschwindet: Fokus auf die Steuerung derselben Zeile */
    const zuruecksetzen = () => {
        steuerung.current?.querySelector<HTMLElement>('button, select, input')?.focus();
        setWert(undefined, `${d.label}: ${d.typ === 'secret' ? 'entfernt' : 'wieder die Vorgabe'}`);
    };
    const herkunft: Herkunft = d.typ === 'umgebung' ? 'Umgebung' : wert !== undefined ? 'Administration' : 'Vorgabe';
    return (
        <SettingRow
            labelId={id}
            label={
                <span className="flex flex-wrap items-center gap-2">
                    {d.label}
                    <Badge variant={FARBE[herkunft]}>{herkunft}</Badge>
                </span>
            }
            hint={d.hint}
        >
            <div ref={steuerung} className="flex flex-wrap items-center gap-2 sm:justify-end">
                {d.typ === 'bool' && <Switch checked={(wert ?? d.vorgabe) === true} onCheckedChange={(v) => setWert(v, `${d.label}: ${v ? 'ein' : 'aus'}`)} label={<span className="sr-only">{d.label}</span>} showState />}
                {d.typ === 'choice' && (
                    <NativeSelect aria-label={d.label} value={String(wert ?? d.vorgabe)} onChange={(e) => setWert(e.target.value, `${d.label}: ${e.target.selectedOptions[0].text}`)}>
                        {d.optionen.map(([w, text]) => (
                            <option key={w} value={w}>
                                {text}
                            </option>
                        ))}
                    </NativeSelect>
                )}
                {d.typ === 'secret' && (
                    <>
                        <span className="text-sm">{wert ? 'gesetzt' : 'nicht gesetzt'}</span>
                        <Button size="sm" variant="outline" aria-label={`${wert ? 'Ersetzen' : 'Setzen'}: ${d.label}`} onClick={() => setWert(true, `${d.label}: ${wert ? 'ersetzt' : 'gesetzt'}`)}>
                            {wert ? 'Ersetzen' : 'Setzen'} (nachstellen)
                        </Button>
                    </>
                )}
                {d.typ === 'umgebung' && (
                    <span className="text-sm">
                        über <code className="font-mono text-xs">{d.variable}</code> gesetzt, hier gesperrt
                    </span>
                )}
                {wert !== undefined && (
                    <Button size="sm" variant="ghost" aria-label={`${d.typ === 'secret' ? 'Entfernen' : 'Auf Vorgabe zurücksetzen'}: ${d.label}`} onClick={zuruecksetzen}>
                        {d.typ === 'secret' ? 'Entfernen' : 'Auf Vorgabe zurücksetzen'}
                    </Button>
                )}
            </div>
        </SettingRow>
    );
}

function Liste() {
    // Nur Abweichungen von der Vorgabe; beim Geheimnis steht nur, dass es gesetzt ist
    const [werte, setWerte] = useState<Record<string, Wert | undefined>>({ idle: '20', service_key: true });
    const [meldung, setMeldung] = useState<string | null>(null);
    return (
        <div data-slot="einstellungen-liste" className="grid gap-4">
            <h3 className="text-lg font-semibold">Einstellungen des Moduls</h3>
            <div>
                {DEFINITIONEN.map((d) => (
                    <Zeile
                        key={d.key}
                        d={d}
                        wert={werte[d.key]}
                        setWert={(wert, text) => {
                            setWerte({ ...werte, [d.key]: wert });
                            setMeldung(text);
                        }}
                    />
                ))}
            </div>
            <div role="status" className="empty:hidden">
                {meldung && <Alert variant="success">{meldung}</Alert>}
            </div>
        </div>
    );
}

/** Einstellungen (#514): `ModuleSettings` mit erfundenen Daten */
function Fertig() {
    const [daten, setDaten] = useState(EINSTELLUNGEN);
    return (
        <ModuleSettings
            data={daten}
            onStep={async (s) =>
                setDaten((d) => ({
                    ...d,
                    items: d.items.map((i) =>
                        s.step === 'save' ? (i.key in s.values ? { ...i, value: s.values[i.key], source: 'administration' } : i) : i.key === s.key ? { ...i, set: s.value !== null, source: s.value !== null ? 'administration' : 'default' } : i,
                    ),
                }))
            }
        />
    );
}

export function CoreEinstellungenSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="bedingt" wenn="es Werte zum Einstellen gibt" />
                    <Example label="Zum Bedienen">
                        <Liste />
                    </Example>
                    <Example label="Fertiger Baustein mit Gruppen und letzten Änderungen (zum Bedienen)">
                        <Fertig />
                    </Example>
                </div>
            }
            code={`
// Im Modul: Einstellung festlegen. Mit «env» hat die Umgebung Vorrang und die Administration ist gesperrt
$settings->define('comments', ['type' => 'bool', 'label' => 'Kommentare', 'default' => true, 'env' => 'MODUL_COMMENTS']);

// Herkunft an die Oberfläche geben. Bei Umgebung und Geheimnis nie den Wert mitgeben
$settings->source('comments')->label();

// Fertige Seite: Seite «Einstellungen» aus EduKSX-Core ab 0.22.0, Prop settings
import { ModuleSettings } from '@eduksx/ui/experimental';
<ModuleSettings data={settings} onStep={(s) => senden(\`/admin/einstellungen/\${s.step}\`, s)} />
`}
            pruefen={[
                'Jeder Wert nennt seine Herkunft: Umgebung, Administration oder Vorgabe',
                'Wert ändern: Die Herkunft wechselt auf «Administration», «Auf Vorgabe zurücksetzen» stellt sie zurück',
                'Der Wert aus der Umgebung ist gesperrt und nicht sichtbar',
                'Das Geheimnis zeigt nur «gesetzt» oder «nicht gesetzt»',
                'Nach dem Neuladen steht wieder die Ausgangslage',
            ]}
        />
    );
}
