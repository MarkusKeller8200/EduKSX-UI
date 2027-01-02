import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AKTIONEN, ARCHIV, AUFTRAEGE, AUSKUNFT, AUSKUNFT_PERSON, EINSTELLUNGEN, EINTRAEGE, KONTEN, LAUFZEIT, LOESCHVORSCHAU, PAPIERKORB, ROLLENANTRAEGE, SERVICEKONTEN, SICHERHEIT, suchePerson } from '../site/src/sections/core/admin-demo';
import { AccountManagement } from '../src/components/account-management';
import { ArchiveOffers } from '../src/components/archive-offers';
import { DisclosureRequests } from '../src/components/disclosure-requests';
import { JobQueue } from '../src/components/job-queue';
import { ModuleSettings } from '../src/components/module-settings';
import { RetentionPreview } from '../src/components/retention-preview';
import { RoleRequests } from '../src/components/role-requests';
import { RuntimeInfo } from '../src/components/runtime-info';
import { SecurityLogView } from '../src/components/security-log';
import { ServiceAccounts } from '../src/components/service-accounts';
import { TrashList } from '../src/components/trash-list';
import { expectAccessible } from './a11y';

/* Administrationsseiten zum Core (#495, #507, #514, #515, #516). Die Daten haben die Form des Core und sind erfunden. */

afterEach(() => vi.useRealTimers());
const klick = (name: string | RegExp, wo: { getByRole: typeof screen.getByRole } = screen) => act(async () => fireEvent.click(wo.getByRole('button', { name })));
const tippe = (name: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const fenster = () => within(screen.getByRole('dialog'));
const nichts = async () => undefined;
const waehlePerson = async (name: string) => {
    tippe(/^Person/, 'schule');
    await klick('Suchen');
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(name) }));
};

describe('Gemeinsam', () => {
    const seiten: [string, ReactNode][] = [
        ['Laufzeit', <RuntimeInfo key="1" data={LAUFZEIT} />],
        ['Aufträge', <JobQueue key="2" data={AUFTRAEGE} onStep={nichts} />],
        ['Löschfristen', <RetentionPreview key="3" data={LOESCHVORSCHAU} />],
        ['Papierkorb', <TrashList key="4" data={PAPIERKORB} onQuery={() => undefined} onStep={nichts} />],
        ['Archiv', <ArchiveOffers key="5" data={ARCHIV} onStep={nichts} />],
        ['Rollenanträge', <RoleRequests key="6" data={ROLLENANTRAEGE} onStep={nichts} onFindAccount={suchePerson} />],
        ['Einstellungen', <ModuleSettings key="7" data={EINSTELLUNGEN} onStep={nichts} />],
        ['Konten', <AccountManagement key="8" data={KONTEN} onStep={nichts} />],
        ['Servicekonten', <ServiceAccounts key="9" data={SERVICEKONTEN} onStep={nichts} />],
        ['Sicherheitsprotokoll', <SecurityLogView key="10" data={SICHERHEIT} onStep={nichts} />],
        ['Auskunft', <DisclosureRequests key="11" data={AUSKUNFT} onStep={nichts} />],
    ];
    it.each(seiten)('%s: barrierefrei, ohne Kennungen im Dokument', async (_, seite) => {
        const { container } = render(seite);
        // Kennungen der Personen stehen nirgends, auch nicht in Attributen
        expect(container.innerHTML.replace(/ class="[^"]*"/g, '')).not.toMatch(/\bp-[1239]\b/);
        await expectAccessible(container);
    });

    it('zeigt Laden und Fehler statt leerer Listen', async () => {
        const neu = vi.fn();
        const { rerender } = render(<JobQueue data={null} onStep={nichts} />);
        expect(screen.getByText('Wird geladen')).toBeInTheDocument();
        rerender(<JobQueue data={null} loadProblem onReload={neu} onStep={nichts} />);
        expect(screen.getByText('Die Angaben sind nicht verfügbar')).toBeVisible();
        await klick('Nochmals versuchen');
        expect(neu).toHaveBeenCalledOnce();
    });

    it('zeigt den Fehlertext des Servers und verwirft ihn beim Schliessen', async () => {
        const onStep = vi.fn().mockResolvedValue({ problem: 'Dieser Auftrag ist nicht mehr da.' });
        render(
            <StrictMode>
                <JobQueue data={AUFTRAEGE} onStep={onStep} />
            </StrictMode>,
        );
        await klick(/Erneut versuchen: SendInvitation/);
        await klick('Erneut versuchen', fenster());
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'retry', id: 'a-1' });
        expect(screen.getByText('Dieser Auftrag ist nicht mehr da.')).toBeVisible();
        await act(async () => fireEvent.click(fenster().getAllByRole('button', { name: 'Abbrechen' }).at(-1)!));
        await klick(/Erneut versuchen: SendInvitation/);
        expect(screen.queryByText('Dieser Auftrag ist nicht mehr da.')).toBeNull();
    });
});

