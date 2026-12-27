import { CircleCheck, CircleX } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert } from '../../../src/components/alert';
import { Button } from '../../../src/components/button';
import { Field, Input } from '../../../src/components/field';
import { ButtonRow } from '../../../src/components/button-row';
import { EmptyState } from '../../../src/components/card';
import { DropdownMenu } from '../../../src/components/menu';
import { PublicHero } from '../../../src/components/public-hero';
import { TextButton } from '../../../src/components/text-button';
import { cn } from '../../../src/lib/cn';
import { Block, Code, docUrl, Example, Table } from '../ui';

/** Gegenüberstellung «So» / «Nicht so» – Urteil mit Symbol und Text, nie nur Farbe. */
function Vergleich({ thema, gut, schlecht, gutText, schlechtText }: { thema: string; gut: ReactNode; schlecht: ReactNode; gutText: string; schlechtText: string }) {
    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Example label={`So: ${thema}`}>
                <div className="space-y-3">
                    {gut}
                    <p className="inline-flex items-start gap-2 text-sm">
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                        <span>
                            <span className="sr-only">Richtig: </span>
                            {gutText}
                        </span>
                    </p>
                </div>
            </Example>
            <Example label={`Nicht so: ${thema}`}>
                <div className="space-y-3">
                    {schlecht}
                    <p className="inline-flex items-start gap-2 text-sm">
                        <CircleX className="mt-0.5 size-4 shrink-0 text-destructive-foreground" aria-hidden="true" />
                        <span>
                            <span className="sr-only">Falsch: </span>
                            {schlechtText}
                        </span>
                    </p>
                </div>
            </Example>
        </div>
    );
}

const PROFILE: [string, string, string, string][] = [
    ['Intern', 'Startseite, Mitteilungen: Kacheln und Listen', 'Kern des Moduls: Tabellen, Formulare', 'volle Werkzeuge'],
    ['Öffentlich', 'Kern des Moduls: Suche, Lesebreite, kaum Knöpfe', 'nur für angemeldete Beitragende', 'nur für Redaktion und Admin'],
    ['Mobil', 'entfällt oder nur Info', 'eine Aufgabe je Bildschirm, Hauptaktion unten, Knöpfe lg', 'auf dem Desktop, nicht mobil optimiert'],
];

const DICHTE = [
    { name: 'Webseite', note: 'luftig, Lesebreite', gap: 'space-y-6', size: 'default' as const },
    { name: 'Anwendung', note: 'normale Dichte', gap: 'space-y-4', size: 'default' as const },
    { name: 'Administration', note: 'dichter erlaubt, Knöpfe sm', gap: 'space-y-2', size: 'sm' as const },
];

