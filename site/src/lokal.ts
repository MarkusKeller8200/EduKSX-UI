import { useEffect, useState } from 'react';

/** Stand des lokalen Servers (gui-tester/server.mjs). Auf GitHub Pages gibt es ihn nicht: dann `null`. */
export type BerichtKurz = { id: string; adresse: string; zeit: string; zaehler: { ok: number; fehler: number; warnung: number; hand: number } };
export type LokalInfo = { umgebung: 'local' | 'dev'; version: string; branch: string; commit: string; berichte: BerichtKurz[]; /** Testhost von EduKSX-Core hinter /core/ (#129) */ core?: string | null };

export async function api<T>(pfad: string, opt: RequestInit = {}): Promise<T> {
    const res = await fetch(pfad, { ...opt, headers: { 'Content-Type': 'application/json', ...(opt.headers ?? {}) } });
    const daten = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((daten as { fehler?: string }).fehler ?? `Fehler ${res.status}`);
    return daten as T;
}

/** `undefined` = lädt, `null` = kein lokaler Server (z. B. GitHub Pages). */
export function useLokal(): LokalInfo | null | undefined {
    const [info, setInfo] = useState<LokalInfo | null | undefined>(undefined);
    useEffect(() => {
        let aktiv = true;
        api<LokalInfo>('/api/info')
            .then((i) => aktiv && setInfo(i))
            .catch(() => aktiv && setInfo(null));
        return () => {
            aktiv = false;
        };
    }, []);
    return info;
}

export const berichtUrl = (id: string, datei = 'bericht.html') => `/berichte/${encodeURIComponent(id)}/${encodeURIComponent(datei)}`;
