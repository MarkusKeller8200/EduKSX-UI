import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Columns2, Menu, Monitor, RectangleHorizontal, RectangleVertical, Smartphone, Sun, Tablet, X } from 'lucide-react';
import pkg from '../../package.json';
import { AppFooter } from '../../src/components/app-footer';
import { AppHeader } from '../../src/components/app-header';
import { AppearanceButton, useAppearance } from '../../src/components/appearance';
import { Button, IconButton, TOGGLE_GROUP_CLASSES } from '../../src/components/button';
import { ColorSchemeToggle, type ColorScheme } from '../../src/components/color-scheme-toggle';
import { APPEARANCE_COMMAND, CommandPaletteButton, type CommandItem } from '../../src/components/command-palette';
import { ContrastToggle, useContrast } from '../../src/components/contrast-toggle';
import { FullscreenButton, ViewWidthToggle, type ViewWidth } from '../../src/components/view-width-toggle';
import { cn } from '../../src/lib/cn';

/* Beta-Stempel (Wunsch Markus 07.12.2026): jeder Build zeigt seine Stufe hinter der Version. */
const STUFE = typeof __EDUKSX_STUFE__ === 'string' ? __EDUKSX_STUFE__ : 'beta';
const BUILD = typeof __EDUKSX_BUILD__ === 'string' ? __EDUKSX_BUILD__ : '';
import { NewVersionNotice } from '../../src/components/new-version';
import { deviceFrame } from './devices';
import { ENTRIES, GROUPS, type Entry } from './registry';
import { useAnmeldung } from './anmeldung';
import { EMBEDDED, setSetting, useApplyScheme, useRoute, useSettings, type Ansicht, type Ausrichtung, type Schema, type Theme } from './settings';
import { BUILTIN_THEMES } from '../../src/generated/tokens';
import { docUrl, IssueLinks, REPO, StatusBadge } from './ui';
import { Uebersicht } from './sections/uebersicht';
import { EntryContext } from './entry-context';

const START = 'uebersicht';

/** Suche der Testseite (DS23): Seiten, Farbschema, Themes, Erscheinungsbild. */
function useTestseiteBefehle(): CommandItem[] {
    return useMemo(
        () => [
            ...ENTRIES.map((e) => ({ id: `seite-${e.id}`, group: 'Seiten', label: e.title, hint: e.group, keywords: e.summary, onSelect: () => (window.location.hash = `/${e.id}`) })),
            ...(['hell', 'dunkel', 'system'] as Schema[]).map((v) => ({
                id: `schema-${v}`,
                group: 'Einstellungen',
                label: `Farbschema: ${v === 'system' ? 'Wie System' : v === 'hell' ? 'Hell' : 'Dunkel'}`,
                keywords: 'farbschema modus thema',
                onSelect: () => setSetting('schema', v),
            })),
            ...[{ key: 'eduksx', name: 'EduKSX - Orange' }, ...BUILTIN_THEMES].map((t) => ({
                id: `theme-${t.key}`,
                group: 'Einstellungen',
                label: `Theme: ${t.name}`,
                keywords: 'theme farbe akzent',
                onSelect: () => setSetting('theme', t.key as Theme),
            })),
            APPEARANCE_COMMAND,
            { id: 'start', group: 'Seiten', label: 'Hauptmenü', suggested: true, onSelect: () => (window.location.hash = '/uebersicht') },
        ],
        [],
    );
}

/** Desktop-Ansichten der Testseite ↔ Baustein `ViewWidthToggle` (gleicher Speicher `eduksx:ansicht` wie jedes Modul). */
const ZU_BREITE: Partial<Record<Ansicht, ViewWidth>> = { optimiert: 'optimized', breit: 'wide', voll: 'full' };
const VON_BREITE: Record<ViewWidth, Ansicht> = { mobile: 'handy', optimized: 'optimiert', wide: 'breit', full: 'voll' };
const ZU_SCHEMA: Record<Schema, ColorScheme> = { hell: 'light', dunkel: 'dark', system: 'system' };
const VON_SCHEMA: Record<ColorScheme, Schema> = { light: 'hell', dark: 'dunkel', system: 'system' };

/** Zuletzt gewählte Desktop-Ansicht (für «Desktop» in der Vorschau-Leiste). */
function letzteDesktopAnsicht(): Ansicht {
    try {
        const m = window.localStorage.getItem('eduksx:ansicht');
        return m === 'wide' ? 'breit' : m === 'full' ? 'voll' : 'optimiert';
    } catch {
        return 'optimiert';
    }
}

