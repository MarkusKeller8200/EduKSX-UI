import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CoreAnmeldungSeite } from '../site/src/sections/core/anmeldung';
import { CoreEinstellungenSeite } from '../site/src/sections/core/einstellungen';
import { CoreKontenSeite } from '../site/src/sections/core/konten';
import { CoreProtokollSeite } from '../site/src/sections/core/protokoll';
import { CoreRechteSeite } from '../site/src/sections/core/rechte';
import { SystemStatus, systemStatusOf, type SystemStatusData } from '../src/experimental';
import { expectAccessible } from './a11y';

/* Systemzustand (#479) und Core-Seiten der Testseite (#484): erfundene Daten. */

const DATEN: SystemStatusData = {
    module: 'Beispielmodul',
    version: '1.4.0',
    core_version: null,
    stage: 'prod',
    checks: [
        { area: 'Daten', name: 'Datenbank', status: 'ok', hint: 'db.intern.example' },
        { area: 'Betrieb', name: 'E-Mail', status: 'warning', hint: 'Testmail senden.' },
    ],
};

describe('SystemStatus (#479)', () => {
    it('zeigt Version, Umgebung und Zustand als Text; unbekannte Core-Version', async () => {
        const { container } = render(<SystemStatus data={DATEN} checkedAt="16.03.2027, 10:20" />);
        const box = screen.getByRole('region', { name: 'Systemzustand' });
        for (const text of ['1.4.0', 'Produktion', 'unbekannt', '16.03.2027, 10:20', 'Testmail senden.']) expect(box).toHaveTextContent(text);
        expect(within(screen.getByRole('list', { name: 'Daten' })).getByText('In Ordnung')).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('einzelne Punkte brauchen Aufmerksamkeit');
        expect(box).not.toHaveTextContent('PHP');
        await expectAccessible(container);
    });

    it('Werte der Umgebung und Hinweise bestandener Prüfungen erscheinen nicht (ADS8)', () => {
        const mehr = { ...DATEN, environment: [{ name: 'DB_HOST', value: 'geheim.intern.example' }] };
        const { container } = render(<SystemStatus data={mehr} />);
        expect(container.innerHTML).not.toContain('intern.example');
        expect(container.innerHTML).not.toContain('DB_HOST');
    });

    it('schlechtester Zustand zählt; ein unbekannter gilt als Warnung', () => {
        const [ok, warnung] = DATEN.checks;
        expect(systemStatusOf([])).toBe('ok');
        expect(systemStatusOf([ok, warnung, { ...ok, status: 'error' }])).toBe('error');
        expect(systemStatusOf([ok, { ...ok, status: 'constructor' as 'ok' }])).toBe('warning');
    });

    it('neue Version: Link nur mit https', () => {
        const update = { enabled: true, latest: '1.5.0', newer: true, url: 'https://example.ch/neu' };
        const { rerender } = render(<SystemStatus data={{ ...DATEN, update }} />);
        expect(screen.getByRole('link', { name: 'Was ist neu' })).toHaveAttribute('href', 'https://example.ch/neu');
        rerender(<SystemStatus data={{ ...DATEN, update: { ...update, url: 'javascript:alert(1)' } }} />);
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.getByText(/1\.5\.0/)).toBeInTheDocument();
    });

    it('Erneut prüfen: läuft nur einmal, Fehlschlag und Ladefehler zeigen keine alten Angaben', async () => {
        const user = userEvent.setup();
        let scheitern = () => {};
        const onRecheck = vi.fn(() => new Promise<void>((_, reject) => (scheitern = () => reject(new Error('intern')))));
        const { rerender } = render(<SystemStatus data={DATEN} onRecheck={onRecheck} />);
        const knopf = screen.getByRole('button', { name: /Erneut prüfen/ });
        await user.click(knopf);
        await user.click(knopf);
        expect(onRecheck).toHaveBeenCalledTimes(1);
        scheitern();
        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Systemzustand nicht verfügbar'));
        expect(screen.queryByText('1.4.0')).toBeNull();
        expect(document.body).not.toHaveTextContent('intern');
        rerender(<SystemStatus key="neu" data={DATEN} loadProblem />);
        expect(screen.queryByText('1.4.0')).toBeNull();
    });
});

