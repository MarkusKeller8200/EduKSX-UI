import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { LockSymbol } from './symbols';
import { Tooltip } from './tooltip';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Auswahl als Knöpfe» (KONZEPT-BAUSTEINE 2.22a, #455): eine von wenigen Möglichkeiten je Zeile, z. B. A, B oder C in einer
 * Liste. Optionsfelder (`radiogroup`) mit einem Tabstopp je Gruppe. Links/rechts ändern die Wahl, auf/ab wechseln zur
 * Gruppe der Nachbarzeile (`set`), die Anfangstaste wählt direkt, Entf leert. Zum Umschalten einer Ansicht bleibt `ToggleGroup`,
 * für längere Texte `RadioGroup`.
 */

export type ChoiceOption<T extends string> = {
    value: T;
    /** sichtbarer Text, kurz, z. B. «A» */
    label: string;
    /** voller Name für Bildschirmleser, beginnt mit dem sichtbaren Text, z. B. «A, erweiterte Anforderungen» */
    name?: string;
    /** Taste, Vorgabe das erste Zeichen von `label` */
    shortcut?: string;
    /** Gesperrt mit Grund; der Knopf zeigt ein Schloss und bleibt mit der Tastatur erreichbar */
    disabledReason?: string;
};

export type ChoiceButtonsProps<T extends string> = {
    /** Name der Gruppe, z. B. «Einteilung für Muster Anna» */
    label: string;
    options: ChoiceOption<T>[];
    value: T | null;
    /** `null` nur mit `clearable` */
    onChange: (value: T | null) => void;
    /** Entf oder Rücktaste leert die Wahl */
    clearable?: boolean;
    /** Ganze Gruppe gesperrt, mit Grund */
    disabledReason?: string;
    /** Gleicher Name für alle Gruppen einer Liste: auf/ab wechseln die Zeile */
    set?: string;
    /** Nach der Wahl mit der Anfangstaste gleich zur nächsten Zeile (braucht `set`) */
    advance?: boolean;
    className?: string;
};

export function ChoiceButtons<T extends string>({ label, options, value, onChange, clearable = false, disabledReason, set, advance = false, className }: ChoiceButtonsProps<T>) {
    useUiLanguage();
    const id = useId();
    // Gesperrte erhalten den Fokus, ohne gewählt zu sein; darum getrennt von `value`
    const [fokus, setFokus] = useState<T | null>(null);
    const grund = (o: ChoiceOption<T>) => disabledReason ?? o.disabledReason;
    const tabstopp = [fokus, value].find((v) => v !== null && options.some((o) => o.value === v)) ?? (options.find((o) => !grund(o)) ?? options[0])?.value;

    const waehlen = (o: ChoiceOption<T>) => {
        if (!grund(o) && o.value !== value) onChange(o.value);
    };
    const zeile = (von: HTMLElement, schritt: 1 | -1): boolean => {
        if (!set) return false;
        const gruppen = [...document.querySelectorAll<HTMLElement>('[data-slot="choice-buttons"]')].filter((g) => g.dataset.set === set && g.getClientRects().length > 0);
        const ziel = gruppen[gruppen.indexOf(von) + schritt]?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]');
        ziel?.focus();
        return Boolean(ziel);
    };
    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return;
        const gruppe = e.currentTarget;
        const knoepfe = [...gruppe.querySelectorAll<HTMLElement>('[role="radio"]')];
        const i = knoepfe.indexOf(e.target as HTMLElement);
        if (i < 0) return;
        const zu = (n: number) => {
            knoepfe[n]?.focus();
            const o = options[n];
            if (o) waehlen(o);
        };
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            zu((i + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length);
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            zeile(gruppe, e.key === 'ArrowDown' ? 1 : -1);
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            if (clearable && !disabledReason && value !== null) onChange(null);
        } else if (e.key.length === 1 && e.key !== ' ') {
            const taste = e.key.toLocaleLowerCase('de-CH');
            const n = options.findIndex((o) => (o.shortcut ?? o.label.charAt(0)).toLocaleLowerCase('de-CH') === taste);
            if (n < 0) return;
            e.preventDefault();
            zu(n);
            if (advance && !grund(options[n]!)) zeile(gruppe, 1);
        }
    };
    return (
        <div
            data-edx="umschalter"
            data-slot="choice-buttons"
            data-set={set}
            role="radiogroup"
            aria-label={label}
            aria-disabled={disabledReason ? true : undefined}
            onKeyDown={onKeyDown}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setFokus(null);
            }}
            className={cn('inline-flex max-w-full flex-wrap gap-1', className)}
        >
            {options.map((o) => {
                const an = o.value === value;
                const warum = grund(o);
                const knopf = (
                    <button
                        type="button"
                        role="radio"
                        aria-checked={an}
                        aria-disabled={warum ? true : undefined}
                        aria-label={o.name}
                        aria-describedby={warum ? `${id}-${o.value}` : undefined}
                        tabIndex={o.value === tabstopp ? 0 : -1}
                        onFocus={() => setFokus(o.value)}
                        onClick={() => waehlen(o)}
                        className={cn(
                            'inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-button border px-2.5 text-sm font-medium transition-colors md:h-8 md:min-w-9 md:px-2',
                            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed',
                            an ? 'border-transparent bg-primary text-primary-foreground' : warum ? 'border-dashed border-input bg-muted text-muted-foreground' : 'border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
                        )}
                    >
                        {o.label}
                        {warum && <LockSymbol className="size-3 shrink-0" />}
                    </button>
                );
                // Immer gleich aufgebaut: Wird ein Knopf mit Fokus gesperrt oder frei, bleibt der Fokus
                return (
                    <span key={o.value} className="inline-flex">
                        <Tooltip content={warum} describe={false}>
                            {knopf}
                        </Tooltip>
                        {warum && (
                            <span id={`${id}-${o.value}`} hidden>
                                {tr('Gesperrt: {0}', warum)}
                            </span>
                        )}
                    </span>
                );
            })}
        </div>
    );
}

/** Kurzer Hinweis zu den Tasten, einmal über der Liste. */
export function ChoiceButtonsHint({ children, className }: { children?: ReactNode; className?: string }) {
    useUiLanguage();
    return (
        <p data-edx="umschalter" data-slot="choice-buttons-hint" className={cn('text-sm text-muted-foreground max-md:hidden', className)}>
            {children ?? tr('Tasten: Anfangsbuchstabe wählt, links und rechts ändern die Wahl, auf und ab wechseln die Zeile.')}
        </p>
    );
}
