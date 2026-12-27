import { useState } from 'react';
import { AlphabetBar, letterOf } from '../../../../src/components/alphabet-bar';
import { Badge } from '../../../../src/components/badge';
import { Button, buttonClasses } from '../../../../src/components/button';
import { Card, CardContent, CardHeader, EmptyState, Metric, PageHeader } from '../../../../src/components/card';
import { TrendLine } from '../../../../src/components/cockpit';
import { normalizeSearch } from '../../../../src/components/combobox';
import { Field, NativeSelect } from '../../../../src/components/field';
import { SearchField } from '../../../../src/components/input-group';
import { Item, ItemList } from '../../../../src/components/item';
import { MeterBar } from '../../../../src/components/progress';
import { PublicHero } from '../../../../src/components/public-hero';
import { SearchSymbol } from '../../../../src/components/symbols';
import { MusterSeite } from './muster-seite';

/* Seitenmuster Cockpit und Öffentliche Startseite mit Suche (KONZEPT-OBERFLAECHE 3.18, 3.19, #394). Erfundene Daten. */

const ZIEL = '#/muster-liste';

export function MusterCockpitSeite() {
    const [ort, setOrt] = useState('alle');
    const nord = ort === 'nord';
    return (
        <MusterSeite
            abschnitt="§3.18"
            beispiel={
                <div className="grid gap-6">
                    <PageHeader
                        title="Übersicht Geräte"
                        description="Stand heute, 07:45 Uhr"
                        actions={
                            <Field label="Standort" className="w-56">
                                <NativeSelect value={ort} onChange={(e) => setOrt(e.target.value)}>
                                    <option value="alle">Alle Standorte</option>
                                    <option value="nord">Schulhaus Nord</option>
                                </NativeSelect>
                            </Field>
                        }
                    />
                    <section aria-label="Zu erledigen" className="grid gap-3">
                        <h2 className="typo-h3">Zu erledigen</h2>
                        <ItemList label="Zu erledigen">
                            <Item variant="plain" href={ZIEL} title="Rückgabe überfällig: Laptop 03" description="Seit 5 Tagen, Schulhaus Süd" meta={<Badge variant="destructive">Überfällig</Badge>} />
                            <Item variant="plain" href={ZIEL} title="Defekt melden: Beamer Zimmer 3" description="Lampe ersetzen, bis Freitag" meta={<Badge variant="warning">Bald fällig</Badge>} />
                        </ItemList>
                    </section>
                    <section aria-label="Kennzahlen" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Metric label="Geräte" value={nord ? '64' : '148'} change={4} changeUnit="Stück" changeText="seit Vormonat" tone="violet" href={ZIEL} />
                        <Metric label="Ausgeliehen" value={nord ? '41' : '97'} tone="blue" href={ZIEL} />
                        <Metric label="Überfällig" value={nord ? '1' : '3'} change={-2} changeUnit="Stück" changeText="seit Vorwoche" higherIsBetter={false} tone="orange" href={ZIEL} />
                        <Metric label="Defekt" value={nord ? '2' : '5'} tone="teal" href={ZIEL} />
                    </section>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Card>
                            <CardHeader title="Ausleihen je Woche" description="Letzte acht Wochen, Ziel 40" />
                            <CardContent>
                                <TrendLine label="Ausleihen je Woche" values={[28, 31, 35, 33, 38, 42, 41, 44]} target={40} labels={['KW 43', 'KW 44', 'KW 45', 'KW 46', 'KW 47', 'KW 48', 'KW 49', 'KW 50']} />
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader title="Auslastung" />
                            <CardContent className="grid gap-4">
                                <MeterBar label="Laptops" value={72} max={80} />
                                <MeterBar label="Tablets" value={21} max={60} />
                                <MeterBar label="Beamer" value={4} max={8} />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            }
            aufbau={[
                'Zuoberst «Zu erledigen»: was heute eine Handlung braucht, mit Frist als Text; leer heisst «Nichts offen»',
                'Danach höchstens vier Kennzahlen, jede führt zur gefilterten Liste dahinter',
                'Höchstens zwei Diagramme, jedes beantwortet eine Frage; Werte stehen auch als Text',
                'Ein Filter für die ganze Seite oben rechts, dazu der Stand der Daten',
                'Personen-Statistiken mit kleinen Zahlen nur mit StatCount (DS17)',
            ]}
            code={`
<PageHeader title="Übersicht Geräte" description="Stand heute, 07:45 Uhr" actions={<StandortFilter />} />
<ItemList label="Zu erledigen">…</ItemList>
<Metric label="Überfällig" value="3" tone="orange" href="/geraete?zustand=ueberfaellig" />
<TrendLine label="Ausleihen je Woche" values={werte} target={40} labels={wochen} />
<MeterBar label="Laptops" value={72} max={80} />
`}
            pruefen={['Jede Kennzahl führt zu ihrer Liste', 'Reihenfolge auf dem Handy: Zu erledigen, Kennzahlen, Diagramme', 'Die Töne der Kennzahlen bedeuten nichts, der Text sagt es']}
        />
    );
}

