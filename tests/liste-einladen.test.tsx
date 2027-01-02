import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AccessRequests, Invitations, MembershipComparison, type InvitationListCheck, type InvitationProblem, type InvitationsData, type MembershipComparisonOutcome } from '../src/experimental';
import { checkAddresses, readAddressRows } from '../src/lib/address-list';
import { decodeText } from '../src/lib/csv';
import { expectAccessible } from './a11y';

/* Ganze Liste einladen und mit einer neuen Liste vergleichen (#293, EduKSX-Architektur SL1–SL5): erfundene Daten. */

beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
        this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
        this.open = false;
    };
});

const datei = (text: string, name = 'liste.csv') => new File([text], name, { type: 'text/csv' });
const adressen = (n: number) => Array.from({ length: n }, (_, i) => `person-${i + 1}@schule.example`);
const waehlen = async (user: ReturnType<typeof userEvent.setup>, wurzel: HTMLElement, text: string) => user.upload(wurzel.querySelector<HTMLInputElement>('input[type="file"]')!, datei(text));

describe('Adressen aus einer Datei lesen (SL2)', () => {
    it('findet die Spalte, nennt Zeilen wie Excel und zählt doppelte nur einmal', () => {
        const rows = readAddressRows('Name;E-Mail\r\nA;a@schule.example\r\n\r\nB;A@Schule.example\r\nC;c@schule\r\nD;\r\nE;e@schule.example');
        expect(rows.columns).toEqual([{ index: 1, header: 'E-Mail' }]);
        expect(checkAddresses(rows, 0)).toEqual({
            addresses: ['a@schule.example', 'e@schule.example'],
            duplicates: [{ row: 4, value: 'A@Schule.example', first: 2 }],
            invalid: [
                { row: 5, value: 'c@schule' },
                { row: 6, value: '' },
            ],
        });
        // Namen und andere Spalten bleiben nicht im Speicher
        expect(JSON.stringify(rows)).not.toContain('Name');
    });

    it('kommt ohne Überschrift aus und bietet mehrere Spalten mit Adressen an', () => {
        expect(readAddressRows('a@schule.example\nb@schule.example').rows.map((r) => r.row)).toEqual([1, 2]);
        expect(readAddressRows('Schule,Privat\na@schule.example,x@privat.example\nb@schule.example,').columns.map((c) => c.header)).toEqual(['Schule', 'Privat']);
        expect(readAddressRows('nur Text').columns).toEqual([]);
    });

    it('liest UTF-8 und die Kodierung von Excel unter Windows', () => {
        expect(decodeText(new Uint8Array([0xfc]).buffer)).toBe('ü');
        expect(decodeText(new Uint8Array([0xc3, 0xbc]).buffer)).toBe('ü');
    });
});

const DATEN: InvitationsData = {
    organization: { name: 'Schule Beispiel' },
    can_invite: true,
    groups: [
        { id: 'teacher', name: 'Lehrperson' },
        { id: 'student', name: 'Schülerin, Schüler' },
    ],
    roles: [],
    open: [],
    closed: [],
    list: { max_addresses: 60, approval_from: 50, sent_last_24h: 0, second_person_available: true },
};

