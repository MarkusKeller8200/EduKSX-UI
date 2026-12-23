import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RoleAssignments, type AssignedRole, type AssignmentProblem, type RoleAssignmentsData } from '../src/experimental';
import { expectAccessible } from './a11y';

/* Rollen im Modul vergeben (#264, EduKSX-Architektur VM1–VM21): erfundene Daten. */

const rolle = (role: string, name: string, extra: Partial<AssignedRole> = {}): AssignedRole => ({
    role,
    name,
    description: null,
    sources: [{ origin: 'module', valid_from: '2026-12-01', valid_until: '2027-07-31' }],
    state: 'active',
    pending: null,
    suspension: null,
    actions: ['revoke', 'suspend'],
    ...extra,
});
const FUNKTION = { origin: 'function', valid_from: '2026-08-01', valid_until: null } as const;

const DATEN: RoleAssignmentsData = {
    organization: { name: 'Schule Beispiel' },
    review_pending: false,
    limits: { earliest_end: '2027-01-15', assign_until: '2028-01-14', suspend_alone_until: '2027-02-13', suspend_until: '2027-04-14' },
    contact: { type: 'email', value: 'rechte@schule.example' },
    assignable_roles: [
        { role: 'project_lead', name: 'Projektleitung', description: 'Leitet ein Projekt', second_person: false },
        { role: 'subject_lead', name: 'Fachleitung', description: null, second_person: true },
    ],
    people: [
        {
            id: 'p1',
            name: 'Person A',
            self: false,
            assignable: ['subject_lead'],
            roles: [rolle('editor', 'Redaktion', { sources: [FUNKTION], actions: ['revoke', 'suspend'] }), rolle('project_lead', 'Projektleitung')],
        },
        {
            id: 'p2',
            name: 'Person B',
            self: false,
            assignable: ['project_lead', 'subject_lead'],
            roles: [
                rolle('moderator', 'Moderation', { state: 'suspended', suspension: { since: '2027-01-04', until: '2027-01-29' }, actions: ['resume'] }),
                rolle('subject_lead', 'Fachleitung', { state: 'inactive', pending: 'assign', actions: [] }),
            ],
        },
        { id: 'p3', name: 'Person C', self: true, assignable: ['project_lead'], roles: [rolle('editor', 'Redaktion')] },
    ],
};

const person = (name: string) => screen.getByRole('heading', { name }).closest('li')!;
const zeile = (name: string, r: string) => within(person(name)).getByText(r, { selector: 'span.font-medium' }).closest('li')!;
const weiter = () => screen.getByRole('button', { name: 'Weiter zu Ident' });
const bereit = () => vi.fn(async (): Promise<AssignmentProblem | void> => undefined);

beforeAll(() => {
    // jsdom kennt showModal() nicht
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
        this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
        this.open = false;
    };
});
afterEach(() => document.documentElement.classList.remove('dark'));

