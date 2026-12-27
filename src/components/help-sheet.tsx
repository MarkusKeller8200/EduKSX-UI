import { useState, type ReactNode } from 'react';
import { IconButton } from './button';
import { Sheet, type SheetProps } from './sheet';
import { ExternalLinkSymbol, HelpSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Hilfe im Seitenpanel» (KONZEPT-BAUSTEINE 2.18b, #458): Hilfesymbol, das ein Kapitel der Anleitung im `Sheet` zeigt. Die Seite
 * dahinter bleibt stehen, Eingaben bleiben erhalten, der Fokus geht beim Schliessen zurück zum Hilfesymbol. Neben das Label
 * setzen, nicht hinein. Den Inhalt liefert das Modul.
 */

export type HelpSheetProps = Pick<SheetProps, 'title' | 'description' | 'size'> & {
    /** Name des Hilfesymbols: sagt, was erscheint, z. B. «Beurteilungskriterien anzeigen» */
    label: string;
    /** ein Kapitel der Anleitung */
    children: ReactNode;
    /** ganze Anleitung, öffnet in einem neuen Tab */
    href?: string;
    linkLabel?: string;
    className?: string;
};

export function HelpSheet({ label, title, description, size = 'md', children, href, linkLabel = tr('Ganze Anleitung'), className }: HelpSheetProps) {
    useUiLanguage();
    const [offen, setOffen] = useState(false);
    return (
        <>
            <IconButton label={label} icon={<HelpSymbol />} size="icon-sm" aria-haspopup="dialog" data-edx="seitenpanel" data-slot="help-sheet-trigger" className={className} onClick={() => setOffen(true)} />
            <Sheet
                open={offen}
                onOpenChange={setOffen}
                title={title}
                description={description}
                size={size}
                footer={
                    href && (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 text-sm text-link underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                            {linkLabel} {tr('(neuer Tab)')}
                            <ExternalLinkSymbol className="size-4 shrink-0" />
                        </a>
                    )
                }
            >
                {children}
            </Sheet>
        </>
    );
}
