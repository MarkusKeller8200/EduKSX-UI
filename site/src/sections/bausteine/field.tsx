import { Checkbox, Field, FieldGroup, FieldRow, Input, NativeSelect, SettingRow, Textarea } from '../../../../src/components/field';
import { Switch } from '../../../../src/components/switch';
import { useState } from 'react';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

export function FieldSeite() {
    const [mails, setMails] = useState(true);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Formularfelder" className="grid max-w-xl gap-4">
                        <Field label="Begriff" hint="So, wie er im Alltag verwendet wird." required>
                            <Input placeholder="z. B. Absenz" />
                        </Field>
                        <Field label="Kurzbeschreibung" error="Bitte höchstens 200 Zeichen.">
                            <Textarea defaultValue="Eine Absenz ist das Fernbleiben vom Unterricht, entschuldigt oder unentschuldigt, mit oder ohne Gesuch." />
                        </Field>
                        <Field label="Bereich">
                            <NativeSelect placeholder="Bitte wählen" defaultValue="">
                                <option value="schule">Schule</option>
                                <option value="verwaltung">Verwaltung</option>
                            </NativeSelect>
                        </Field>
                        <Field label="Gesperrt" disabled>
                            <Input defaultValue="Nur lesbar" />
                        </Field>
                    </Example>
                    <Example label="Felder nebeneinander, Auswahl, Datei und nur lesen" className="grid max-w-2xl gap-4">
                        <FieldRow>
                            <Field label="Vorname">
                                <Input defaultValue="Mia" />
                            </Field>
                            <Field label="Kürzel" hint="Drei Zeichen, erscheint im Stundenplan.">
                                <Input defaultValue="mia" />
                            </Field>
                            <Field label="Rolle">
                                <NativeSelect defaultValue="lp">
                                    <option value="lp">Lehrperson</option>
                                    <option value="sl">Schulleitung</option>
                                </NativeSelect>
                            </Field>
                            <Field label="Personalnummer" hint="Kommt aus dem Personalsystem.">
                                <Input readOnly defaultValue="1024" />
                            </Field>
                        </FieldRow>
                        <Field label="Anhang">
                            <Input type="file" />
                        </Field>
                    </Example>
                    <Example label="Checkboxen" className="grid max-w-xl gap-3">
                        <Checkbox label="Im Glossar veröffentlichen" defaultChecked />
                        <Checkbox label="Alle Bereiche" indeterminate hint="Einige Bereiche sind gewählt." />
                        <Checkbox label="Bedingungen gelesen" error="Bitte bestätigen." />
                        <Checkbox label="Gesperrt" disabled />
                    </Example>
                    <Example label="Feldgruppe und Einstellung als Zeile" className="grid max-w-xl gap-4">
                        <FieldGroup title="Ausleihe" description="Angaben zum Gerät, erfundene Werte.">
                            <Field label="Anzahl Geräte">
                                <Input type="number" min={1} max={30} defaultValue={2} className="max-w-28" />
                            </Field>
                            <Field label="Rückgabe am" hint="TT.MM.JJJJ">
                                <Input type="date" defaultValue="2027-03-15" className="max-w-44" />
                            </Field>
                        </FieldGroup>
                        <div>
                            <SettingRow label="E-Mail bei neuen Einträgen" hint="Gilt sofort, ohne Speichern.">
                                <Switch checked={mails} onCheckedChange={setMails} label={<span className="sr-only">E-Mail bei neuen Einträgen</span>} />
                            </SettingRow>
                            <SettingRow label="Sprache">
                                <NativeSelect aria-label="Sprache" defaultValue="de" className="w-40">
                                    <option value="de">Deutsch</option>
                                    <option value="en">Englisch</option>
                                </NativeSelect>
                            </SettingRow>
                        </div>
                    </Example>
                </div>
            }
            code={`
import { Field, FieldRow, Input, Textarea, NativeSelect, Checkbox } from '@eduksx/ui';

<Field label="Begriff" hint="So, wie er im Alltag verwendet wird." required>
    <Input />                                  // id, aria-describedby und aria-invalid setzt Field
</Field>
<Field label="Kurzbeschreibung" error="Bitte höchstens 200 Zeichen."><Textarea /></Field>
<Checkbox label="Im Glossar veröffentlichen" />
<FieldRow columns={2}><Field …/><Field …/></FieldRow>   // bündig, auch wenn nur ein Feld einen Hinweis hat
`}
            pruefen={[
                'Beschriftung über dem Feld, Klick darauf setzt den Fokus ins Feld',
                'Fehler mit Symbol und Text, vom Bildschirmleser zum Feld vorgelesen',
                'Felder nebeneinander sind bündig; nur schreibgeschützte und gesperrte Felder sind grau',
                'Rahmen der Felder mind. 3 : 1 (WCAG 1.4.11)',
            ]}
        />
    );
}
