import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { RightsOverview, type RightsOverviewData } from '../src/experimental';
import { expectAccessible } from './a11y';

/* Rechteübersicht der Person (#262, EduKSX-Architektur RU1–RU8): erfundene Daten. */

const DATEN: RightsOverviewData = {
    session: 'full',
    organization: { name: 'Schule Beispiel' },
    basic_rights: ['Eigene Beiträge schreiben'],
    access_role: { name: 'Mitglied', description: 'Zugang ohne weitere Rechte' },
    roles: [
        { name: 'Redaktion', description: 'Prüft Beiträge', origin: 'ident', valid_from: '2026-08-01', valid_until: null, rights: ['Beiträge veröffentlichen'] },
        { name: 'Projektleitung', description: null, origin: 'local', valid_from: '2027-02-01', valid_until: '2027-07-31', rights: [] },
    ],
    inactive: [
        { name: 'Moderation', description: 'Moderiert Kommentare', reason: 'linked', since: '2026-12-23', valid_from: null, valid_until: null },
        { name: 'Stellvertretung', description: null, reason: 'expired', since: null, valid_from: null, valid_until: '2026-11-30' },
        { name: 'Archivpflege', description: null, reason: 'not_yet_valid', since: null, valid_from: '2027-08-01', valid_until: null },
    ],
    available: [{ name: 'Fachleitung', description: 'Betreut ein Fach' }],
    assigned_by: { office: 'ident', contact: { type: 'email', value: 'rechte@schule.example' } },
};

const block = (name: string) => screen.getByRole('region', { name });
const rolle = (name: string) => screen.getByText(name, { selector: 'span.font-semibold' }).closest('li')!;

afterEach(() => document.documentElement.classList.remove('dark'));

