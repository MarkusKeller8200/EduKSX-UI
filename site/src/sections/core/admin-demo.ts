import type { AccountManagementData } from '../../../../src/components/account-management';
import type { ArchiveOffersData } from '../../../../src/components/archive-offers';
import type { DisclosureRequestsData } from '../../../../src/components/disclosure-requests';
import type { JobQueueData } from '../../../../src/components/job-queue';
import type { ModuleSettingsData } from '../../../../src/components/module-settings';
import type { RetentionPreviewData } from '../../../../src/components/retention-preview';
import type { RoleRequestsData } from '../../../../src/components/role-requests';
import type { RuntimeInfoData } from '../../../../src/components/runtime-info';
import type { SecurityLogData, SecurityLogPage, SecurityLogSubject } from '../../../../src/components/security-log';
import type { ServiceAccountsData } from '../../../../src/components/service-accounts';
import type { TrashListData } from '../../../../src/components/trash-list';
import type { AdminAccountHit } from '../../../../src/lib/admin-page';

/* Beispieldaten der Administrationsseiten zum Core (#495, #507, #514, #515, #516), auch für die Tests. Personen, Nummern und Werte sind
   erfunden, Zeiten fest, damit die Bilder gleich bleiben. */

const P = { muster: { id: 'p-1', name: 'Mia Muster' }, beispiel: { id: 'p-2', name: 'Ben Beispiel' }, probe: { id: 'p-3', name: 'Pia Probe' } };
export const PERSONEN: AdminAccountHit[] = Object.values(P).map((p) => ({ ...p, email: `${p.name.toLowerCase().replace(' ', '.')}@schule.example` }));
export const suchePerson = async (query: string) => PERSONEN.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(query.toLowerCase()));

export const LAUFZEIT: RuntimeInfoData = {
    versions: { module: { key: 'beispiel', version: '1.4.0' }, core: '0.22.0', php: '8.4.2', laravel: '12.44.0', database: '17.2' },
    stage: 'prod',
    drivers: { database: 'pgsql', cache: 'redis', queue: 'redis', session: 'database', mail: 'other', storage: 'local', log: 'stack' },
    switches: { debug: false, maintenance: false, config_cached: true, routes_cached: true, events_cached: true, opcache: true },
    migrations: { applied: 84, pending: [], last: '2027_03_02_100000_add_archive_offers' },
};

export const AUFTRAEGE: JobQueueData = {
    waiting: 3,
    failed: [
        { id: 'a-1', kind: 'SendInvitation', failed_at: '2027-03-16 08:00:00', error: 'TransportException', can_retry: true, can_discard: true },
        { id: 'a-2', kind: 'RunRetention', failed_at: '2027-03-15 02:10:00', error: 'QueryException', can_retry: true, can_discard: false },
    ],
    can: { manage: true },
};

export const LOESCHVORSCHAU: RetentionPreviewData = {
    enabled: true,
    days: 30,
    items: [
        { category: 'invitations', label: 'Offene Einladungen', deadline: '30 Tage nach dem Versand', active: true, count: 12, soon: '< 5', oldest_month: '2027-01' },
        { category: 'audit', label: 'Protokoll', deadline: '1 Jahr', active: true, count: 340, soon: 128, oldest_month: '2026-02' },
        { category: 'exports', label: 'Exporte', deadline: '7 Tage', active: false, count: '< 5', soon: 0, oldest_month: null },
    ],
    waiting: '< 5',
    complete: true,
};

export const PAPIERKORB: TrashListData = {
    items: [
        { kind: 'document', kind_label: 'Dokument', id: 'd-1', title: 'Merkblatt Veloabstellplätze', deleted_at: '2027-03-14T10:12:00Z', deleted_by: P.muster, purge_at: '2027-04-13T10:12:00Z', restricted: false },
        { kind: 'task', kind_label: 'Aufgabe', id: 't-1', title: 'Raumplan prüfen', deleted_at: '2027-03-12T14:00:00Z', deleted_by: { id: 'p-9', name: null }, purge_at: '2027-04-11T14:00:00Z', restricted: false },
        { kind: 'document', kind_label: 'Dokument', id: 'd-2', title: 'Protokoll Fachschaft', deleted_at: '2027-03-10T09:30:00Z', deleted_by: null, purge_at: null, restricted: true },
    ],
    kinds: [
        { key: 'document', label: 'Dokument' },
        { key: 'task', label: 'Aufgabe' },
    ],
    page: 1,
    more: false,
    days: 30,
    can: { restore: true },
};

export const ARCHIV: ArchiveOffersData = {
    items: [
        { id: 'o-1', kind: 'school_year', status: 'offered', records: 412, files: ['unterlagen.zip', 'verzeichnis.csv'], offered_at: '2027-01-10T08:00:00Z', reminded_at: '2027-02-09T08:00:00Z', reminder_count: 1, decided_at: null, decided_by: null },
        { id: 'o-2', kind: 'projects', status: 'not_archival', records: 18, files: [], offered_at: '2026-11-03T08:00:00Z', reminded_at: null, reminder_count: 0, decided_at: '2026-11-20T13:45:00Z', decided_by: P.beispiel },
    ],
    reminder_days: 30,
    decisions: { taken_over: 'Vom Archiv übernommen', not_archival: 'Nicht archivwürdig' },
    hint: 'Nach dem Entscheid löscht die Anwendung die Unterlagen. In Sicherungen bleiben sie, bis diese ablaufen. Ohne Entscheid wird nichts gelöscht.',
};

