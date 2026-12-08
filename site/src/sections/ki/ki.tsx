import { useEffect, useState } from 'react';
import { Button } from '../../../../src/components/button';
import { AiApproval, AiLabel, AnonymizationPreview, ProcessingBadge, type AiApprovalState } from '../../../../src/components/ai-privacy';
import { ChatComposer, ChatMessage, ChatResponseActions, ChatThread, aiMenuItems, useStreamedText, type ResponseRating } from '../../../../src/components/ai-chat';
import { AiDiff, AiTrace, Citation, SourceList, type AiSource, type AiTraceStep } from '../../../../src/components/ai-trace';
import { Field, Textarea } from '../../../../src/components/field';
import { ContextMenu, MoreMenu, type MenuItem } from '../../../../src/components/menu';
import { Sheet } from '../../../../src/components/sheet';
import { SparklesSymbol } from '../../../../src/components/symbols';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';

/* Seiten der KI-Bausteine (#154–#156, DS29). Beispiele mit erfundenen Daten, keine echte KI. */

function useMeldung() {
    const [text, setText] = useState('');
    const anzeige = (
        <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
            {text}
        </p>
    );
    return [anzeige, setText] as const;
}

const ANTWORT =
    'Gern. Vorschlag für die Lektion «Wasserkreislauf» (45 Minuten): 1. Einstieg mit einem Glas Eiswasser, an dem sich Tropfen bilden (5 Minuten). 2. Gruppenarbeit: Stationen Verdunsten, Kondensieren, Niederschlag (25 Minuten). 3. Gemeinsame Skizze an der Wandtafel (10 Minuten). 4. Lernkontrolle mit drei Fragen (5 Minuten).';

type Nachricht = { id: number; role: 'user' | 'assistant'; text: string; time: string; status?: 'done' | 'stopped' };

