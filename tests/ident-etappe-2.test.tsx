import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AccessRequests, AccessReview, type AccessRequest, type AccessRequestProblem, type AccessRequestsData, type AccessReviewData, type AccessReviewProblem, type ReviewItem } from '../src/experimental';
import { expectAccessible } from './a11y';

/* Anträge mit zweiter Person und Überprüfung (#255, EduKSX-Architektur VS8, VS9, HI4): erfundene Daten. */

const antrag = (a: Partial<AccessRequest>): AccessRequest => ({
    id: 'a1', kind: 'assign', person: 'Person C', person_self: false, role: 'Schulverwaltung', description: null, scope: 'Schulhaus Muster', valid_from: null, valid_until: '2027-07-31', requested_by: 'Person B', requested_self: false,
    requested_at: '2026-12-22', expires_at: '2027-01-21', approve_from: null, holders: null, actions: ['approve', 'reject', 'withdraw'], ...a,
});
const antraege = (...requests: AccessRequest[]): AccessRequestsData => ({ organization: { name: 'Schule Beispiel' }, second_person_available: true, requests });
const zuweisung = (z: Partial<ReviewItem>): ReviewItem => ({
    id: 'z1', kind: 'role', name: 'Redaktion', description: null, scope: null, privileged: false, valid_from: '2026-08-17', valid_until: null, granted_by: 'Person A', state: 'open', decided_by: null, decided_at: null,
    blocked_from: '2027-03-02', extends_to: null, actions: ['confirm', 'decline'], ...z,
});
const PRUEFUNG: AccessReviewData = {
    organization: { name: 'Schule Beispiel' },
    due_at: '2027-01-31',
    progress: { decided: 1, total: 4 },
    people: [
        { id: 'p1', name: 'Person A', self: true, items: [zuweisung({ id: 'z0', name: 'Admin' })] },
        { id: 'p2', name: 'Person B', self: false, items: [zuweisung({}), zuweisung({ id: 'z2', name: 'Moderation', state: 'confirmed', decided_by: 'Person C', decided_at: '2026-12-21' })] },
    ],
};
const karte = (name: string) => screen.getByRole('heading', { name }).closest('li')!;

beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
        this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
        this.open = false;
    };
});

describe('Fokus nach einem Schritt', () => {
    it('liegt auf dem Ausgang, auch wenn der Knopf mit dem Eintrag verschwindet', async () => {
        const user = userEvent.setup();
        function Seite() {
            const [fertig, setFertig] = useState(false);
            return <AccessRequests data={fertig ? antraege() : antraege(antrag({}))} result={fertig ? 'approved' : null} onAction={async () => setFertig(true)} />;
        }
        render(<Seite />);
        await user.click(screen.getByRole('button', { name: /^Bestätigen/ }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Bestätigen' }));
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^(Erfolg: ?)?Antrag bestätigt\./));
    });
});

describe('AccessRequests (#255)', () => {
    const bereit = () => vi.fn(async (): Promise<AccessRequestProblem | void> => undefined);

    it('entscheidet nie über den eigenen Antrag oder das eigene Konto, auch wenn die Daten es nennen', () => {
        render(<AccessRequests data={antraege(antrag({ person: 'Person X', requested_self: true }), antrag({ id: 'a2', person: 'Person Y', person_self: true }), antrag({ id: 'a3' }))} onAction={bereit()} />);
        expect(within(karte('Person X')).getAllByRole('button').map((b) => b.textContent)).toEqual([expect.stringMatching(/^Zurückziehen/)]);
        expect(within(karte('Person Y')).queryByRole('button')).toBeNull();
        expect(within(karte('Person C')).getAllByRole('button')).toHaveLength(2);
        expect(screen.getByRole('heading', { name: 'Zu entscheiden (1)' })).toBeVisible();
        expect(screen.getByRole('heading', { name: 'Warten auf eine andere Person (2)' })).toBeVisible();
    });

    it('verlangt bei Rollen mit `holders` die Bestätigung, dass es eine andere Person ist', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<AccessRequests data={antraege(antrag({ holders: ['Person E'] }))} onAction={onAction} />);
        await user.click(screen.getByRole('button', { name: /^Bestätigen\s?, Antrag für Person C: Schulverwaltung/ }));
        const dialog = screen.getByRole('dialog', { name: 'Antrag bestätigen?' });
        expect(dialog).toHaveTextContent('Person E');
        await user.click(within(dialog).getByRole('button', { name: 'Bestätigen' }));
        expect(onAction).not.toHaveBeenCalled();
        expect(dialog).toHaveTextContent('Zum Bestätigen dieses Feld ankreuzen.');
        await user.click(within(dialog).getByRole('checkbox'));
        await user.click(within(dialog).getByRole('button', { name: 'Bestätigen' }));
        expect(onAction).toHaveBeenCalledWith({ action: 'approve', id: 'a1', different_person: true });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('Ablehnung bleibt im Dialog, ohne technischen Grund; Wartefrist und fehlende zweite Person sind genannt', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn(async (): Promise<AccessRequestProblem | void> => 'same_person');
        render(<AccessRequests data={{ ...antraege(antrag({ approve_from: '2026-12-29', actions: ['reject'] })), second_person_available: false }} onAction={onAction} />);
        expect(screen.getByText('Zweite Person fehlt')).toBeVisible();
        expect(karte('Person C')).toHaveTextContent('Bestätigen möglich ab 29.12.2026');
        await user.click(screen.getByRole('button', { name: /^Ablehnen/ }));
        const senden = () => within(screen.getByRole('dialog')).getByRole('button', { name: 'Ablehnen' });
        await user.click(senden());
        expect(await screen.findByRole('alert')).toHaveTextContent('eine andere Person entscheiden');
        onAction.mockRejectedValueOnce(new Error('intern'));
        await user.click(senden());
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('nicht erreichbar'));
        expect(screen.getByRole('alert')).not.toHaveTextContent('intern');
    });

    it('Ladefehler zeigt keine alten Daten; Ausgang erhält den Fokus; barrierefrei', async () => {
        const { container, rerender } = render(<AccessRequests data={antraege(antrag({}))} loadProblem="unavailable" onAction={bereit()} />);
        expect(screen.queryByText('Person C')).toBeNull();
        rerender(<AccessRequests data={antraege(antrag({}), antrag({ id: 'a2', kind: 'admin', role: null }))} result="approved" onAction={bereit()} />);
        expect(document.activeElement).toHaveTextContent('Antrag bestätigt.');
        await expectAccessible(container, 'AccessRequests');
    });
});

