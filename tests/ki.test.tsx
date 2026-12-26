import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import {
    AiApproval,
    AiDiff,
    AiLabel,
    AiTrace,
    AnonymizationPreview,
    ChatComposer,
    ChatMessage,
    ChatResponseActions,
    ChatThread,
    Citation,
    ProcessingBadge,
    SourceList,
    aiMenuItems,
    diffWords,
    pseudonymize,
    restorePseudonyms,
    useStreamedText,
    type AiApprovalState,
    type ResponseRating,
} from '../src';
import { expectAccessible } from './a11y';

describe('KI-Unterhaltung (#154)', () => {
    it('Verlauf, Nachrichten und Aktionen; Bewerten mit Grund', async () => {
        const user = userEvent.setup();
        const onRate = vi.fn();
        function Test() {
            const [r, setR] = useState<ResponseRating | null>(null);
            return (
                <ChatThread label="Unterhaltung" busy={false}>
                    <ChatMessage role="user" time="09:12">
                        <p>Frage</p>
                    </ChatMessage>
                    <ChatMessage
                        role="assistant"
                        time="09:12"
                        actions={
                            <ChatResponseActions
                                copyText="Antwort"
                                onRegenerate={() => undefined}
                                rating={r}
                                onRate={(x) => {
                                    setR(x);
                                    onRate(x);
                                }}
                            />
                        }
                    >
                        <p>Antwort</p>
                    </ChatMessage>
                </ChatThread>
            );
        }
        const { container } = render(<Test />);
        expect(screen.getByRole('log', { name: 'Unterhaltung' })).toBeInTheDocument();
        expect(screen.getByRole('article', { name: 'KI, 09:12' })).toBeInTheDocument();
        expect(screen.getByRole('article', { name: 'Ich, 09:12' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Schlechte Antwort' }));
        expect(screen.getByRole('button', { name: 'Schlechte Antwort' })).toHaveAttribute('aria-pressed', 'true');
        await user.click(screen.getByRole('button', { name: 'Unvollständig' }));
        await user.type(screen.getByRole('textbox', { name: /Bemerkung/ }), 'fehlt Zeitplan');
        await user.click(screen.getByRole('button', { name: 'Senden' }));
        expect(onRate).toHaveBeenLastCalledWith({ value: 'schlecht', reason: 'Unvollständig', comment: 'fehlt Zeitplan' });
        expect(screen.getByText('Danke für die Rückmeldung.')).toBeInTheDocument();
        await expectAccessible(container, 'Chat');
    });

    it('Eingabe: Enter sendet, Shift+Enter nicht, Vorschlag füllt, Esc bricht ab', async () => {
        const user = userEvent.setup();
        const onSend = vi.fn();
        const onStop = vi.fn();
        function Test({ busy = false }) {
            const [v, setV] = useState('');
            return <ChatComposer value={v} onChange={setV} onSend={onSend} busy={busy} onStop={onStop} suggestions={['Arbeitsblatt erstellen']} />;
        }
        const { container, rerender } = render(<Test />);
        await user.click(screen.getByRole('button', { name: /Arbeitsblatt erstellen/ }));
        const feld = screen.getByRole('textbox', { name: 'Nachricht an die KI' });
        expect(feld).toHaveValue('Arbeitsblatt erstellen');
        expect(onSend).not.toHaveBeenCalled();
        await user.type(feld, '{Shift>}{Enter}{/Shift}');
        expect(onSend).not.toHaveBeenCalled();
        await user.type(feld, '{Enter}');
        expect(onSend).toHaveBeenCalledWith('Arbeitsblatt erstellen');
        await expectAccessible(container, 'ChatComposer');
        rerender(<Test busy />);
        expect(screen.getByRole('button', { name: 'Antwort abbrechen' })).toBeInTheDocument();
        screen.getByRole('textbox').focus();
        await user.keyboard('{Escape}');
        expect(onStop).toHaveBeenCalled();
    });

    it('Verlauf folgt nur, wenn die Person unten ist; Knopf und eigene Nachricht führen ans Ende (#386)', async () => {
        const user = userEvent.setup();
        const verlauf = (n: ReactNode) => (
            <ChatThread label="U">
                <ChatMessage role="assistant">Erste</ChatMessage>
                {n}
            </ChatThread>
        );
        const { rerender } = render(verlauf(null));
        const log = screen.getByRole('log');
        Object.defineProperties(log, { scrollHeight: { configurable: true, value: 1000 }, clientHeight: { configurable: true, value: 200 } });
        log.scrollTop = 100;
        fireEvent.scroll(log);
        rerender(verlauf(<ChatMessage role="assistant">Zweite</ChatMessage>));
        expect(log.scrollTop).toBe(100);
        await user.click(screen.getByRole('button', { name: 'Zur neuesten Nachricht' }));
        expect(log.scrollTop).toBe(1000);
        expect(log).toHaveFocus();
        expect(screen.queryByRole('button', { name: 'Zur neuesten Nachricht' })).toBeNull();
        log.scrollTop = 100;
        fireEvent.scroll(log);
        rerender(
            verlauf(
                <>
                    <ChatMessage role="assistant">Zweite</ChatMessage>
                    <ChatMessage role="user">Dritte</ChatMessage>
                </>,
            ),
        );
        expect(log.scrollTop).toBe(1000);
    });

    it('Antwort entsteht: «Abbrechen», Verlauf aria-busy', () => {
        const onStop = vi.fn();
        render(
            <ChatThread label="U" busy>
                <ChatMessage role="assistant" status="streaming" actions={<ChatResponseActions streaming onStop={onStop} />}>
                    <p>Hallo</p>
                </ChatMessage>
            </ChatThread>,
        );
        expect(screen.getByRole('log')).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByRole('status')).toHaveTextContent('Antwort wird erstellt');
        screen.getByRole('button', { name: 'Abbrechen' }).click();
        expect(onStop).toHaveBeenCalled();
    });

    it('useStreamedText zeigt den Text schrittweise', () => {
        vi.useFakeTimers();
        onTestFinished(() => {
            vi.useRealTimers();
        });
        function Test() {
            const s = useStreamedText('eins zwei drei vier', { running: true, wordsPerTick: 1, tickMs: 10 });
            return <p>{s.visible + (s.done ? '|fertig' : '')}</p>;
        }
        render(<Test />);
        act(() => vi.advanceTimersByTime(15));
        expect(screen.getByText(/^eins/)).not.toHaveTextContent('vier');
        for (let i = 0; i < 10; i++) act(() => vi.advanceTimersByTime(10));
        expect(screen.getByText('eins zwei drei vier|fertig')).toBeInTheDocument();
        vi.useRealTimers();
    });

    it('aiMenuItems: KI-Gruppe mit Trennlinie vor gefährlichen Aktionen', () => {
        const items = aiMenuItems(
            [
                { id: 'a', label: 'Öffnen', onSelect: () => undefined },
                { id: 'x', label: 'Löschen', destructive: true, onSelect: () => undefined },
            ],
            [{ id: 'k', label: 'Zusammenfassen', onSelect: () => undefined }],
        );
        expect(items.map((i) => i.label)).toEqual(['Öffnen', 'Zusammenfassen (KI)', 'Löschen']);
        expect(items[1].separatorBefore).toBe(true);
    });
});

describe('KI-Nachvollziehbarkeit (#155)', () => {
    it('diffWords findet eingefügte und entfernte Wörter', () => {
        expect(diffWords('gute Schuhe und Flasche', 'feste Schuhe und Flasche')).toEqual([
            { kind: 'weg', text: 'gute' },
            { kind: 'neu', text: 'feste' },
            { kind: 'gleich', text: ' Schuhe und Flasche' },
        ]);
        expect(diffWords('a\nb\n', 'a\nc\n', 'zeilen').filter((p) => p.kind !== 'gleich')).toEqual([
            { kind: 'weg', text: 'b\n' },
            { kind: 'neu', text: 'c\n' },
        ]);
    });

    it('Quellen, Verweis mit Fokus, Ablauf aufklappbar, Vergleich mit Text für Bildschirmleser', async () => {
        const user = userEvent.setup();
        const onAccept = vi.fn();
        const { container } = render(
            <>
                <p>
                    Aussage
                    <Citation n={1} idPrefix="q" title="Lehrplan" />
                </p>
                <SourceList idPrefix="q" sources={[{ id: '1', title: 'Lehrplan', kind: 'Dokument' }]} />
                <AiTrace steps={[{ id: 's', kind: 'werkzeug', title: 'planner.termine_lesen', status: 'fehler', input: '{}', output: 'Zeitüberschreitung', durationMs: 5000 }]} />
                <AiDiff title="Vorschlag" before="gute Schuhe" after="feste Schuhe" onAccept={onAccept} onReject={() => undefined} />
            </>,
        );
        await user.click(screen.getByRole('link', { name: 'Quelle 1: Lehrplan' }));
        expect(document.getElementById('q-1')).toHaveFocus();
        const knopf = screen.getByRole('button', { name: /Ablauf anzeigen/ });
        expect(knopf).toHaveTextContent('1 Schritte · 5,0 s · 1 Fehler');
        await user.click(knopf);
        expect(screen.getByText('Zeitüberschreitung')).toBeInTheDocument();
        expect(screen.getByText(/Fehler · 5,0 s/)).toBeInTheDocument();
        expect(container.querySelector('ins')).toHaveTextContent('[eingefügt: feste]');
        expect(container.querySelector('del')).toHaveTextContent('[entfernt: gute]');
        await user.click(screen.getByRole('button', { name: 'Übernehmen' }));
        expect(onAccept).toHaveBeenCalled();
        await expectAccessible(container, 'Nachvollziehbarkeit');
        render(<SourceList idPrefix="x" sources={[]} />);
        expect(screen.getByText(/Ohne Quelle/)).toBeInTheDocument();
    });
});

describe('KI: Datenschutz und Freigabe (#156)', () => {
    it('pseudonymisiert Namen, E-Mail, Telefon und AHV-Nummer und setzt sie zurück', () => {
        const t = 'Lea Muster und Lea Muster: lea@schule.example, 079 123 45 67, 756.1234.5678.97, Klasse 2a';
        const r = pseudonymize(t, [
            { value: 'Lea Muster', kind: 'person' },
            { value: '2a', kind: 'klasse' },
        ]);
        expect(r.text).toBe('[Person 1] und [Person 1]: [E-Mail 1], [Telefon 1], [AHV-Nr. 1], Klasse [Klasse 1]');
        expect(restorePseudonyms(r.text, r.replacements)).toBe(t);
    });

    it('Ort der Verarbeitung immer als Text', () => {
        render(
            <>
                <ProcessingBadge location="lokal" />
                <ProcessingBadge location="schweiz" />
                <ProcessingBadge location="ausland" country="USA" />
            </>,
        );
        expect(screen.getByText('Lokal verarbeitet')).toBeInTheDocument();
        expect(screen.getByText('In der Schweiz verarbeitet')).toBeInTheDocument();
        expect(screen.getByText('Im Ausland verarbeitet (USA)')).toBeInTheDocument();
    });

    it('Vorschau, Freigabe erst nach «geprüft», Kennzeichnung', async () => {
        const user = userEvent.setup();
        const onApprove = vi.fn();
        function Test() {
            const [s, setS] = useState<AiApprovalState>('offen');
            return (
                <AiApproval
                    title="Termine eintragen"
                    changes={['Mo 22.03.2027 Projektwoche']}
                    state={s}
                    decidedBy="Anna Muster"
                    onApprove={() => {
                        onApprove();
                        setS('freigegeben');
                    }}
                    onReject={() => setS('abgelehnt')}
                />
            );
        }
        const { container } = render(
            <>
                <AnonymizationPreview original="Lea Muster fehlt." terms={[{ value: 'Lea Muster', kind: 'person' }]} location="schweiz" />
                <Test />
                <AiLabel />
                <AiLabel reviewedBy="Anna Muster" reviewedAt="16.03.2027" />
            </>,
        );
        expect(screen.getAllByText('[Person 1]')[0].tagName).toBe('MARK');
        await user.click(screen.getByRole('button', { name: 'Freigeben und ausführen' }));
        expect(onApprove).not.toHaveBeenCalled();
        expect(screen.getByText('Bitte zuerst prüfen und das Häkchen setzen.')).toBeInTheDocument();
        await user.click(screen.getByRole('checkbox', { name: /geprüft/ }));
        await user.click(screen.getByRole('button', { name: 'Freigeben und ausführen' }));
        expect(onApprove).toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent('Freigegeben von Anna Muster.');
        expect(screen.getByText('Mit KI erstellt · nicht geprüft')).toBeInTheDocument();
        expect(screen.getByText('Mit KI erstellt · geprüft von Anna Muster am 16.03.2027')).toBeInTheDocument();
        await expectAccessible(container, 'Datenschutz');
    });
});
