import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './components/button';
import type { InspectorView } from './components/developer-mode';
import { ToggleGroup } from './components/toggle';
import { EIGENE, fundBei, funde, istHuelle, kennungVon, messer, verdeckt, wurzel, type Fund, type Kasten } from './inspector-messen';
import { cn } from './lib/cn';

/*
 * Anzeige des Entwicklermodus (#281, DS39, KONZEPT-BAUSTEINE 2.75). Wird von `DeveloperMode` erst beim Einschalten
 * geladen. Eigene Ebene über der Seite: fängt keine Klicks ab, verändert kein Layout, fehlt im Druck, sendet nichts.
 */

export type UiInspectorProps = { view: InspectorView; onViewChange: (view: InspectorView) => void; onClose: () => void };

const ANSICHTEN: { value: InspectorView; label: string }[] = [
    { value: 'hover', label: 'Hover' },
    { value: 'rahmen', label: 'Rahmen' },
    { value: 'liste', label: 'Liste' },
];
type Rahmen = { fund: Fund; kasten: Kasten; schild: Kasten | null };
type Stand = { rahmen: Rahmen[]; aktiv: { fund: Fund; kasten: Kasten } | null; liste: Fund[] };
const LEER: Stand = { rahmen: [], aktiv: null, liste: [] };

const SCHILD_HOEHE = 18;
const kurz = (f: Fund) => f.id ?? `Modul: ${f.teil}`;
/** Geschätzte Breite eines Schildes (`text-2xs`, Mono); genau genug, um Überlagerungen zu vermeiden. */
const schildBreite = (text: string) => text.length * 7 + 10;
const ueberlappt = (a: Kasten, b: Kasten) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

/** Rahmen mit Schild oben links; ein Schild ohne freien Platz entfällt (Name dann über Hover). */
function rahmenVon(liste: Fund[]): Rahmen[] {
    const messen = messer();
    const schilder: Kasten[] = [];
    return liste.flatMap((fund) => {
        const kasten = istHuelle(fund) ? null : messen(fund.el);
        if (!kasten || verdeckt(fund.el, kasten)) return [];
        const platz = { left: kasten.left, top: kasten.top >= SCHILD_HOEHE ? kasten.top - SCHILD_HOEHE : kasten.top, width: schildBreite(kurz(fund)), height: SCHILD_HOEHE };
        const frei = platz.left + platz.width <= window.innerWidth && !schilder.some((s) => ueberlappt(s, platz));
        if (frei) schilder.push(platz);
        return [{ fund, kasten, schild: frei ? platz : null }];
    });
}