describe('Seite «Rechte und Rollen» (#484)', () => {
    const zelle = (recht: string, spalte: number) => within(screen.getByRole('rowheader', { name: new RegExp(recht) }).closest('tr')!).getAllByRole('cell')[spalte];
    const LEHRPERSON = 0;
    const KLASSE = 1;
    const LEITUNG = 3;
    const waehlen = async (user: ReturnType<typeof userEvent.setup>, funktion: RegExp, wahl: RegExp) => {
        await user.click(within(screen.getByRole('radiogroup', { name: funktion })).getByRole('radio', { name: wahl }));
        await user.click(screen.getByRole('button', { name: /^Freigeben/ }));
        const dialog = await screen.findByRole('dialog');
        for (const feld of within(dialog).queryAllByRole('checkbox')) await user.click(feld);
        await user.click(within(dialog).getByRole('button', { name: /Freigeben/ }));
    };

    it('Weglassen wirkt auch auf die geerbten Rechte; Zurücksetzen stellt alles her', async () => {
        const user = userEvent.setup();
        render(<CoreRechteSeite />);
        expect(zelle('Absenzen erfassen', LEHRPERSON)).toHaveTextContent('direkt');
        expect(zelle('Absenzen erfassen', KLASSE)).toHaveTextContent('geerbt');
        await waehlen(user, /: Lehrperson ergibt/, /Weglassen/);
        await waitFor(() => expect(zelle('Absenzen erfassen', KLASSE)).toHaveTextContent('kein Recht'), { timeout: 3000 });
        await user.click(screen.getByRole('button', { name: 'Beispiel zurücksetzen' }));
        expect(zelle('Absenzen erfassen', KLASSE)).toHaveTextContent('geerbt');
    });

    it('Weitreichendes Recht gilt erst nach der zweiten Person', async () => {
        const user = userEvent.setup();
        render(<CoreRechteSeite />);
        await waehlen(user, /Schulleitung ergibt/, /Zuordnen/);
        const zweite = await screen.findByRole('button', { name: /Als zweite Person/ }, { timeout: 3000 });
        expect(zelle('Arztzeugnisse', LEITUNG)).toHaveTextContent('kein Recht');
        await user.click(zweite);
        expect(zelle('Arztzeugnisse', LEITUNG)).toHaveTextContent('direkt');
    });

    it('speichert nichts im Browser und fragt nichts ab', async () => {
        const user = userEvent.setup();
        const setItem = vi.spyOn(Storage.prototype, 'setItem');
        const holen = vi.spyOn(globalThis, 'fetch');
        render(<CoreRechteSeite />);
        await user.selectOptions(screen.getByRole('combobox', { name: /Funktion für/ }), 'Schulleitung');
        expect(setItem).not.toHaveBeenCalled();
        expect(holen).not.toHaveBeenCalled();
        vi.restoreAllMocks();
    });
});

const klick = (user: ReturnType<typeof userEvent.setup>, name: string | RegExp) => user.click(screen.getByRole('button', { name }));

describe('Seite «Ablauf der Anmeldung» (#484)', () => {
    it('hat kein Eingabefeld: echte Zugangsdaten gehören nie auf die Testseite', async () => {
        const user = userEvent.setup();
        const { container } = render(<CoreAnmeldungSeite />);
        expect(container.querySelectorAll('input, textarea')).toHaveLength(0);
        await klick(user, 'Richtiges Passwort nachstellen');
        expect(container.querySelectorAll('input, textarea')).toHaveLength(0);
    });

    it('sperrt nach fünf Fehlversuchen und lässt nach einer Minute wieder zu', async () => {
        const user = userEvent.setup();
        render(<CoreAnmeldungSeite />);
        for (let i = 0; i < 4; i++) await klick(user, 'Falsches Passwort nachstellen');
        expect(screen.getByText('Benutzername oder Passwort ist falsch.')).toBeInTheDocument();
        await klick(user, 'Falsches Passwort nachstellen');
        expect(screen.getByText(/Zu viele Versuche/)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Passkey/ })).toBeNull();
        await klick(user, 'Eine Minute vergehen lassen');
        expect(screen.getByRole('button', { name: /Passkey/ })).toBeInTheDocument();
    });

    it('heikle Aktion: frisch ohne Rückfrage, später nur mit richtigem Code', async () => {
        const user = userEvent.setup();
        render(<CoreAnmeldungSeite />);
        await klick(user, 'Richtiges Passwort nachstellen');
        expect(screen.getByRole('heading', { name: 'Ablauf der Anmeldung' })).toHaveFocus();
        await klick(user, 'Richtigen Code nachstellen');
        await klick(user, 'Rolle vergeben');
        expect(screen.getByText(/Aktion ausgeführt/)).toBeInTheDocument();
        await klick(user, /Minuten vergehen lassen/);
        await klick(user, 'Rolle vergeben');
        const dialog = screen.getByRole('dialog');
        await user.click(within(dialog).getByRole('button', { name: /Falschen Code/ }));
        expect(screen.queryByText(/Aktion ausgeführt/)).toBeNull();
        await user.click(within(dialog).getByRole('button', { name: /Richtigen Code/ }));
        expect(screen.getByText(/Aktion ausgeführt/)).toBeInTheDocument();
    });
});

