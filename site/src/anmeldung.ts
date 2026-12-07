import { useCallback, useEffect, useState } from 'react';

/*
 * Anmeldung der App (#166): nur auf dem DEV-Server mit Login aktiv. Fragt den Server (/api/anmeldung); ohne Server
 * (GitHub Pages, Vite) bleibt alles aus. Abmelden löscht die Sitzung und führt zur Anmeldeseite.
 */
export type Anmeldung = { angemeldet: boolean; benutzer?: string; abmelden: () => Promise<void> };

export function useAnmeldung(): Anmeldung {
    const [stand, setStand] = useState<{ angemeldet: boolean; benutzer?: string }>({ angemeldet: false });
    useEffect(() => {
        let aktiv = true;
        fetch('./api/anmeldung', { headers: { Accept: 'application/json' } })
            .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
            .then((d: { aktiv?: boolean; angemeldet?: boolean; benutzer?: string | null } | null) => {
                if (aktiv && d?.aktiv && d.angemeldet) setStand({ angemeldet: true, benutzer: d.benutzer ?? undefined });
            })
            .catch(() => undefined);
        return () => {
            aktiv = false;
        };
    }, []);
    const abmelden = useCallback(async () => {
        await fetch('./api/abmelden', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => undefined);
        location.assign('./anmelden');
    }, []);
    return { ...stand, abmelden };
}
