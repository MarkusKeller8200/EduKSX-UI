import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { CommandItem } from './command-palette';
import { texts } from '../lib/i18n';

/*
 * Baustein «Entwicklermodus» (#281, DS39, KONZEPT-BAUSTEINE 2.75): zeigt in einem Modul, welche Bausteine aus
 * `@eduksx/ui` eine Seite nutzt. Diese Datei ist nur das Tor: Sie prüft die Freigabe, merkt sich den Zustand und lädt die
 * Anzeige (`src/inspector.tsx`) erst beim Einschalten nach. Ob jemand den Modus sieht, entscheidet der Server des Moduls:
 * nur in DEV und TEST und nur mit dem Recht `system.develop`. In PROD ist `allowed` immer `false`.
 */

/** Ereignis am `window`, das die Anzeige der Bausteine ein- und ausschaltet. */
export const DEVELOPER_MODE_EVENT = 'eduksx:ui-bausteine';
/** Speicher im Tab (`sessionStorage`): gewählte Ansicht; fehlt der Eintrag, ist der Modus aus. */
export const DEVELOPER_MODE_KEY = 'eduksx:ui-bausteine';

export type InspectorView = 'hover' | 'rahmen' | 'liste';
const VIEWS: InspectorView[] = ['hover', 'rahmen', 'liste'];

function lesen(): InspectorView | null {
    try {
        const wert = window.sessionStorage.getItem(DEVELOPER_MODE_KEY) as InspectorView | null;
        return wert && VIEWS.includes(wert) ? wert : null;
    } catch {
        return null;
    }
}

function schreiben(view: InspectorView | null) {
    try {
        if (view) window.sessionStorage.setItem(DEVELOPER_MODE_KEY, view);
        else window.sessionStorage.removeItem(DEVELOPER_MODE_KEY);
    } catch {
        /* Speicher gesperrt: Zustand gilt bis zum Neuladen */
    }
}

const BEFEHL: CommandItem = texts({
    id: 'eduksx:ui-bausteine',
    group: 'Entwicklung',
    label: 'UI-Bausteine anzeigen oder ausblenden',
    keywords: 'entwicklermodus developer inspector rahmen kennung edx-ui element',
    onSelect: () => window.dispatchEvent(new Event(DEVELOPER_MODE_EVENT)),
});

/** Befehl für die Suche (Ctrl/⌘ K) des Moduls; ohne Freigabe eine leere Liste. */
export function developerModeCommands(allowed: boolean): CommandItem[] {
    return allowed ? [BEFEHL] : [];
}

const Inspector = lazy(() => import('../inspector').then((m) => ({ default: m.UiInspector })));

/** Ein Fehler der Anzeige (z. B. nach einem Update nicht mehr ladbar) darf das Modul nie stören. */
class Auffangen extends Component<{ children: ReactNode; onFehler: () => void }, { fehler: boolean }> {
    state = { fehler: false };
    static getDerivedStateFromError() {
        return { fehler: true };
    }
    componentDidCatch() {
        this.props.onFehler();
    }
    render() {
        return this.state.fehler ? null : this.props.children;
    }
}

export type DeveloperModeProps = {
    /** Freigabe vom Server: nur DEV und TEST und nur mit dem Recht `system.develop`. */
    allowed: boolean;
};

/** Einmal in den App-Rahmen legen, dazu `developerModeCommands(allowed)` in die Befehle der Suche. */
export function DeveloperMode({ allowed }: DeveloperModeProps) {
    const [view, setView] = useState<InspectorView | null>(null);

    useEffect(() => {
        if (!allowed) {
            setView(null);
            return;
        }
        setView(lesen());
        const umschalten = () =>
            setView((v) => {
                const neu = v ? null : 'hover';
                schreiben(neu);
                return neu;
            });
        window.addEventListener(DEVELOPER_MODE_EVENT, umschalten);
        return () => window.removeEventListener(DEVELOPER_MODE_EVENT, umschalten);
    }, [allowed]);

    if (!allowed || !view) return null;
    const setzen = (neu: InspectorView | null) => {
        schreiben(neu);
        setView(neu);
    };
    return (
        <Auffangen onFehler={() => setzen(null)}>
            <Suspense fallback={null}>
                <Inspector view={view} onViewChange={setzen} onClose={() => setzen(null)} />
            </Suspense>
        </Auffangen>
    );
}
