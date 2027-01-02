import { useState, type ReactNode } from 'react';
import { ArchiveOffers } from '../../../../src/components/archive-offers';
import { DisclosureRequests } from '../../../../src/components/disclosure-requests';
import { JobQueue } from '../../../../src/components/job-queue';
import { RetentionPreview } from '../../../../src/components/retention-preview';
import { RoleRequests } from '../../../../src/components/role-requests';
import { RuntimeInfo } from '../../../../src/components/runtime-info';
import { SecurityLogView } from '../../../../src/components/security-log';
import { ServiceAccounts } from '../../../../src/components/service-accounts';
import { TrashList } from '../../../../src/components/trash-list';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { AKTIONEN, ARCHIV, AUFTRAEGE, AUSKUNFT, AUSKUNFT_PERSON, EINTRAEGE, LAUFZEIT, LOESCHVORSCHAU, PAPIERKORB, PERSONEN, ROLLENANTRAEGE, SERVICEKONTEN, SICHERHEIT, suchePerson, ZIELE } from './admin-demo';
import { Verbindlichkeit } from './verbindlichkeit';

/* Administrationsseiten zum Core: Beispiele zum Bedienen. Alles bleibt im Browser, es gibt keinen Server und keine Datei. */

function Seite({ children, code, pruefen }: { children: ReactNode; code: string; pruefen: string[] }) {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="freiwillig" />
                    {children}
                </div>
            }
            code={code}
            pruefen={pruefen}
        />
    );
}
const KEINE_DATEI = { problem: 'Im Beispiel gibt es keine Datei. Im Modul lädt sie hier herunter.' };

export function CoreLaufzeitSeite() {
    return (
        <Seite
            code={`
import { RuntimeInfo } from '@eduksx/ui/experimental';

// Seite «Laufzeit» aus EduKSX-Core ab 0.22.0, Prop runtime
<RuntimeInfo data={runtime} />
`}
            pruefen={['Nur Versionen, Arten und Schalter: keine Hostnamen, Pfade oder Zugangsdaten', 'Eingeschaltete Fehleranzeige und ausstehende Migrationen fallen auf']}
        >
            <Example label="Alles in Ordnung">
                <RuntimeInfo data={LAUFZEIT} />
            </Example>
            <Example label="Fehleranzeige eingeschaltet, Migrationen ausstehend">
                <RuntimeInfo data={{ ...LAUFZEIT, switches: { ...LAUFZEIT.switches, debug: true }, migrations: { applied: 83, pending: ['2027_03_02_100000_add_archive_offers'], last: '2027_02_11_090000_add_trash' } }} />
            </Example>
            <Example label="Nicht verfügbar">
                <RuntimeInfo data={null} loadProblem onReload={() => undefined} />
            </Example>
        </Seite>
    );
}

export function CoreAuftraegeSeite() {
    const [daten, setDaten] = useState(AUFTRAEGE);
    return (
        <Seite
            code={`
import { JobQueue } from '@eduksx/ui/experimental';

// Jeder Schritt geht an den Core; ein fester Fehlertext (422) kommt als { problem } zurück
<JobQueue
    data={queue}
    kindLabels={{ SendInvitation: 'Einladung senden' }}
    onStep={({ step, id }) => senden(\`/admin/warteschlange/\${step}\`, { id })}
/>
`}
            pruefen={['Nur die Art des Auftrags und die Fehlerklasse, nie der Inhalt', 'Löschaufträge lassen sich wiederholen, aber nicht verwerfen', 'Beide Schritte fragen nach']}
        >
            <Example label="Zum Bedienen">
                <JobQueue
                    data={daten}
                    kindLabels={{ SendInvitation: 'Einladung senden', RunRetention: 'Löschlauf' }}
                    onStep={async ({ step, id }) => setDaten((d) => ({ ...d, waiting: (d.waiting ?? 0) + (step === 'retry' ? 1 : 0), failed: d.failed.filter((f) => f.id !== id) }))}
                />
            </Example>
            <Example label="Nur ansehen, Warteschlange nicht erreichbar">
                <JobQueue data={{ ...AUFTRAEGE, waiting: null, can: { manage: false } }} kindLabels={{ SendInvitation: 'Einladung senden', RunRetention: 'Löschlauf' }} onStep={async () => undefined} />
            </Example>
        </Seite>
    );
}