const EINTRAEGE = [
    { name: 'Absenz', text: 'Fehlen im Unterricht, entschuldigt oder unentschuldigt.' },
    { name: 'Dispensation', text: 'Befreiung von einzelnen Fächern oder Tagen.' },
    { name: 'Förderplanung', text: 'Ziele und Massnahmen für ein Kind, gemeinsam festgelegt.' },
    { name: 'Hort', text: 'Betreuung vor und nach dem Unterricht.' },
    { name: 'Klassenrat', text: 'Die Klasse bespricht Anliegen und entscheidet mit.' },
    { name: 'Lernbericht', text: 'Beschreibt den Lernstand in Worten.' },
    { name: 'Übertritt', text: 'Wechsel in die nächste Schulstufe.' },
    { name: 'Vikariat', text: 'Vertretung einer Lehrperson auf Zeit.' },
];

export function MusterOeffentlichSeite() {
    const [q, setQ] = useState('');
    const [buchstabe, setBuchstabe] = useState<string | null>(null);
    const n = normalizeSearch(q);
    const treffer = EINTRAEGE.filter((e) => normalizeSearch(`${e.name} ${e.text}`).includes(n) && (!buchstabe || letterOf(e.name) === buchstabe));
    return (
        <MusterSeite
            abschnitt="§3.19"
            beispiel={
                <div className="grid gap-8">
                    <PublicHero
                        level={2}
                        title="Schulbegriffe"
                        highlight="einfach erklärt"
                        description="Nachschlagen ohne Anmeldung."
                        modules={[
                            { icon: 'glossary', name: 'Glossary', description: 'Begriffe der Schule' },
                            { icon: 'codex', name: 'Codex', description: 'Regeln und Weisungen' },
                        ]}
                    />
                    <div className="mx-auto grid w-full max-w-3xl gap-5">
                        <Field label="Begriff suchen">
                            <SearchField
                                value={q}
                                onValueChange={(v) => {
                                    setQ(v);
                                    setBuchstabe(null);
                                }}
                                placeholder="z. B. Übertritt"
                            />
                        </Field>
                        <AlphabetBar
                            label="Nach Buchstabe"
                            available={EINTRAEGE.map((e) => letterOf(e.name))}
                            current={buchstabe}
                            onSelect={(l) => {
                                setQ('');
                                setBuchstabe(l === buchstabe ? null : l);
                            }}
                        />
                        <p role="status" className="text-sm text-muted-foreground">
                            {treffer.length} {treffer.length === 1 ? 'Begriff' : 'Begriffe'}
                            {buchstabe ? ` mit ${buchstabe}` : ''}
                        </p>
                        {treffer.length > 0 ? (
                            <ItemList label="Begriffe">
                                {treffer.map((e) => (
                                    <Item key={e.name} variant="plain" href="#/muster-oeffentlich" title={e.name} description={e.text} />
                                ))}
                            </ItemList>
                        ) : (
                            <EmptyState
                                icon={<SearchSymbol />}
                                title="Nichts gefunden"
                                description="Schreibweise prüfen oder einen kürzeren Begriff versuchen."
                                action={
                                    <Button variant="outline" onClick={() => setQ('')}>
                                        Alle anzeigen
                                    </Button>
                                }
                            />
                        )}
                        <p className="text-sm text-muted-foreground">
                            Arbeitest du an einer Schule?{' '}
                            <a href="#/anmeldung" className={buttonClasses({ variant: 'link', className: 'h-auto p-0' })}>
                                Anmelden
                            </a>
                        </p>
                    </div>
                </div>
            }
            aufbau={[
                'Startbild mit einem Satz, was man hier findet; keine Werbung',
                'Suchfeld direkt darunter, ohne Anmeldung nutzbar',
                'A–Z oder Themen als zweiter Weg für alle, die den Begriff nicht kennen',
                'Treffer als Liste mit Kurztext; Anmelden steht ruhig am Schluss und in der Kopfzeile',
                'Öffentliche Seiten laden nichts von fremden Servern und speichern keine Suchbegriffe mit Personenbezug',
            ]}
            code={`
<PublicHero title="Schulbegriffe" highlight="einfach erklärt" description="Nachschlagen ohne Anmeldung." />
<Field label="Begriff suchen"><SearchField value={q} onValueChange={setQ} /></Field>
<AlphabetBar available={buchstaben} current={buchstabe} onSelect={setBuchstabe} />
<ItemList label="Begriffe">…</ItemList>
`}
            pruefen={['Suche ohne Anmeldung und ohne Umweg', 'Alle vier Stile: Klassisch, Campus, Bühne, Clay', 'Handy: Suchfeld ohne Scrollen sichtbar oder nach einem Wisch']}
        />
    );
}
