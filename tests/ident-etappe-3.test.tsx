import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AccessRequests, RoleMapping, type RoleMappingData, type RoleMappingEntry, type RoleMappingModule, type RoleMappingProblem } from '../src/experimental';
import { expectAccessible } from './a11y';

/* Rollen und Zuordnung (#255, EduKSX-Architektur VS2, GR2, GR3, GR6–GR8, FS4, EA1): erfundene Daten. */

const zuordnung = (z: Partial<RoleMappingEntry>): RoleMappingEntry => ({
    id: 'z1', function_role: 'Lehrperson', module_role: 'Redaktion', description: null, rights: ['Begriffe bearbeiten'], new_rights: [], access_only: false, needs_approval: false, state: 'proposed', actions: ['assign', 'omit'], ...z,
});
const daten = (entries: RoleMappingEntry[], modul: Partial<RoleMappingModule> = {}): RoleMappingData => ({
    organization: { name: 'Schule Beispiel' },
    modules: [{ id: 'glossary', name: 'EduKSX-Glossary', purpose: 'Begriffe pflegen', shared_data: ['Vorname', 'Name'], notice_ready: true, released_at: null, released_by: null, entries, ...modul }],
});
const bereit = () => vi.fn(async (): Promise<RoleMappingProblem | void> => undefined);
const knopf = () => screen.getByRole('button', { name: /^Freigeben.*Glossary/ });
/** Ausführlich ist die Wahl ein `fieldset` (group), kompakt eine `radiogroup` */
const gruppen = (name?: RegExp) => [...screen.queryAllByRole('group', { name }), ...screen.queryAllByRole('radiogroup', { name })];
const wahl = (gruppe: RegExp, name: RegExp) => within(gruppen(gruppe)[0]).getByRole('radio', { name });

beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
        this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
        this.open = false;
    };
});

describe.each(['detailed', 'compact'] as const)('RoleMapping (#255), %s', (variant) => {
    it('wählt bei Vorschlägen und neuen Rechten nichts vor', () => {
        render(<RoleMapping variant={variant} data={daten([zuordnung({}), zuordnung({ id: 'z2', function_role: 'Fachperson', state: 'assigned', new_rights: ['Veröffentlichen'] })])} onAction={bereit()} />);
        for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
        expect(knopf()).toBeDisabled();
    });

    it('nennt im Dialog Rechte und Angaben und verlangt die Bestätigung', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<RoleMapping variant={variant} data={daten([zuordnung({ new_rights: ['Veröffentlichen'] }), zuordnung({ id: 'z2', function_role: 'Fachperson', state: 'assigned' })])} onAction={onAction} />);
        await user.click(wahl(/Lehrperson/, /^Zuordnen/));
        await user.click(wahl(/Fachperson/, /^Weglassen/));
        await user.click(knopf());
        const dialog = screen.getByRole('dialog', { name: 'Zuordnung freigeben?' });
        expect(dialog).toHaveTextContent('Begriffe bearbeiten, Veröffentlichen');
        expect(dialog).toHaveTextContent('Vorname, Name');
        expect(dialog.textContent!.indexOf('Wird weggelassen')).toBeLessThan(dialog.textContent!.indexOf('Wird zugeordnet'));
        await user.click(within(dialog).getByRole('button', { name: 'Freigeben' }));
        expect(onAction).not.toHaveBeenCalled();
        expect(dialog).toHaveTextContent('Zum Freigeben dieses Feld ankreuzen.');
        await user.click(within(dialog).getByRole('checkbox'));
        await user.click(within(dialog).getByRole('button', { name: 'Freigeben' }));
        await waitFor(() => expect(onAction).toHaveBeenCalledWith({ module: 'glossary', decisions: [{ id: 'z1', decision: 'assign' }, { id: 'z2', decision: 'omit' }], staff_informed: true }));
    });

    it('fragt bei Zugangsrollen, dass keine Lernenden die Funktion haben (GR7)', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<RoleMapping variant={variant} data={daten([zuordnung({ access_only: true, rights: [] })])} onAction={onAction} />);
        await user.click(wahl(/Lehrperson/, /^Zuordnen/));
        await user.click(knopf());
        const dialog = screen.getByRole('dialog');
        const haken = within(dialog).getAllByRole('checkbox');
        expect(haken).toHaveLength(2);
        await user.click(haken[0]);
        await user.click(within(dialog).getByRole('button', { name: 'Freigeben' }));
        expect(onAction).not.toHaveBeenCalled();
        await user.click(haken[1]);
        await user.click(within(dialog).getByRole('button', { name: 'Freigeben' }));
        await waitFor(() => expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ staff_informed: true, no_pupils: true })));
    });

    it('lässt ohne Datenschutzhinweis nur das Weglassen zu, ohne Haken (GR3)', async () => {
        const user = userEvent.setup();
        const onAction = bereit();
        render(<RoleMapping variant={variant} data={daten([zuordnung({})], { notice_ready: false })} onAction={onAction} />);
        expect(screen.getByText('Datenschutzhinweis ergänzen')).toBeVisible();
        expect(screen.getAllByRole('radio')).toHaveLength(1);
        await user.click(wahl(/Lehrperson/, /^Weglassen/));
        await user.click(knopf());
        expect(screen.queryByRole('checkbox')).toBeNull();
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Freigeben' }));
        await waitFor(() => expect(onAction).toHaveBeenCalledWith({ module: 'glossary', decisions: [{ id: 'z1', decision: 'omit' }] }));
    });

    it('kündigt weitreichende Zuordnungen als Antrag an und bietet bei offenem Antrag nichts an (EA1)', async () => {
        const user = userEvent.setup();
        render(<RoleMapping variant={variant} data={daten([zuordnung({ needs_approval: true }), zuordnung({ id: 'z2', function_role: 'Fachperson', state: 'requested', actions: [] })])} onAction={bereit()} />);
        expect(screen.getByText('zweite Person nötig')).toBeVisible();
        expect(gruppen(/ergibt/)).toHaveLength(1);
        await user.click(wahl(/Lehrperson/, /^Zuordnen/));
        await user.click(knopf());
        expect(screen.getByRole('dialog')).toHaveTextContent('Wird ein Antrag');
        expect(screen.getByRole('dialog')).not.toHaveTextContent('Wird zugeordnet');
    });

    it('behält die Auswahl bei einer Ablehnung', async () => {
        const user = userEvent.setup();
        render(<RoleMapping variant={variant} data={daten([zuordnung({ state: 'assigned' })])} onAction={async () => 'changed'} />);
        await user.click(wahl(/Lehrperson/, /^Weglassen/));
        await user.click(knopf());
        const dialog = screen.getByRole('dialog');
        await user.click(within(dialog).getByRole('button', { name: 'Freigeben' }));
        expect(await within(dialog).findByText(/hat sich inzwischen geändert/)).toBeVisible();
        expect(wahl(/Lehrperson/, /^Weglassen/)).toBeChecked();
    });

    it('ist barrierefrei', async () => {
        const { container } = render(<RoleMapping variant={variant} data={daten([zuordnung({ new_rights: ['Veröffentlichen'] }), zuordnung({ id: 'z2', state: 'requested', actions: [] })])} onAction={bereit()} />);
        await expectAccessible(container);
    });
});