export function CoreLoeschvorschauSeite() {
    return (
        <Seite
            code={`
import { RetentionPreview } from '@eduksx/ui/experimental';

// Seite «Löschfristen» aus EduKSX-Core. Kleine Zahlen kommen schon als «< 5» an, nicht im Browser rechnen
<RetentionPreview data={retention} />
`}
            pruefen={['Nur Anzahlen, keine Namen; 1 bis 4 stehen als «< 5»', 'Keine Summe und keine Sortierung nach Anzahl, damit sich nichts zurückrechnen lässt', 'Ausgeschalteter Löschlauf und unvollständige Zahlen stehen oben']}
        >
            <Example label="Eingeschaltet">
                <RetentionPreview data={LOESCHVORSCHAU} />
            </Example>
            <Example label="Löschlauf ausgeschaltet, unvollständig">
                <RetentionPreview data={{ ...LOESCHVORSCHAU, enabled: false, complete: false, items: LOESCHVORSCHAU.items.slice(0, 1) }} />
            </Example>
        </Seite>
    );
}

export function CorePapierkorbSeite() {
    const [art, setArt] = useState('');
    const [weg, setWeg] = useState<string[]>([]);
    return (
        <Seite
            code={`
import { TrashList } from '@eduksx/ui/experimental';

// Titel nie in die Adresse oder ins Protokoll schreiben
<TrashList data={trash} kind={art} onQuery={laden} onStep={({ kind, id }) => senden('/admin/papierkorb/restore', { kind, id })} />
`}
            pruefen={['Ohne Recht steht kein Knopf da', 'Ein gesperrter Eintrag sagt nur «zurzeit nicht möglich», nie warum', 'Es gibt kein endgültiges Löschen von Hand']}
        >
            <Example label="Zum Bedienen">
                <TrashList data={{ ...PAPIERKORB, items: PAPIERKORB.items.filter((e) => (!art || e.kind === art) && !weg.includes(e.id)) }} kind={art} onQuery={(q) => setArt(q.kind)} onStep={async ({ id }) => setWeg((w) => [...w, id])} />
            </Example>
            <Example label="Leer">
                <TrashList data={{ ...PAPIERKORB, items: [], kinds: [] }} onQuery={() => undefined} onStep={async () => undefined} />
            </Example>
        </Seite>
    );
}

export function CoreArchivSeite() {
    const [daten, setDaten] = useState(ARCHIV);
    return (
        <Seite
            code={`
import { ArchiveOffers } from '@eduksx/ui/experimental';

<ArchiveOffers
    data={archive}
    kindLabels={{ school_year: 'Unterlagen eines Schuljahrs' }}
    onStep={(s) => (s.step === 'file' ? dateiLaden(s) : senden('/admin/archiv/decide', s))}
/>
`}
            pruefen={['Die Rückfrage nennt das Löschen und die Sicherungen', 'Kein Freitextfeld zum Entscheid', 'Ohne Entscheid wird nichts gelöscht']}
        >
            <Example label="Zum Bedienen">
                <ArchiveOffers
                    data={daten}
                    kindLabels={{ school_year: 'Unterlagen eines Schuljahrs', projects: 'Projektunterlagen' }}
                    onStep={async (s) => {
                        if (s.step === 'file') return KEINE_DATEI;
                        setDaten((d) => ({ ...d, items: d.items.map((o) => (o.id === s.id ? { ...o, status: s.decision as 'taken_over', files: [], decided_at: '2027-03-16T10:00:00Z', decided_by: PERSONEN[0] } : o)) }));
                    }}
                />
            </Example>
        </Seite>
    );
}

