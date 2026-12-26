import { useCallback, useEffect, useRef, useState } from 'react';
import { Banner } from './banner';
import { Button } from './button';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Neue Version» (KONZEPT-BAUSTEINE 2.48, #162): Die geöffnete App merkt, dass eine neue Version ausgerollt
 * ist, und zeigt oben ein Banner «Neue Version verfügbar» mit «Neu laden» und «Später». Nie automatisch neu laden
 * (Entscheid Markus 07.12.2026): nicht gespeicherte Eingaben gingen sonst verloren.
 *
 * Jedes Modul legt beim Bauen neben die Startseite eine `version.json` ({ version, stage, build }) und gibt der App
 * die laufende Version mit. Die App fragt die Datei alle 5 Minuten und beim Zurückkehren in den Tab ohne Cache ab.
 */

/** Inhalt von `version.json` bzw. laufende Version der App. */
export type AppVersion = {
    /** Version ohne «v», z. B. «0.8.0». */
    version: string;
    /** Stufe des Builds (beta, rc, stabil …). */
    stage?: string;
    /** Build, z. B. kurzer Commit; unterscheidet Ausrollungen derselben Version (DEV). */
    build?: string;
};

/** Abfrageabstand Vorgabe: 5 Minuten. */
export const NEW_VERSION_INTERVAL_DEFAULT = 5 * 60_000;
/** Speicher für «Später» (nur diese Sitzung, je Version). */
export const NEW_VERSION_STORAGE_KEY = 'eduksx:neue-version-spaeter';

export const NEW_VERSION_LABELS = texts({
    title: 'Neue Version verfügbar:',
    reload: 'Neu laden',
    later: 'Später',
    text: (v: string) => tr('Version {0} ist bereit. Vor dem Neuladen nicht gespeicherte Eingaben sichern.', v),
} as const);

/** Kennung einer Ausrollung: Build, wenn vorhanden, sonst Version. */
export function versionKey(v: AppVersion): string {
    return `${v.version}${v.build ? `+${v.build}` : ''}`;
}

/**
 * Läuft eine andere Version als die ausgerollte? Mit Build auf beiden Seiten zählt der Build (DEV rollt dieselbe
 * Version mehrfach aus), sonst die Version. Auch ein Zurückrollen gilt als «neu», weil die App neu laden muss.
 */
export function isNewVersion(current: AppVersion, latest: AppVersion | null | undefined): boolean {
    if (!latest?.version) return false;
    if (current.build && latest.build) return current.build !== latest.build;
    return current.version !== latest.version;
}

function gelesen(v: unknown): AppVersion | null {
    if (!v || typeof v !== 'object') return null;
    const o = v as Record<string, unknown>;
    if (typeof o.version !== 'string' || !o.version) return null;
    return { version: o.version, stage: typeof o.stage === 'string' ? o.stage : undefined, build: typeof o.build === 'string' && o.build ? o.build : undefined };
}

/** Holt `version.json` ohne Cache (Zeitstempel gegen CDN-Caches wie GitHub Pages). Fehler → `null` (offline, lokal). */
export async function fetchAppVersion(url = 'version.json', fetcher: typeof fetch = fetch): Promise<AppVersion | null> {
    try {
        const sep = url.includes('?') ? '&' : '?';
        const r = await fetcher(`${url}${sep}t=${Date.now()}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
        if (!r.ok) return null;
        return gelesen(await r.json());
    } catch {
        return null;
    }
}

export type UseNewVersionOptions = {
    /** Laufende Version der App (aus dem Build). */
    current: AppVersion;
    /** Adresse der `version.json`, Vorgabe relativ zur Seite. */
    url?: string;
    /** Abstand in ms, Vorgabe 5 Minuten; 0 = nur beim Zurückkehren in den Tab und über `check()`. */
    interval?: number;
    /** Aus = keine Abfrage (z. B. lokal im Entwicklungsserver). */
    enabled?: boolean;
    fetcher?: typeof fetch;
};

function spaeterGelesen(): string | null {
    try {
        return sessionStorage.getItem(NEW_VERSION_STORAGE_KEY);
    } catch {
        return null;
    }
}

/** Fragt regelmässig, ob eine neue Version ausgerollt ist. `available` gilt, bis neu geladen oder «Später» gewählt. */
export function useNewVersion({ current, url = 'version.json', interval = NEW_VERSION_INTERVAL_DEFAULT, enabled = true, fetcher }: UseNewVersionOptions) {
    const [latest, setLatest] = useState<AppVersion | null>(null);
    const [later, setLater] = useState<string | null>(() => spaeterGelesen());
    const aktuell = useRef(current);
    aktuell.current = current;

    const check = useCallback(async () => {
        const v = await fetchAppVersion(url, fetcher);
        if (v) setLatest(v);
        return v;
    }, [url, fetcher]);

    useEffect(() => {
        if (!enabled) return;
        void check();
        const sichtbar = () => {
            if (document.visibilityState === 'visible') void check();
        };
        document.addEventListener('visibilitychange', sichtbar);
        window.addEventListener('online', sichtbar);
        const t = interval > 0 ? window.setInterval(() => document.visibilityState === 'visible' && void check(), interval) : undefined;
        return () => {
            document.removeEventListener('visibilitychange', sichtbar);
            window.removeEventListener('online', sichtbar);
            if (t) window.clearInterval(t);
        };
    }, [enabled, interval, check]);

    const neu = isNewVersion(aktuell.current, latest);
    const available = neu && !!latest && later !== versionKey(latest);

    const dismiss = useCallback(() => {
        if (!latest) return;
        const k = versionKey(latest);
        setLater(k);
        try {
            sessionStorage.setItem(NEW_VERSION_STORAGE_KEY, k);
        } catch {
            /* ohne Speicher gilt «Später» bis zum nächsten Laden */
        }
    }, [latest]);

    return { latest, available, check, dismiss, reload: () => window.location.reload() };
}

export type NewVersionBannerProps = {
    /** Ausgerollte Version (aus `version.json`). */
    latest: AppVersion;
    onReload: () => void;
    onLater?: () => void;
    className?: string;
};

/** Banner «Neue Version verfügbar» mit «Neu laden» (Hauptaktion) und «Später». */
export function NewVersionBanner({ latest, onReload, onLater, className }: NewVersionBannerProps) {
    useUiLanguage();
    return (
        <Banner
            data-edx="neue-version"
            variant="info"
            data-new-version=""
            aria-label={tr('Neue Version')}
            title={NEW_VERSION_LABELS.title}
            className={className}
            action={
                <>
                    <Button size="sm" onClick={onReload}>
                        {NEW_VERSION_LABELS.reload}
                    </Button>
                    {onLater && (
                        <Button size="sm" variant="ghost" onClick={onLater}>
                            {NEW_VERSION_LABELS.later}
                        </Button>
                    )}
                </>
            }
        >
            {NEW_VERSION_LABELS.text(latest.stage && latest.stage !== 'stabil' ? `${latest.version}-${latest.stage}` : latest.version)}
        </Banner>
    );
}

export type NewVersionNoticeProps = UseNewVersionOptions & { className?: string };

/**
 * Fertig verdrahtet: einmal ganz oben in die App (vor die Kopfzeile). Meldet die neue Version auch Bildschirmlesern
 * (höfliche Live-Region, die schon vorher da ist) und zeigt dann das Banner.
 */
export function NewVersionNotice({ className, ...options }: NewVersionNoticeProps) {
    useUiLanguage();
    const { latest, available, dismiss, reload } = useNewVersion(options);
    return (
        <>
            <div data-edx="neue-version" role="status" aria-live="polite" className="sr-only">
                {available && latest ? `${NEW_VERSION_LABELS.title} ${latest.version}` : ''}
            </div>
            {available && latest && <NewVersionBanner latest={latest} onReload={reload} onLater={dismiss} className={className} />}
        </>
    );
}