/** Höhe der Kopfzeile als CSS-Variable --kopf-hoehe, damit die Seitenleiste darunter klebt (wie EduKSX-Glossary). */
function useKopfHoehe() {
    const ref = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const setzen = () => document.documentElement.style.setProperty('--kopf-hoehe', `${el.offsetHeight}px`);
        setzen();
        if (typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(setzen);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return ref;
}

/**
 * Kopfzeile wie in jedem Modul (GUIDELINE §4): `AppHeader` mit Wortmarke «EduKSX-UI», rechts Suche, Ansicht und
 * Vollbild, Farbschema, Kontrast, Erscheinungsbild. Darunter (nur Testseite) die Vorschau-Leiste.
 */
function Kopf() {
    const s = useSettings();
    const befehle = useTestseiteBefehle();
    const ref = useKopfHoehe();
    const anmeldung = useAnmeldung();
    const breite = ZU_BREITE[s.ansicht];
    return (
        <div ref={ref} data-print="hide" data-slot="testseite-kopf" className="sticky top-0 z-(--layer-header)">
            <AppHeader product="UI" homeUrl="#/uebersicht">
                <CommandPaletteButton items={befehle} />
                <div className="hidden items-center gap-2 desk:inline-flex">
                    <ViewWidthToggle
                        // In der Geräte-Vorschau ist keine Desktop-Ansicht gewählt.
                        value={breite ?? 'mobile'}
                        options={['optimized', 'wide', 'full']}
                        onChange={(v) => setSetting('ansicht', VON_BREITE[v])}
                    />
                    <FullscreenButton />
                </div>
                <ColorSchemeToggle value={ZU_SCHEMA[s.schema]} onChange={(v) => setSetting('schema', VON_SCHEMA[v])} />
                <KontrastSchalter />
                <AppearanceButton defaultsLabel="Vorgabe der Testseite: EduKSX - Orange, Normal, Animationen und Transparenz wie System." />
                {anmeldung.angemeldet && (
                    <>
                        <span className="hidden text-sm text-muted-foreground sm:inline">{anmeldung.benutzer}</span>
                        <Button variant="outline" onClick={() => void anmeldung.abmelden()}>
                            Abmelden
                        </Button>
                    </>
                )}
            </AppHeader>
            {!EMBEDDED && <VorschauLeiste />}
        </div>
    );
}

/**
 * Werkzeuge nur der Testseite (#17, #19, #21): Gerät (Desktop, Handy, Tablet), Ausrichtung und Vergleich hell/dunkel.
 * Steht unter der Kopfzeile, damit diese genau wie in den Modulen aussieht.
 */
function VorschauLeiste() {
    const s = useSettings();
    const device = s.ansicht === 'handy' || s.ansicht === 'tablet';
    return (
        <div role="toolbar" aria-label="Vorschau" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-sidebar px-4 py-1.5 text-sidebar-foreground">
            <span className="text-sm text-muted-foreground">Vorschau</span>
            <ToggleGroupBar
                label="Gerät"
                value={device ? s.ansicht : 'desktop'}
                onChange={(v) => setSetting('ansicht', v === 'desktop' ? letzteDesktopAnsicht() : (v as Ansicht))}
                options={[
                    { value: 'desktop', label: 'Desktop', icon: Monitor },
                    { value: 'handy', label: 'Handy', icon: Smartphone },
                    { value: 'tablet', label: 'Tablet', icon: Tablet },
                ]}
            />
            {device && (
                <ToggleGroupBar
                    label="Ausrichtung"
                    value={s.ausrichtung}
                    onChange={(v) => setSetting('ausrichtung', v as Ausrichtung)}
                    options={[
                        { value: 'hoch', label: 'Hochformat', icon: RectangleVertical },
                        { value: 'quer', label: 'Querformat', icon: RectangleHorizontal },
                    ]}
                />
            )}
            <IconButton
                label="Beispiele hell und dunkel nebeneinander"
                icon={<Columns2 />}
                pressed={s.vergleich}
                variant={s.vergleich ? 'default' : 'outline'}
                size="icon"
                tooltipSide="bottom"
                onClick={() => setSetting('vergleich', !s.vergleich)}
            />
            {s.vergleich && <span className="text-xs text-muted-foreground">Vergleich: Die Seite bleibt hell, jedes Beispiel erscheint hell und dunkel nebeneinander.</span>}
        </div>
    );
}

type Opt = { value: string; label: string; icon: typeof Sun };
/** Umschalter der Vorschau-Leiste im Aussehen von `ViewWidthToggle` (Variante B, DS16). */
function ToggleGroupBar({ label, value, options, onChange }: { label: string; value: string; options: Opt[]; onChange: (v: string) => void }) {
    return (
        <div role="group" aria-label={label} data-slot="toggle-group" className={TOGGLE_GROUP_CLASSES}>
            {options.map((o) => {
                const Icon = o.icon;
                const active = o.value === value;
                return (
                    <IconButton
                        key={o.value}
                        label={o.label}
                        icon={<Icon />}
                        pressed={active}
                        size="icon-xs"
                        variant={active ? 'default' : 'ghost'}
                        tooltipSide="bottom"
                        onClick={() => onChange(o.value)}
                    />
                );
            })}
        </div>
    );
}

function Nav({ route, onPick }: { route: string; onPick?: () => void }) {
    return (
        <nav aria-label="Inhalt" className="space-y-5 text-sm">
            <a
                href="#/uebersicht"
                onClick={onPick}
                aria-current={route === START ? 'page' : undefined}
                className={cn('block rounded-md px-2 py-1.5 hover:bg-sidebar-accent', route === START && 'bg-sidebar-accent font-semibold')}
            >
                Hauptmenü
            </a>
            {GROUPS.map((g) => (
                <div key={g} className="space-y-1">
                    <p className="px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g}</p>
                    <ul className="space-y-0.5">
                        {ENTRIES.filter((e) => e.group === g).map((e) => (
                            <li key={e.id}>
                                <a
                                    href={`#/${e.id}`}
                                    onClick={onPick}
                                    aria-current={route === e.id ? 'page' : undefined}
                                    className={cn('block rounded-md px-2 py-1.5 hover:bg-sidebar-accent', route === e.id && 'bg-sidebar-accent font-semibold')}
                                >
                                    {e.title}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </nav>
    );
}

function conceptHref(path: string) {
    return path.startsWith('http') ? path : docUrl(path);
}

function PageHead({ entry }: { entry: Entry }) {
    return (
        <header className="space-y-3 border-b border-border pb-6">
            <p className="text-sm text-muted-foreground">{entry.group}</p>
            <h1 className="typo-h1">{entry.title}</h1>
            <p className="typo-lead max-w-prose text-muted-foreground">{entry.summary}</p>
            <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <div className="flex items-center gap-2">
                    <dt className="sr-only">Status</dt>
                    <dd>
                        <StatusBadge status={entry.status} />
                    </dd>
                </div>
                <div className="flex items-center gap-2">
                    <dt className="text-muted-foreground">Konzept</dt>
                    <dd>
                        <a href={conceptHref(entry.concept.path)} className="text-link underline-offset-2 hover:underline">
                            {entry.concept.label}
                        </a>
                    </dd>
                </div>
                {entry.issues.length > 0 && (
                    <div className="flex items-center gap-2">
                        <dt className="text-muted-foreground">Issues</dt>
                        <dd>
                            <IssueLinks issues={entry.issues} />
                        </dd>
                    </div>
                )}
            </dl>
        </header>
    );
}

/** Breite von Inhalt und Fusszeile je Ansicht (wie `viewWidthClass` in den Modulen). */
function seitenBreite(ansicht: Ansicht): string {
    return EMBEDDED ? 'max-w-none' : ansicht === 'breit' ? 'max-w-page-wide' : ansicht === 'voll' ? 'max-w-none' : 'max-w-page-optimized';
}

/**
 * Fusszeile wie in jedem Modul (GUIDELINE §4.1): `AppFooter` mit Version, Beta-Stempel und Build, Hilfe, Quellcode und
 * «Fehler melden»; rechts die Signatur. Datenschutz und Rechtliches entfallen (keine Personendaten, kein Betrieb).
 */
function Fuss() {
    const { ansicht } = useSettings();
    return (
        <AppFooter
            version={pkg.version}
            stage={STUFE}
            build={BUILD}
            versionHref={`${REPO}/releases`}
            helpHref={docUrl('docs/TESTSEITE.md')}
            sourceUrl={BUILD ? `${REPO}/tree/${BUILD}` : REPO}
            sourceLicense="MIT"
            issuesUrl={`${REPO}/issues/new/choose`}
            widthClassName={seitenBreite(ansicht)}
            className="testseite-fuss"
        />
    );
}

function Content() {
    const [route] = useRoute(START);
    const { ansicht } = useSettings();
    const [menuOpen, setMenuOpen] = useState(false);
    const entry = ENTRIES.find((e) => e.id === route);
    const main = useRef<HTMLElement>(null);

    // Neue Seite: nach oben, Fokus auf den Inhalt (Tastatur und Bildschirmleser).
    useEffect(() => {
        window.scrollTo(0, 0);
        document.title = `${entry?.title ?? 'Hauptmenü'} – EduKSX-UI Testseite`;
        if (EMBEDDED && window.parent !== window) {
            try {
                window.parent.history.replaceState(null, '', `#/${route}`);
            } catch {
                /* anderer Ursprung */
            }
        }
    }, [route, entry]);

    const width = seitenBreite(ansicht);

    return (
        <div className={cn('mx-auto w-full', width)}>
            <nav data-print="hide" aria-label="Seiten (Handy)" className="flex items-center gap-2 border-b border-border px-4 py-2 lg:hidden">
                <button
                    type="button"
                    aria-expanded={menuOpen}
                    aria-controls="testseite-nav"
                    onClick={() => setMenuOpen((o) => !o)}
                    className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border px-3 text-sm hover:bg-accent"
                >
                    {menuOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
                    Inhalt
                </button>
                <span className="truncate text-sm text-muted-foreground">{entry?.title ?? 'Hauptmenü'}</span>
            </nav>
            {menuOpen && (
                <div id="testseite-nav" className="border-b border-border bg-sidebar p-4 lg:hidden">
                    <Nav route={route} onPick={() => setMenuOpen(false)} />
                </div>
            )}
            <div data-slot="testseite-raster" className="lg:grid lg:grid-cols-[15rem_1fr] print:block">
                <aside data-print="hide" className="hidden border-r border-border bg-sidebar p-4 lg:block">
                    <div className="sticky top-[calc(var(--kopf-hoehe,4rem)+1rem)]">
                        <Nav route={route} />
                    </div>
                </aside>
                <main ref={main} id="inhalt" tabIndex={-1} className="min-w-0 outline-none space-y-8 p-4 sm:p-6 lg:p-8">
                    {entry ? (
                        <>
                            <PageHead entry={entry} />
                            <EntryContext.Provider value={entry}>
                                <entry.Page />
                            </EntryContext.Provider>
                        </>
                    ) : (
                        <Uebersicht />
                    )}
                </main>
            </div>
        </div>
    );
}

/** Geräte-Ansicht: dieselbe Seite im iframe in Gerätegrösse, verkleinert, wenn der Platz nicht reicht. */
function DeviceFrame({ w, h }: { w: number; h: number }) {
    const s = useSettings();
    const box = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLIFrameElement>(null);
    const [scale, setScale] = useState(1);
    const [route] = useRoute(START);
    const [src] = useState(() => `${window.location.pathname}?embed=1#/${route}`);

    useLayoutEffect(() => {
        const el = box.current;
        if (!el) return;
        const fit = () => setScale(Math.min(1, (el.clientWidth - 32) / (w + 16), (window.innerHeight - el.getBoundingClientRect().top - 48) / (h + 16)));
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        window.addEventListener('resize', fit);
        return () => {
            ro.disconnect();
            window.removeEventListener('resize', fit);
        };
    }, [w, h]);

    // Navigation in der Vorschau-Leiste (Hash) an die eingebettete Seite weitergeben.
    useEffect(() => {
        const win = frame.current?.contentWindow;
        if (win && win.location.hash !== `#/${route}`) win.location.hash = `/${route}`;
    }, [route]);

    const label = `${s.ansicht === 'handy' ? 'Handy' : 'Tablet'} ${s.ausrichtung === 'hoch' ? 'hoch' : 'quer'} · ${w} × ${h} px${scale < 1 ? ` · verkleinert auf ${Math.round(scale * 100)} %` : ''}`;
    return (
        <div ref={box} className="flex flex-col items-center gap-2 px-4 py-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <div style={{ width: (w + 16) * scale, height: (h + 16) * scale }}>
                <iframe
                    ref={frame}
                    src={src}
                    title={`Vorschau ${label}`}
                    width={w}
                    height={h}
                    className="origin-top-left rounded-[1.25rem] border-8 border-foreground bg-background shadow-lg"
                    style={{ transform: `scale(${scale})`, width: w + 16, height: h + 16 }}
                />
            </div>
        </div>
    );
}

/** Kontrastmodus (DS19): gleicher Speicher wie in jedem Modul (`eduksx:kontrast`). */
function KontrastSchalter() {
    const [kontrast, setKontrast] = useContrast();
    return <ContrastToggle value={kontrast} onChange={setKontrast} />;
}

export function App() {
    useApplyScheme();
    useContrast();
    useAppearance();
    const s = useSettings();
    const size = EMBEDDED ? null : deviceFrame(s.ansicht, s.ausrichtung);
    return (
        <div className="flex min-h-screen flex-col">
            <button
                type="button"
                onClick={() => document.getElementById('inhalt')?.focus()}
                className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-(--layer-tooltip) focus:rounded-md focus:bg-background focus:p-2"
            >
                Zum Inhalt
            </button>
            {/* Neue Version (#162): nur im gebauten Stand (Pages, DEV, start.ps1), nicht im Entwicklungsserver und nicht in der eingebetteten Vorschau */}
            {!EMBEDDED && <NewVersionNotice current={{ version: pkg.version, stage: STUFE, build: BUILD }} enabled={!import.meta.env.DEV} />}
            <Kopf />
            <div className="flex-1">{size ? <DeviceFrame w={size.w} h={size.h} /> : <Content />}</div>
            {/* In der Geräte-Vorschau zeigt die eingebettete Seite ihre eigene Fusszeile. */}
            {!size && <Fuss />}
        </div>
    );
}