export function CoreRollenantraegeSeite() {
    const [daten, setDaten] = useState(ROLLENANTRAEGE);
    return (
        <Seite
            code={`
import { RoleRequests } from '@eduksx/ui/experimental';

<RoleRequests
    data={role_requests}
    roleLabels={{ editor: 'Redaktion', admin: 'Administration' }}
    onFindAccount={personSuchen}   // eigene Organisation, ab drei Zeichen, höchstens 20
    onStep={(s) => senden(\`/admin/rollenantraege/\${s.step}\`, s)}
/>
`}
            pruefen={['Bestätigen kann nur eine andere Person als jene, die den Antrag gestellt hat', 'Der Grund steht nur da, solange der Antrag offen ist', 'Personensuche erst ab drei Zeichen und auf Knopfdruck']}
        >
            <Example label="Zum Bedienen (Suche nach «schule»)">
                <RoleRequests
                    data={daten}
                    roleLabels={{ editor: 'Redaktion', admin: 'Administration' }}
                    onFindAccount={suchePerson}
                    onStep={async (s) =>
                        setDaten((d) =>
                            s.step === 'request'
                                ? { ...d, items: [{ ...ROLLENANTRAEGE.items[0], id: `r-${d.items.length + 1}`, person: PERSONEN.find((p) => p.id === s.account) ?? null, role: s.role, reason: s.reason, valid_until: null, can_approve: false }, ...d.items] }
                                : { ...d, items: d.items.map((r) => (r.id === s.id ? { ...r, status: s.step === 'approve' ? 'approved' : 'rejected', reason: null, can_approve: false, can_reject: false, decided_at: '2027-03-16T10:00:00Z' } : r)) },
                        )
                    }
                />
            </Example>
        </Seite>
    );
}

export function CoreServicekontenSeite() {
    const [daten, setDaten] = useState(SERVICEKONTEN);
    const konto = (id: string, neu: (k: (typeof daten)['items'][number]) => Partial<(typeof daten)['items'][number]>) => setDaten((d) => ({ ...d, items: d.items.map((k) => (k.id === id ? { ...k, ...neu(k) } : k)) }));
    return (
        <Seite
            code={`
import { ServiceAccounts } from '@eduksx/ui/experimental';

// Der Klartext eines Tokens steht nur in der Antwort auf token und rotate, nie in den Seitendaten
<ServiceAccounts
    data={service_accounts}
    onFindAccount={personSuchen}
    onStep={async (s) => {
        const { result } = await senden(\`/admin/servicekonten/\${s.step}\`, s);
        return { result };
    }}
/>
`}
            pruefen={['Das Token erscheint genau einmal; Schliessen ohne Kopieren warnt', 'Name und Zweck weisen auf «keine Personennamen» hin', 'Widerrufen und Sperren fragen nach und sagen, was danach nicht mehr geht', 'Wer Verantwortung übernimmt, erfährt vorher, dass alle Token widerrufen werden']}
        >
            <Example label="Zum Bedienen (Token und Personen sind erfunden)">
                <ServiceAccounts
                    data={daten}
                    onFindAccount={suchePerson}
                    onStep={async (s) => {
                        if (s.step === 'token' || s.step === 'rotate') return { result: { token: { id: 'k-neu', plain: 'edx_beispiel_kein_echtes_token', expires_at: '2036-06-30T10:00:00Z' } } };
                        if (s.step === 'create') setDaten((d) => ({ ...d, items: [...d.items, { ...SERVICEKONTEN.items[0], id: `s-${d.items.length + 10}`, name: s.name, purpose: s.purpose, scopes: s.scopes, deputy: null, tokens: [] }] }));
                        if (s.step === 'scopes') konto(s.id, () => ({ scopes: s.scopes }));
                        if (s.step === 'enable' || s.step === 'disable') konto(s.id, () => ({ active: s.step === 'enable' }));
                        if (s.step === 'deputy-remove') konto(s.id, () => ({ deputy: null }));
                        if (s.step === 'responsible' || s.step === 'deputy') konto(s.id, () => ({ proposed: { ...PERSONEN.find((p) => p.id === s.account)!, own: false } }));
                        if (s.step === 'revoke') setDaten((d) => ({ ...d, items: d.items.map((k) => ({ ...k, tokens: k.tokens.map((t) => (t.id === s.id ? { ...t, revoked_at: '2027-03-16T10:00:00Z', usable: false } : t)) })) }));
                        if (s.step === 'accept') setDaten((d) => ({ ...d, proposals: d.proposals.filter((p) => p.id !== s.id) }));
                    }}
                />
            </Example>
            <Example label="Leer, ohne Personensuche">
                <ServiceAccounts data={{ ...SERVICEKONTEN, items: [], proposals: [] }} onStep={async () => undefined} />
            </Example>
        </Seite>
    );
}

