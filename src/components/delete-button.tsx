import { useState, type ReactNode } from 'react';
import { Button, IconButton } from './button';
import { AlertDialog } from './dialog';
import { TrashSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Löschen» (Eingabe, KONZEPT-BAUSTEINE 2.69, #187, DS32). Aus dem INTRANET übernommen.
 * Löschen geht **immer erst nach Bestätigung** über die Rückfrage `AlertDialog` (2.6): Titel nennt das Objekt
 * («„Elternbrief März“ löschen?»), Text sagt, was mit verbundenen Daten geschieht und ob es rückgängig geht.
 * Fokus zuerst auf «Abbrechen». Knopf mit Symbol Papierkorb; als `iconOnly` für Tabellenzeilen (Name im aria-label).
 * Die Aktion darf ein Promise liefern (Knopf lädt, Dialog bleibt bei Fehler offen).
 */

export type DeleteButtonProps = {
    /** Name des Objekts, z. B. «Elternbrief März» */
    itemName: string;
    /** Art, z. B. «Dokument», «Termin» */
    itemKind?: string;
    /** Folgen: «Auch die 3 Anhänge werden gelöscht. Das lässt sich nicht rückgängig machen.» */
    consequence?: ReactNode;
    onDelete: () => void | Promise<unknown>;
    iconOnly?: boolean;
    size?: 'sm' | 'default';
    disabled?: boolean;
    className?: string;
};

export function DeleteButton({ itemName, itemKind, consequence = tr('Das lässt sich nicht rückgängig machen.'), onDelete, iconOnly = false, size = 'sm', disabled, className }: DeleteButtonProps) {
    useUiLanguage();
    const [offen, setOffen] = useState(false);
    const name = tr('{0}«{1}» löschen', itemKind ? `${itemKind} ` : '', itemName);
    return (
        <>
            {iconOnly ? (
                <IconButton data-edx="loeschen" label={name} icon={<TrashSymbol />} variant="ghost" size={size === 'sm' ? 'icon-sm' : 'icon'} onClick={() => setOffen(true)} disabled={disabled} className={className} />
            ) : (
                <Button data-edx="loeschen" variant="outline" size={size} icon={<TrashSymbol />} onClick={() => setOffen(true)} disabled={disabled} className={className} data-slot="delete-button">
                    {tr('Löschen')}
                </Button>
            )}
            <AlertDialog open={offen} onOpenChange={setOffen} title={`${name}?`} description={consequence} confirmLabel={tr('Löschen')} tone="destructive" onConfirm={onDelete} />
        </>
    );
}
