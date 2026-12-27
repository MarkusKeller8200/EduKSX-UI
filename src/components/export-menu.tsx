import { useId, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { DropdownMenu, type MenuItem } from './menu';
import { ChevronDownSymbol, DownloadSymbol, FileSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Export-Menü» (Eingabe, KONZEPT-BAUSTEINE 2.84), aus dem Glossary für alle Module: ein Knopf «Export», jeder Eintrag
 * nennt Format und Umfang. Das Recht prüft immer der Server; ohne Recht steht der Grund sichtbar daneben.
 */

export type ExportFormat = {
    id: string;
    /** Format, z. B. «Excel» oder «PDF …» (mit … wenn zuerst ein Dialog kommt) */
    label: string;
    /** was exportiert wird, z. B. «24 sichtbare Zeilen»; Vorgabe aus `scope` */
    scope?: string;
    icon?: ReactNode;
    separatorBefore?: boolean;
    disabled?: boolean;
    /** Eintrag öffnet zuerst einen Dialog: keine Meldung «Export bereit» (#429). Vorgabe: ja, wenn `label` mit «…» endet. */
    opensDialog?: boolean;
    /** Startet den Export; solange das Promise läuft, ist der Knopf gesperrt. Ein Fehler wird als Meldung gezeigt. */
    onExport: () => void | Promise<unknown>;
};

export type ExportMenuProps = {
    formats: ExportFormat[];
    /** Umfang für alle Formate, z. B. «24 sichtbare Zeilen» */
    scope?: string;
    /** Grund, warum der Export nicht möglich ist, z. B. «Zum Exportieren anmelden» (auch mit Link) */
    unavailable?: ReactNode;
    align?: 'start' | 'end';
    label?: string;
    className?: string;
};

export function ExportMenu({ formats, scope, unavailable, align = 'end', label = tr('Export'), className }: ExportMenuProps) {
    useUiLanguage();
    const id = useId();
    const [laeuft, setLaeuft] = useState<string | null>(null);
    const [meldung, setMeldung] = useState<{ fehler: boolean; text: string } | null>(null);
    const starten = async (f: ExportFormat) => {
        setMeldung(null);
        setLaeuft(f.id);
        try {
            await f.onExport();
            if (!(f.opensDialog ?? f.label.trimEnd().endsWith('…'))) setMeldung({ fehler: false, text: tr('{0}: Export bereit', f.label) });
        } catch {
            setMeldung({ fehler: true, text: tr('Der Export ist fehlgeschlagen. Bitte nochmals versuchen.') });
        } finally {
            setLaeuft(null);
        }
    };
    const eintraege: MenuItem[] = formats.map((f) => {
        const umfang = f.scope ?? scope;
        return {
            id: f.id,
            label: umfang ? `${f.label} – ${umfang}` : f.label,
            icon: f.icon ?? <FileSymbol />,
            disabled: f.disabled,
            separatorBefore: f.separatorBefore,
            onSelect: () => void starten(f),
        };
    });
    const inhalt = (
        <>
            {laeuft ? tr('Export läuft …') : label}
            <ChevronDownSymbol />
        </>
    );
    return (
        // Menü so breit wie sein Inhalt, sonst brechen Format und Umfang um; auf schmalen Geräten höchstens Bildschirmbreite
        <span data-edx="export-menue" data-slot="export-menu" className={cn('inline-flex flex-wrap items-center gap-2 [&_[role=menu]]:w-max [&_[role=menu]]:max-w-[calc(100vw-2rem)]', className)}>
            {unavailable ? (
                <>
                    <Button variant="outline" icon={<DownloadSymbol />} disabled aria-describedby={id}>
                        {inhalt}
                    </Button>
                    <span id={id} className="text-sm text-muted-foreground">
                        {unavailable}
                    </span>
                </>
            ) : (
                <DropdownMenu
                    trigger={null}
                    label={label}
                    items={eintraege}
                    align={align}
                    renderTrigger={(p) => (
                        <Button variant="outline" icon={<DownloadSymbol />} loading={laeuft !== null} {...p} onClick={laeuft ? undefined : p.onClick} onKeyDown={laeuft ? undefined : p.onKeyDown}>
                            {inhalt}
                        </Button>
                    )}
                />
            )}
            <span role="status" className="sr-only">
                {laeuft ? tr('Export läuft') : meldung && !meldung.fehler ? meldung.text : ''}
            </span>
            {meldung?.fehler && (
                <span role="alert" className="text-sm text-destructive-foreground">
                    {meldung.text}
                </span>
            )}
        </span>
    );
}