export const ROLLENANTRAEGE: RoleRequestsData = {
    items: [
        { id: 'r-1', person: P.probe, role: 'editor', scope: 'organization', valid_until: '2027-07-31T21:59:59Z', requested_by: P.muster, requested_at: '2027-03-15T09:00:00Z', expires_at: '2027-04-14T09:00:00Z', decided_at: null, status: 'pending', reason: 'deputy', can_approve: true, can_reject: true },
        { id: 'r-2', person: P.beispiel, role: 'admin', scope: 'organization', valid_until: null, requested_by: P.muster, requested_at: '2027-02-01T09:00:00Z', expires_at: '2027-03-03T09:00:00Z', decided_at: '2027-02-02T10:00:00Z', status: 'approved', reason: null, can_approve: false, can_reject: false },
        { id: 'r-3', person: null, role: 'editor', scope: 'organization', valid_until: null, requested_by: null, requested_at: '2027-01-05T09:00:00Z', expires_at: '2027-02-04T09:00:00Z', decided_at: null, status: 'expired', reason: null, can_approve: false, can_reject: false },
    ],
    roles: ['editor', 'admin'],
    reasons: { deputy: 'Stellvertretung', new_function: 'Neue Funktion', entry: 'Eintritt', handover: 'Übernahme einer Aufgabe', temporary: 'Befristete Aufgabe' },
    can: { request: true, confirm: true },
};

export const EINSTELLUNGEN: ModuleSettingsData = {
    items: [
        { key: 'comments', group: 'Allgemein', type: 'bool', label: 'Kommentare', hint: 'Mitglieder dürfen Beiträge kommentieren.', source: 'administration', locked_by: null, value: true, set: null },
        { key: 'idle', group: 'Anmeldung', type: 'int', label: 'Abmelden bei Leerlauf', min: 5, max: 30, unit: 'Minuten', source: 'default', locked_by: null, value: 30, set: null },
        { key: 'start', group: 'Allgemein', type: 'choice', label: 'Startseite', options: { overview: 'Übersicht', search: 'Suche' }, source: 'default', locked_by: null, value: 'overview', set: null },
        { key: 'contact', group: 'Allgemein', type: 'email', label: 'Kontakt für Rückfragen', hint: 'Eine Adresse der Organisation, nicht einer Person.', source: 'administration', locked_by: null, value: 'support@schule.example', set: null },
        { key: 'update_check', group: 'Betrieb', type: 'bool', label: 'Suche nach neuen Versionen', source: 'environment', locked_by: 'EDUKSX_UPDATE_CHECK', value: false, set: null },
        { key: 'service_key', group: 'Betrieb', type: 'secret', label: 'Schlüssel des Übersetzungsdienstes', source: 'administration', locked_by: null, value: null, set: true },
    ],
    changes: [
        { key: 'comments', label: 'Kommentare', account_id: 'p-1', account_name: 'Mia Muster', at: '2027-03-12T08:30:00Z', old: false, new: true },
        { key: 'contact', label: 'Kontakt für Rückfragen', account_id: 'p-2', at: '2027-03-01T15:10:00Z' },
    ],
};

export const KONTEN: AccountManagementData = {
    items: [
        { id: 'p-1', name: 'Mia Muster', email: 'mia.muster@schule.example', roles: ['Administration'], locked: false, lock_reason: null, second_factor: true, own: true },
        { id: 'p-2', name: 'Ben Beispiel', email: 'ben.beispiel@schule.example', roles: ['Redaktion'], locked: false, lock_reason: null, second_factor: true, own: false },
        { id: 'p-3', name: 'Pia Probe', email: 'pia.probe@schule.example', roles: [], locked: true, lock_reason: 'left', second_factor: false, own: false },
    ],
    pending_resets: [{ id: 'z-1', account_id: 'p-2', own_request: false, requested_at: '2027-03-15T09:00:00Z', expires_at: '2027-03-22T09:00:00Z' }],
    lock_reasons: { left: 'Austritt', suspicion: 'Verdacht auf Missbrauch', request: 'Auf eigenen Wunsch' },
    request_checks: { in_person: 'Persönlich', callback: 'Rückruf auf eine bekannte Nummer' },
    can: { lock: true, reset: true },
};