describe('AccessReview (#255)', () => {
    const bereit = () => vi.fn(async (): Promise<AccessReviewProblem | void> => undefined);
    const wahl = (gruppe: RegExp, name: RegExp) => within(screen.getByRole('group', { name: gruppe })).getByRole('radio', { name });

    it('wählt nichts vor, bietet kein «Alle bestätigen» und nie die eigene Person an', () => {
        render(<AccessReview data={PRUEFUNG} onAction={bereit()} />);
        expect(wahl(/Person B, Redaktion/, /^Bestätigen/)).not.toBeChecked();
        expect(wahl(/Person B, Redaktion/, /^Nicht bestätigen/)).not.toBeChecked();
        expect(wahl(/Person B, Moderation/, /^Bestätigen/)).toBeChecked();
        expect(within(karte('Person A')).queryByRole('radio')).toBeNull();
        expect(screen.queryByRole('button', { name: /alle/i })).toBeNull();
        expect(screen.getByRole('button', { name: 'Entscheide speichern' })).toBeDisabled();
        expect(karte('Person B')).toHaveTextContent('Ohne Bestätigung gesperrt ab02.03.2027');
    });

    it('sendet nur neue Entscheide, zusammen und nach einer Übersicht', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<AccessReview data={PRUEFUNG} onAction={onAction} />);
        await user.click(wahl(/Person B, Redaktion/, /^Nicht bestätigen/));
        await user.click(wahl(/Person B, Moderation/, /^Nicht bestätigen/));
        await user.click(wahl(/Person B, Moderation/, /^Bestätigen/));
        expect(screen.getByRole('status')).toHaveTextContent('Ausgewählt: 1.');
        await user.click(screen.getByRole('button', { name: 'Entscheide speichern' }));
        const dialog = screen.getByRole('dialog', { name: 'Entscheide speichern?' });
        expect(dialog).toHaveTextContent('Nicht bestätigt (1)Person B: Redaktion');
        await user.click(within(dialog).getByRole('button', { name: 'Entscheide speichern' }));
        expect(onAction).toHaveBeenCalledWith([{ id: 'z1', decision: 'decline' }]);
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(screen.getByRole('status')).toHaveTextContent('Noch nichts ausgewählt.');
    });

    it('Abgewiesen: Dialog und Auswahl bleiben; nach einem Seitenwechsel geht nichts Unsichtbares mit', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn(async (): Promise<AccessReviewProblem | void> => 'last_admin');
        const { rerender } = render(<AccessReview data={PRUEFUNG} onAction={onAction} />);
        await user.click(wahl(/Person B, Redaktion/, /^Nicht bestätigen/));
        await user.click(screen.getByRole('button', { name: 'Entscheide speichern' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Entscheide speichern' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('mindestens eine Admin-Person');
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Abbrechen' }));
        expect(wahl(/Person B, Redaktion/, /^Nicht bestätigen/)).toBeChecked();
        rerender(<AccessReview data={{ ...PRUEFUNG, people: [{ id: 'p3', name: 'Person D', self: false, items: [zuweisung({ id: 'z8' })] }] }} onAction={onAction} />);
        expect(screen.getByRole('button', { name: 'Entscheide speichern' })).toBeDisabled();
    });

    it('Ladefehler, keine Überprüfung fällig, Ausgang mit Fokus; barrierefrei', async () => {
        const { container, rerender } = render(<AccessReview data={PRUEFUNG} loadProblem="unavailable" onAction={bereit()} />);
        expect(screen.queryByText('Person B')).toBeNull();
        rerender(<AccessReview data={{ ...PRUEFUNG, due_at: null }} onAction={bereit()} />);
        expect(screen.getByText('Keine Überprüfung fällig')).toBeVisible();
        rerender(<AccessReview data={PRUEFUNG} result="saved" onAction={bereit()} />);
        expect(document.activeElement).toHaveTextContent('Entscheide gespeichert.');
        await expectAccessible(container, 'AccessReview');
    });
});
