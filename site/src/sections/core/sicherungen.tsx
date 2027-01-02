import { BackupList, type BackupItem } from '../../../../src/components/backup-list';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { Verbindlichkeit } from './verbindlichkeit';

/* Sicherungen (#508): alles erfunden, feste Zeiten, damit die Bilder gleich bleiben. */

const SICHERUNGEN: BackupItem[] = [
    { created_at: '2027-03-16T01:00:00Z', size: 48_200_000, origin: 'core', state: 'present', trigger: 'scheduled', expires_at: '2027-04-15T01:00:00Z' },
    { created_at: '2027-03-15T13:20:00Z', size: 48_100_000, origin: 'core', state: 'sent', trigger: 'pre_update', expires_at: '2027-04-14T13:20:00Z' },
    { created_at: '2027-03-15T02:30:00Z', size: 0, origin: 'operation', state: 'empty', trigger: null, expires_at: null },
    { created_at: '2027-02-10T01:00:00Z', size: 47_300_000, origin: 'core', state: 'deleted', trigger: 'manual', expires_at: '2027-03-12T01:00:00Z' },
];

export function CoreSicherungenSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="freiwillig" />
                    <Example label="Aktuell, versandt, leer und gelöscht">
                        <BackupList items={SICHERUNGEN} />
                    </Example>
                    <Example label="Zu alt (Warnung nach 26 Stunden)">
                        <BackupList items={[{ ...SICHERUNGEN[3], created_at: '2026-11-10T01:00:00Z', expires_at: '2026-12-10T01:00:00Z', state: 'present' }]} warnAfterHours={26} />
                    </Example>
                    <Example label="Keine Ablage eingerichtet">
                        <BackupList items={[]} problem="not_configured" />
                    </Example>
                    <Example label="Ablage nicht lesbar">
                        <BackupList items={[]} problem="unreadable" onRetry={() => undefined} />
                    </Example>
                    <Example label="Keine Sicherung gefunden">
                        <BackupList items={[]} />
                    </Example>
                </div>
            }
            code={`
import { BackupList } from '@eduksx/ui/experimental';

// Daten aus EduKSX-Core ab 0.22.0: Seite «Sicherungen», Prop backups = { enabled, items }.
// Nie Dateinamen oder Pfade mitgeben. Die Seite braucht ein eigenes Recht (ADS1); Antwort mit no-store.
<BackupList
    items={backups.items}
    problem={backups.enabled ? null : 'not_configured'}
    warnAfterHours={26}   // freiwillig: täglicher Lauf plus Reserve
/>
`}
            pruefen={[
                'Zustand ist ohne Farbe verständlich (Text und Symbol)',
                'Jede der drei Meldungen sagt, was los ist und wer hilft',
                'Kein Knopf zum Herunterladen oder Wiederherstellen (E3-1)',
                'Handy: jede Sicherung als Karte, ohne seitliches Schieben',
            ]}
        />
    );
}
