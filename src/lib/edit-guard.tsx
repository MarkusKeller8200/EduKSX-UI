import { useEffect, useRef, useState } from 'react';
import { AlertDialog } from '../components/dialog';
import { useUnsavedChanges } from '../components/form-page';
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