describe('RoleMapping, Darstellung', () => {
    it('kompakt: Einzelheiten sind zugeklappt, neue Rechte trotzdem angezeigt', async () => {
        const user = userEvent.setup();
        render(<RoleMapping variant="compact" data={daten([zuordnung({ state: 'assigned', new_rights: ['Veröffentlichen'] })])} onAction={bereit()} />);
        expect(screen.getByText('neue Rechte')).toBeVisible();
        expect(screen.getByText(/Begriffe bearbeiten/)).not.toBeVisible();
        const auf = screen.getByRole('button', { name: 'Einzelheiten: Lehrperson ergibt Redaktion' });
        expect(auf).toHaveAttribute('aria-expanded', 'false');
        await user.click(auf);
        expect(auf).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText(/Begriffe bearbeiten/)).toBeVisible();
    });

    it('ausführlich ist die Vorgabe und zeigt die Rechte gleich', () => {
        render(<RoleMapping data={daten([zuordnung({})])} onAction={bereit()} />);
        expect(screen.getByText(/Begriffe bearbeiten/)).toBeVisible();
        expect(screen.queryByRole('button', { name: /Einzelheiten/ })).toBeNull();
    });
});

describe('AccessRequests, Zuordnung als Antrag', () => {
    it('zeigt Funktion statt Person und keinen Zeitraum', async () => {
        const user = userEvent.setup();
        render(
            <AccessRequests
                data={{
                    organization: { name: 'Schule Beispiel' }, second_person_available: true,
                    requests: [{ id: 'a1', kind: 'mapping', person: 'Fachbereich Lernende', person_self: false, role: 'EduKSX-Registry: Personalien bearbeiten', description: null, scope: null, valid_from: null, valid_until: null, requested_by: 'Person B', requested_self: false, requested_at: '2026-12-22', expires_at: '2027-01-21', approve_from: null, holders: null, actions: ['approve', 'reject'] }],
                }}
                onAction={async () => undefined}
            />,
        );
        const karte = screen.getByRole('heading', { name: 'Fachbereich Lernende' }).closest('li')!;
        expect(karte).not.toHaveTextContent(/unbefristet/i);
        await user.click(within(karte).getByRole('button', { name: /^Bestätigen/ }));
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveTextContent('Funktion an der Schule');
        expect(dialog).toHaveTextContent('Alle Personen mit dieser Funktion erhalten danach die Rolle im Modul.');
        expect(dialog).not.toHaveTextContent(/unbefristet/i);
    });
});