describe('RoleAssignments (#264)', () => {
    it('zeigt je Person Rollen mit Herkunft, Gültigkeit und Zustand als Text', () => {
        render(<RoleAssignments data={DATEN} onAction={bereit()} />);
        expect(zeile('Person A', 'Redaktion')).toHaveTextContent('Aus einer Funktion an der Schule · Gültig ab 01.08.2026, unbefristet');
        expect(zeile('Person A', 'Projektleitung')).toHaveTextContent('Im Modul vergeben · Gültig vom 01.12.2026 bis 31.07.2027');
        expect(zeile('Person B', 'Moderation')).toHaveTextContent('Ausgesetzt seit 04.01.2027 bis 29.01.2027');
        expect(zeile('Person B', 'Fachleitung')).toHaveTextContent('Antrag offen');
        expect(zeile('Person B', 'Fachleitung')).not.toHaveTextContent('wirksam');
        expect(screen.getByRole('link', { name: 'rechte@schule.example' })).toBeInTheDocument();
    });

    it('offener Antrag steht neben dem Zustand: Die Rolle bleibt bis zur Bestätigung wirksam', () => {
        const mit = (pending: AssignedRole['pending']) => ({ ...DATEN, people: [{ ...DATEN.people[0], roles: [rolle('editor', 'Redaktion', { pending })] }] });
        const { rerender } = render(<RoleAssignments data={mit('suspend')} onAction={bereit()} />);
        expect(zeile('Person A', 'Redaktion')).toHaveTextContent(/wirksam Antrag offen.*Die Aussetzung wartet auf die Rechteverwaltung der Schule\./);
        rerender(<RoleAssignments data={mit('assign')} onAction={bereit()} />);
        expect(zeile('Person A', 'Redaktion')).toHaveTextContent(/wirksam Antrag offen.*Die Vergabe wartet auf eine zweite Person\./);
        rerender(<RoleAssignments data={mit('new_request' as never)} onAction={bereit()} />);
        expect(zeile('Person A', 'Redaktion')).toHaveTextContent('Antrag offen');
        expect(document.body).not.toHaveTextContent('new_request');
    });

    it('Rolle aus einer Funktion ist nie entziehbar, die eigene Person hat keine Schritte, auch wenn die Daten sie nennen', () => {
        render(<RoleAssignments data={DATEN} onAction={bereit()} />);
        expect(within(zeile('Person A', 'Redaktion')).getAllByRole('button').map((b) => b.textContent)).toEqual(['Aussetzen, Rolle Redaktion, Person A']);
        expect(within(zeile('Person A', 'Projektleitung')).getAllByRole('button')).toHaveLength(2);
        expect(within(person('Person C')).queryByRole('button')).not.toBeInTheDocument();
        expect(person('Person C')).toHaveTextContent('Rollen für das eigene Konto ändert die Rechteverwaltung der Schule.');
    });

    it('Rolle geben: nur vergebbare Rollen, Pflichtfelder, zweite Person, Anfrage', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<RoleAssignments data={DATEN} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: 'Rolle geben, Person A' }));
        const auswahl = screen.getByRole('combobox', { name: /Rolle/ });
        expect(within(auswahl).getAllByRole('option').map((o) => o.textContent)).toEqual(['Bitte wählen', 'Fachleitung']);
        await user.click(weiter());
        expect(onAction).not.toHaveBeenCalled();
        expect(auswahl).toHaveFocus();
        expect(auswahl).toBeInvalid();
        await user.selectOptions(auswahl, 'subject_lead');
        expect(screen.getByRole('dialog')).toHaveTextContent('wenn eine zweite Person den Antrag bestätigt');
        const bis = screen.getByLabelText(/Gültig bis/);
        fireEvent.change(bis, { target: { value: '2028-01-15' } });
        await user.click(weiter());
        expect(onAction).not.toHaveBeenCalled();
        expect(bis).toHaveFocus();
        expect(screen.getByText(/Ein Datum vom 15.01.2027 bis 14.01.2028 wählen/)).toBeInTheDocument();
        fireEvent.change(bis, { target: { value: '2028-01-14' } });
        await user.click(weiter());
        expect(onAction).toHaveBeenCalledExactlyOnceWith({ action: 'assign', person: 'p1', role: 'subject_lead', until: '2028-01-14' });
    });

    it('Aussetzen: Ende und Grund aus fester Liste, kein Freitext', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<RoleAssignments data={DATEN} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: 'Aussetzen, Rolle Redaktion, Person A' }));
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
        expect(within(dialog).getAllByRole('radio')).toHaveLength(4);
        expect(dialog).toHaveTextContent('Allein bis 13.02.2027, spätestens 14.04.2027.');
        fireEvent.change(screen.getByLabelText(/Ausgesetzt bis/), { target: { value: '2027-02-01' } });
        await user.click(weiter());
        expect(onAction).not.toHaveBeenCalled();
        expect(dialog).toHaveTextContent('Einen Grund wählen.');
        await user.click(screen.getByRole('radio', { name: 'Längere Abwesenheit' }));
        await user.click(weiter());
        expect(onAction).toHaveBeenCalledExactlyOnceWith({ action: 'suspend', person: 'p1', role: 'editor', until: '2027-02-01', reason: 'long_absence' });
    });

    it('Entziehen und Aufheben; bleibt die Rolle aus der Funktion, steht es da', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        const beide = rolle('project_lead', 'Projektleitung', { sources: [FUNKTION, { origin: 'module', valid_from: null, valid_until: '2027-07-31' }] });
        render(<RoleAssignments data={{ ...DATEN, people: [{ ...DATEN.people[0], roles: [beide] }, DATEN.people[1]] }} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: /^Entziehen/ }));
        expect(screen.getByRole('dialog')).toHaveTextContent('Aus der Funktion an der Schule bleibt die Rolle bestehen.');
        await user.click(weiter());
        expect(onAction).toHaveBeenLastCalledWith({ action: 'revoke', person: 'p1', role: 'project_lead' });
        await user.click(screen.getByRole('button', { name: 'Abbrechen' }));
        await user.click(screen.getByRole('button', { name: /^Aussetzung aufheben/ }));
        await user.click(weiter());
        expect(onAction).toHaveBeenLastCalledWith({ action: 'resume', person: 'p2', role: 'moderator' });
    });

    it('abgewiesene Anfrage: Dialog bleibt offen, nennt den Ausweg, nie den technischen Schlüssel', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn(async () => 'separation_of_duties' as AssignmentProblem);
        render(<RoleAssignments data={DATEN} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: /^Aussetzung aufheben/ }));
        await user.click(weiter());
        const meldung = await screen.findByRole('alert');
        expect(meldung).toHaveTextContent('Nichts geändert');
        expect(meldung).toHaveTextContent('Die Rechteverwaltung der Schule hilft weiter.');
        expect(document.body).not.toHaveTextContent('separation_of_duties');
        onAction.mockRejectedValueOnce(new Error('HTTP 502'));
        await user.click(weiter());
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Ident ist zurzeit nicht erreichbar'));
        expect(document.body).not.toHaveTextContent('502');
    });

    it('während der Anfrage nur ein Aufruf; danach bleibt der Dialog bis zum Seitenwechsel stehen', async () => {
        const user = userEvent.setup();
        let fertig = () => {};
        const onAction = vi.fn(() => new Promise<void>((r) => (fertig = r)));
        render(<RoleAssignments data={DATEN} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: /^Aussetzung aufheben/ }));
        await user.click(weiter());
        await user.click(weiter());
        expect(onAction).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', { name: 'Abbrechen' })).toBeDisabled();
        fertig();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Abbrechen' })).toBeEnabled());
        await user.click(weiter());
        expect(onAction).toHaveBeenCalledTimes(1);
    });

    it('Sichtung ausstehend: kein Vergeben und Aussetzen, Entziehen und Aufheben bleiben', () => {
        render(<RoleAssignments data={{ ...DATEN, review_pending: true }} onAction={bereit()} />);
        expect(screen.getByText(/zurzeit nicht möglich/)).toBeInTheDocument();
        expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Entziehen, Rolle Projektleitung, Person A', 'Aussetzung aufheben, Rolle Moderation, Person B']);
    });

    it('leere Zustände: keine Person, keine Rolle freigegeben', () => {
        const { rerender } = render(<RoleAssignments data={{ ...DATEN, people: [] }} onAction={bereit()} />);
        expect(screen.getByText('Keine Personen gefunden')).toBeInTheDocument();
        rerender(<RoleAssignments data={{ ...DATEN, assignable_roles: [], people: [{ ...DATEN.people[0], roles: [] }] }} onAction={bereit()} />);
        expect(screen.getByText(/Keine Rolle zum Vergeben freigegeben/)).toBeInTheDocument();
        expect(person('Person A')).toHaveTextContent('Keine Rolle in diesem Modul.');
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('Laden und Ladefehler: nie eine Liste, auch keine alte', async () => {
        const user = userEvent.setup();
        const onRetry = vi.fn();
        const { rerender } = render(<RoleAssignments data={null} onAction={bereit()} />);
        expect(screen.getByRole('status')).toHaveTextContent('Rollen werden geladen');
        rerender(<RoleAssignments data={DATEN} loadProblem="unavailable" onRetry={onRetry} onAction={bereit()} />);
        expect(screen.getByRole('alert')).toHaveTextContent('Ident ist zurzeit nicht erreichbar');
        expect(document.body).not.toHaveTextContent('Person A');
        await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }));
        expect(onRetry).toHaveBeenCalledOnce();
    });

    it('Ausgang nach der Rückkehr erhält den Fokus', () => {
        const { rerender } = render(<RoleAssignments data={DATEN} result="requested" onAction={bereit()} />);
        expect(document.activeElement).toHaveTextContent('Antrag gestellt.');
        rerender(<RoleAssignments data={DATEN} result="cancelled" onAction={bereit()} />);
        expect(document.activeElement).toHaveTextContent('Es wurde nichts geändert.');
        rerender(<RoleAssignments data={DATEN} result={'new_result' as never} onAction={bereit()} />);
        expect(document.body).not.toHaveTextContent('new_result');
    });

    it('axe ohne Befund, hell und dunkel, auch mit offenem Dialog', async () => {
        const user = userEvent.setup();
        const { container } = render(<RoleAssignments data={DATEN} onAction={bereit()} />);
        await expectAccessible(container, 'Rollenvergabe hell');
        document.documentElement.classList.add('dark');
        await user.click(screen.getByRole('button', { name: 'Aussetzen, Rolle Redaktion, Person A' }));
        await expectAccessible(container, 'Rollenvergabe Dialog dunkel');
    });
});