describe('Seite «Konten» (#484)', () => {
    // Das zweite Beispiel (`AccountManagement`) prüft tests/adminseiten-0-21.test.tsx
    const ablauf = () => within(document.querySelector<HTMLElement>('[data-slot=konten-ablauf]')!);
    const zeile = (text: string | RegExp) => screen.getByText(text, { selector: 'td' }).closest('tr')!;

    it('Abschluss löscht die Adresse, ein freies Adressfeld gibt es nicht (RG6)', async () => {
        const user = userEvent.setup();
        const { container } = render(<CoreKontenSeite />);
        expect(container.querySelector('[data-slot=konten-ablauf] :is(input[type=email], input[type=text], textarea)')).toBeNull();
        await klick(user, /Annahme nachstellen: Einladung person-a/);
        expect(screen.getByRole('group', { name: 'Liste der Anfragen' })).toHaveFocus();
        expect(within(ablauf().getByRole('table')).queryByText(/person-a@/)).toBeNull();
        await klick(user, /Ablehnen: Registrierung extern-a/);
        expect(container).not.toHaveTextContent('extern-a@');
    });

    it('weitreichende Rolle wartet auf die zweite Person (RG1)', async () => {
        const user = userEvent.setup();
        render(<CoreKontenSeite />);
        await user.selectOptions(screen.getByRole('combobox', { name: /Rolle der Einladung/ }), 'Administration');
        await klick(user, 'Einladen');
        expect(zeile(/person-b@/)).toHaveTextContent('wartet auf Freigabe');
        await klick(user, /Als zweite Person bestätigen: Einladung person-b/);
        expect(zeile(/person-b@/)).toHaveTextContent('Link versendet');
    });

    it('Registrierung: erst bestätigen, dann freigeben; Unbestätigte verfallen ganz (RG2, RG6)', async () => {
        const user = userEvent.setup();
        render(<CoreKontenSeite />);
        await klick(user, 'Registrierung nachstellen');
        expect(screen.queryByRole('button', { name: /Freigeben: Registrierung extern-b/ })).toBeNull();
        await klick(user, /Adresse bestätigen .*extern-b/);
        expect(screen.getByRole('button', { name: /Freigeben: Registrierung extern-b/ })).toBeInTheDocument();
        await klick(user, 'Registrierung nachstellen');
        expect(ablauf().getAllByRole('row')).toHaveLength(6);
        await klick(user, 'Fristen ablaufen lassen');
        expect(ablauf().getAllByRole('row')).toHaveLength(5);
        expect(within(ablauf().getByRole('table')).queryByText(/@/)).toBeNull();
    });

    it('ohne Datenschutzhinweis bleibt die Registrierung aus (RG8)', async () => {
        const user = userEvent.setup();
        render(<CoreKontenSeite />);
        await user.click(screen.getByRole('checkbox', { name: /Datenschutzhinweis/ }));
        expect(screen.getByText('Registrierung ist aus')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Einladen' })).toBeNull();
        // offene Anfragen lassen sich nur noch beenden
        expect(ablauf().queryByRole('button', { name: /^(Freigeben|Annahme)/ })).toBeNull();
        expect(ablauf().getByRole('button', { name: /^Ablehnen/ })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /^Widerrufen/ })).toBeInTheDocument();
    });
});

