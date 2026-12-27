import { useState } from 'react';
import { AlertDialog } from '../../../../src/components/dialog';
import { Checkbox, Field, FieldGroup, Input, NativeSelect, Textarea } from '../../../../src/components/field';
import { ErrorSummary, FormActions, useUnsavedChanges, type FormError } from '../../../../src/components/form-page';
import { RadioGroup } from '../../../../src/components/radio-group';
import { Button } from '../../../../src/components/button';
import { PageHeader } from '../../../../src/components/card';
import { Wizard } from '../../../../src/components/wizard';
import { MusterSeite, useHinweis } from './muster-seite';

/* Seitenmuster Formular und Assistent (KONZEPT-OBERFLAECHE 3.11, 3.12, #148). Erfundene Daten. */

type Werte = { name: string; art: string; inventar: string; ort: string; gekauft: string; notiz: string; ausleihbar: boolean };
const START: Werte = { name: 'Laptop 02', art: 'Laptop', inventar: 'INV-2023-002', ort: '', gekauft: '14.08.2023', notiz: '', ausleihbar: true };

function pruefen(w: Werte): FormError[] {
    const f: FormError[] = [];
    if (!w.name.trim()) f.push({ field: 'fm-name', message: 'Name angeben, z. B. «Laptop 07».' });
    if (!/^INV-\d{4}-\d{3}$/.test(w.inventar.trim())) f.push({ field: 'fm-inventar', message: 'Inventarnummer im Format INV-JJJJ-NNN angeben, z. B. INV-2025-014.' });
    if (!w.ort.trim()) f.push({ field: 'fm-ort', message: 'Standort angeben.' });
    if (w.gekauft && !/^\d{2}\.\d{2}\.\d{4}$/.test(w.gekauft.trim())) f.push({ field: 'fm-gekauft', message: 'Kaufdatum als TT.MM.JJJJ angeben.' });
    return f;
}

function FormularBeispiel() {
    const [w, setW] = useState<Werte>(START);
    const [gespeichert, setGespeichert] = useState<Werte>(START);
    const [fehler, setFehler] = useState<FormError[]>([]);
    const [versuch, setVersuch] = useState(0);
    const [speichert, setSpeichert] = useState(false);
    const [verwerfen, setVerwerfen] = useState(false);
    const [hinweis, melden] = useHinweis();
    const dirty = JSON.stringify(w) !== JSON.stringify(gespeichert);
    useUnsavedChanges(dirty);
    const fehlerVon = (id: string) => fehler.find((e) => e.field === id)?.message;
    const set = <K extends keyof Werte>(k: K, v: Werte[K]) => {
        setW((x) => ({ ...x, [k]: v }));
        // nach dem ersten Speichern sofort nachprüfen, damit Fehler verschwinden, sobald sie behoben sind
        if (fehler.length) setFehler(pruefen({ ...w, [k]: v }));
    };
    const speichern = () => {
        const f = pruefen(w);
        setFehler(f);
        setVersuch((n) => n + 1);
        if (f.length) return;
        setSpeichert(true);
        window.setTimeout(() => {
            setSpeichert(false);
            setGespeichert(w);
            melden('Gespeichert. (Im Modul: kurze Meldung und zurück zur Detailseite.)');
        }, 600);
    };
    return (
        <form
            noValidate
            className="grid gap-5"
            onSubmit={(e) => {
                e.preventDefault();
                speichern();
            }}
        >
            <PageHeader title="Gerät bearbeiten" description="Felder mit * sind Pflicht." />
            <ErrorSummary errors={fehler} attempt={versuch} />
            <FieldGroup title="Gerät">
                <div className="grid items-start gap-4 sm:grid-cols-2">
                    <Field id="fm-name" label="Name" required error={fehlerVon('fm-name')}>
                        <Input value={w.name} onChange={(e) => set('name', e.target.value)} />
                    </Field>
                    <Field label="Art" required>
                        <NativeSelect value={w.art} onChange={(e) => set('art', e.target.value)}>
                            <option>Laptop</option>
                            <option>Tablet</option>
                            <option>Beamer</option>
                        </NativeSelect>
                    </Field>
                    <Field id="fm-inventar" label="Inventarnummer" hint="Format INV-JJJJ-NNN" required error={fehlerVon('fm-inventar')}>
                        <Input value={w.inventar} onChange={(e) => set('inventar', e.target.value)} />
                    </Field>
                    <Field id="fm-gekauft" label="Kaufdatum" hint="TT.MM.JJJJ" error={fehlerVon('fm-gekauft')}>
                        <Input inputMode="numeric" value={w.gekauft} onChange={(e) => set('gekauft', e.target.value)} />
                    </Field>
                </div>
            </FieldGroup>
            <FieldGroup title="Standort und Ausleihe">
                <Field id="fm-ort" label="Standort" required error={fehlerVon('fm-ort')}>
                    <Input value={w.ort} onChange={(e) => set('ort', e.target.value)} placeholder="Schulhaus, Zimmer" />
                </Field>
                <Checkbox label="Darf ausgeliehen werden" checked={w.ausleihbar} onChange={(e) => set('ausleihbar', e.target.checked)} />
                <Field label="Notiz">
                    <Textarea value={w.notiz} onChange={(e) => set('notiz', e.target.value)} maxLength={500} />
                </Field>
            </FieldGroup>
            {hinweis}
            <FormActions dirty={dirty} saving={speichert} onCancel={() => (dirty ? setVerwerfen(true) : melden('Abgebrochen, nichts geändert.'))} />
            <AlertDialog
                open={verwerfen}
                onOpenChange={setVerwerfen}
                title="Änderungen verwerfen?"
                description="Die Änderungen an diesem Gerät sind noch nicht gespeichert."
                confirmLabel="Verwerfen"
                cancelLabel="Weiter bearbeiten"
                onConfirm={() => {
                    setW(gespeichert);
                    setFehler([]);
                    melden('Änderungen verworfen.');
                }}
            />
        </form>
    );
}