export const SERVICEKONTEN: ServiceAccountsData = {
    items: [
        {
            id: 's-1',
            name: 'Abgleich Stundenplan',
            purpose: 'Liest jede Nacht die Räume für den Stundenplan.',
            active: true,
            resting: false,
            scopes: ['rooms.read'],
            responsible: { ...P.muster, own: true },
            deputy: { ...P.beispiel, own: false },
            proposed: null,
            tokens: [
                { id: 'k-1', name: 'Server Stundenplan', prefix: 'edx_7Hq2', expires_at: '2036-06-30T10:00:00Z', last_used_at: '2027-03-16T01:00:00Z', revoked_at: null, usable: true },
                { id: 'k-0', name: 'Alter Server', prefix: 'edx_2Lm9', expires_at: '2026-12-31T10:00:00Z', last_used_at: null, revoked_at: '2026-10-01T08:00:00Z', usable: false },
            ],
        },
        { id: 's-2', name: 'Statistik', purpose: 'Zählt Anmeldungen für den Jahresbericht.', active: true, resting: true, scopes: [], responsible: null, deputy: null, proposed: { ...P.probe, own: false }, tokens: [] },
    ],
    proposals: [{ id: 's-3', name: 'Anzeige Eingangshalle', purpose: 'Zeigt die Termine des Tages.', scopes: ['events.read'] }],
    scopes: { 'rooms.read': 'Räume lesen', 'events.read': 'Termine lesen', 'events.write': 'Termine ändern' },
    max_days: 365,
};

export const SICHERHEIT: SecurityLogData = { purposes: ['incident', 'subject_access', 'supervision'], can: { export: true } };
export const AKTIONEN = { 'accounts.locked': 'Konto gesperrt', 'auth.mode_changed': 'Anmeldeart geändert', 'service.created': 'Servicekonto angelegt' };
export const ZIELE = { organization: 'Organisation', service_account: 'Servicekonto' };
const UUID = (n: number) => `01948a2c-0000-7000-8000-00000000000${n}`;
export const EINTRAEGE: SecurityLogPage = {
    entries: [
        { event_id: 'e-1', occurred_at: '2027-03-16T09:12:00Z', action: 'accounts.locked', category: 'accounts', actor_type: 'account', actor_id: UUID(1), target_type: 'account', target_id: UUID(2), result: 'ok' },
        { event_id: 'e-2', occurred_at: '2027-03-16T09:10:00Z', action: 'auth.mode_changed', category: 'auth', actor_type: 'account', actor_id: UUID(2), target_type: 'organization', target_id: 'org', result: 'denied' },
        { event_id: 'e-3', occurred_at: '2027-03-16T01:00:00Z', action: 'service.created', category: 'service', actor_type: 'console', actor_id: null, target_type: 'service_account', target_id: 's-1', result: 'ok' },
    ],
    page: 1,
    more: false,
};
export const AUSKUNFT_PERSON: SecurityLogSubject = {
    subject: {
        entries: [
            { occurred_at: '2027-03-16T09:12:00Z', action: 'accounts.locked', role: 'target', result: 'ok' },
            { occurred_at: '2027-03-16T09:10:00Z', action: 'auth.mode_changed', role: 'actor', result: 'denied', repeated: 3, last_at: '2027-03-16T09:11:00Z' },
        ],
        complete: true,
        unlinked: true,
        ambiguous: false,
        proposals: [],
    },
};

const GESUCH = { check: 'in_person', requested_by: P.muster, requested_at: '2027-03-15T09:00:00Z', confirmed_by: null, expires_at: '2027-04-14T09:00:00Z', decision: null, handover: null, can_release: false, can_reject: false, can_export: false, can_export_withheld: false, can_decide: false };
export const AUSKUNFT: DisclosureRequestsData = {
    items: [
        { ...GESUCH, id: 'g-1', person: P.probe, case: 'ISV-2027-0042', status: 'pending', can_release: true, can_reject: true },
        { ...GESUCH, id: 'g-2', person: P.beispiel, case: 'ISV-2027-0038', status: 'exported', confirmed_by: P.beispiel, can_export: true, can_decide: true },
        { ...GESUCH, id: 'g-3', person: { id: 'p-9', name: null }, case: 'ISV-2027-0011', status: 'closed', confirmed_by: P.beispiel, handover: 'registered' },
    ],
    checks: [
        { key: 'in_person', label: 'Persönlich oder mit Ausweis' },
        { key: 'callback', label: 'Rückruf auf eine bekannte Nummer' },
    ],
    decisions: { open: 'Nur der Teil «zur Herausgabe»', complete: 'Auch die zurückgehaltenen Angaben', refused: 'Keine Herausgabe' },
    handovers: { in_person: 'Persönlich', registered: 'Eingeschrieben', encrypted: 'Verschlüsselt' },
    hints: [
        'Die Identität prüfen Sie persönlich oder mit einem Rückruf auf eine bekannte Nummer. Ist die Person nicht bekannt, zeigt sie einen amtlichen Ausweis. Legen Sie keine Kopie davon ab.',
        'Gesuche einer Vertretung, z. B. eines Elternteils, bearbeiten Sie ausserhalb dieser Seite.',
        'Prüfen Sie die Datei vor der Herausgabe. Übergeben Sie sie persönlich, eingeschrieben oder verschlüsselt, nie mit gewöhnlicher E-Mail, und löschen Sie danach die Kopie auf Ihrem Gerät.',
    ],
};