describe('RightsOverview (#262)', () => {
    it('trennt eigene, nicht wirksame und weitere Rollen; Zustand als Text', () => {
        render(<RightsOverview data={DATEN} />);
        expect(within(block('Eigene Rollen')).getAllByText('zugewiesen')).toHaveLength(2);
        expect(block('Eigene Rollen')).not.toHaveTextContent('Moderation');
        expect(within(block('Nicht wirksame Rollen')).getByText('ruht')).toBeInTheDocument();
        expect(within(block('Weitere Rollen in diesem Modul')).getByText('nicht zugewiesen')).toBeInTheDocument();
        expect(screen.getByText('Schule Beispiel')).toBeInTheDocument();
        expect(block('Grundrechte')).toHaveTextContent('Zugangsrolle: Mitglied');
    });

    it('Herkunft, Gültigkeit, Grund und Datum', () => {
        render(<RightsOverview data={DATEN} />);
        expect(rolle('Redaktion')).toHaveTextContent('Aus Ident, über die Funktion an der Schule · Gültig ab 01.08.2026, unbefristet');
        expect(rolle('Projektleitung')).toHaveTextContent('In diesem Modul vergeben · Gültig vom 01.02.2027 bis 31.07.2027');
        expect(rolle('Moderation')).toHaveTextContent('Ruht seit 23.12.2026. Das Konto ist mit Ident verknüpft.');
        expect(rolle('Stellvertretung')).toHaveTextContent('War gültig bis 30.11.2026');
        expect(rolle('Archivpflege')).toHaveTextContent('Gültig ab 01.08.2027');
    });

    it('Rechte nur bei eigenen Rollen, mit Tastatur aufklappbar, Knopf nennt die Rolle', async () => {
        const user = userEvent.setup();
        render(<RightsOverview data={DATEN} />);
        const knopf = screen.getByRole('button', { name: 'Rechte (1), Rolle Redaktion' });
        expect(screen.getAllByRole('button')).toEqual([knopf]);
        expect(screen.getByText('Beiträge veröffentlichen')).not.toBeVisible();
        await user.tab();
        expect(knopf).toHaveFocus();
        await user.keyboard('{Enter}');
        expect(screen.getByText('Beiträge veröffentlichen')).toBeVisible();
    });

    it('ausgegraute Rollen nennen die Stelle und den Kontakt', () => {
        const { rerender } = render(<RightsOverview data={DATEN} />);
        expect(rolle('Fachleitung')).toHaveTextContent('Vergeben durch: Rechteverwaltung der Schule');
        expect(screen.getByRole('link', { name: 'rechte@schule.example' })).toHaveAttribute('href', 'mailto:rechte@schule.example');
        rerender(<RightsOverview data={{ ...DATEN, assigned_by: { office: 'module', contact: { type: 'url', value: 'https://schule.example/rechte' } } }} />);
        expect(rolle('Fachleitung')).toHaveTextContent('Rechteverwaltung in diesem Modul');
        expect(screen.getByRole('link', { name: 'Kontaktseite der Stelle' })).toHaveAttribute('href', 'https://schule.example/rechte');
    });

    it('nennt bei im Modul vergebbaren Rollen zusätzlich die Verwaltung des Moduls (#267, RU6)', () => {
        const available = [{ name: 'Fachleitung', description: null, in_module: true }, { name: 'Lektorat', description: null }];
        const { rerender } = render(<RightsOverview data={{ ...DATEN, available }} />);
        expect(rolle('Fachleitung')).toHaveTextContent('Vergeben durch: Rechteverwaltung der Schule, auch durch die Verwaltung dieses Moduls');
        expect(rolle('Lektorat')).not.toHaveTextContent('auch durch');
        rerender(<RightsOverview data={{ ...DATEN, available, assigned_by: { office: 'module', contact: null } }} />);
        expect(rolle('Fachleitung')).not.toHaveTextContent('auch durch');
    });

    it.each([
        { type: 'url', value: 'javascript:alert(1)' },
        { type: 'url', value: 'http://schule.example' },
        { type: 'url', value: 'kein link' },
        { type: 'email', value: 'kein link' },
    ] as const)('zeigt keine unzulässige Kontaktangabe: $value', (contact) => {
        render(<RightsOverview data={{ ...DATEN, assigned_by: { office: 'ident', contact } }} />);
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(screen.queryByText(/Kontakt/)).not.toBeInTheDocument();
    });

    it('Zusätze in der Mailadresse werden nicht zu Feldern der Mail', () => {
        render(<RightsOverview data={{ ...DATEN, assigned_by: { office: 'ident', contact: { type: 'email', value: 'rechte@schule.example?bcc=x' } } }} />);
        expect(screen.getByRole('link').getAttribute('href')).not.toContain('?');
    });

    it('leere Blöcke fehlen ganz, ohne Hinweis auf weitere Rollen', () => {
        render(<RightsOverview data={{ ...DATEN, roles: [], inactive: [], available: [], assigned_by: null }} />);
        expect(screen.getByText(/keine Rolle zugewiesen/)).toBeInTheDocument();
        expect(screen.getAllByRole('region')).toHaveLength(2);
    });

    it('lokale Sitzung eines verknüpften Kontos: nur Hinweis und Grundrechte (RU3)', () => {
        render(<RightsOverview data={{ ...DATEN, session: 'local_linked' }} identLoginHref="/anmelden/ident" />);
        expect(screen.getAllByRole('region')).toEqual([block('Grundrechte')]);
        expect(screen.getByRole('link', { name: 'Über Ident anmelden' })).toHaveAttribute('href', '/anmelden/ident');
        for (const text of ['Schule Beispiel', 'Mitglied', 'Redaktion', 'Moderation', 'Fachleitung']) expect(document.body).not.toHaveTextContent(text);
    });

    it('im Modul vergeben und im Modul ausgesetzt (#264, VM12)', () => {
        const daten: RightsOverviewData = {
            ...DATEN,
            roles: [{ ...DATEN.roles[0], name: 'Bildpflege', origin: 'module', valid_until: '2027-07-31' }],
            inactive: [],
            suspended: [{ name: 'Kursleitung', description: null, since: '2027-01-04', until: '2027-01-29' }],
        };
        const { rerender } = render(<RightsOverview data={daten} />);
        expect(rolle('Bildpflege')).toHaveTextContent('Im Modul vergeben, gespeichert in Ident · Gültig vom 01.08.2026 bis 31.07.2027');
        expect(block('Eigene Rollen')).not.toHaveTextContent('Kursleitung');
        const ausgesetzt = within(block('Nicht wirksame Rollen')).getByRole('listitem');
        expect(ausgesetzt).toHaveTextContent('im Modul ausgesetzt');
        expect(ausgesetzt).toHaveTextContent('Ausgesetzt seit 04.01.2027 bis 29.01.2027. Danach gilt die Rolle wieder.');
        expect(ausgesetzt).toHaveTextContent('Auskunft gibt die Rechteverwaltung der Schule: rechte@schule.example');
        expect(ausgesetzt).not.toHaveTextContent('Grund');
        rerender(<RightsOverview data={{ ...daten, session: 'local_linked' }} />);
        expect(document.body).not.toHaveTextContent('Kursleitung');
    });

    it('unbekannte Werte erscheinen nie als technischer Schlüssel', () => {
        const fremd = {
            ...DATEN,
            roles: [{ ...DATEN.roles[0], origin: 'new_origin' }],
            inactive: [{ ...DATEN.inactive[0], reason: 'new_reason' }],
            assigned_by: { office: 'new_office', contact: null },
        } as unknown as RightsOverviewData;
        render(<RightsOverview data={fremd} />);
        expect(rolle('Moderation')).toHaveTextContent('nicht wirksam');
        expect(document.body.textContent).not.toMatch(/new_/);
    });

    it('axe ohne Befund, hell und dunkel', async () => {
        const { container } = render(<RightsOverview data={DATEN} />);
        await expectAccessible(container, 'Rechteübersicht hell');
        document.documentElement.classList.add('dark');
        await expectAccessible(container, 'Rechteübersicht dunkel');
    });
});