describe('Aufträge, Löschfristen, Papierkorb, Archiv', () => {
    it('verwirft keinen geschützten Auftrag', () => {
        const { rerender } = render(<JobQueue data={AUFTRAEGE} onStep={nichts} />);
        expect(screen.getByRole('button', { name: /Erneut versuchen: RunRetention/ })).toBeVisible();
        expect(screen.queryByRole('button', { name: /Verwerfen: RunRetention/ })).toBeNull();
        rerender(<JobQueue data={{ ...AUFTRAEGE, can: { manage: false } }} onStep={nichts} />);
        expect(screen.queryByRole('button', { name: /Verwerfen|Erneut/ })).toBeNull();
    });
    it('zeigt geschützte Anzahlen unverändert und ohne Summe', () => {
        const { container } = render(<RetentionPreview data={{ ...LOESCHVORSCHAU, enabled: false, complete: false }} />);
        expect(container.textContent).toContain('< 5');
        expect(container.textContent).not.toMatch(/352|Total|Summe/);
        expect(screen.getByText('Der Löschlauf ist ausgeschaltet')).toBeVisible();
        expect(screen.getByText(/Die Liste ist unvollständig/)).toBeVisible();
    });
    it('verrät nicht, warum sich ein Eintrag nicht wiederherstellen lässt', async () => {
        const onStep = vi.fn().mockResolvedValue(undefined);
        render(<TrashList data={PAPIERKORB} onQuery={() => undefined} onStep={onStep} />);
        expect(screen.getByText('zurzeit nicht möglich')).toBeVisible();
        expect(screen.queryByRole('button', { name: /Protokoll Fachschaft/ })).toBeNull();
        await klick('«Raumplan prüfen» wiederherstellen');
        await klick('Wiederherstellen', fenster());
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'restore', kind: 'task', id: 't-1' });
    });
    it('entscheidet über Archivgut erst mit Auswahl und Hinweis auf das Löschen', async () => {
        const onStep = vi.fn().mockResolvedValue(undefined);
        render(<ArchiveOffers data={ARCHIV} onStep={onStep} />);
        await klick(/^Entscheiden:/);
        expect(fenster().getByText(/löscht die Anwendung die Unterlagen endgültig/)).toBeVisible();
        await klick('Entscheiden und löschen', fenster());
        expect(onStep).not.toHaveBeenCalled();
        fireEvent.click(screen.getByLabelText('Nicht archivwürdig'));
        await klick('Entscheiden und löschen', fenster());
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'decide', id: 'o-1', decision: 'not_archival' });
    });
});