type Ausgabe = { klasse: string; anzahl: string; art: string; bis: string; ladegeraet: boolean };

function AssistentBeispiel() {
    const [a, setA] = useState<Ausgabe>({ klasse: '', anzahl: '', art: 'laptop', bis: '', ladegeraet: true });
    const [hinweis, melden] = useHinweis();
    const [fertig, setFertig] = useState(false);
    const [schritt, setSchritt] = useState(0);
    const [abbrechen, setAbbrechen] = useState(false);
    if (fertig)
        return (
            <div className="grid gap-3">
                <p className="text-lg font-semibold">Ausgabe erfasst</p>
                <p className="text-sm text-muted-foreground">
                    {a.anzahl} {a.art === 'laptop' ? 'Laptops' : 'Tablets'} für {a.klasse} bis {a.bis}. (Beispiel, nichts gespeichert.)
                </p>
                <div>
                    <Button variant="outline" onClick={() => (setFertig(false), setSchritt(0))}>
                        Neue Ausgabe
                    </Button>
                </div>
            </div>
        );
    const eingegeben = Boolean(a.klasse || a.anzahl || a.bis);
    return (
        <>
            <Wizard
                label="Geräteausgabe"
                step={schritt}
                onStepChange={setSchritt}
                finishLabel="Ausgabe erfassen"
                onCancel={() => (eingegeben ? setAbbrechen(true) : melden('Abgebrochen.'))}
                onFinish={() => new Promise((ok) => window.setTimeout(ok, 600)).then(() => setFertig(true))}
                steps={[
                    {
                        id: 'klasse',
                        title: 'Klasse wählen',
                        validate: () => (!a.klasse ? 'Klasse wählen.' : null),
                        content: (
                            <Field label="Klasse" required>
                                <NativeSelect value={a.klasse} onChange={(e) => setA({ ...a, klasse: e.target.value })}>
                                    <option value="">– wählen –</option>
                                    <option>1a</option>
                                    <option>1b</option>
                                    <option>2a</option>
                                </NativeSelect>
                            </Field>
                        ),
                    },
                    {
                        id: 'geraete',
                        title: 'Geräte',
                        validate: () => (!/^\d+$/.test(a.anzahl) || Number(a.anzahl) < 1 || Number(a.anzahl) > 30 ? 'Anzahl zwischen 1 und 30 angeben.' : null),
                        content: (
                            <div className="grid gap-4">
                                <RadioGroup
                                    legend="Art"
                                    value={a.art}
                                    onChange={(v) => setA({ ...a, art: v })}
                                    options={[
                                        { value: 'laptop', label: 'Laptops' },
                                        { value: 'tablet', label: 'Tablets' },
                                    ]}
                                />
                                <Field label="Anzahl" hint="1 bis 30" required>
                                    <Input inputMode="numeric" value={a.anzahl} onChange={(e) => setA({ ...a, anzahl: e.target.value })} className="max-w-32" />
                                </Field>
                                <Checkbox label="Mit Ladegerät" checked={a.ladegeraet} onChange={(e) => setA({ ...a, ladegeraet: e.target.checked })} />
                            </div>
                        ),
                    },
                    {
                        id: 'frist',
                        title: 'Rückgabe',
                        validate: () => (!/^\d{2}\.\d{2}\.\d{4}$/.test(a.bis) ? 'Rückgabe als TT.MM.JJJJ angeben.' : null),
                        content: (
                            <Field label="Zurück bis" hint="TT.MM.JJJJ" required>
                                <Input value={a.bis} onChange={(e) => setA({ ...a, bis: e.target.value })} className="max-w-40" />
                            </Field>
                        ),
                    },
                ]}
                summary={(goTo) => (
                    <dl className="grid gap-2 text-sm">
                        {[
                            ['Klasse', a.klasse, 0],
                            ['Geräte', `${a.anzahl} ${a.art === 'laptop' ? 'Laptops' : 'Tablets'}${a.ladegeraet ? ', mit Ladegerät' : ''}`, 1],
                            ['Zurück bis', a.bis, 2],
                        ].map(([k, v, i]) => (
                            <div key={k as string} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
                                <div>
                                    <dt className="text-muted-foreground">{k}</dt>
                                    <dd className="font-medium">{v}</dd>
                                </div>
                                <Button variant="outline" size="sm" onClick={() => goTo(i as number)} aria-label={`${k} ändern`}>
                                    Ändern
                                </Button>
                            </div>
                        ))}
                    </dl>
                )}
            />
            {hinweis}
            <AlertDialog
                open={abbrechen}
                onOpenChange={setAbbrechen}
                title="Ausgabe abbrechen?"
                description="Die Eingaben gehen verloren."
                confirmLabel="Abbrechen"
                cancelLabel="Weiter erfassen"
                onConfirm={() => {
                    setA({ klasse: '', anzahl: '', art: 'laptop', bis: '', ladegeraet: true });
                    setSchritt(0);
                    melden('Abgebrochen.');
                }}
            />
        </>
    );
}

