import { useId, type FormEvent, type ReactNode } from 'react';
import { Button } from './button';
import { ButtonRow } from './button-row';
import { SaveButton } from './form-page';
import { Sheet, type SheetProps } from './sheet';
import { useEditGuard } from '../lib/edit-guard';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Eingabefenster» (KONZEPT-BAUSTEINE 2.18a, #441, #468): Formular im `Sheet` mit «Abbrechen» und «Speichern»
 * im Fuss. Auf grossen Bildschirmen öffnet es beim auslösenden Knopf oder in der Mitte, sonst am rechten Rand. Solange etwas
 * geändert ist, fragt jeder Weg hinaus (Esc, Klick daneben, «Schliessen», «Abbrechen») nach. Während gespeichert wird,
 * bleibt das Fenster offen.
 */

export type EditSheetProps = Pick<SheetProps, 'title' | 'description' | 'size' | 'className' | 'open' | 'onOpenChange'> & {
    /** Felder des Formulars */
    children: ReactNode;
    /** Gibt es Änderungen? Steuert die Rückfrage und «Speichern» */
    dirty: boolean;
    saving?: boolean;
    /** Speichern; das Modul prüft, setzt `saving` und schliesst danach mit `open={false}` */
    onSave: () => void;
    /** Nach «Verwerfen»: Eingaben zurücksetzen */
    onDiscard?: () => void;
    saveLabel?: string;
    cancelLabel?: string;
};

/** Fuss mit Grund, «Abbrechen» und «Speichern»; auch in `SplitEditView`. */
export function EditFooter({ formId, dirty, saving, saveLabel, cancelLabel, onCancel }: { formId: string; dirty: boolean; saving: boolean; saveLabel: string; cancelLabel: string; onCancel: () => void }) {
    const grundId = useId();
    return (
        <div data-edx="seitenpanel" data-slot="edit-footer" className="grid w-full gap-2">
            <p id={grundId} role="status" className="text-sm text-muted-foreground empty:hidden sm:text-right">
                {!dirty && !saving && tr('Keine Änderungen zum Speichern')}
            </p>
            <ButtonRow className="sm:justify-self-end">
                <Button variant="outline" disabled={saving} onClick={onCancel}>
                    {cancelLabel}
                </Button>
                <SaveButton form={formId} dirty={dirty} saving={saving} reasonId={grundId}>
                    {saveLabel}
                </SaveButton>
            </ButtonRow>
        </div>
    );
}

export function EditSheet({ open, onOpenChange, title, description, size, className, children, dirty, saving = false, onSave, onDiscard, saveLabel = tr('Speichern'), cancelLabel = tr('Abbrechen') }: EditSheetProps) {
    useUiLanguage();
    const formId = useId();
    const { leave, question } = useEditGuard({ open, dirty, saving, onDiscard });
    const hinaus = () => leave(() => onOpenChange(false));
    const senden = (e: FormEvent) => {
        e.preventDefault();
        if (dirty && !saving) onSave();
    };
    return (
        <>
            <Sheet
                open={open}
                onOpenChange={(o) => (o ? onOpenChange(true) : hinaus())}
                title={title}
                description={description}
                size={size}
                placement="auto"
                className={className}
                footer={<EditFooter formId={formId} dirty={dirty} saving={saving} saveLabel={saveLabel} cancelLabel={cancelLabel} onCancel={hinaus} />}
            >
                <form id={formId} data-edx="seitenpanel" data-slot="edit-sheet-form" noValidate onSubmit={senden} className="grid gap-4">
                    {children}
                </form>
            </Sheet>
            {question}
        </>
    );
}