describe('Rollenanträge, Einstellungen, Konten', () => {
    it('sucht Personen erst ab drei Zeichen und beantragt ohne Freitext', async () => {
        const onStep = vi.fn().mockResolvedValue(undefined);
        const suche = vi.fn(suchePerson);
        render(<RoleRequests data={ROLLENANTRAEGE} roleLabels={{ editor: 'Redaktion' }} onStep={onStep} onFindAccount={suche} />);
        await klick('Rolle beantragen');
        tippe(/^Person/, 'sc');
        await klick('Suchen');
        expect(suche).not.toHaveBeenCalled();
        await waehlePerson('Pia Probe');
        // auch nach der Suche steht keine Kennung eines Kontos im Dokument
        expect(document.body.innerHTML.replace(/ class="[^"]*"/g, '')).not.toMatch(/\bp-[1239]\b/);
        fireEvent.change(screen.getByRole('combobox', { name: /^Rolle/ }), { target: { value: 'editor' } });
        fireEvent.change(screen.getByRole('combobox', { name: /^Grund/ }), { target: { value: 'entry' } });
        tippe(/^Geschäftsnummer/, 'Pia Probe');
        await klick('Beantragen', fenster());
        expect(onStep).not.toHaveBeenCalled();
        tippe(/^Geschäftsnummer/, 'ISV-2027-0042');
        await klick('Beantragen', fenster());
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'request', account: 'p-3', role: 'editor', mandate_reference: 'ISV-2027-0042', reason: 'entry' });
    });
    it('zeigt Werte der Umgebung und Geheimnisse nicht', async () => {
        const daten = { ...EINSTELLUNGEN, items: EINSTELLUNGEN.items.map((i) => (i.type === 'secret' ? { ...i, value: 'streng-geheim' } : i.key === 'contact' ? { ...i, locked_by: 'KONTAKT', source: 'environment' as const, value: 'intern@schule.example' } : i)) };
        const { container } = render(<ModuleSettings data={daten} onStep={nichts} />);
        expect(container.innerHTML).not.toMatch(/streng-geheim|intern@/);
        expect(screen.getByText('KONTAKT')).toBeVisible();
    });
    it('sendet nur geänderte Einstellungen', async () => {
        const onStep = vi.fn().mockResolvedValue(undefined);
        render(<ModuleSettings data={EINSTELLUNGEN} onStep={onStep} />);
        fireEvent.click(screen.getByRole('checkbox', { name: /Kommentare/ }));
        await klick(/^Speichern/);
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'save', values: { comments: false } });
    });
    it('bietet beim eigenen Konto nichts an und zeigt den Code genau einmal', async () => {
        const onStep = vi.fn().mockResolvedValue({ result: { reset: { status: 'issued', code: 'ABCD-1234' } } });
        const { container } = render(<AccountManagement data={KONTEN} onStep={onStep} />);
        expect(screen.queryByRole('button', { name: 'Aktionen für Mia Muster' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Aktionen für Ben Beispiel' })).toBeVisible();
        await klick(/^Bestätigen: Ben Beispiel/);
        await klick(/Bestätigen|Zurücksetzen/, fenster());
        expect(screen.getByText('ABCD-1234')).toBeVisible();
        await klick('Fertig');
        expect(screen.getByText(/Noch nicht kopiert/)).toBeVisible();
        await klick('Fertig');
        expect(container.ownerDocument.body.innerHTML).not.toContain('ABCD-1234');
    });
});

describe('Servicekonten (#507)', () => {
    it('zeigt das Token genau einmal', async () => {
        const onStep = vi.fn().mockResolvedValue({ result: { token: { id: 'k-9', plain: 'edx_probe', expires_at: '2036-01-01T00:00:00Z' } } });
        render(<ServiceAccounts data={SERVICEKONTEN} onStep={onStep} />);
        await klick('Token ausstellen für Abgleich Stundenplan');
        tippe(/^Name des Tokens/, 'Testserver');
        tippe(/^Gültig für Tage/, '400');
        await klick('Ausstellen', fenster());
        expect(onStep).not.toHaveBeenCalled();
        tippe(/^Gültig für Tage/, '90');
        await klick('Ausstellen', fenster());
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'token', id: 's-1', name: 'Testserver', days: 90 });
        expect(screen.getByText('edx_probe')).toBeVisible();
        await klick('Fertig');
        await klick('Fertig');
        expect(document.body.innerHTML).not.toContain('edx_probe');
    });
    it('bleibt offen, bis das Token da ist', async () => {
        let fertig = (_: unknown) => {};
        render(<ServiceAccounts data={SERVICEKONTEN} onStep={() => new Promise<never>((r) => (fertig = r as typeof fertig))} />);
        await klick('Erneuern: Server Stundenplan');
        await klick('Erneuern', fenster());
        fireEvent.click(fenster().getAllByRole('button', { name: 'Abbrechen' })[0]);
        await act(async () => fertig({ result: { token: { id: 'k-9', plain: 'edx_probe', expires_at: '2036-01-01T00:00:00Z' } } }));
        expect(screen.getByText('edx_probe')).toBeVisible();
    });
    it('warnt vor dem Ablauf, auch in Worten', () => {
        vi.useFakeTimers({ now: new Date('2027-03-16T10:00:00Z') });
        const t = SERVICEKONTEN.items[0].tokens[0];
        const mit = (expires_at: string, usable = true) => ({ ...SERVICEKONTEN, items: [{ ...SERVICEKONTEN.items[0], tokens: [{ ...t, expires_at, usable }] }] });
        const { rerender } = render(<ServiceAccounts data={mit('2027-04-10T10:00:00Z')} onStep={nichts} />);
        expect(screen.getByText('läuft in 25 Tagen ab')).toBeVisible();
        rerender(<ServiceAccounts data={mit('2027-03-16T09:00:00Z')} onStep={nichts} />);
        expect(screen.getByText('abgelaufen')).toBeVisible();
        expect(screen.queryByRole('button', { name: /^Erneuern|^Widerrufen/ })).toBeNull();
        rerender(<ServiceAccounts data={mit('2027-06-16T09:00:00Z', false)} onStep={nichts} />);
        expect(screen.getByText('zurzeit nicht nutzbar')).toBeVisible();
    });
    it('sagt vor der Annahme, was mit den Token geschieht, und übergibt nur an gesuchte Personen', async () => {
        const onStep = vi.fn().mockResolvedValue(undefined);
        render(<ServiceAccounts data={SERVICEKONTEN} onStep={onStep} onFindAccount={suchePerson} />);
        await klick('Verantwortung annehmen: Anzeige Eingangshalle');
        expect(fenster().getByText(/alle bisherigen Token danach widerrufen/)).toBeVisible();
        await klick('Annehmen', fenster());
        expect(onStep).toHaveBeenLastCalledWith({ step: 'accept', id: 's-3' });
        await klick('Aktionen für Abgleich Stundenplan');
        await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: 'Verantwortung übergeben' })));
        await klick('Vorschlagen', fenster());
        expect(onStep).toHaveBeenCalledTimes(1);
        await waehlePerson('Ben Beispiel');
        await klick('Vorschlagen', fenster());
        expect(onStep).toHaveBeenLastCalledWith({ step: 'responsible', id: 's-1', account: 'p-2' });
    });
});

