import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from './button';
import { ButtonRow } from './button-row';
import { AlertDialog } from './dialog';
import { SaveButton, useUnsavedChanges } from './form-page';
import { Sheet, type SheetProps } from './sheet';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Bearbeiten im Seitenpanel» (KONZEPT-BAUSTEINE 2.18a, #441): Formular im `Sheet` mit «Abbrechen» und «Speichern»
 * im Fuss. Solange etwas geändert ist, fragt jeder Weg hinaus (Esc, Klick daneben, «Schliessen», «Abbrechen») nach. Während
 * gespeichert wird, bleibt das Panel offen.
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

export function EditSheet({ open, onOpenChange, title, description, size, className, children, dirty, saving = false, onSave, onDiscard, saveLabel = tr('Speichern'), cancelLabel = tr('Abbrechen') }: EditSheetProps) {
    useUiLanguage();
    const formId = useId();
    const grundId = useId();
    const [frage, setFrage] = useState(false);
    useUnsavedChanges(open && dirty);
    useEffect(() => {
        if (!open) setFrage(false);
    }, [open]);
    // Zuerst die Rückfrage schliessen, dann das Panel: Solange sie offen ist, kann der auslösende Knopf keinen Fokus erhalten
    const verwerfen = useRef(false);
    useEffect(() => {
        if (frage || !verwerfen.current) return;
        verwerfen.current = false;
        onOpenChange(false);
    }, [frage, onOpenChange]);
    const hinaus = () => {
        if (saving) return;
        if (dirty) setFrage(true);
        else onOpenChange(false);
    };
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
                className={className}
                footer={
                    <div className="grid w-full gap-2">
                        <p id={grundId} role="status" className="text-sm text-muted-foreground empty:hidden sm:text-right">
                            {!dirty && !saving && tr('Keine Änderungen zum Speichern')}
                        </p>
                        <ButtonRow className="sm:justify-self-end">
                            <Button variant="outline" disabled={saving} onClick={hinaus}>
                                {cancelLabel}
                            </Button>
                            <SaveButton form={formId} dirty={dirty} saving={saving} reasonId={grundId}>
                                {saveLabel}
                            </SaveButton>
                        </ButtonRow>
                    </div>
                }
            >
                <form id={formId} data-edx="seitenpanel" data-slot="edit-sheet-form" noValidate onSubmit={senden} className="grid gap-4">
                    {children}
                </form>
            </Sheet>
            <AlertDialog
                open={open && frage}
                onOpenChange={setFrage}
                title={tr('Änderungen verwerfen?')}
                description={tr('Die Änderungen sind noch nicht gespeichert.')}
                confirmLabel={tr('Verwerfen')}
                cancelLabel={tr('Weiter bearbeiten')}
                onConfirm={() => {
                    verwerfen.current = true;
                    onDiscard?.();
                }}
            />
        </>
    );
}