export function MusterFormularSeite() {
    return (
        <MusterSeite
            abschnitt="§3.11"
            beispiel={<FormularBeispiel />}
            aufbau={[
                'Abschnitte als FieldGroup, einspaltig; kurze Felder ab Tablet nebeneinander',
                'Hinweis «Felder mit * sind Pflicht»; freiwillige Felder ohne Markierung',
                'Nach «Speichern» mit Fehlern: ErrorSummary oben mit Fokus und Links zu den Feldern; Fehler am Feld mit Symbol und Text',
                'FormActions: Speichern rechts, Abbrechen daneben, Hinweis «Ungespeicherte Änderungen»',
                'Abbrechen mit Änderungen fragt «Änderungen verwerfen?»; Tab schliessen warnt der Browser (useUnsavedChanges)',
            ]}
            code={`
import { ErrorSummary, FormActions, useUnsavedChanges, Field, FieldGroup, Input } from '@eduksx/ui';

useUnsavedChanges(dirty);
<form noValidate onSubmit={speichern}>
  <ErrorSummary errors={[{ field: 'name', message: 'Name angeben.' }]} attempt={versuch} />
  <FieldGroup title="Gerät">
    <Field id="name" label="Name" required error={fehler.name}><Input … /></Field>
  </FieldGroup>
  <FormActions dirty={dirty} saving={speichert} onCancel={abbrechen} />
</form>
`}
            pruefen={['Name und Standort leeren, «Speichern»: Fehlerübersicht bekommt den Fokus, Link springt ins Feld', 'Ohne Änderung ist «Speichern» inaktiv und der Grund steht daneben; auch die Eingabetaste sendet nichts', 'Ändern zeigt «Ungespeicherte Änderungen»; «Abbrechen» fragt nach', 'Fehler verschwinden beim Korrigieren']}
        />
    );
}

export function MusterAssistentSeite() {
    return (
        <MusterSeite
            abschnitt="§3.12"
            beispiel={<AssistentBeispiel />}
            aufbau={[
                'Schrittanzeige oben (Stepper), Überschrift des Schritts bekommt beim Wechsel den Fokus',
                '«Zurück» links, «Weiter» rechts; «Weiter» prüft den Schritt, Fehler über dem Inhalt',
                'Übersicht vor dem Abschluss mit «Ändern» je Schritt; Abschluss-Aktion nach dem, was passiert',
                'Abbrechen fragt nach, wenn schon etwas eingegeben ist; Zurück verliert nichts',
            ]}
            code={`
import { Wizard } from '@eduksx/ui';

<Wizard
  label="Geräteausgabe"
  finishLabel="Ausgabe erfassen"
  steps={[{ id: 'klasse', title: 'Klasse wählen', validate: () => (!klasse ? 'Klasse wählen.' : null), content: <… /> }, …]}
  summary={(goTo) => <Übersicht onAendern={goTo} />}
  onFinish={speichern}
  onCancel={abbrechen}
/>
`}
            pruefen={['«Weiter» ohne Eingabe zeigt den Fehler', 'Übersicht: «Ändern» springt in den Schritt, die Eingaben bleiben erhalten', 'Abschluss zeigt «lädt» und danach das Ergebnis']}
        />
    );
}