export function CoreSicherheitsprotokollSeite() {
    return (
        <Seite
            code={`
import { SecurityLogView } from '@eduksx/ui/experimental';

// Zweck und Geschäftsnummer gehen mit jedem Schritt mit. Per POST senden, nie in die Adresse schreiben
<SecurityLogView
    data={security_log}
    actionLabels={{ 'accounts.locked': 'Konto gesperrt' }}
    onFindAccount={personSuchen}
    onStep={(s) => (s.step === 'export' ? dateiLaden(s) : senden(\`/admin/sicherheitsprotokoll/\${s.step}\`, s))}
/>
`}
            pruefen={['Ohne Zweck und Geschäftsnummer erscheint kein Eintrag', 'Personen stehen als «Person 1», «Person 2», keine Kennung ist zu sehen', '«Abfrage beenden» entfernt Einträge, Zweck und Nummer', 'Die Auskunft warnt, wenn sie unvollständig sein kann', 'Der Export verlangt eine Begründung; Anmeldungen sind nicht vorgewählt']}
        >
            <Example label="Zum Bedienen (z. B. Geschäftsnummer ISV-2027-0042)">
                <SecurityLogView
                    data={SICHERHEIT}
                    actionLabels={AKTIONEN}
                    targetLabels={ZIELE}
                    onFindAccount={suchePerson}
                    onStep={async (s) => {
                        if (s.step === 'export') return KEINE_DATEI;
                        if (s.step === 'subject') return { result: AUSKUNFT_PERSON };
                        return { result: { ...EINTRAEGE, entries: EINTRAEGE.entries.filter((e) => (!s.action || e.action === s.action) && (!s.result || e.result === s.result) && (!s.from || e.occurred_at.slice(0, 10) >= s.from) && (!s.to || e.occurred_at.slice(0, 10) <= s.to)) } };
                    }}
                />
            </Example>
        </Seite>
    );
}

export function CoreAuskunftSeite() {
    const [daten, setDaten] = useState(AUSKUNFT);
    return (
        <Seite
            code={`
import { DisclosureRequests } from '@eduksx/ui/experimental';

<DisclosureRequests
    data={disclosure}
    onStep={(s) => (s.step === 'export' ? dateiLaden(s) : senden(\`/admin/auskunft/\${s.step}\`, s))}
/>
`}
            pruefen={['Ohne eigenes Recht steht nirgends etwas von zurückgehaltenen Angaben, auch nicht in der Auswahl', 'Ein verborgener Entscheid steht als «–» da', 'Keine E-Mail als Weg der Übergabe', 'Nach dem Entscheid erinnert die Seite an das Löschen der Kopie']}
        >
            <Example label="Zum Bedienen (Suche nach «schule»)">
                <DisclosureRequests
                    data={daten}
                    onStep={async (s) => {
                        if (s.step === 'find') return { result: { accounts: await suchePerson(s.query) } };
                        if (s.step === 'export') return KEINE_DATEI;
                        setDaten((d) =>
                            s.step === 'create'
                                ? { ...d, items: [{ ...AUSKUNFT.items[0], id: `g-${d.items.length + 1}`, person: PERSONEN.find((p) => p.id === s.account) ?? null, case: s.case, check: s.check, can_release: false }, ...d.items] }
                                : {
                                      ...d,
                                      items: d.items.map((g) =>
                                          g.id !== s.id
                                              ? g
                                              : {
                                                    ...g,
                                                    status: s.step === 'release' ? 'ready' : s.step === 'reject' ? 'rejected' : 'closed',
                                                    ...(s.step === 'decide' ? { decision: s.decision, handover: s.handover || null } : {}),
                                                    can_release: false,
                                                    can_reject: false,
                                                    can_export: false,
                                                    can_decide: false,
                                                },
                                      ),
                                  },
                        );
                    }}
                />
            </Example>
            <Example label="Mit dem Recht auf zurückgehaltene Angaben">
                <DisclosureRequests data={{ ...AUSKUNFT, items: [{ ...AUSKUNFT.items[1], can_export_withheld: true }] }} onStep={async () => KEINE_DATEI} />
            </Example>
        </Seite>
    );
}