export function Guideline() {
    return (
        <div className="space-y-8">
            <p className="max-w-prose">
                Wann was eingesetzt wird – Farben, Bausteine, Seitenaufbau, GUI-Profile und Texte. Der ganze Text steht in{' '}
                <a className="text-link underline" href={docUrl('docs/GUIDELINE.md')}>
                    docs/GUIDELINE.md
                </a>
                ; hier die Regeln mit Beispielen.
            </p>

            <Block title="Farben: eine Hauptaktion je Bereich" note="Guideline §2. Orange ist Fläche, nie Schrift, und nie der einzige Hinweis.">
                <Vergleich
                    thema="Hauptaktion"
                    gut={
                        <div className="flex flex-wrap justify-end gap-2">
                            <Button variant="outline">Abbrechen</Button>
                            <Button>Speichern</Button>
                        </div>
                    }
                    gutText="Eine Hauptaktion, rechts; Abbrechen als Umriss davor."
                    schlecht={
                        <div className="flex flex-wrap justify-end gap-2">
                            <Button>Abbrechen</Button>
                            <Button>Vorschau</Button>
                            <Button>Speichern</Button>
                        </div>
                    }
                    schlechtText="Drei gleich starke Knöpfe: Die Hauptaktion ist nicht erkennbar."
                />
                <Vergleich
                    thema="Warnung mit Text"
                    gut={
                        <Alert variant="warning" title="Frist läuft ab">
                            Die Eingabe schliesst am 30.11.2026.
                        </Alert>
                    }
                    gutText="Status mit Symbol, Text und Statusfarbe."
                    schlecht={<p className="font-semibold text-brand-orange">Frist läuft ab</p>}
                    schlechtText="Markenorange als Schrift (2,36 : 1) und nur Farbe als Hinweis."
                />
            </Block>

            <Block title="Bausteine: Beschriftung und Rückmeldung" note="Guideline §3 und §6.">
                <Vergleich
                    thema="Beschriftung"
                    gut={
                        <Field label="E-Mail" hint="Für die Anmeldung." error="Die E-Mail-Adresse braucht ein @. Bitte prüfen.">
                            <Input type="email" defaultValue="name.beispiel.ch" />
                        </Field>
                    }
                    gutText="Beschriftung sichtbar, Hinweis darunter, Fehler beim Feld: was ist falsch, was tun."
                    schlecht={
                        <div className="space-y-2">
                            <Input type="email" placeholder="E-Mail" aria-label="E-Mail" />
                            <p className="text-sm text-destructive-foreground">Ungültige Eingabe (Code 422)</p>
                        </div>
                    }
                    schlechtText="Platzhalter statt Beschriftung, Fehler ohne Hilfe und mit Technik."
                />
            </Block>

            <Block title="Texte: Rückfrage" note="Titel als Frage, Text mit der Folge, Knopf mit dem Verb.">
                <Vergleich
                    thema="Rückfrage"
                    gut={
                        <div className="space-y-2 rounded-lg border border-border bg-popover p-4 shadow-lg">
                            <p className="typo-h4">Begriff löschen?</p>
                            <p className="text-sm text-muted-foreground">Der Begriff und sein Verlauf werden gelöscht.</p>
                            <div className="flex flex-wrap justify-end gap-2">
                                <Button variant="outline">Abbrechen</Button>
                                <Button variant="destructive">Löschen</Button>
                            </div>
                        </div>
                    }
                    gutText="Gegenstand und Folge sind klar, der Knopf sagt, was passiert."
                    schlecht={
                        <div className="space-y-2 rounded-lg border border-border bg-popover p-4 shadow-lg">
                            <p className="typo-h4">Sind Sie sicher?</p>
                            <div className="flex flex-wrap justify-end gap-2">
                                <Button variant="outline">Nein</Button>
                                <Button>Ja</Button>
                            </div>
                        </div>
                    }
                    schlechtText="Unklar, was gelöscht wird; «Ja/Nein» statt Verb; Gefahr nicht erkennbar."
                />
            </Block>

            <Block title="Regeln aus den Modulen" note="Guideline §3.1: gelten in jedem Stil und in jedem Modul.">
                <Vergleich
                    thema="Knöpfe nebeneinander"
                    gut={
                        <ButtonRow>
                            <Button variant="outline">Abbrechen</Button>
                            <Button variant="outline">Als Entwurf speichern</Button>
                            <Button>Senden</Button>
                        </ButtonRow>
                    }
                    gutText="Gleich breit und gleich hoch; auf dem Handy untereinander, Hauptaktion oben."
                    schlecht={
                        <div className="flex flex-wrap items-end gap-2">
                            <Button variant="outline" size="sm">
                                Abbrechen
                            </Button>
                            <Button variant="outline">Als Entwurf speichern</Button>
                            <Button size="lg">Senden</Button>
                        </div>
                    }
                    schlechtText="Verschieden gross, die Knöpfe fluchten nicht."
                />
                <Vergleich
                    thema="Was nicht geht"
                    gut={
                        <div className="flex flex-wrap items-center gap-3">
                            <Button aria-disabled="true" aria-describedby="gl-grund">
                                Abschliessen
                            </Button>
                            <span id="gl-grund" className="text-sm text-muted-foreground">
                                Zuerst alle Kinder zuteilen
                            </span>
                            <DropdownMenu trigger="Aktionen" label="Aktionen zur Klasse" items={[{ id: 'a', label: 'Abschliessen', disabled: true, disabledReason: 'Zuerst alle Kinder zuteilen', onSelect: () => undefined }]} />
                        </div>
                    }
                    gutText="Sichtbar und inaktiv, der Grund steht als Text dabei und ist mit dem Knopf verknüpft."
                    schlecht={<Button disabled>Abschliessen</Button>}
                    schlechtText="Ohne Grund weiss niemand, was zuerst zu tun ist."
                />
                <Vergleich
                    thema="Fehlendes ergänzen"
                    gut={
                        <div className="space-y-3">
                            <p className="flex flex-wrap items-center gap-x-3 text-sm">
                                Klassenlehrperson: noch offen <TextButton>Zuweisen</TextButton>
                            </p>
                            <EmptyState title="Noch keine Kinder" description="Die Verwaltung importiert die Kinder vor dem Schuljahr." action={<Button size="sm">Kinder importieren</Button>} />
                        </div>
                    }
                    gutText="Die Aktion steht dort, wo etwas fehlt; leere Seiten sagen, wer was tut."
                    schlecht={<p className="text-sm">Klassenlehrperson: –</p>}
                    schlechtText="Man muss suchen, wo sich das ergänzen lässt."
                />
                <Example label="Stile unterscheiden sich nur in der Darstellung" className="grid gap-4 md:grid-cols-2">
                    {(['klassisch', 'campus'] as const).map((s) => (
                        <PublicHero key={s} stil={s} level={3} eyebrow="Schule Musterdorf" title="Begriffe einfach" highlight="nachschlagen" actions={<Button>Begriff suchen</Button>} />
                    ))}
                </Example>
            </Block>

            <Block title="Seitenaufbau" note="Guideline §4: Kopfzeile, Seitenkopf mit einer h1 und Hauptaktion, Abstände im 4-px-Raster.">
                <Example label="Seitenkopf und Abschnitte">
                    <div className="space-y-8">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                            <div className="space-y-1">
                                <p className="typo-h2">Begriffe</p>
                                <p className="text-sm text-muted-foreground">Alle Begriffe der Sammlung, neueste zuerst.</p>
                            </div>
                            <Button>Begriff anlegen</Button>
                        </div>
                        <div className="space-y-4">
                            <p className="typo-h3">Abschnitt</p>
                            <p className="max-w-prose text-sm">
                                Zwischen Abschnitten <Code>space-y-8</Code>, zwischen Bausteinen <Code>gap-4</Code>, in Bausteinen{' '}
                                <Code>gap-2</Code>. Fliesstext höchstens <Code>max-w-prose</Code>.
                            </p>
                        </div>
                    </div>
                </Example>
            </Block>

            <Block title="GUI-Profile (DS12)" note="Profil = Modulart × Ansicht. Regel für die Gestaltung, keine Technik.">
                <Table head={['Modulart', 'Webseite', 'Anwendung', 'Administration']} caption="GUI-Profile">
                    {PROFILE.map(([art, ...rest]) => (
                        <tr key={art}>
                            <td className="font-medium whitespace-nowrap">{art}</td>
                            {rest.map((c) => (
                                <td key={c} className="min-w-40">
                                    {c}
                                </td>
                            ))}
                        </tr>
                    ))}
                </Table>
                <div className="grid gap-4 md:grid-cols-3">
                    {DICHTE.map((d) => (
                        <Example key={d.name} label={`${d.name}: ${d.note}`}>
                            <div className={cn(d.gap)}>
                                <p className="text-sm font-semibold">
                                    {d.name} <span className="font-normal text-muted-foreground">· {d.note}</span>
                                </p>
                                <Field label="Name">
                                    <Input defaultValue="Beispiel" />
                                </Field>
                                <div className="flex flex-wrap justify-end gap-2">
                                    <Button variant="outline" size={d.size}>
                                        Abbrechen
                                    </Button>
                                    <Button size={d.size}>Speichern</Button>
                                </div>
                            </div>
                        </Example>
                    ))}
                </div>
            </Block>
        </div>
    );
}