function aufbau(daten: Partial<InvitationsData> = {}, antwort: InvitationListCheck | InvitationProblem = { already_member: [], already_invited: [] }) {
    const onAction = vi.fn(async (): Promise<InvitationProblem | void> => undefined);
    const onCheckList = vi.fn(async (_emails: string[]): Promise<InvitationListCheck | InvitationProblem> => antwort);
    const user = userEvent.setup();
    const ansicht = render(<Invitations data={{ ...DATEN, ...daten }} onAction={onAction} onCheckList={onCheckList} />);
    return { onAction, onCheckList, user, ...ansicht };
}
type Aufbau = ReturnType<typeof aufbau>;
async function ausfuellen({ user }: Aufbau, text: string) {
    await user.click(screen.getByRole('button', { name: 'Liste einladen' }));
    const dialog = screen.getByRole('dialog', { name: 'Liste einladen' });
    await waehlen(user, dialog, text);
    await within(dialog).findByText(/Gültige Adressen/);
    await user.selectOptions(within(dialog).getByRole('combobox', { name: /Gruppe/ }), 'teacher');
    await user.click(within(dialog).getByRole('checkbox', { name: /keine Lernenden/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Liste prüfen' }));
    return screen.findByRole('dialog', { name: 'Einladungen senden?' });
}

describe('Liste einladen (#293)', () => {
    it('sendet ohne Bestätigung nichts, auch nicht zum Prüfen', async () => {
        const a = aufbau();
        await a.user.click(screen.getByRole('button', { name: 'Liste einladen' }));
        const dialog = screen.getByRole('dialog', { name: 'Liste einladen' });
        const pruefen = within(dialog).getByRole('button', { name: 'Liste prüfen' });
        await a.user.click(pruefen);
        expect(dialog).toHaveTextContent('Eine Datei mit Adressen wählen.');
        await waehlen(a.user, dialog, adressen(2).join('\n'));
        await within(dialog).findByText('Gültige Adressen: 2');
        expect(within(dialog).queryByRole('option', { name: 'Schülerin, Schüler' })).toBeNull();
        await a.user.selectOptions(within(dialog).getByRole('combobox', { name: /Gruppe/ }), 'teacher');
        await a.user.click(pruefen);
        expect(within(dialog).getByRole('checkbox', { name: /keine Lernenden/ })).toHaveFocus();
        expect(a.onCheckList).not.toHaveBeenCalled();
        expect(a.onAction).not.toHaveBeenCalled();
    });

    it('überträgt nur Adressen und lässt Mitglieder und offene Einladungen aus', async () => {
        const a = aufbau({}, { already_member: ['PERSON-1@schule.example'], already_invited: ['person-2@schule.example'] });
        const dialog = await ausfuellen(a, 'Name;Mail\n' + [...adressen(4), 'person-3@schule.example', 'falsch@'].map((e) => `Muster;${e}`).join('\n'));
        expect(a.onCheckList).toHaveBeenCalledWith(adressen(4));
        expect(dialog).toHaveTextContent('Gehören schon zur Schule, erhalten keine Einladung: 1');
        expect(dialog).toHaveTextContent('Haben schon eine offene Einladung: 1');
        expect(a.onAction).not.toHaveBeenCalled();
        await expectAccessible(a.container);
        await a.user.click(within(dialog).getByRole('button', { name: '2 Einladungen senden' }));
        await waitFor(() => expect(a.onAction).toHaveBeenCalledWith({ action: 'invite_list', emails: ['person-3@schule.example', 'person-4@schule.example'], group: 'teacher', no_pupil: true }));
    });

    it('wird ab der Grenze ein Antrag mit zweiter Person, die letzten 24 Stunden zählen mit', async () => {
        const a = aufbau({ list: { ...DATEN.list!, sent_last_24h: 47, second_person_available: false } });
        const dialog = await ausfuellen(a, adressen(3).join('\n'));
        expect(dialog).toHaveTextContent('Zweite Person nötig');
        expect(dialog).toHaveTextContent('Ab 50 Adressen');
        expect(dialog).toHaveTextContent('Der Antrag bleibt offen');
        expect(within(dialog).getByRole('button', { name: 'Antrag stellen' })).toBeVisible();
    });

    it('bleibt knapp unter der Grenze eine gewöhnliche Einladung', async () => {
        const dialog = await ausfuellen(aufbau({ list: { ...DATEN.list!, sent_last_24h: 46 } }), adressen(3).join('\n'));
        expect(dialog).not.toHaveTextContent('Zweite Person nötig');
        expect(within(dialog).getByRole('button', { name: '3 Einladungen senden' })).toBeVisible();
    });

    it('weist zu lange Listen und Dateien ohne Adressen ab', async () => {
        const a = aufbau();
        await a.user.click(screen.getByRole('button', { name: 'Liste einladen' }));
        const dialog = screen.getByRole('dialog');
        await waehlen(a.user, dialog, adressen(61).join('\n'));
        await within(dialog).findByText(/61 Adressen, höchstens 60/);
        await a.user.click(within(dialog).getByRole('button', { name: 'Liste prüfen' }));
        expect(a.onCheckList).not.toHaveBeenCalled();
        await waehlen(a.user, dialog, 'Name\nMuster');
        await within(dialog).findByText('In der Datei steht keine gültige E-Mail-Adresse.');
    });

    it('verlangt die Bestätigung für jede Liste neu', async () => {
        const a = aufbau();
        const dialog = await ausfuellen(a, adressen(2).join('\n'));
        await a.user.click(within(dialog).getByRole('button', { name: 'Zurück' }));
        const haken = () => screen.getByRole('checkbox', { name: /keine Lernenden/ });
        expect(haken()).toBeChecked();
        await waehlen(a.user, screen.getByRole('dialog'), adressen(3).join('\n'));
        await screen.findByText('Gültige Adressen: 3');
        expect(haken()).not.toBeChecked();
    });

    it('sendet nichts, wenn alle schon dazugehören, und fehlt ohne Grenzen aus Ident', async () => {
        const a = aufbau({}, { already_member: adressen(2), already_invited: [] });
        const dialog = await ausfuellen(a, adressen(2).join('\n'));
        expect(dialog).toHaveTextContent('Es gibt nichts zu senden.');
        expect(within(dialog).queryByRole('button', { name: /senden|Antrag/ })).toBeNull();
        a.rerender(<Invitations data={{ ...DATEN, list: undefined }} onAction={a.onAction} onCheckList={a.onCheckList} />);
        expect(screen.queryByRole('button', { name: 'Liste einladen' })).toBeNull();
    });
});

const VERGLEICH: MembershipComparisonOutcome = {
    matched: 3,
    missing: [
        { id: 's', name: 'Person S', email: 's@schule.example', since: '2025-08-01', roles: ['Admin'], blocked: 'self' },
        ...['A', 'B', 'C'].map((k) => ({ id: k, name: `Person ${k}`, email: `${k}@schule.example`, since: '2025-08-01', roles: [], blocked: null })),
    ],
    not_comparable: [{ id: 'q', name: 'Person Q', reason: 'edulog' }],
};

describe('MembershipComparison (#293, SL4)', () => {
    const daten = { organization: { name: 'Schule Beispiel' }, max_addresses: 500, approval_above: 2, second_person_available: true };
    it('wählt nichts vor, entzieht erst nach Bestätigung und verwirft danach die Liste', async () => {
        const user = userEvent.setup();
        const onCompare = vi.fn(async (_emails: string[]) => VERGLEICH);
        const onAction = vi.fn(async () => undefined);
        const { container } = render(<MembershipComparison data={daten} onCompare={onCompare} onAction={onAction} />);
        await waehlen(user, container, 'Mail\nx@schule.example');
        await screen.findByText('Gültige Adressen: 1');
        await user.click(screen.getByRole('button', { name: 'Vergleichen' }));
        expect(onCompare).not.toHaveBeenCalled();
        await user.click(screen.getByRole('checkbox', { name: /keine Lernenden/ }));
        await user.click(screen.getByRole('button', { name: 'Vergleichen' }));
        await screen.findByText('Nicht vergleichbar: 1');
        expect(onCompare).toHaveBeenCalledWith(['x@schule.example']);
        expect(screen.getAllByRole('checkbox').every((c) => !(c as HTMLInputElement).checked)).toBe(true);
        expect(screen.getByRole('checkbox', { name: 'Person S' })).toBeDisabled();
        await expectAccessible(container);

        await user.click(screen.getByRole('button', { name: 'Zugehörigkeit entziehen' }));
        expect(screen.getByText('Zuerst mindestens eine Person auswählen.')).toBeVisible();
        await user.click(screen.getByRole('checkbox', { name: 'Person A' }));
        await user.click(screen.getByRole('checkbox', { name: 'Person B' }));
        await user.click(screen.getByRole('button', { name: 'Zugehörigkeit entziehen' }));
        const dialog = screen.getByRole('dialog', { name: 'Zugehörigkeiten entziehen?' });
        expect(dialog).not.toHaveTextContent('Zweite Person nötig');
        expect(onAction).not.toHaveBeenCalled();
        await user.click(within(dialog).getByRole('button', { name: 'Entziehen' }));
        await waitFor(() => expect(onAction).toHaveBeenCalledWith({ action: 'revoke', ids: ['A', 'B'] }));
        await waitFor(() => expect(screen.queryByText('Person C')).toBeNull());
        expect(screen.queryByText('liste.csv')).toBeNull();
    });

    it('verlangt über der Grenze eine zweite Person', async () => {
        const user = userEvent.setup();
        const { container } = render(<MembershipComparison data={daten} onCompare={async () => VERGLEICH} onAction={async () => 'changed'} />);
        await waehlen(user, container, 'x@schule.example');
        await screen.findByText('Gültige Adressen: 1');
        await user.click(screen.getByRole('checkbox', { name: /keine Lernenden/ }));
        await user.click(screen.getByRole('button', { name: 'Vergleichen' }));
        for (const k of ['A', 'B', 'C']) await user.click(await screen.findByRole('checkbox', { name: `Person ${k}` }));
        await user.click(screen.getByRole('button', { name: 'Zugehörigkeit entziehen' }));
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveTextContent('Bei mehr als 2 Personen');
        await user.click(within(dialog).getByRole('button', { name: 'Antrag stellen' }));
        expect(await within(dialog).findByText(/Die Liste nochmals vergleichen/)).toBeVisible();
    });
});

describe('AccessRequests für ganze Listen (#293)', () => {
    it('zeigt der zweiten Person die Adressen vor dem Entscheid', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn(async () => undefined);
        const antrag = { id: 'l1', kind: 'invite_list' as const, person: '', people: adressen(3), person_self: false, role: null, description: null, scope: 'Lehrperson', valid_from: null, valid_until: null, requested_by: 'Person B', requested_self: false, requested_at: '2026-12-22', expires_at: null, approve_from: null, holders: null, actions: ['approve' as const, 'reject' as const] };
        render(<AccessRequests data={{ organization: { name: 'Schule Beispiel' }, second_person_available: true, requests: [antrag] }} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: /^Bestätigen\s?, Antrag für 3 Einladungen: Liste einladen/ }));
        const dialog = screen.getByRole('dialog', { name: 'Antrag bestätigen?' });
        expect(within(dialog).getByRole('region', { name: 'Adressen: 3' })).toHaveTextContent('person-3@schule.example');
        expect(dialog).toHaveTextContent('keine Lernenden');
        await user.click(within(dialog).getByRole('button', { name: 'Bestätigen' }));
        await waitFor(() => expect(onAction).toHaveBeenCalledWith({ action: 'approve', id: 'l1' }));
    });
});
