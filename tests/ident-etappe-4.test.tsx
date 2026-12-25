import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Invitations, type InvitationProblem, type InvitationsData } from '../src/experimental';
import { expectAccessible } from './a11y';

/* Einladungen (#255, EduKSX-Architektur EL1–EL13): erfundene Daten. */

const DATEN: InvitationsData = {
    organization: { name: 'Schule Beispiel' },
    can_invite: true,
    groups: [
        { id: 'teacher', name: 'Lehrperson' },
        { id: 'student', name: 'Schülerin, Schüler' },
        { id: 'guardian', name: 'Erziehungsberechtigte' },
    ],
    roles: [{ id: 'editor', name: 'Redaktion', module: 'EduKSX-Glossary' }],
    open: [{ id: 'e1', email: 'person-a@schule.example', group: 'Lehrperson', roles: [], sent_at: '2026-12-22', expires_at: '2027-01-05', invited_by: 'Person B', actions: ['revoke'] }],
    closed: [
        { id: 'c1', outcome: 'accepted', sent_at: '2026-12-12', closed_at: '2026-12-14', invited_by: 'Person B' },
        { id: 'c2', outcome: 'awaiting_confirmation', sent_at: '2026-12-11', closed_at: '2026-12-13', invited_by: 'Person B' },
    ],
};
const bereit = () => vi.fn(async (): Promise<InvitationProblem | void> => undefined);
const oeffnen = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: 'Person einladen' }));
    return screen.getByRole('dialog', { name: 'Person einladen' });
};

beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
        this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
        this.open = false;
    };
});

describe('Invitations (#255)', () => {
    it('verlangt Adresse, Gruppe und Bestätigung und setzt den Fokus auf den ersten Fehler', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<Invitations data={DATEN} onAction={onAction} />);
        const dialog = await oeffnen(user);
        const senden = within(dialog).getByRole('button', { name: 'Einladung senden' });
        const adresse = within(dialog).getByRole('textbox', { name: /E-Mail-Adresse/ });
        await user.type(adresse, 'person@');
        await user.click(senden);
        expect(adresse).toHaveFocus();
        expect(dialog).toHaveTextContent('Eine gültige E-Mail-Adresse eingeben.');
        await user.clear(adresse);
        await user.type(adresse, ' person-d@schule.example ');
        await user.click(senden);
        expect(within(dialog).getByRole('combobox')).toHaveFocus();
        await user.selectOptions(within(dialog).getByRole('combobox'), 'teacher');
        await user.click(senden);
        expect(within(dialog).getByRole('checkbox', { name: /keine Lernende/ })).toHaveFocus();
        expect(onAction).not.toHaveBeenCalled();
        await user.click(within(dialog).getByRole('checkbox', { name: /keine Lernende/ }));
        await user.click(within(dialog).getByRole('checkbox', { name: 'Redaktion, EduKSX-Glossary' }));
        await user.click(senden);
        await waitFor(() => expect(onAction).toHaveBeenCalledWith({ action: 'invite', email: 'person-d@schule.example', group: 'teacher', roles: ['editor'], no_pupil: true }));
    });

    it('bietet Lernende und Erziehungsberechtigte nie an, auch wenn die Daten sie nennen (EL7)', async () => {
        const user = userEvent.setup();
        render(<Invitations data={DATEN} onAction={bereit()} />);
        const dialog = await oeffnen(user);
        expect(within(dialog).getByRole('option', { name: 'Lehrperson' })).toBeInTheDocument();
        expect(within(dialog).queryByRole('option', { name: /Schüler|Erziehung/ })).toBeNull();
    });

    it('behält die Eingaben bei einer Ablehnung und beginnt nach dem Schliessen leer', async () => {
        const user = userEvent.setup();
        render(<Invitations data={DATEN} onAction={async () => 'already_invited'} />);
        const dialog = await oeffnen(user);
        await user.type(within(dialog).getByRole('textbox'), 'person-a@schule.example');
        await user.selectOptions(within(dialog).getByRole('combobox'), 'teacher');
        await user.click(within(dialog).getByRole('checkbox', { name: /keine Lernende/ }));
        await user.click(within(dialog).getByRole('button', { name: 'Einladung senden' }));
        expect(await within(dialog).findByText(/schon eine Einladung offen/)).toBeVisible();
        expect(within(dialog).getByRole('textbox')).toHaveValue('person-a@schule.example');
        await user.click(within(dialog).getByRole('button', { name: 'Abbrechen' }));
        const neu = await oeffnen(user);
        expect(within(neu).getByRole('textbox')).toHaveValue('');
        expect(neu).not.toHaveTextContent('schon eine Einladung offen');
    });

    it('widerruft nach Rückfrage', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<Invitations data={DATEN} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: /^Widerrufen\s?, Einladung für person-a@schule\.example/ }));
        const dialog = screen.getByRole('dialog', { name: 'Einladung widerrufen?' });
        expect(onAction).not.toHaveBeenCalled();
        expect(within(dialog).getByRole('button', { name: 'Widerrufen' })).toHaveClass('bg-destructive');
        await user.click(within(dialog).getByRole('button', { name: 'Widerrufen' }));
        await waitFor(() => expect(onAction).toHaveBeenCalledWith({ action: 'revoke', id: 'e1' }));
    });

    it('zeigt ohne Recht weder Einladen noch Widerrufen', () => {
        render(<Invitations data={{ ...DATEN, can_invite: false, open: [{ ...DATEN.open[0], actions: [] }] }} onAction={bereit()} />);
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('nennt den Ausgang und setzt den Fokus darauf', () => {
        const { rerender } = render(<Invitations data={DATEN} onAction={bereit()} />);
        expect(screen.getByText('wartet auf Bestätigung')).toBeVisible();
        rerender(<Invitations data={DATEN} onAction={bereit()} result="invited" />);
        expect(document.activeElement).toHaveTextContent('Einladung erstellt.');
    });

    it('ist barrierefrei, auch mit offenem Dialog und Fehlern', async () => {
        const user = userEvent.setup();
        const { container } = render(<Invitations data={DATEN} onAction={bereit()} />);
        await expectAccessible(container);
        const dialog = await oeffnen(user);
        await user.click(within(dialog).getByRole('button', { name: 'Einladung senden' }));
        await expectAccessible(container);
    });
});
