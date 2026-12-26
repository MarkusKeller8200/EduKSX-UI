import { useCallback, useEffect, useState } from 'react';
import { IconButton } from './button';
import { ContrastSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/**
 * Kontrastmodus «Kontrast erhöht» (DS19), Vorbild Prototyp EduKSX-Experience GUI-EX (`data-kontrast`): eigener Schalter,
 * wirkt über jedem Theme, hell und dunkel. Setzt `data-kontrast="an"` am Wurzelelement; die Farben und Regeln stehen in
 * `tokens.css` (aus `tokens/kontrast.json`). Gespeichert nur im Browser (`localStorage`, kein Cookie, ohne
 * Personenbezug) unter dem gemeinsamen Schlüssel aller Module.
 */
export const CONTRAST_STORAGE_KEY = 'eduksx:kontrast';

function readStored(key: string): boolean {
    try {
        return window.localStorage.getItem(key) === 'an';
    } catch {
        return false;
    }
}

/** Kontrastmodus lesen, speichern und anwenden. Vorgabe: aus. */
export function useContrast(storageKey: string = CONTRAST_STORAGE_KEY): [boolean, (on: boolean) => void] {
    const [on, setState] = useState<boolean>(() => (typeof window === 'undefined' ? false : readStored(storageKey)));

    useEffect(() => {
        const root = document.documentElement;
        if (on) root.setAttribute('data-kontrast', 'an');
        else root.removeAttribute('data-kontrast');
    }, [on]);

    const set = useCallback(
        (next: boolean) => {
            try {
                if (next) window.localStorage.setItem(storageKey, 'an');
                else window.localStorage.removeItem(storageKey);
            } catch {
                /* privater Modus: gilt bis zum Neuladen */
            }
            setState(next);
        },
        [storageKey],
    );
    return [on, set];
}

export type ContrastToggleProps = {
    value: boolean;
    onChange: (on: boolean) => void;
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

/** Schalter «Kontrast erhöht» (`aria-pressed`, Tooltip), in der Kopfzeile neben dem Farbschema, 36 px hoch. */
export function ContrastToggle({ value, onChange, tooltipSide = 'bottom', className }: ContrastToggleProps) {
    useUiLanguage();
    return (
        <IconButton
            data-edx="farbschema"
            label={tr('Kontrast erhöht')}
            icon={<ContrastSymbol />}
            pressed={value}
            size="icon"
            variant="outline"
            tooltipSide={tooltipSide}
            className={className}
            onClick={() => onChange(!value)}
        />
    );
}
