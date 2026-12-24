/**
 * Umgebung des GUI-Testers (#82): läuft nur **lokal** oder auf dem **DEV-System**. PROD und TEST sind ausgeschlossen –
 * der Start bricht ab, wenn `GUI_TESTER_ENV` etwas anderes sagt oder der Host wie PROD/TEST aussieht.
 */

export const ERLAUBT = ['local', 'dev'];

/** Prüft die Umgebung; gibt `local` oder `dev` zurück oder wirft einen Fehler mit deutscher Meldung. */
export function umgebungPruefen(env = process.env) {
    const wert = (env.GUI_TESTER_ENV ?? 'local').trim().toLowerCase();
    if (!ERLAUBT.includes(wert)) {
        throw new Error(
            `GUI-Tester startet nicht: GUI_TESTER_ENV="${wert}". Erlaubt sind nur ${ERLAUBT.join(' und ')} – nie PROD oder TEST.`,
        );
    }
    const host = (env.GUI_TESTER_PUBLIC_HOST ?? '').toLowerCase();
    if (wert === 'dev') {
        if (!host) throw new Error('GUI-Tester (dev): GUI_TESTER_PUBLIC_HOST fehlt (z. B. ui-dev.markussx.ch).');
        if (!/(^|[.-])dev([.-]|$)/.test(host)) {
            throw new Error(`GUI-Tester (dev): Host "${host}" ist kein DEV-Host (muss «dev» als Teil des Namens enthalten).`);
        }
    }
    if (/(^|[.-])(prod|production|test|staging)([.-]|$)/.test(host)) {
        throw new Error(`GUI-Tester: Host "${host}" sieht nach PROD oder TEST aus – Start verweigert.`);
    }
    return wert;
}

/**
 * Adresse, auf der der Server hört. Lokal nur dieser Rechner; im Container (#269) setzt das Abbild
 * `GUI_TESTER_BIND=0.0.0.0`, dort begrenzt Docker den Zugriff auf 127.0.0.1 (docker-lokal.ps1).
 */
export function bindAdresse(umgebung, env = process.env) {
    return env.GUI_TESTER_BIND || (umgebung === 'local' ? '127.0.0.1' : '0.0.0.0');
}

/**
 * Eigener Rechner aus dem Container (#271): nur in der Umgebung «local» und nur mit `GUI_TESTER_LOKALE_MODULE=ja`
 * (docker-lokal.ps1 -LokaleModule). Gibt den Namen des Rechners aus Sicht des Containers zurück, sonst null.
 */
export function eigenerRechner(umgebung, env = process.env) {
    return umgebung === 'local' && env.GUI_TESTER_LOKALE_MODULE === 'ja' ? 'host.docker.internal' : null;
}

/**
 * Startangaben für Chromium: lokale Namen führen zum eigenen Rechner, der Port des Testers bleibt im Container. Die
 * Adresse der Seite ändert sich nicht; welche Ziele erlaubt sind, entscheidet weiterhin nur `zielErlaubt`.
 */
export function browserAngaben(rechner, port) {
    if (!rechner) return [];
    const eigene = ['localhost', '127.0.0.1'].map((h) => `MAP ${h}:${port} 127.0.0.1:${port}`);
    const lokale = ['localhost', '127.0.0.1', '*.localhost', '*.test'].map((h) => `MAP ${h} ${rechner}`);
    return [`--host-resolver-rules=${[...eigene, ...lokale].join(', ')}`];
}

/** Hosts, die lokal immer geprüft werden dürfen. */
const LOKAL = ['localhost', '127.0.0.1', '[::1]'];

/**
 * Darf diese Adresse geprüft werden? Schutz davor, dass der Tester als Sprungbrett ins Netz dient (SSRF):
 * nur http/https, lokal nur localhost bzw. *.localhost/*.test, sonst nur Hosts aus `GUI_TESTER_ZIELE`
 * (Komma-Liste, z. B. `glossary-dev.markussx.ch,registry-dev.markussx.ch`). Nie Hosts mit prod/test im Namen.
 */
export function zielErlaubt(adresse, umgebung, env = process.env) {
    let url;
    try {
        url = new URL(adresse);
    } catch {
        return { ok: false, grund: 'Keine gültige Adresse.' };
    }
    if (!['http:', 'https:'].includes(url.protocol)) return { ok: false, grund: 'Nur http und https.' };
    if (url.username || url.password) return { ok: false, grund: 'Adresse ohne Benutzername und Passwort angeben.' };
    const host = url.hostname.toLowerCase();
    if (/(^|[.-])(prod|production|test|staging)([.-]|$)/.test(host) && !host.endsWith('.test')) {
        return { ok: false, grund: 'PROD- und TEST-Systeme werden nicht geprüft.' };
    }
    const liste = (env.GUI_TESTER_ZIELE ?? '')
        .split(',')
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean);
    if (liste.includes(host)) return { ok: true };
    const lokal = LOKAL.includes(host) || host.endsWith('.localhost') || host.endsWith('.test');
    if (umgebung === 'local' && lokal) return { ok: true };
    return {
        ok: false,
        grund:
            umgebung === 'local'
                ? 'Lokal nur localhost, *.localhost, *.test oder Hosts aus GUI_TESTER_ZIELE.'
                : 'Auf DEV nur Hosts aus GUI_TESTER_ZIELE.',
    };
}
