import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackupList, type BackupItem } from '../src/components/backup-list';
import { FreshnessNotice, useFreshness, type FreshnessOptions } from '../src/components/freshness';
import { MailLog, type MailLogData } from '../src/components/mail-log';
import { TextComparison } from '../src/components/text-comparison';
import { serverTimeText } from '../src/lib/server-time';
import { compareTexts, diffWords } from '../src/lib/text-diff';
import { expectAccessible } from './a11y';

/* Neue Bausteine in 0.21.0: #499, #506, #508, #509. Alle Angaben sind erfunden. */

const ohne = (kind: string, text: { kind: string; text: string }[]) =>
    text
        .filter((t) => t.kind !== kind)
        .map((t) => t.text)
        .join('');

describe('Textvergleich (#499)', () => {
    it('setzt beide Fassungen aus den Teilen wieder zusammen', () => {
        let zufall = 7;
        const wort = () => ['der', 'Hund', 'geht', 'im', 'Wald', '\n'][(zufall = (zufall * 1103515245 + 12345) % 2147483648) % 6];
        for (let n = 0; n < 60; n++) {
            const a = Array.from({ length: n % 23 }, wort).join(' ');
            const b = Array.from({ length: (n * 7) % 19 }, wort).join(' ');
            for (const mode of ['woerter', 'zeilen'] as const) {
                const teile = diffWords(a, b, mode);
                expect(ohne('neu', teile)).toBe(a);
                expect(ohne('weg', teile)).toBe(b);
            }
        }
    });

    it('bleibt bei langen Texten schnell, auch wenn alles anders ist', () => {
        const a = Array.from({ length: 20_000 }, (_, i) => `a${i}`).join(' ');
        const b = Array.from({ length: 20_000 }, (_, i) => (i % 50 ? `a${i}` : `b${i}`)).join(' ');
        const start = performance.now();
        expect(diffWords(a, b).filter((t) => t.kind === 'neu')).toHaveLength(400);
        const anders = diffWords(a, b.replaceAll('a', 'c'));
        expect(ohne('weg', anders)).toBe(b.replaceAll('a', 'c'));
        expect(performance.now() - start).toBeLessThan(3000);
    });

    it('vergleicht Absätze: neu, gestrichen, geändert und ersetzt', () => {
        expect(compareTexts('# Titel\n\nDie Frist beträgt zehn Tage.\n\nFällt weg.', '# Titel\n\nDie Frist beträgt zwanzig Tage.')).toEqual([
            { op: '~', i: 1, teile: [['=', 'Die Frist beträgt'], ['-', 'zehn'], ['+', 'zwanzig'], ['=', 'Tage.']] },
            { op: '-', vor: 2, text: 'Fällt weg.' },
        ]);
        expect(compareTexts('Ganz alt hier', 'Etwas völlig Neues steht da')).toEqual([{ op: '-', vor: 0, text: 'Ganz alt hier' }, { op: '+', i: 0 }]);
        expect(compareTexts('Gleich\r\n\r\nzwei', 'Gleich\n\nzwei')).toEqual([]);
    });

    it('zeigt auf Wunsch nur Änderungen, mit der Überschrift der Stelle', async () => {
        const alt = '# Regeln\n\n## Frist\n\nDie Frist beträgt zehn Tage.\n\n## Ort\n\nIm Schulhaus.';
        const { container } = render(<TextComparison title="Fassungen" before={alt} after={`${alt.replace('zehn', 'zwanzig')}\n\nNeu dazu.`} />);
        expect(screen.getByText('1 neu, 0 gestrichen, 1 geändert')).toBeVisible();
        expect(screen.getByText('Im Schulhaus.')).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Nur Änderungen' }));
        expect(screen.queryByText('Im Schulhaus.')).toBeNull();
        expect(screen.queryByText('Regeln')).toBeNull();
        expect(screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual(['Frist', 'Ort']);
        expect(container.querySelector('del')).toHaveTextContent('[entfernt: zehn]');
        expect(container.querySelector('ins')).toHaveTextContent('[eingefügt: zwanzig]');
        await expectAccessible(container);
    });

    it('nimmt fertige Änderungen vom Server und zeichnet Absätze des Moduls', () => {
        render(<TextComparison title="Server" after={['Eins', 'Zwei']} changes={[{ op: '-', vor: 9, text: 'Alt' }, { op: '+', i: 1 }]} renderParagraph={(p) => <p>{p}!</p>} />);
        expect(screen.getByText('Alt!').closest('[data-change]')).toHaveAttribute('data-change', 'weg');
        expect(screen.getByText('Zwei!').closest('[data-change]')).toHaveTextContent('Neu');
    });
});

describe('Ablauf der Bestätigung (#506)', () => {
    beforeEach(() => void vi.useFakeTimers({ now: new Date('2027-01-02T12:00:00Z') }));
    afterEach(() => void vi.useRealTimers());

    function Seite({ href = '/bestaetigen', unsaved, ...rest }: FreshnessOptions & { href?: string; unsaved?: boolean }) {
        const f = useFreshness(rest);
        return (
            <>
                <FreshnessNotice freshness={f} href={href} unsaved={unsaved} />
                <input aria-label="Notiz" />
                <button disabled={!f.canChange}>Ändern</button>
            </>
        );
    }
    /** Uhr des Servers: das Gerät geht eine Stunde vor */
    const server = () => Date.now() / 1000 - 3600;

    it('warnt kurz vor und nach dem Ablauf nach der Uhr des Servers und lässt den Fokus stehen', () => {
        const start = server();
        const onRefresh = vi.fn();
        const { rerender } = render(<Seite serverNow={start} freshUntil={start + 600} onRefresh={onRefresh} />);
        const feld = screen.getByLabelText('Notiz');
        feld.focus();
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        expect(screen.getByRole('button', { name: 'Ändern' })).toBeEnabled();
        fireEvent(window, new Event('focus'));
        expect(onRefresh).not.toHaveBeenCalled();

        act(() => void vi.advanceTimersByTime(485_000));
        expect(screen.getByRole('status')).toHaveTextContent('Die Bestätigung läuft bald ab');
        expect(screen.getByRole('link', { name: 'In neuem Tab bestätigen' })).toHaveAttribute('target', '_blank');
        act(() => void vi.advanceTimersByTime(120_000));
        expect(screen.getByRole('status')).toHaveTextContent('Die Bestätigung ist abgelaufen');
        expect(screen.getByRole('button', { name: 'Ändern' })).toBeDisabled();
        expect(feld).toHaveFocus();

        fireEvent(window, new Event('focus'));
        fireEvent(document, new Event('visibilitychange'));
        expect(onRefresh).toHaveBeenCalledTimes(1);
        rerender(<Seite serverNow={server()} freshUntil={server() + 600} onRefresh={onRefresh} />);
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        expect(screen.getByRole('button', { name: 'Ändern' })).toBeEnabled();
    });

    it('glaubt einer alten Angabe aus dem Verlauf nicht', () => {
        const start = server();
        const { unmount } = render(<Seite serverNow={start} freshUntil={start + 600} />);
        unmount();
        act(() => void vi.advanceTimersByTime(700_000));
        render(<Seite serverNow={start} freshUntil={start + 600} />);
        expect(screen.getByRole('button', { name: 'Ändern' })).toBeDisabled();
    });

    it('öffnet die erste Bestätigung im gleichen Tab, mit offenen Eingaben in einem neuen', () => {
        const { rerender } = render(<Seite serverNow={server()} freshUntil={null} />);
        expect(screen.getByRole('link', { name: 'Jetzt bestätigen' })).not.toHaveAttribute('target');
        rerender(<Seite serverNow={server()} freshUntil={null} unsaved />);
        expect(screen.getByRole('link', { name: 'In neuem Tab bestätigen' })).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('verlinkt nur die eigene Herkunft oder https ohne Zugangsdaten', () => {
        const { rerender } = render(<Seite serverNow={server()} freshUntil={null} href="javascript:alert(1)" />);
        for (const href of ['http://fremd.example/', 'https://a:b@fremd.example/']) {
            rerender(<Seite serverNow={server()} freshUntil={null} href={href} />);
            expect(screen.queryByRole('link')).toBeNull();
        }
        rerender(<Seite serverNow={server()} freshUntil={null} href="https://ident.example/bestaetigen" />);
        expect(screen.getByRole('link')).toBeVisible();
    });
});

describe('Sicherungen (#508)', () => {
    const eintrag = (mehr: Partial<BackupItem>): BackupItem => ({ created_at: '2027-01-02T01:00:00Z', size: 2048, origin: 'core', state: 'present', trigger: 'scheduled', expires_at: '2027-02-01T01:00:00Z', ...mehr });

    it('zeigt Zustand, Herkunft und Frist als Text und Unbekanntes nie roh', async () => {
        const fremd = { ...eintrag({ state: 'kaputt' as 'empty', trigger: 'geheim.sql' as 'manual' }), id: 'kennung-1', file: 'schule-a.sql.gz' };
        const { container } = render(<BackupList items={[eintrag({}), eintrag({ state: 'empty', size: 0, origin: 'operation', trigger: null }), eintrag({ state: 'deleted' }), fremd]} />);
        const zeilen = screen.getAllByRole('row').slice(1);
        expect(zeilen[0]).toHaveTextContent('02.01.2027, 02:00');
        expect(zeilen[0]).toHaveTextContent('vorhanden');
        expect(zeilen[0]).toHaveTextContent('nach Zeitplan');
        expect(zeilen[0]).toHaveTextContent('01.02.2027');
        expect(zeilen[1]).toHaveTextContent('leer, unbrauchbar');
        expect(zeilen[1]).toHaveTextContent('Betrieb');
        expect(zeilen[2]).toHaveTextContent('gelöscht');
        expect(zeilen[3]).toHaveTextContent('unbekannt');
        expect(container.innerHTML).not.toMatch(/geheim|kaputt|kennung-1|schule-a/);
        expect(screen.queryByRole('link')).toBeNull();
        await expectAccessible(container);
    });

    it('unterscheidet fehlende Ablage, nicht lesbar und keine Sicherung', () => {
        const nochmals = vi.fn();
        const { rerender } = render(<BackupList items={[]} problem="not_configured" onRetry={nochmals} />);
        expect(screen.getByText('Keine Ablage eingerichtet')).toBeVisible();
        expect(screen.queryByRole('button')).toBeNull();
        rerender(<BackupList items={[]} problem="unreadable" onRetry={nochmals} />);
        expect(screen.getByText('Ablage nicht lesbar')).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Nochmals versuchen' }));
        expect(nochmals).toHaveBeenCalledOnce();
        rerender(<BackupList items={[]} />);
        expect(screen.getByText('Keine Sicherung gefunden')).toBeVisible();
    });

    it('warnt auf Wunsch, wenn die letzte brauchbare Sicherung zu alt ist', () => {
        const jetzt = new Date().toISOString();
        const { rerender } = render(<BackupList items={[eintrag({ created_at: jetzt })]} warnAfterHours={24} />);
        expect(screen.queryByText('Keine aktuelle Sicherung')).toBeNull();
        rerender(<BackupList items={[eintrag({ created_at: jetzt, state: 'empty' }), eintrag({ created_at: '2026-01-01T00:00:00Z' })]} warnAfterHours={24} />);
        expect(screen.getByText('Keine aktuelle Sicherung')).toBeVisible();
    });
});

describe('Mail-Protokoll (#509)', () => {
    const daten = (empfaenger: boolean): MailLogData => ({
        empfaenger,
        wartend: [{ id: 1, art: 'Einladung', versuche: 2, angelegt: '2027-01-02T12:00:00+01:00', naechster: '2027-01-02T12:10:00+01:00' }],
        fehlgeschlagen: [
            { uuid: 'u-1', art: 'Erinnerung', fehler: 'TransportException', am: '2027-01-02 11:00:00' },
            { uuid: 'u-2', art: 'Testmail', fehler: 'SeltsamerFehler', am: '2027-01-02 10:00:00' },
        ],
        versendet: [
            { id: 3, am: '2027-01-02 09:00:00', art: 'Einladung', an: 'm***@schule.example', ergebnis: 'sent', weg: 'Schule', fehler: null },
            { id: 2, am: '2027-01-02 08:00:00', art: 'Einladung', an: 'm***@schule.example, offen.sichtbar@schule.example', ergebnis: 'failed', weg: 'Schule', fehler: 'AuthenticationFailed' },
        ],
    });

    it('zeigt Empfänger nur mit Recht und nur maskiert', async () => {
        const { container, rerender } = render(<MailLog data={daten(false)} />);
        expect(container.innerHTML).not.toContain('schule.example');
        expect(screen.getByText(/Die Empfänger sind ausgeblendet/)).toBeVisible();
        rerender(<MailLog data={daten(true)} />);
        expect(screen.getByText('m***@schule.example')).toBeVisible();
        expect(container.innerHTML).not.toContain('offen.sichtbar');
        expect(screen.getByText('m***@schule.example, ausgeblendet')).toBeVisible();
        await expectAccessible(container);
    });

    it('nennt verständliche Gründe statt Fehlerschlüssel', () => {
        const { container } = render(<MailLog data={daten(false)} errorTexts={{ AuthenticationFailed: 'Eigener Satz.' }} />);
        expect(screen.getByText(/war nicht erreichbar oder hat die Mail nicht angenommen/)).toBeVisible();
        expect(screen.getByText(/Einzelheiten kennt der Betrieb/)).toBeVisible();
        expect(screen.getByText('Eigener Satz.')).toBeVisible();
        expect(container.innerHTML).not.toMatch(/Exception|SeltsamerFehler/);
        expect(screen.queryByRole('button', { name: /Erneut senden|Verwerfen/ })).toBeNull();
    });

    it('sendet erneut und verwirft erst nach Rückfrage, nur mit der Kennung', async () => {
        const onRetry = vi.fn().mockRejectedValueOnce(new Error('geheim'));
        const onDiscard = vi.fn();
        render(<MailLog data={daten(true)} onRetry={onRetry} onDiscard={onDiscard} />);
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Erneut senden: Erinnerung, 02.01.2027, 11:00' })));
        expect(onRetry).toHaveBeenCalledExactlyOnceWith('u-1');
        expect(screen.getByRole('alert')).toHaveTextContent('Es hat sich nichts geändert.');
        fireEvent.click(screen.getByRole('button', { name: /Verwerfen: Erinnerung/ }));
        expect(onDiscard).not.toHaveBeenCalled();
        await act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Verwerfen' })));
        expect(onDiscard).toHaveBeenCalledExactlyOnceWith('u-1');
    });

    it('rechnet Zeiten ohne Zone nur um, wenn das Modul UTC speichert', () => {
        expect(serverTimeText('2027-07-02 23:30:00')).toBe('02.07.2027, 23:30');
        expect(serverTimeText('2027-07-02 23:30:00', 'UTC')).toBe('03.07.2027, 01:30');
        expect(serverTimeText('2027-07-02T23:30:00Z', 'Europe/Zurich', true)).toBe('03.07.2027');
        expect(serverTimeText('bald')).toBeNull();
    });
});
