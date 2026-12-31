import { useCallback, useEffect, useState } from 'react';
import { cn } from '../lib/cn';
import { IconButton, TOGGLE_GROUP_CLASSES } from './button';
import { MoonSymbol, SunMoonSymbol, SunSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/** Farbschema der Person: hell, dunkel oder wie das Betriebssystem (Vorgabe). */
export type ColorScheme = 'light' | 'dark' | 'system';

export const COLOR_SCHEMES: ColorScheme[] = ['light', 'dark', 'system'];

export const COLOR_SCHEME_LABELS: Record<ColorScheme, string> = texts({
    light: 'Hell',
    dark: 'Dunkel',
    system: 'Wie System',
});

/** Schlüssel in localStorage; gleich in allen Modulen, damit die Wahl je Browser und Adresse erhalten bleibt. */
export const COLOR_SCHEME_STORAGE_KEY = 'eduksx:farbschema';

function prefersDark(): boolean {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Löst «Wie System» auf: `true`, wenn dunkel gezeichnet wird. */
export function resolveDark(scheme: ColorScheme): boolean {
    return scheme === 'dark' || (scheme === 'system' && prefersDark());
}

/**
 * Skript gegen das Aufblitzen beim Laden (#71, DS16): als Inline-`<script>` im `<head>` vor dem CSS einsetzen. Liest
 * nur den festen Schlüssel `eduksx:farbschema` aus `localStorage` (gleicher Speicher in allen Modulen, #72; kein
 * Cookie, nie `location` oder `location.hash`) und setzt `.dark` und `color-scheme`, bevor die Seite gezeichnet wird.
 * Setzt auch den Kontrastmodus (`eduksx:kontrast`, DS19) und das Erscheinungsbild (`eduksx:stil`, `eduksx:modul-symbole`, `eduksx:theme`, `eduksx:dichte`,
 * `eduksx:bewegung`, `eduksx:transparenz`, DS20–DS22). Der Text ist fest, ohne eingesetzte Werte (#77, CodeQL js/bad-code-sanitization). Bei einer Script-CSP mit Nonce
 * einbinden.
 */
const COLOR_SCHEME_INIT_SCRIPT =
    "(function(){try{var s=localStorage.getItem('eduksx:farbschema');if(s!=='light'&&s!=='dark')s='system';var d=s==='dark'||(s==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';if(localStorage.getItem('eduksx:kontrast')==='an')r.setAttribute('data-kontrast','an');var t=localStorage.getItem('eduksx:theme');if(t==='eduksx')r.removeAttribute('data-theme');else if(t&&/^[a-z0-9-]{1,40}$/.test(t))r.setAttribute('data-theme',t);var f=localStorage.getItem('eduksx:stil');if(f==='klassisch')r.removeAttribute('data-stil');else if(f==='campus'||f==='buehne'||f==='clay'||f==='glas')r.setAttribute('data-stil',f);var y=localStorage.getItem('eduksx:modul-symbole');if(y==='campus-3d')y='campus-2d';if(y==='stil')r.removeAttribute('data-symbole');else if(y==='klar'||y==='campus-2d'||y==='buehne-flach'||y==='clay')r.setAttribute('data-symbole',y);var k=localStorage.getItem('eduksx:dichte');if(k==='normal')r.removeAttribute('data-dichte');else if(k==='kompakt'||k==='komfortabel')r.setAttribute('data-dichte',k);var m=localStorage.getItem('eduksx:bewegung');if(m==='an')r.removeAttribute('data-bewegung');else if(m==='aus')r.setAttribute('data-bewegung','aus');var p=localStorage.getItem('eduksx:transparenz');if(p==='an')r.removeAttribute('data-transparenz');else if(p==='aus')r.setAttribute('data-transparenz','aus');}catch(e){}})();";

export function colorSchemeInitScript(): string {
    return COLOR_SCHEME_INIT_SCRIPT;
}

function readStored(key: string): ColorScheme {
    try {
        const raw = window.localStorage.getItem(key);
        return raw && (COLOR_SCHEMES as string[]).includes(raw) ? (raw as ColorScheme) : 'system';
    } catch {
        return 'system';
    }
}

/**
 * Farbschema lesen, speichern und anwenden (#17): setzt bzw. entfernt die Klasse `.dark` am Wurzelelement und
 * `color-scheme`, folgt bei «Wie System» Änderungen des Betriebssystems. Vorgabe «Wie System».
 */
export function useColorScheme(storageKey: string = COLOR_SCHEME_STORAGE_KEY): [ColorScheme, (s: ColorScheme) => void] {
    const [scheme, setState] = useState<ColorScheme>(() => (typeof window === 'undefined' ? 'system' : readStored(storageKey)));

    useEffect(() => {
        const root = document.documentElement;
        const apply = () => {
            const dark = resolveDark(scheme);
            root.classList.toggle('dark', dark);
            root.style.colorScheme = dark ? 'dark' : 'light';
        };
        apply();
        if (scheme !== 'system' || typeof window.matchMedia !== 'function') return;
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        mq.addEventListener('change', apply);
        return () => mq.removeEventListener('change', apply);
    }, [scheme]);

    const set = useCallback(
        (s: ColorScheme) => {
            try {
                window.localStorage.setItem(storageKey, s);
            } catch {
                /* privater Modus: gilt bis zum Neuladen */
            }
            setState(s);
        },
        [storageKey],
    );
    return [scheme, set];
}

export type ColorSchemeToggleProps = {
    value: ColorScheme;
    onChange: (scheme: ColorScheme) => void;
    /** Name der Gruppe für Bildschirmleser */
    label?: string;
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

const ICONS: Record<ColorScheme, typeof SunSymbol> = { light: SunSymbol, dark: MoonSymbol, system: SunMoonSymbol };

/**
 * Umschalter Hell / Dunkel / Wie System mit Symbolen Sonne, Mond und Sonne-Mond (#17, Vorbild Glossary
 * `appearance-tabs`). Drei Symbol-Knöpfe mit `aria-pressed`, `aria-label` und Tooltip; Platz in der Kopfzeile rechts.
 */
export function ColorSchemeToggle({ value, onChange, label = tr('Farbschema'), tooltipSide = 'bottom', className }: ColorSchemeToggleProps) {
    useUiLanguage();
    return (
        <div data-edx="farbschema" role="group" aria-label={label} data-slot="toggle-group" className={cn(TOGGLE_GROUP_CLASSES, className)}>
            {COLOR_SCHEMES.map((s) => {
                const Icon = ICONS[s];
                const active = s === value;
                return (
                    <IconButton
                        key={s}
                        label={COLOR_SCHEME_LABELS[s]}
                        icon={<Icon />}
                        pressed={active}
                        size="icon-xs"
                        variant={active ? 'default' : 'ghost'}
                        tooltipSide={tooltipSide}
                        onClick={() => onChange(s)}
                    />
                );
            })}
        </div>
    );
}