describe('Sicherheitsprotokoll (#515)', () => {
    const oeffnen = async () => {
        fireEvent.click(screen.getByLabelText('Vorfall oder Missbrauch aufklären'));
        tippe(/^Geschäftsnummer/, 'ISV-2027-0042');
        await klick('Protokoll öffnen');
    };
    it('zeigt Einträge erst mit Zweck und Geschäftsnummer, Personen nur als Nummer', async () => {
        const onStep = vi.fn().mockResolvedValue({ result: EINTRAEGE });
        const { container } = render(<SecurityLogView data={SICHERHEIT} actionLabels={AKTIONEN} onStep={onStep} />);
        await klick('Protokoll öffnen');
        expect(onStep).not.toHaveBeenCalled();
        await oeffnen();
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'entries', page: 1, purpose: 'incident', case: 'ISV-2027-0042' });
        const zeilen = screen.getAllByRole('row').slice(1).map((z) => z.textContent);
        expect(zeilen[0]).toMatch(/Konto gesperrt.*Person 1.*Person 2/);
        expect(zeilen[1]).toMatch(/Anmeldeart geändert.*Person 2/);
        expect(container.innerHTML).not.toContain('01948a2c');
        await expectAccessible(container);
        await klick('Abfrage beenden');
        expect(screen.queryByText('Konto gesperrt')).toBeNull();
        expect(screen.getByLabelText(/^Geschäftsnummer/)).toHaveValue('');
    });
    it('exportiert nur mit Recht und Begründung, mit dem gezeigten Filter', async () => {
        const onStep = vi.fn().mockResolvedValue({ result: EINTRAEGE });
        render(<SecurityLogView data={SICHERHEIT} onStep={onStep} />);
        await oeffnen();
        fireEvent.change(screen.getByLabelText('Ergebnis'), { target: { value: 'denied' } });
        await klick('Filtern');
        expect(onStep).toHaveBeenLastCalledWith({ step: 'entries', page: 1, purpose: 'incident', case: 'ISV-2027-0042', result: 'denied' });
        fireEvent.change(screen.getByLabelText('Ergebnis'), { target: { value: 'ok' } });
        await klick('Exportieren');
        expect(screen.getByLabelText(/Auch An- und Abmeldungen/)).not.toBeChecked();
        await klick('Exportieren', fenster());
        expect(onStep).toHaveBeenCalledTimes(2);
        tippe(/^Begründung/, 'Auftrag ISV');
        await klick('Exportieren', fenster());
        expect(onStep).toHaveBeenLastCalledWith({ step: 'export', purpose: 'incident', case: 'ISV-2027-0042', result: 'denied', reason: 'Auftrag ISV', sign_ins: false });
    });
    it('gibt Auskunft auch ohne Recht zum Export und warnt bei Lücken', async () => {
        const onStep = vi.fn(async (s: { step: string }) => ({ result: s.step === 'subject' ? AUSKUNFT_PERSON : EINTRAEGE }));
        render(<SecurityLogView data={{ ...SICHERHEIT, can: { export: false } }} onStep={onStep} onFindAccount={suchePerson} />);
        await oeffnen();
        expect(screen.queryByRole('button', { name: 'Exportieren' })).toBeNull();
        await klick('Auskunft zu einer Person');
        await waehlePerson('Ben Beispiel');
        await klick('Einträge anzeigen', fenster());
        expect(onStep).toHaveBeenLastCalledWith({ step: 'subject', purpose: 'incident', case: 'ISV-2027-0042', account: 'p-2' });
        expect(fenster().getByText(/Verknüpfung mit EduKSX-Ident fehlt/)).toBeVisible();
        expect(fenster().getByText(/3 Mal/)).toBeVisible();
        expect(fenster().getByText('Einträge zu Ben Beispiel')).toBeVisible();
    });
    it('verwirft eine späte Auskunft, wenn inzwischen eine andere Person gewählt ist', async () => {
        let fertig = (_: unknown) => {};
        const onStep = vi.fn((s: { step: string }) => (s.step === 'subject' ? new Promise<never>((r) => (fertig = r as typeof fertig)) : Promise.resolve({ result: EINTRAEGE })));
        render(<SecurityLogView data={SICHERHEIT} onStep={onStep} onFindAccount={suchePerson} />);
        await oeffnen();
        await klick('Auskunft zu einer Person');
        await waehlePerson('Ben Beispiel');
        await klick('Einträge anzeigen', fenster());
        fireEvent.click(screen.getByRole('radio', { name: /Pia Probe/ }));
        await act(async () => fertig({ result: AUSKUNFT_PERSON }));
        expect(fenster().queryByText(/^Einträge zu (Ben|Pia)/)).toBeNull();
    });
});

