import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../lib/cn';
import { IconButton, TOGGLE_GROUP_CLASSES } from './button';
import { MonitorSymbol, RectangleHorizontalSymbol, RefreshSymbol, SmartphoneSymbol, TabletSymbol } from './symbols';
import { useDesk } from './workspace';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Gerätevorschau» (#365, KONZEPT-BAUSTEINE 2.79): zeigt die aktuelle Seite des Moduls in Gerätegrösse. Die Seite
 * läuft dafür ein zweites Mal in einem `iframe` derselben Herkunft, damit Umbrüche (`md:`, `desk:`) wirklich greifen.
 * Freigabe wie beim Entwicklermodus: Der Server des Moduls entscheidet, nur DEV und TEST, nur mit `system.develop`.
 */

export type PreviewDevice = 'phone' | 'tablet';

/** Gerätegrössen der Pflicht-Ansichten im Hochformat, CSS-Pixel: gängiges Mittelklasse-Handy, 10-Zoll-Tablet. */
export const PREVIEW_DEVICE_SIZES: Record<PreviewDevice, { width: number; height: number }> = {
    phone: { width: 390, height: 844 },
    tablet: { width: 820, height: 1180 },
};

/** Speicher im Tab (`sessionStorage`), z. B. `phone` oder `tablet:quer`; fehlt der Eintrag, ist die Vorschau aus. */
export const DEVICE_PREVIEW_KEY = 'eduksx:geraetevorschau';
const FRAME_NAME = 'eduksx-geraetevorschau';
const RAHMEN = 16;
/** Was die Vorschau überdeckt: Inhalt, Fusszeile und der Rahmen mit Seitenleiste und Kopfleiste (#432) */
const VERDECKT = 'main, footer, [data-slot="sidebar-layout"], [data-slot="sidebar"], [data-slot="sidebar-topbar"]';

type Wahl = { device: PreviewDevice; quer: boolean };

function lesen(): Wahl | null {
    try {
        const [device, lage] = (window.sessionStorage.getItem(DEVICE_PREVIEW_KEY) ?? '').split(':');
        return device === 'phone' || device === 'tablet' ? { device, quer: lage === 'quer' } : null;
    } catch {
        return null;
    }
}

function schreiben(wahl: Wahl | null) {
    try {
        if (wahl) window.sessionStorage.setItem(DEVICE_PREVIEW_KEY, wahl.device + (wahl.quer ? ':quer' : ''));
        else window.sessionStorage.removeItem(DEVICE_PREVIEW_KEY);
    } catch {
        /* Speicher gesperrt: gilt bis zum Neuladen */
    }
}

/** Läuft diese Seite selbst in der Gerätevorschau? */
export function isDevicePreview(): boolean {
    return typeof window !== 'undefined' && window.parent !== window && window.name === FRAME_NAME;
}

/** Adresse der Seite in der Vorschau; `null`, solange sie lädt oder auf einer fremden Seite steht. */
function adresseIn(frame: HTMLIFrameElement | null): string | null {
    try {
        const ort = frame?.contentWindow?.location;
        return ort && ort.origin === window.location.origin ? ort.href : null;
    } catch {
        return null;
    }
}

const OPTIONEN = texts([
    { device: null, label: 'Desktop', Icon: MonitorSymbol },
    { device: 'phone', label: 'Handy', Icon: SmartphoneSymbol },
    { device: 'tablet', label: 'Tablet', Icon: TabletSymbol },
] as const);

export type DevicePreviewProps = {
    /** Freigabe vom Server: nur DEV und TEST und nur mit dem Recht `system.develop`. */
    allowed: boolean;
    className?: string;
};

/** Umschalter für die Kopfzeile, gehört in `brandActions` von `AppHeader` (direkt neben den Modulnamen). */
export function DevicePreview({ allowed, className }: DevicePreviewProps) {
    useUiLanguage();
    const [wahl, setWahl] = useState<Wahl | null>(null);
    const leiste = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLIFrameElement>(null);
    const aktiv = allowed && !isDevicePreview();
    // Unter «desk» blendet die Kopfzeile den Umschalter aus, die Vorschau liesse sich nicht mehr beenden (#433)
    const desk = useDesk();

    useEffect(() => setWahl(aktiv ? lesen() : null), [aktiv]);

    if (!aktiv) return null;

    const waehlen = (neu: Wahl | null) => {
        schreiben(neu);
        // Zurück auf Desktop: dort weiterfahren, wo die Vorschau steht
        const ziel = neu ? null : adresseIn(frame.current);
        setWahl(neu);
        if (ziel && ziel !== window.location.href) window.location.assign(ziel);
    };

    return (
        <div data-edx="geraetevorschau" data-slot="device-preview" ref={leiste} className={cn('inline-flex items-center gap-2', className)}>
            <div data-edx="geraetevorschau" data-slot="toggle-group" role="group" aria-label={tr('Gerätevorschau')} className={TOGGLE_GROUP_CLASSES}>
                {OPTIONEN.map(({ device, label, Icon }) => {
                    const gewaehlt = (wahl?.device ?? null) === device;
                    return (
                        <IconButton
                            key={label}
                            label={label}
                            icon={<Icon />}
                            pressed={gewaehlt}
                            size="icon-xs"
                            variant={gewaehlt ? 'default' : 'ghost'}
                            tooltipSide="bottom"
                            onClick={() => waehlen(device ? { device, quer: wahl?.quer ?? false } : null)}
                        />
                    );
                })}
            </div>
            {wahl && (
                <IconButton
                    label={tr('Querformat')}
                    icon={<RectangleHorizontalSymbol />}
                    pressed={wahl.quer}
                    size="icon"
                    variant={wahl.quer ? 'default' : 'outline'}
                    tooltipSide="bottom"
                    onClick={() => waehlen({ ...wahl, quer: !wahl.quer })}
                />
            )}
            {wahl && desk && createPortal(<Buehne wahl={wahl} leiste={leiste} frame={frame} />, document.body)}
        </div>
    );
}

type Navigation = EventTarget | undefined;

/** Fläche unter der Kopfzeile mit dem Gerät; passt es nicht, wird es verkleinert. */
function Buehne({ wahl, leiste, frame }: { wahl: Wahl; leiste: RefObject<HTMLDivElement | null>; frame: RefObject<HTMLIFrameElement | null> }) {
    useUiLanguage();
    const flaeche = useRef<HTMLDivElement>(null);
    const [oben, setOben] = useState(0);
    const [platz, setPlatz] = useState({ width: 0, height: 0 });
    const [start] = useState(() => window.location.href);

    const hoch = PREVIEW_DEVICE_SIZES[wahl.device];
    const { width, height } = wahl.quer ? { width: hoch.height, height: hoch.width } : hoch;

    useLayoutEffect(() => {
        const kopf = leiste.current?.closest('header') ?? leiste.current;
        const messen = () => {
            setOben(Math.max(0, kopf?.getBoundingClientRect().bottom ?? 0));
            const f = flaeche.current;
            if (f) setPlatz({ width: f.clientWidth, height: f.clientHeight });
        };
        messen();
        const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(messen);
        if (kopf) ro?.observe(kopf);
        if (flaeche.current) ro?.observe(flaeche.current);
        window.addEventListener('resize', messen);
        return () => {
            ro?.disconnect();
            window.removeEventListener('resize', messen);
        };
    }, [leiste]);

    // Die verdeckte Seite dahinter weder scrollen noch mit Tab erreichen
    useEffect(() => {
        const wurzel = document.documentElement;
        const vorher = wurzel.style.overflow;
        // Steht die Kopfzeile selbst im Rahmen, bleibt dieser bedienbar; Seitenleiste und Kopfleiste sind einzeln gesperrt
        const dahinter = [...document.querySelectorAll<HTMLElement>(VERDECKT)].filter((e) => !e.inert && !e.contains(leiste.current));
        wurzel.style.overflow = 'hidden';
        dahinter.forEach((e) => (e.inert = true));
        return () => {
            wurzel.style.overflow = vorher;
            dahinter.forEach((e) => (e.inert = false));
        };
    }, [leiste]);

    // Wechselt das Modul über Kopfzeile oder Suche die Seite, folgt die Vorschau
    const folgen = useCallback(() => {
        const jetzt = adresseIn(frame.current);
        if (jetzt && jetzt !== window.location.href) frame.current?.contentWindow?.location.replace(window.location.href);
    }, [frame]);
    useEffect(() => {
        const navigation = (window as { navigation?: Navigation }).navigation;
        const ziele: [EventTarget, string][] = navigation
            ? [[navigation, 'currententrychange']]
            : [
                  [window, 'popstate'],
                  [window, 'hashchange'],
              ];
        ziele.forEach(([z, e]) => z.addEventListener(e, folgen));
        return () => ziele.forEach(([z, e]) => z.removeEventListener(e, folgen));
    }, [folgen]);

    const massstab = platz.width && platz.height ? Math.min(1, (platz.width - 32) / (width + RAHMEN), (platz.height - 16) / (height + RAHMEN)) : 1;
    const name = `${wahl.device === 'phone' ? tr('Handy') : tr('Tablet')} ${wahl.quer ? 'quer' : 'hoch'}`;

    return (
        <section
            data-edx="geraetevorschau"
            data-slot="device-preview-stage"
            data-print="hide"
            aria-label={tr('Gerätevorschau {0}', name)}
            className="fixed inset-x-0 bottom-0 z-(--layer-raised) flex flex-col bg-muted print:hidden"
            style={{ top: oben }}
        >
            <div className="flex items-center justify-center gap-2 py-1 text-sm text-muted-foreground">
                <span>
                    {name} · {width} × {height} px{massstab < 1 && tr(' · verkleinert auf {0} %', Math.round(massstab * 100))}
                </span>
                <IconButton label={tr('Vorschau neu laden')} icon={<RefreshSymbol />} size="icon-xs" tooltipSide="bottom" onClick={() => frame.current?.contentWindow?.location.reload()} />
            </div>
            <div ref={flaeche} className="flex min-h-0 flex-1 justify-center overflow-hidden">
                <div style={{ width: (width + RAHMEN) * massstab, height: (height + RAHMEN) * massstab }}>
                    <iframe
                        ref={frame}
                        name={FRAME_NAME}
                        src={start}
                        title={tr('Vorschau {0}', name)}
                        className="origin-top-left rounded-[1.25rem] border-8 border-foreground bg-background shadow-lg"
                        style={{ transform: `scale(${massstab})`, width: width + RAHMEN, height: height + RAHMEN }}
                    />
                </div>
            </div>
        </section>
    );
}
