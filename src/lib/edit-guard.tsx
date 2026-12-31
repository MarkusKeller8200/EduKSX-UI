import { useEffect, useRef, useState } from 'react';
import { AlertDialog } from '../components/dialog';
import { useUnsavedChanges } from '../components/form-page';
import { useBackGuard } from './back-guard';
import { tr } from './i18n';

/**
 * Rückfrage «Änderungen verwerfen?» für Eingaben im Fenster und in der geteilten Ansicht (#441, #469). `leave` führt den
 * Schritt sofort aus, bei ungespeicherten Änderungen erst nach «Verwerfen», während des Speicherns gar nicht.
 */
export function useEditGuard({ open, dirty, saving, onDiscard }: { open: boolean; dirty: boolean; saving: boolean; onDiscard?: () => void }) {
    const [frage, setFrage] = useState(false);
    const danach = useRef<(() => void) | null>(null);
    const verworfen = useRef(false);
    useUnsavedChanges(open && dirty);
    useEffect(() => {
        if (!open) setFrage(false);
    }, [open]);
    // Zuerst die Rückfrage schliessen, dann weiter: Solange sie offen ist, kann der auslösende Knopf keinen Fokus erhalten
    useEffect(() => {
        if (frage) return;
        const schritt = verworfen.current ? danach.current : null;
        verworfen.current = false;
        danach.current = null;
        schritt?.();
    }, [frage]);
    const leave = (schritt: () => void) => {
        if (open && saving) return;
        if (open && dirty) {
            danach.current = schritt;
            setFrage(true);
        } else schritt();
    };
    // «Zurück» und «Vor» des Browsers (#477): gleiche Rückfrage, danach geht es zum gewünschten Eintrag im Verlauf
    useBackGuard(open && dirty, leave);
    const question = (
        <AlertDialog
            open={open && frage}
            onOpenChange={setFrage}
            title={tr('Änderungen verwerfen?')}
            description={tr('Die Änderungen sind noch nicht gespeichert.')}
            confirmLabel={tr('Verwerfen')}
            cancelLabel={tr('Weiter bearbeiten')}
            onConfirm={() => {
                verworfen.current = true;
                onDiscard?.();
            }}
        />
    );
    return { leave, question };
}

export type LeaveGuardOptions = {
    /** ungespeicherte Änderungen */
    dirty: boolean;
    /** während des Speicherns bleibt die Seite stehen */
    saving?: boolean;
    /** nach «Verwerfen», bevor es weitergeht */
    onDiscard?: () => void;
};

/**
 * Rückfrage «Änderungen verwerfen?» für eine Formularseite (#477): `leave(schritt)` für eigene Links und «Abbrechen»; «Zurück»,
 * «Vor», Schliessen und Neuladen des Tabs sind abgedeckt. `question` einmal in die Seite legen. `EditSheet` und
 * `SplitEditView` haben das schon eingebaut.
 */
export function useLeaveGuard({ dirty, saving = false, onDiscard }: LeaveGuardOptions) {
    return useEditGuard({ open: true, dirty, saving, onDiscard });
}