export function UiInspector({ view, onViewChange, onClose }: UiInspectorProps) {
    const ebene = useRef<HTMLDivElement>(null);
    const ziel = useRef<Element | null>(null);
    const [ort, setOrt] = useState<HTMLElement>(wurzel);
    const [stand, setStand] = useState<Stand>(LEER);
    const [meldung, setMeldung] = useState('');

    // Meldung nach kurzer Zeit zurücknehmen, damit dieselbe Kennung beim nächsten Kopieren wieder angesagt wird
    useEffect(() => {
        if (!meldung) return;
        const t = setTimeout(() => setMeldung(''), 6000);
        return () => clearTimeout(t);
    }, [meldung]);

    const messen = useCallback(() => {
        const w = wurzel();
        setOrt(w);
        const liste = funde(w);
        const el = ziel.current;
        const fund = el?.isConnected ? fundBei(el) : null;
        const kasten = fund && messer()(fund.el);
        setStand({ liste, rahmen: view === 'rahmen' ? rahmenVon(liste) : [], aktiv: fund && kasten ? { fund, kasten } : null });
    }, [view]);

    // Nach jeder Änderung der Seite neu messen, höchstens einmal je Bild
    useEffect(() => {
        let bild = 0;
        const planen = () => {
            if (!bild)
                bild = requestAnimationFrame(() => {
                    bild = 0;
                    messen();
                });
        };
        const zeigen = (e: Event) => {
            if (e.target instanceof Element && e.target.closest(EIGENE)) return;
            if (ziel.current === e.target) return;
            ziel.current = e.target instanceof Element ? e.target : null;
            planen();
        };
        const beobachter = new MutationObserver((liste) => {
            if (liste.some((m) => !(m.target instanceof Element && m.target.closest(EIGENE)))) planen();
        });
        beobachter.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'open', 'hidden', 'data-edx', 'data-slot', 'data-variant'] });
        const amDokument = ['transitionend', 'animationend', 'toggle', 'scroll'];
        for (const t of amDokument) document.addEventListener(t, planen, { capture: true, passive: true });
        document.addEventListener('pointerover', zeigen, true);
        document.addEventListener('focusin', zeigen, true);
        window.addEventListener('resize', planen);
        messen();
        return () => {
            cancelAnimationFrame(bild);
            beobachter.disconnect();
            for (const t of amDokument) document.removeEventListener(t, planen, { capture: true });
            document.removeEventListener('pointerover', zeigen, true);
            document.removeEventListener('focusin', zeigen, true);
            window.removeEventListener('resize', planen);
        };
    }, [messen]);

    const kopieren = useCallback(async (fund: Fund) => {
        const text = kennungVon(fund);
        try {
            await navigator.clipboard.writeText(text);
            setMeldung(`${text} kopiert`);
        } catch {
            setMeldung(`Kopieren nicht möglich: ${text}`);
        }
    }, []);

    // Alt+Klick kopiert die Kennung und löst im Modul nichts aus; ein normaler Klick bedient das Modul wie immer
    useEffect(() => {
        const abfangen = (e: MouseEvent) => {
            const fund = e.altKey ? fundBei(e.target) : null;
            if (!fund) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            if (e.type === 'click') void kopieren(fund);
        };
        const arten = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'] as const;
        for (const a of arten) window.addEventListener(a, abfangen, true);
        return () => {
            for (const a of arten) window.removeEventListener(a, abfangen, true);
        };
    }, [kopieren]);

    // Oberste Ebene des Browsers (wie Toast, #142): nach jedem neuen Dialog oder Popover wieder zuoberst
    useLayoutEffect(() => {
        const el = ebene.current;
        if (!el || typeof el.showPopover !== 'function') return;
        const nachOben = () => {
            try {
                if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
                if (el.matches(':popover-open')) el.hidePopover();
                el.showPopover();
            } catch {
                /* Popover nicht möglich: Token-Wert gilt */
            }
        };
        const beiAnderem = (e: Event) => {
            if (e.target !== el && (e as ToggleEvent).newState === 'open' && !el.contains(document.activeElement)) nachOben();
        };
        nachOben();
        document.addEventListener('toggle', beiAnderem, true);
        return () => document.removeEventListener('toggle', beiAnderem, true);
    }, [ort]);

    const zeigenAuf = (fund: Fund) => {
        fund.el.scrollIntoView({ block: 'center' });
        ziel.current = fund.el;
        messen();
    };

    const { aktiv } = stand;
    return createPortal(
        <div
            ref={ebene}
            data-edx-inspector=""
            data-print="hide"
            className="pointer-events-none fixed inset-0 z-(--layer-tooltip) m-0 h-auto w-auto overflow-hidden border-0 bg-transparent p-0 text-foreground"
        >
            <div aria-hidden="true">
                {stand.rahmen.map(({ fund, kasten, schild }, i) => (
                    <div key={i}>
                        <div data-edx-rahmen="" className={cn('absolute border', fund.id ? 'border-primary' : 'border-dashed border-foreground')} style={kasten} />
                        {schild && (
                            <span
                                className={cn('absolute border px-1 font-mono text-2xs leading-4 whitespace-nowrap', fund.id ? 'border-primary bg-primary text-primary-foreground' : 'border-dashed border-foreground bg-background text-foreground')}
                                style={{ left: schild.left, top: schild.top }}
                            >
                                {kurz(fund)}
                            </span>
                        )}
                    </div>
                ))}
                {aktiv && <Hervorhebung {...aktiv} />}
            </div>
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3">
                {view === 'liste' && <Liste funde={stand.liste} onZeigen={zeigenAuf} onKopieren={(f) => void kopieren(f)} />}
                <div role="group" aria-label="UI-Bausteine anzeigen" className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg">
                    <ToggleGroup label="Ansicht der UI-Bausteine" value={view} onChange={onViewChange} options={ANSICHTEN} />
                    <p role="status" className="text-xs text-muted-foreground">
                        {meldung || 'Alt+Klick kopiert die Kennung.'}
                    </p>
                    <Button variant="outline" size="sm" onClick={onClose}>
                        Beenden
                    </Button>
                </div>
            </div>
        </div>,
        ort,
    );
}

