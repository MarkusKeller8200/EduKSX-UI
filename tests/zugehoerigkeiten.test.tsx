import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Memberships, type MembershipProblem, type MembershipsData } from '../src/experimental';
import { expectAccessible } from './a11y';

/* Zugehörigkeiten und Übersicht der Organisation (#255, EduKSX-Architektur VS7, VS9, VS10): erfundene Daten. */

const DATEN: MembershipsData = {
    organization: { name: 'Schule Beispiel' },
    proposals: [{ id: 'v1', name: 'Person D', email: null, login: 'edulog', source: 'edulog', role: 'admin', proposed_at: '2026-12-21', expires_at: '2027-01-20', actions: ['confirm', 'reject'] }],
    members: [
        { id: 'm1', name: 'Person A', email: null, login: 'passkey', self: true, role: 'admin', admin_pending: false, since: '2026-08-01', until: null, granted_by: null, roles: [], actions: ['revoke'] },
        {
            id: 'm2', name: 'Person B', email: 'b@schule.example', login: 'edulog', self: false, role: 'member', admin_pending: true, since: '2026-08-17', until: null, granted_by: 'Person A', actions: ['revoke'],
            roles: [{ role: 'editor', name: 'Redaktion', state: 'suspended', valid_from: '2026-08-17', valid_until: '2027-07-31', granted_by: 'Person A' }],
        },
    ],
};
const karte = (name: string) => screen.getByRole('heading', { name }).closest('li')!;
const bereit = () => vi.fn(async (): Promise<MembershipProblem | void> => undefined);

beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
        this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
        this.open = false;
    };
});

describe('Memberships (#255)', () => {
    it('zeigt Vorschläge und Personen mit Herkunft, Frist, Rolle und wer vergeben hat', () => {
        render(<Memberships data={DATEN} onAction={bereit()} />);
        expect(karte('Person D')).toHaveTextContent('HerkunftEdulog');
        expect(karte('Person D')).toHaveTextContent('Verfällt am20.01.2027');
        expect(karte('Person B')).toHaveTextContent('Gültig ab 17.08.2026, unbefristet, durch Person A');
        expect(karte('Person B')).toHaveTextContent('Antrag auf Admin offen');
        expect(karte('Person B')).toHaveTextContent('Redaktion ausgesetzt');
        expect(karte('Person B')).toHaveTextContent('b@schule.example');
    });

    it('nie Schritte an der eigenen Person, auch wenn die Daten sie nennen', () => {
        render(<Memberships data={DATEN} onAction={bereit()} />);
        expect(within(karte('Person A')).queryByRole('button')).toBeNull();
        expect(karte('Person A')).toHaveTextContent('eine andere Admin-Person');
    });

    it('bestätigt mit «Mitglied» als Vorgabe, Admin nur auf ausdrückliche Wahl', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<Memberships data={DATEN} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: /^Bestätigen\s?, Zugehörigkeit Person D/ }));
        const dialog = screen.getByRole('dialog', { name: 'Zugehörigkeit bestätigen?' });
        expect(within(dialog).getByRole('radio', { name: /^Mitglied/ })).toBeChecked();
        await user.click(within(dialog).getByRole('radio', { name: /^Admin/ }));
        await user.click(within(dialog).getByRole('button', { name: 'Bestätigen' }));
        expect(onAction).toHaveBeenCalledWith({ action: 'confirm', id: 'v1', role: 'admin' });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('Ablehnung bleibt im Dialog und nennt den Ausweg; unbekannte Gründe zeigen den allgemeinen Text', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn(async (): Promise<MembershipProblem | void> => 'last_admin');
        render(<Memberships data={DATEN} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: /^Entziehen\s?, Zugehörigkeit Person B/ }));
        const senden = () => within(screen.getByRole('dialog')).getByRole('button', { name: 'Entziehen' });
        await user.click(senden());
        expect(await screen.findByRole('alert')).toHaveTextContent('mindestens eine Admin-Person');
        onAction.mockResolvedValueOnce('neuer_grund' as MembershipProblem);
        await user.click(senden());
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Diese Änderung ist hier nicht möglich'));
        onAction.mockRejectedValueOnce(new Error('intern'));
        await user.click(senden());
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('nicht erreichbar'));
        expect(screen.getByRole('alert')).not.toHaveTextContent('intern');
    });

    it('Ladefehler zeigt keine alten Daten; Ausgang erhält den Fokus; Teile einzeln', () => {
        const { rerender } = render(<Memberships data={DATEN} loadProblem="unavailable" onAction={bereit()} />);
        expect(screen.queryByText('Person B')).toBeNull();
        rerender(<Memberships data={DATEN} sections={['members']} result="revoked" onAction={bereit()} />);
        expect(document.activeElement).toHaveTextContent('Zugehörigkeit entzogen.');
        expect(screen.queryByRole('heading', { name: /Offene Vorschläge/ })).toBeNull();
    });

    it('ohne blockierende Barrierefreiheitsfehler', async () => {
        const { container } = render(<Memberships data={DATEN} result="requested" onAction={bereit()} />);
        await expectAccessible(container, 'Memberships');
    });
});