describe('Seite «Einstellungen» (#484)', () => {
    it('Herkunft wechselt mit der Änderung und zurück', async () => {
        const user = userEvent.setup();
        render(<CoreEinstellungenSeite />);
        const zeile = () => screen.getAllByText('Kommentare')[0].closest('[data-slot=setting-row]')!;
        expect(zeile()).toHaveTextContent('Vorgabe');
        await user.click(screen.getByRole('switch', { name: /Kommentare/ }));
        expect(zeile()).toHaveTextContent('Administration');
        await klick(user, 'Auf Vorgabe zurücksetzen: Kommentare');
        expect(zeile()).not.toHaveTextContent('Administration');
        expect(screen.getByRole('switch', { name: /Kommentare/ })).toHaveFocus();
    });

    it('Umgebung und Geheimnis: gesperrt bzw. nur «gesetzt», kein Eingabefeld (ADS3, ADS8)', async () => {
        const user = userEvent.setup();
        const { container } = render(<CoreEinstellungenSeite />);
        const liste = within(container.querySelector<HTMLElement>('[data-slot=einstellungen-liste]')!);
        const umgebung = liste.getByText('Suche nach neuen Versionen').closest('[data-slot=setting-row]')!;
        expect(umgebung.querySelector('button, select, input')).toBeNull();
        expect(umgebung).not.toHaveTextContent(/true|false|ein$|aus$/);
        expect(container.querySelector('input[type=password], [data-slot=einstellungen-liste] input[type=text]')).toBeNull();
        await user.click(liste.getByRole('button', { name: /^Entfernen: Schlüssel/ }));
        expect(liste.getByText('nicht gesetzt')).toBeInTheDocument();
    });
});

describe('Seite «Historie und Sicherheitsprotokoll» (#484)', () => {
    it('Personendaten stehen in der Historie nur als «geändert»', async () => {
        const user = userEvent.setup();
        const { container } = render(<CoreProtokollSeite />);
        await user.selectOptions(screen.getByRole('combobox', { name: /Kontaktadresse/ }), 'kontakt-b@schule.example');
        await user.selectOptions(screen.getByRole('combobox', { name: /Raum/ }), 'Aula');
        const verlauf = container.querySelector('[data-edx=history-list]')!;
        expect(verlauf).toHaveTextContent('Aula');
        expect(verlauf).toHaveTextContent('Wert wird nicht angezeigt');
        expect(verlauf).not.toHaveTextContent('@');
    });

    it('Kette: stimmt nach neuen Einträgen und zeigt eine heimliche Änderung', async () => {
        const user = userEvent.setup();
        render(<CoreProtokollSeite />);
        await klick(user, 'Export nachstellen');
        await klick(user, 'Kette prüfen');
        expect(screen.getByText(/Die Kette stimmt, 4 Einträge/)).toBeInTheDocument();
        await klick(user, /heimlich ändern/);
        await klick(user, 'Kette prüfen');
        expect(screen.getByText(/Die Kette ist unterbrochen/)).toBeInTheDocument();
        expect(screen.getByText(/16\.03\.2027.*10:21.*nachträglich verändert/)).toBeInTheDocument();
    });
});

describe('Core-Seiten mit Beispieldaten (#484)', () => {
    it.each([CoreAnmeldungSeite, CoreKontenSeite, CoreEinstellungenSeite, CoreProtokollSeite])('%o speichert nichts im Browser und fragt nichts ab', async (Seite) => {
        const user = userEvent.setup();
        const setItem = vi.spyOn(Storage.prototype, 'setItem');
        const holen = vi.spyOn(globalThis, 'fetch');
        const { container } = render(<Seite />);
        for (const knopf of [...container.querySelectorAll<HTMLButtonElement>('[data-slot=baustein-beispiele] button[data-slot=button]')].slice(0, 6)) if (knopf.isConnected) await user.click(knopf);
        expect(setItem).not.toHaveBeenCalled();
        expect(holen).not.toHaveBeenCalled();
        vi.restoreAllMocks();
    });
});