export function UnterhaltungSeite() {
    const [verlauf, setVerlauf] = useState<Nachricht[]>([
        { id: 1, role: 'user', text: 'Kannst du mir eine Lektion zum Wasserkreislauf für die 4. Klasse planen?', time: '09:12' },
        { id: 2, role: 'assistant', text: ANTWORT, time: '09:12' },
    ]);
    const [eingabe, setEingabe] = useState('');
    const [laeuft, setLaeuft] = useState(false);
    const [bewertung, setBewertung] = useState<Record<number, ResponseRating | null>>({});
    const [seitenleiste, setSeitenleiste] = useState(false);
    const [meldung, melden] = useMeldung();
    const strom = useStreamedText(ANTWORT, { running: laeuft });
    const fertig = laeuft && strom.done;
    useEffect(() => {
        if (!fertig) return;
        setLaeuft(false);
        setVerlauf((v) => [...v, { id: v.length + 1, role: 'assistant', text: ANTWORT, time: '09:15' }]);
    }, [fertig]);
    const senden = (t: string) => {
        setVerlauf((v) => [...v, { id: v.length + 1, role: 'user', text: t, time: '09:14' }]);
        setEingabe('');
        setLaeuft(true);
    };
    const stopp = () => {
        setVerlauf((v) => [...v, { id: v.length + 1, role: 'assistant', text: strom.visible, time: '09:15', status: 'stopped' }]);
        setLaeuft(false);
    };
    const items: MenuItem[] = aiMenuItems(
        [
            { id: 'oeffnen', label: 'Öffnen', onSelect: () => melden('«Öffnen» gewählt') },
            { id: 'kopieren', label: 'Kopieren', onSelect: () => melden('«Kopieren» gewählt') },
            { id: 'loeschen', label: 'Löschen', destructive: true, onSelect: () => melden('«Löschen» gewählt (fragt nach)') },
        ],
        [
            { id: 'zusammenfassen', label: 'Zusammenfassen', onSelect: () => melden('KI: «Zusammenfassen» gewählt (öffnet die KI-Seitenleiste)') },
            { id: 'einfach', label: 'In einfacher Sprache', onSelect: () => melden('KI: «In einfacher Sprache» gewählt') },
        ],
    );
    const unterhaltung = (
        <div className="flex h-[30rem] flex-col gap-3">
            <ChatThread label="Unterhaltung mit der KI" busy={laeuft} className="flex-1">
                <ChatMessage role="system">Heute, 16. März 2027</ChatMessage>
                {verlauf.map((n) => (
                    <ChatMessage
                        key={n.id}
                        role={n.role}
                        time={n.time}
                        status={n.status}
                        actions={
                            n.role === 'assistant' ? (
                                <ChatResponseActions copyText={n.text} onRegenerate={() => setLaeuft(true)} rating={bewertung[n.id] ?? null} onRate={(r) => setBewertung({ ...bewertung, [n.id]: r })} />
                            ) : undefined
                        }
                    >
                        <p>{n.text}</p>
                    </ChatMessage>
                ))}
                {laeuft && (
                    <ChatMessage role="assistant" status="streaming" actions={<ChatResponseActions streaming onStop={stopp} />}>
                        <p>{strom.visible}</p>
                    </ChatMessage>
                )}
            </ChatThread>
            <ChatComposer
                value={eingabe}
                onChange={setEingabe}
                onSend={senden}
                busy={laeuft}
                onStop={stopp}
                suggestions={['Arbeitsblatt dazu erstellen', 'Für Lernende mit Leseschwäche anpassen', 'Lernkontrolle mit Lösungen']}
                hint={<ProcessingBadge location="schweiz" provider="Beispielanbieter AG, Rechenzentrum Zürich" />}
            />
        </div>
    );
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Unterhaltung mit Vorschlägen, schrittweiser Antwort, Abbrechen, Neu erzeugen und Bewerten">{unterhaltung}</Example>
                    <Example label="KI-Seitenleiste und KI-Aktionen im Kontextmenü" className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                            <Button variant="outline" onClick={() => setSeitenleiste(true)}>
                                <SparklesSymbol /> KI-Assistent öffnen
                            </Button>
                            <MoreMenu items={items} label="Aktionen zum Dokument «Elternbrief Projektwoche»" />
                        </div>
                        <ContextMenu items={items} label="Aktionen zum Dokument">
                            <div className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">Rechtsklick, langes Drücken oder Shift+F10 hier: Dokument «Elternbrief Projektwoche»</div>
                        </ContextMenu>
                        {meldung}
                        <Sheet open={seitenleiste} onOpenChange={setSeitenleiste} title="KI-Assistent" description="Fragen zum geöffneten Dokument. Antworten prüfen, bevor sie verwendet werden." size="lg">
                            <ChatThread label="Unterhaltung in der Seitenleiste" className="mb-3 max-h-64">
                                <ChatMessage role="assistant" time="09:20">
                                    <p>Ich kann den Elternbrief zusammenfassen, in einfache Sprache übertragen oder übersetzen. Was brauchst du?</p>
                                </ChatMessage>
                            </ChatThread>
                            <ChatComposer value="" onChange={() => undefined} onSend={() => undefined} suggestions={['Zusammenfassen', 'In einfacher Sprache']} hint={<ProcessingBadge location="lokal" provider="Schulserver" />} />
                        </Sheet>
                    </Example>
                </div>
            }
            code={`
import { ChatThread, ChatMessage, ChatComposer, ChatResponseActions, aiMenuItems, ProcessingBadge } from '@eduksx/ui';

<ChatThread label="Unterhaltung mit der KI" busy={laeuft}>
  <ChatMessage role="user" time="09:12"><p>{frage}</p></ChatMessage>
  <ChatMessage role="assistant" status={laeuft ? 'streaming' : 'done'}
    actions={<ChatResponseActions streaming={laeuft} onStop={stopp} copyText={text} onRegenerate={neu} rating={r} onRate={setR} />}>
    <p>{text}</p>
  </ChatMessage>
</ChatThread>
<ChatComposer value={eingabe} onChange={setEingabe} onSend={senden} busy={laeuft} onStop={stopp}
  suggestions={['Arbeitsblatt dazu erstellen']} hint={<ProcessingBadge location="schweiz" />} />
const items = aiMenuItems(normaleAktionen, [{ id: 'zf', label: 'Zusammenfassen', onSelect }]);
`}
            pruefen={[
                'KI links mit Funken-Symbol und «KI», eigene Nachrichten rechts; Zeit sichtbar',
                'Enter sendet, Shift+Enter neue Zeile; Vorschläge füllen das Feld, senden nicht',
                'Während der Antwort: «Abbrechen» als Knopf und mit Esc; Bildschirmleser hört die fertige Antwort einmal',
                'Kopieren, Neu erzeugen, Daumen hoch/runter; bei «runter» Grund und Bemerkung',
                'Kontextmenü: KI-Aktionen als eigene Gruppe mit Funken und Trennlinie, vor «Löschen»',
                'An der Eingabe steht, wo die KI rechnet',
            ]}
        />
    );
}

const QUELLEN: AiSource[] = [
    { id: 'lp21', title: 'Lehrplan: Natur, Mensch, Gesellschaft – Wasser', kind: 'Dokument', date: '2026', excerpt: 'Die Schülerinnen und Schüler können den Wasserkreislauf beschreiben.' },
    { id: 'glossar', title: 'Glossar: Kondensation', kind: 'Glossar', href: '#/ki-nachvollziehbarkeit' },
    { id: 'plan', title: 'Jahresplanung 2a, Quartal 3', kind: 'Planner', date: '01.03.2027' },
];

