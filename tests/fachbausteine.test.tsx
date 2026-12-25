import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
    ApiEndpoint,
    ApprovalFlow,
    CheckResults,
    DeleteButton,
    FileList,
    FitLabel,
    FolderTree,
    InstallAppButton,
    LawViewer,
    LegalRef,
    Markdown,
    NotificationBell,
    ResponsibilityMatrix,
    SyncStatus,
    TargetActual,
    TaskInbox,
    canRelease,
    formatFileSize,
    formatHours,
    legalAnchor,
    stageState,
    syncText,
    type CheckResult,
} from '../src';
import { expectAccessible } from './a11y';

describe('Rechtsverweis und Gesetzesansicht (#183)', () => {
    it('Verweis führt zum Sprungziel der Gesetzesansicht; Suche zählt Treffer', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <>
                <p>
                    Siehe <LegalRef law="LPVO" nr="12" detail="Abs. 2" title="Altersentlastung" />
                </p>
                <LawViewer
                    law="LPVO"
                    title="Lehrpersonalverordnung"
                    sections={[
                        {
                            title: 'Arbeitszeit',
                            items: [
                                { nr: '12', title: 'Altersentlastung', paragraphs: ['Ab dem 50. Altersjahr …', 'Die Entlastung beträgt …'] },
                                { nr: '13', title: 'Weiterbildung', paragraphs: ['Lehrpersonen bilden sich weiter.'], repealed: true },
                            ],
                        },
                    ]}
                />
            </>,
        );
        const link = screen.getByRole('link', { name: /§ 12 Abs\. 2 LPVO/ });
        expect(link).toHaveAttribute('href', `#${legalAnchor('LPVO', '12')}`);
        expect(container.querySelector('#lpvo-12')).not.toBeNull();
        expect(screen.getByText('aufgehoben')).toBeInTheDocument();
        await user.type(screen.getByLabelText('In LPVO suchen'), 'weiterbildung');
        expect(screen.getByText('1 Bestimmung gefunden')).toBeInTheDocument();
        expect(container.querySelector('#lpvo-12')).toBeNull();
        await expectAccessible(container, 'Gesetz');
    });

    it('externer Verweis öffnet in neuem Tab, Bundesrecht mit Art.', () => {
        render(<LegalRef law="BV" nr="19" kind="art" href="https://www.fedlex.admin.ch/" />);
        const a = screen.getByRole('link', { name: /Art\. 19 BV.*neuem Tab/ });
        expect(a).toHaveAttribute('target', '_blank');
    });
});

