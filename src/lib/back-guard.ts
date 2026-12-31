import { useEffect, useRef } from 'react';

/*
 * Rückfrage bei «Zurück» und «Vor» des Browsers (#477, KONZEPT-BAUSTEINE 2.93). Der Browser meldet den Wechsel erst, wenn die
 * Adresse schon gewechselt hat (`popstate`), und der Router des Moduls zeigt darauf sofort die andere Seite. Darum hält die
 * Sperre das Ereignis vorher an, kehrt zur bisherigen Adresse zurück und fragt erst dann.
 */

type Guard = { blocked: () => boolean; ask: (go: () => void) => void };
type Navigation = EventTarget & { currentEntry?: { index: number } | null };

const guards: Guard[] = [];
let installed: (() => void) | null = null;

const navigation = () => (window as unknown as { navigation?: Navigation }).navigation;
/** Stelle im Verlauf; `null` ohne Navigation API */
const position = () => navigation()?.currentEntry?.index ?? null;

/** So lange wartet die Sperre ohne Navigation API auf die Rückkehr; bleibt sie aus, war es «Vor» am Ende des Verlaufs. */
const RUECKKEHR_MS = 300;

/**
 * Einmal beim Start aufrufen, **bevor** der Router des Moduls startet (z. B. vor `createInertiaApp`): Am Fenster zählt für
 * `popstate` die Reihenfolge der Anmeldung. Ohne diesen Aufruf fragt der Browser nur beim Schliessen und Neuladen.
 *
 * Browser ohne Navigation API (Chrome/Edge vor 102, Safari vor 26.2, Firefox vor 147): «Zurück» um einen Schritt und «Vor» am
 * Ende des Verlaufs gehen richtig. Bei grösseren Sprüngen gilt der Wechsel als «Zurück» um einen Schritt.
 *
 * Der Router muss seinen Einträgen einen Zustand geben (`history.state`), wie es Inertia tut. Einträge ohne Zustand gelten als
 * Sprungziel auf derselben Seite, dort geht nichts verloren.
 *
 * @returns Sperre entfernen (für Tests)
 */
export function installBackGuard(): () => void {
    if (typeof window === 'undefined') return () => undefined;
    if (installed) return installed;
    let home = position();
    let steps = 0;
    /** Rückfrage, die nach der Rückkehr zur bisherigen Adresse erscheint */
    let returning: (() => void) | null = null;
    let pass = false;
    let timer: number | undefined;

    const moved = (e: Event) => {
        // neuer Eintrag im Verlauf; `replace` ändert die Stelle nicht
        if ((e as Event & { navigationType?: string | null }).navigationType === 'push') home = position();
    };
    const pop = (e: PopStateEvent) => {
        const index = position();
        if (returning && (index === null || index === home)) {
            const zeigen = returning;
            returning = null;
            window.clearTimeout(timer);
            e.stopImmediatePropagation();
            zeigen();
            return;
        }
        const guard = [...guards].reverse().find((g) => g.blocked());
        if (pass || e.state === null || !guard) {
            pass = false;
            home = index;
            return;
        }
        e.stopImmediatePropagation();
        steps = index === null || home === null ? -1 : index - home;
        if (steps === 0) return;
        // erst fragen, wenn die Adresse wieder stimmt: Die Seite könnte sie beim Zeichnen lesen
        returning = () =>
            guard.ask(() => {
                pass = true;
                window.history.go(steps);
            });
        window.history.go(-steps);
        if (index === null)
            timer = window.setTimeout(() => {
                if (!returning) return;
                steps = 1;
                window.history.go(-1);
            }, RUECKKEHR_MS);
    };
    // Seiten mit Schritten im `#` sähen sonst kurz die Adresse der anderen Seite
    const hash = (e: Event) => {
        if (returning) e.stopImmediatePropagation();
    };
    // Wechsel zu einem anderen Dokument: Bricht die Person dort ab, gilt die Freigabe nicht für den nächsten Wechsel
    const leave = () => {
        pass = false;
    };
    window.addEventListener('beforeunload', leave);
    window.addEventListener('popstate', pop);
    window.addEventListener('hashchange', hash);
    navigation()?.addEventListener('currententrychange', moved);
    installed = () => {
        window.clearTimeout(timer);
        window.removeEventListener('beforeunload', leave);
        window.removeEventListener('popstate', pop);
        window.removeEventListener('hashchange', hash);
        navigation()?.removeEventListener('currententrychange', moved);
        installed = null;
    };
    return installed;
}

/**
 * Schritt weg von der Seite: sofort, bei ungespeicherten Eingaben erst nach der Rückfrage der Seite. `RouterLinks` und die Suche
 * von `HeaderTools` nutzen es von selbst; für eigene Aufrufe des Routers, z. B. `leavePage(() => router.visit('/klassen'))`.
 */
export function leavePage(go: () => void): void {
    const guard = [...guards].reverse().find((g) => g.blocked());
    if (guard) guard.ask(go);
    else go();
}

/**
 * Fragt bei «Zurück», «Vor» und `leavePage`, solange `dirty` gilt. `ask` zeigt die Rückfrage; `go` geht danach dorthin, wo die Person
 * hinwollte. Braucht `installBackGuard()`. Für Formulare reicht meist `useLeaveGuard`.
 */
export function useBackGuard(dirty: boolean, ask: (go: () => void) => void): void {
    const latest = useRef({ dirty, ask });
    useEffect(() => {
        latest.current = { dirty, ask };
    });
    // erst mit offenen Eingaben anmelden: So zählt das zuletzt geöffnete Fenster, nicht die Seite darunter
    useEffect(() => {
        if (!dirty) return;
        const guard: Guard = { blocked: () => latest.current.dirty, ask: (go) => latest.current.ask(go) };
        guards.push(guard);
        return () => {
            guards.splice(guards.indexOf(guard), 1);
        };
    }, [dirty]);
}
