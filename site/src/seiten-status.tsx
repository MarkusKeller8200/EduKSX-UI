import { hatLebenszyklus, type Entry } from './registry';
import { StatusBadge, type Status } from './ui';
import { stand, usePrototypen, VERSION_STATUS_LABELS, type VersionStatus } from './versionen';

const SCHILD: Record<VersionStatus, Status> = { entwicklung: 'entwicklung', pruefung: 'beta', freigegeben: 'freigegeben', abgeloest: 'offen' };

/**
 * Schild einer Seite (#302). Bausteine: Stand aus dem Lebenszyklus («Status & Verlauf», KONZEPT-BAUSTEINE §6.3), der
 * freigegebene zuerst, daneben ein offener. Übrige Seiten: Status aus der Registry.
 */
export function SeitenStatus({ entry }: { entry: Pick<Entry, 'id' | 'group' | 'status'> }) {
    const { daten } = usePrototypen();
    if (!hatLebenszyklus(entry)) return <StatusBadge status={entry.status} />;
    const { verbindlich, offen } = stand(entry.id, daten);
    return (
        <span className="inline-flex flex-wrap gap-1">
            {[verbindlich, offen].map((v) => v && <StatusBadge key={v.version} status={SCHILD[v.status]} label={VERSION_STATUS_LABELS[v.status]} />)}
        </span>
    );
}