describe('Prüfergebnis (#183)', () => {
    it('zählt je Stufe, sortiert Fehler zuerst und sperrt Freigabe', async () => {
        const user = userEvent.setup();
        const jump = vi.fn();
        const r: CheckResult[] = [
            { id: '1', level: 'info', message: 'Hinweis A' },
            { id: '2', level: 'error', message: 'Pensum über 100 %', where: 'ABC', onJump: jump },
            { id: '3', level: 'warning', message: 'Warnung B' },
        ];
        const { container } = render(<CheckResults results={r} checkedAt="16.03.2027, 10:20" />);
        const items = container.querySelectorAll('li[data-level]');
        expect(items[0]).toHaveAttribute('data-level', 'error');
        expect(screen.getByText('Pensum über 100 %')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Zur Stelle' }));
        expect(jump).toHaveBeenCalled();
        expect(canRelease(r)).toBe(false);
        expect(canRelease(r.filter((x) => x.level !== 'error'))).toBe(true);
        await expectAccessible(container, 'Prüfergebnis');
    });
    it('ohne Befund', () => {
        render(<CheckResults results={[]} />);
        expect(screen.getByText('Keine Befunde')).toBeInTheDocument();
    });
});

describe('Freigabeweg, Eingang, Glocke (#184)', () => {
    it('Stufenzustand, Ablehnen nur mit Begründung', async () => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        const stages = [
            { id: 's1', title: 'Schulleitung', people: [{ id: 'a', name: 'Anna Muster', state: 'approved' as const, decidedAt: '15.03.2027' }] },
            {
                id: 's2',
                title: 'Schulpflege',
                required: 2,
                people: [
                    { id: 'b', name: 'Ben Beispiel', state: 'current' as const },
                    { id: 'c', name: 'Cora Test', state: 'open' as const, deputyFor: 'Dan Probe' },
                ],
            },
        ];
        expect(stageState(stages[0])).toBe('approved');
        expect(stageState(stages[1])).toBe('current');
        const { container } = render(<ApprovalFlow stages={stages} onDecide={onDecide} canDecide />);
        expect(screen.getByText('Vier-Augen-Prinzip')).toBeInTheDocument();
        expect(screen.getByText(/in Vertretung für Dan Probe/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Ablehnen' }));
        expect(onDecide).not.toHaveBeenCalled();
        expect(screen.getByText('Bitte begründen, warum abgelehnt wird.')).toBeInTheDocument();
        await user.type(screen.getByLabelText(/Bemerkung/), 'Budget fehlt');
        await user.click(screen.getByRole('button', { name: 'Ablehnen' }));
        expect(onDecide).toHaveBeenCalledWith('reject', 'Budget fehlt');
        await expectAccessible(container, 'Freigabeweg');
    });

    it('Eingang sortiert nach Frist, überfällig mit Text, Filter', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <TaskInbox
                tasks={[
                    { id: '1', kind: 'approve', title: 'Pensen 27/28', module: 'staffing', moduleLabel: 'EduKSX-Staffing', due: '2027-03-20', dueLabel: 'bis 20.03.2027' },
                    { id: '2', kind: 'sign', title: 'Arbeitsvertrag', module: 'sign', moduleLabel: 'EduKSX-Sign', due: '2027-03-10', dueLabel: 'bis 10.03.2027', overdue: true },
                ]}
            />,
        );
        const zeilen = container.querySelectorAll('li[data-kind]');
        expect(zeilen[0]).toHaveAttribute('data-kind', 'sign');
        expect(screen.getByText(/überfällig/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Zu genehmigen' }));
        expect(container.querySelectorAll('li[data-kind]')).toHaveLength(1);
        await expectAccessible(container, 'Eingang');
    });

    it('Glocke nennt ungelesene, markiert alle als gelesen', async () => {
        const user = userEvent.setup();
        const all = vi.fn();
        render(<NotificationBell notifications={[{ id: '1', title: 'Neuer Termin', time: 'vor 5 Min.' }, { id: '2', title: 'Alt', time: 'gestern', read: true }]} onMarkAllRead={all} />);
        const knopf = screen.getByRole('button', { name: 'Mitteilungen, 1 ungelesen' });
        await user.click(knopf);
        const dlg = screen.getByRole('dialog', { name: 'Mitteilungen' });
        expect(within(dlg).getByText('Ungelesen:', { exact: false })).toBeInTheDocument();
        await user.click(within(dlg).getByRole('button', { name: 'Alle als gelesen markieren' }));
        expect(all).toHaveBeenCalled();
    });
});

describe('Soll/Ist und Funktionendiagramm (#185)', () => {
    it('Saldo mit Vorzeichen und Wort; Stunden h:mm', async () => {
        expect(formatHours(8.4)).toBe('8:24');
        expect(formatHours(-0.5)).toBe('−0:30');
        const { container } = render(<TargetActual label="Heute" target={8.4} actual={9} unit="h" hours />);
        expect(screen.getByText('+0:36').closest('dd')).toHaveTextContent('+0:36 h');
        expect(screen.getByText('Überschuss')).toBeInTheDocument();
        render(<TargetActual label="Budget" target={10} actual={10.05} unit="VZE" tolerance={0.1} higherIs="bad" />);
        expect(screen.getByText('im Rahmen')).toBeInTheDocument();
        await expectAccessible(container, 'Soll/Ist');
    });

    it('Matrix mit Legende, Zelle schaltet weiter', async () => {
        const user = userEvent.setup();
        function T() {
            const [v, setV] = useState<Record<string, Record<string, string | undefined>>>({ t1: { sl: 'A', sp: 'V,M' } });
            return (
                <ResponsibilityMatrix
                    caption="Funktionendiagramm Personal"
                    roles={[{ id: 'sl', label: 'Schulleitung', short: 'SL' }, { id: 'sp', label: 'Schulpflege', short: 'SP' }]}
                    tasks={[{ id: 't1', label: 'Anstellung Lehrperson', group: 'Personal' }]}
                    values={v}
                    onChange={(t, r, x) => setV({ ...v, [t]: { ...v[t], [r]: x } })}
                />
            );
        }
        const { container } = render(<T />);
        expect(screen.getByRole('table', { name: 'Funktionendiagramm Personal' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Schulleitung: A, Antrag. Ändern' }));
        expect(screen.getByRole('button', { name: 'Schulleitung: E, Entscheid. Ändern' })).toBeInTheDocument();
        // sichtbare Kürzel stehen zusammenhängend im Namen (#356)
        expect(screen.getByRole('button', { name: 'Schulpflege: V, M, Vollzug, Mitsprache. Ändern' })).toBeInTheDocument();
        await expectAccessible(container, 'Matrix');
    });
});

describe('Ablage, Abgleich, App installieren (#186)', () => {
    it('Ordnerbaum mit Tastatur', async () => {
        const user = userEvent.setup();
        const onSelect = vi.fn();
        const { container } = render(
            <FolderTree
                label="Meine Ablage"
                folders={[{ id: 'a', name: 'Verträge', count: 3, children: [{ id: 'a1', name: '2027' }] }, { id: 'b', name: 'Elternbriefe' }]}
                onSelect={onSelect}
            />,
        );
        const tree = screen.getByRole('tree', { name: 'Meine Ablage' });
        const erster = within(tree).getAllByRole('treeitem')[0];
        erster.focus();
        await user.keyboard('{ArrowRight}');
        expect(erster).toHaveAttribute('aria-expanded', 'true');
        expect(within(tree).getAllByRole('treeitem')).toHaveLength(3);
        await user.keyboard('{Enter}');
        expect(onSelect).toHaveBeenCalledWith('a');
        await expectAccessible(container, 'Baum');
    });

    it('Dateiliste und Grössen', async () => {
        expect(formatFileSize(512)).toBe('512 B');
        expect(formatFileSize(2048)).toBe('2 kB');
        const { container } = render(<FileList caption="Dateien in Verträge" files={[{ id: '1', name: 'Vertrag.pdf', type: 'PDF', size: 120000, modified: '12.03.2027' }]} onOpen={() => {}} />);
        expect(screen.getByRole('button', { name: 'Vertrag.pdf' })).toBeInTheDocument();
        await expectAccessible(container, 'Dateiliste');
        render(<FileList caption="leer" files={[]} />);
        expect(screen.getByText('Dieser Ordner ist leer.')).toBeInTheDocument();
    });

    it('Abgleich-Zustände mit Text', () => {
        expect(syncText('offline', undefined, 2)).toBe('Offline – 2 Änderungen warten');
        const retry = vi.fn();
        render(<SyncStatus state="error" onRetry={retry} />);
        expect(screen.getByRole('alert')).toHaveTextContent('Speichern fehlgeschlagen');
        expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeInTheDocument();
    });

    it('App installieren: iPhone-Anleitung', async () => {
        const user = userEvent.setup();
        render(<InstallAppButton appName="EduKSX-Time" forcePlatform="ios" />);
        await user.click(screen.getByRole('button', { name: 'App installieren' }));
        expect(screen.getByText(/Zum Home-Bildschirm/)).toBeInTheDocument();
    });
});

describe('Markdown, Löschen, Kurzbezeichnung, Schnittstelle (#187)', () => {
    it('Markdown ohne HTML und ohne javascript:-Links', async () => {
        const { container } = render(<Markdown source={'# Titel\n\nText mit **fett** und `code`.\n\n- eins\n- zwei\n\n<script>alert(1)</script> [böse](javascript:alert(1)) [gut](https://example.org)'} />);
        expect(container.querySelector('h2')).toHaveTextContent('Titel');
        expect(container.querySelector('strong')).toHaveTextContent('fett');
        expect(container.querySelectorAll('li')).toHaveLength(2);
        expect(container.querySelector('script')).toBeNull();
        expect(screen.getByText('<script>alert(1)</script>', { exact: false })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'böse' })).toBeNull();
        expect(screen.getByRole('link', { name: /gut/ })).toHaveAttribute('href', 'https://example.org');
        await expectAccessible(container, 'Markdown');
    });

    it('Löschen fragt nach', async () => {
        const user = userEvent.setup();
        const del = vi.fn();
        render(<DeleteButton itemName="Elternbrief März" itemKind="Dokument" onDelete={del} />);
        await user.click(screen.getByRole('button', { name: 'Löschen' }));
        expect(screen.getByText('Dokument «Elternbrief März» löschen?')).toBeInTheDocument();
        expect(del).not.toHaveBeenCalled();
        await user.click(screen.getAllByRole('button', { name: 'Löschen' }).at(-1)!);
        expect(del).toHaveBeenCalled();
    });

    it('Kurzbezeichnung zeigt Langform ohne Messung', () => {
        const { container } = render(<FitLabel text="Schulleitung" short="SL" />);
        expect(container.querySelector('[data-slot="fit-label"]')).toHaveTextContent('Schulleitung');
        expect(container.querySelector('abbr')).toBeNull();
    });

    it('Schnittstelle: Methode als Text, aufklappbar', async () => {
        const user = userEvent.setup();
        const { container } = render(<ApiEndpoint method="GET" path="/staffing/v1/persons" summary="Personen auflisten" parameters={[{ name: 'schoolYear', in: 'query', type: 'integer', required: true }]} response={'{ "items": [] }'} />);
        const knopf = screen.getByRole('button', { name: /GET.*persons/ });
        await user.click(knopf);
        expect(knopf).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('schoolYear')).toBeInTheDocument();
        await expectAccessible(container, 'ApiEndpoint');
        expect(screen.getByRole('heading', { level: 4 })).toBeInTheDocument();
        render(<ApiEndpoint level={3} method="POST" path="/x" summary="Anlegen" />);
        expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
    });
});