describe('Auskunft (#516)', () => {
    it('verrät ohne Recht nichts von zurückgehaltenen Angaben', async () => {
        const onStep = vi.fn().mockResolvedValue(undefined);
        render(<DisclosureRequests data={AUSKUNFT} onStep={onStep} />);
        await klick(/^Entscheid festhalten: Ben Beispiel/);
        expect(document.body.textContent).not.toMatch(/zurückgehalten/i);
        fireEvent.click(screen.getByLabelText('Angaben herausgegeben'));
        await klick('Festhalten', fenster());
        expect(onStep).not.toHaveBeenCalled();
        fireEvent.click(screen.getByLabelText('Persönlich'));
        await klick('Festhalten', fenster());
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'decide', id: 'g-2', decision: 'open', handover: 'in_person' });
    });
    it('gibt zurückgehaltene Angaben nur nach Bestätigung aus', async () => {
        const onStep = vi.fn().mockResolvedValue(undefined);
        render(<DisclosureRequests data={{ ...AUSKUNFT, items: [{ ...AUSKUNFT.items[1], can_export_withheld: true }] }} onStep={onStep} />);
        await klick(/^Nur zurückgehaltene Angaben/);
        await klick('Datei ausgeben', fenster());
        expect(onStep).not.toHaveBeenCalled();
        fireEvent.click(screen.getByLabelText(/nicht ungeprüft/));
        await klick('Datei ausgeben', fenster());
        expect(onStep).toHaveBeenCalledExactlyOnceWith({ step: 'export', id: 'g-2', withheld: true });
    });
    it('erfasst ein Gesuch mit geprüfter Identität', async () => {
        const onStep = vi.fn(async (s: { step: string; query?: string }) => (s.step === 'find' ? { result: { accounts: await suchePerson(s.query!) } } : undefined));
        render(<DisclosureRequests data={AUSKUNFT} onStep={onStep} />);
        await klick('Gesuch erfassen');
        await waehlePerson('Mia Muster');
        tippe(/^Geschäftsnummer/, 'ISV-2027-0050');
        await klick('Erfassen', fenster());
        expect(onStep).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByLabelText('Persönlich oder mit Ausweis'));
        await klick('Erfassen', fenster());
        expect(onStep).toHaveBeenLastCalledWith({ step: 'create', account: 'p-1', case: 'ISV-2027-0050', check: 'in_person' });
    });
});