const ABLAUF: AiTraceStep[] = [
    { id: 's1', kind: 'ueberlegen', title: 'Auftrag verstehen', status: 'ok', durationMs: 420, detail: 'Lektion zum Wasserkreislauf, 4. Klasse, 45 Minuten.' },
    { id: 's2', kind: 'suchen', title: 'Lehrplan und Glossar durchsuchen', status: 'ok', durationMs: 1300, detail: '3 passende Stellen gefunden.' },
    { id: 's3', kind: 'werkzeug', title: 'planner.termine_lesen', status: 'ok', durationMs: 210, input: '{ "klasse": "2a", "von": "2027-03-15", "bis": "2027-03-26" }', output: '{ "anzahl": 7, "frei": ["2027-03-17 09:25"] }' },
    { id: 's4', kind: 'werkzeug', title: 'glossar.begriff', status: 'fehler', durationMs: 5000, input: '{ "begriff": "Sublimation" }', output: 'Zeitüberschreitung nach 5 s' },
    { id: 's5', kind: 'antwort', title: 'Antwort schreiben', status: 'ok', durationMs: 2100 },
];

const VORHER = 'Liebe Eltern\n\nAm 22. März startet unsere Projektwoche zum Thema Wasser. Die Kinder brauchen gute Schuhe und eine Trinkflasche.\nBei Fragen melden Sie sich bitte bei mir.';
const NACHHER = 'Liebe Eltern\n\nVom 22. bis 24. März findet unsere Projektwoche zum Thema Wasser statt. Die Kinder brauchen feste Schuhe, Regenschutz und eine Trinkflasche.\nBei Fragen melden Sie sich bitte bei mir.';

export function NachvollziehbarkeitSeite() {
    const [meldung, melden] = useMeldung();
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Antwort mit Quellen und Ablauf" className="max-w-3xl">
                        <ChatMessage role="assistant" time="09:12" footer={<div className="space-y-2"><SourceList sources={QUELLEN} idPrefix="quelle-a" /><AiTrace steps={ABLAUF} /></div>}>
                            <p>
                                Der Lehrplan verlangt, dass die Lernenden den Wasserkreislauf beschreiben können
                                <Citation n={1} idPrefix="quelle-a" title={QUELLEN[0].title} />. Für den Einstieg eignet sich die Kondensation an einem kalten Glas
                                <Citation n={2} idPrefix="quelle-a" title={QUELLEN[1].title} />. Am Mittwoch, 17. März, ist um 09:25 eine Lektion frei
                                <Citation n={3} idPrefix="quelle-a" title={QUELLEN[2].title} />.
                            </p>
                        </ChatMessage>
                    </Example>
                    <Example label="Antwort ohne Quelle" className="max-w-3xl">
                        <ChatMessage role="assistant" footer={<SourceList sources={[]} idPrefix="quelle-b" />}>
                            <p>Ein Wassertropfen braucht etwa neun Tage vom Verdunsten bis zum Niederschlag.</p>
                        </ChatMessage>
                    </Example>
                    <Example label="Ablauf aufgeklappt">
                        <AiTrace steps={ABLAUF} defaultOpen />
                    </Example>
                    <Example label="Änderungen der KI vergleichen">
                        <AiDiff title="Vorschlag der KI für den Elternbrief" before={VORHER} after={NACHHER} onAccept={() => melden('Übernommen')} onReject={() => melden('Verworfen')} />
                        {meldung}
                    </Example>
                </div>
            }
            code={`
import { SourceList, Citation, AiTrace, AiDiff } from '@eduksx/ui';

<p>… beschreiben können<Citation n={1} idPrefix="quelle-a" title="Lehrplan" />.</p>
<SourceList sources={quellen} idPrefix="quelle-a" />
<AiTrace steps={[{ id: 's1', kind: 'werkzeug', title: 'planner.termine_lesen', status: 'ok', input, output, durationMs: 210 }]} />
<AiDiff title="Vorschlag der KI" before={alt} after={neu} onAccept={uebernehmen} onReject={verwerfen} />
`}
            pruefen={[
                'Nummer [n] im Text springt zur Quelle und setzt dort den Fokus',
                'Ohne Quelle steht «Ohne Quelle … Bitte selbst prüfen.»',
                'Ablauf zugeklappt mit Anzahl Schritte, Dauer und Fehlern; aufgeklappt Status als Symbol und Text',
                'Werkzeugaufruf zeigt Eingabe und Ergebnis',
                'Vergleich nach Wörtern oder Zeilen, markiert oder nebeneinander; eingefügt/entfernt nicht nur als Farbe',
            ]}
        />
    );
}