/** Rahmen und Schild des Bausteins unter Maus oder Fokus. */
function Hervorhebung({ fund, kasten }: { fund: Fund; kasten: Kasten }) {
    const unten = kasten.top + kasten.height;
    // über dem Baustein, sonst darunter, sonst innen oben
    const lage = kasten.top >= 48 ? { bottom: window.innerHeight - kasten.top + 4 } : unten + 48 <= window.innerHeight ? { top: unten + 4 } : { top: kasten.top + 4 };
    const seite = kasten.left > window.innerWidth / 2 ? { right: Math.max(4, window.innerWidth - kasten.left - kasten.width) } : { left: Math.max(4, kasten.left) };
    return (
        <>
            <div data-edx-aktiv="" className={cn('absolute border-2', fund.id ? 'border-primary' : 'border-dashed border-foreground')} style={kasten} />
            <div className={cn('absolute max-w-full rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md', fund.id ? 'border-primary' : 'border-dashed border-foreground')} style={{ ...lage, ...seite }}>
                <p className="font-mono font-semibold">{kennungVon(fund)}</p>
                {fund.id && <p>{[fund.name, fund.teil, fund.variante].filter(Boolean).join(' · ')}</p>}
            </div>
        </>
    );
}

/** Alle Bausteine der Seite mit Anzahl; ganz mit Tastatur und Finger bedienbar. */
function Liste({ funde: alle, onZeigen, onKopieren }: { funde: Fund[]; onZeigen: (f: Fund) => void; onKopieren: (f: Fund) => void }) {
    const naechster = useRef(new Map<string, number>());
    const gruppen = useMemo(() => {
        const g = new Map<string, Fund[]>();
        for (const f of alle) g.set(kennungVon(f), [...(g.get(kennungVon(f)) ?? []), f]);
        return [...g].sort(([a, x], [b, y]) => Number(!x[0].id) - Number(!y[0].id) || a.localeCompare(b, 'de'));
    }, [alle]);
    const zeigen = (k: string, liste: Fund[]) => {
        const i = (naechster.current.get(k) ?? 0) % liste.length;
        naechster.current.set(k, i + 1);
        onZeigen(liste[i]);
    };
    return (
        <section aria-label="Bausteine dieser Seite" className="pointer-events-auto max-h-[40vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg">
            <h2 className="font-semibold">
                {alle.length} Bausteine auf dieser Seite, {gruppen.length} verschiedene
            </h2>
            <ul className="mt-2 divide-y divide-border">
                {gruppen.map(([k, liste]) => (
                    <li key={k} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1">
                        <span className="min-w-0 flex-1">
                            <span className="font-mono text-xs break-words">{k}</span>
                            {liste[0].id && <span className="block text-xs text-muted-foreground">{liste[0].name}</span>}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">{liste.length}×</span>
                        <Button size="sm" variant="ghost" aria-label={`${k} zeigen`} onClick={() => zeigen(k, liste)}>
                            Zeigen
                        </Button>
                        <Button size="sm" variant="ghost" aria-label={`${k} kopieren`} onClick={() => onKopieren(liste[0])}>
                            Kopieren
                        </Button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