const BRIEF = 'Lea Muster (2a) hat am Dienstag gefehlt. Bitte Frau Brigitte Beispiel informieren: brigitte.beispiel@schule.example, 079 123 45 67.';

export function KiDatenschutzSeite() {
    const [text, setText] = useState(BRIEF);
    const [zustand, setZustand] = useState<AiApprovalState>('offen');
    const [meldung, melden] = useMeldung();
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Wo die KI rechnet" className="flex flex-wrap gap-3">
                        <ProcessingBadge location="lokal" provider="Schulserver (offenes Modell)" />
                        <ProcessingBadge location="schweiz" provider="Beispielanbieter AG, Zürich" />
                        <ProcessingBadge location="ausland" country="EU (Irland)" provider="Beispiel Cloud" />
                        <ProcessingBadge location="ausland" country="USA" />
                    </Example>
                    <Example label="Vorschau der anonymisierten Daten" className="space-y-3">
                        <Field label="Text für die KI" hint="Namen aus den Daten des Moduls, E-Mail, Telefon und AHV-Nummer werden ersetzt.">
                            <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} />
                        </Field>
                        <AnonymizationPreview
                            original={text}
                            terms={[
                                { value: 'Lea Muster', kind: 'person' },
                                { value: 'Brigitte Beispiel', kind: 'person' },
                                { value: '2a', kind: 'klasse' },
                            ]}
                            location="ausland"
                            country="EU (Irland)"
                        />
                    </Example>
                    <Example label="Freigabe einer KI-Aktion durch eine Person" className="max-w-xl space-y-2">
                        <AiApproval
                            title="7 Termine der Projektwoche in den Kalender der Klasse 2a eintragen"
                            affects="Kalender Klasse 2a, sichtbar für 23 Eltern"
                            changes={['Mo 22.03.2027 ganztägig: Projektwoche «Wasser», Tag 1', 'Di 23.03.2027 08:00–12:00: Exkursion Kläranlage', '… und 5 weitere Termine']}
                            state={zustand}
                            decidedBy={zustand !== 'offen' ? 'Anna Muster' : undefined}
                            decidedAt={zustand !== 'offen' ? '16.03.2027, 09:30' : undefined}
                            onApprove={() => setZustand('freigegeben')}
                            onReject={() => setZustand('abgelehnt')}
                            onEdit={() => melden('«Bearbeiten» gewählt (öffnet die Termine im Formular)')}
                        />
                        {zustand !== 'offen' && (
                            <Button size="sm" variant="ghost" onClick={() => setZustand('offen')}>
                                Beispiel zurücksetzen
                            </Button>
                        )}
                        {meldung}
                    </Example>
                    <Example label="Kennzeichnung KI-erzeugter Inhalte" className="space-y-3">
                        <div className="flex flex-wrap gap-3">
                            <AiLabel model="Beispielmodell 2" />
                            <AiLabel reviewedBy="Anna Muster" reviewedAt="16.03.2027" />
                        </div>
                        <article className="max-w-prose rounded-lg border border-border bg-card p-4 text-sm">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <h3 className="font-semibold">Zusammenfassung Elternabend</h3>
                                <AiLabel reviewedBy="Anna Muster" reviewedAt="16.03.2027" />
                            </div>
                            <p>Die Eltern wurden über die Projektwoche, das Lager im Juni und die neuen Hausaufgabenregeln informiert.</p>
                        </article>
                    </Example>
                </div>
            }
            code={`
import { ProcessingBadge, AnonymizationPreview, pseudonymize, restorePseudonyms, AiApproval, AiLabel } from '@eduksx/ui';

<ProcessingBadge location="ausland" country="EU (Irland)" provider="…" />
const { text, replacements } = pseudonymize(original, [{ value: 'Lea Muster', kind: 'person' }]);
// an die KI geht nur text; Antwort zurück: restorePseudonyms(antwort, replacements)
<AnonymizationPreview original={original} terms={namen} location="schweiz" />
<AiApproval title="7 Termine eintragen" changes={[…]} state={zustand} onApprove={ausfuehren} onReject={verwerfen} onEdit={bearbeiten} />
<AiLabel reviewedBy="Anna Muster" reviewedAt="16.03.2027" />
`}
            pruefen={[
                'Ort der Verarbeitung immer mit Symbol und Text: Lokal, In der Schweiz, Im Ausland (Land)',
                'Vorschau: Namen, E-Mail und Telefon ersetzt, gleicher Name → gleicher Platzhalter; Liste der Ersetzungen',
                'Freigabe erst nach Häkchen «geprüft»; danach «Freigegeben von … am …»',
                'Kennzeichen «Mit KI erstellt» bleibt, nach Prüfung mit «geprüft von …»',
            ]}
        />
    );
}
