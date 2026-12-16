import { useId, useState, type FormEvent } from 'react';
import { Alert } from '../../src/components/alert';
import { Button } from '../../src/components/button';
import { Dialog } from '../../src/components/dialog';
import { Field, Input } from '../../src/components/field';

/*
 * «Passwort ändern» der App auf DEV (#219): aktuelles Passwort, neues und Wiederholung. Der Server (POST /api/passwort)
 * prüft, speichert den Hash im Daten-Ordner und meldet alle anderen Sitzungen ab; diese bleibt angemeldet.
 */
export const PASSWORT_MIN = 12;

export async function passwortSenden(werte: { aktuell: string; neu: string; wiederholung: string }): Promise<string | void> {
    let antwort: Response;
    try {
        antwort = await fetch('./api/passwort', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(werte) });
    } catch {
        return 'Server nicht erreichbar. Bitte später nochmals versuchen.';
    }
    if (antwort.ok) return;
    const daten = (await antwort.json().catch(() => ({}))) as { fehler?: string };
    return daten.fehler ?? 'Passwort konnte nicht geändert werden.';
}

export function PasswortAendernDialog({ open, onOpenChange, benutzer = '', senden = passwortSenden }: { open: boolean; onOpenChange: (offen: boolean) => void; benutzer?: string; senden?: typeof passwortSenden }) {
    const [aktuell, setAktuell] = useState('');
    const [neu, setNeu] = useState('');
    const [wiederholung, setWiederholung] = useState('');
    const [laeuft, setLaeuft] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [fertig, setFertig] = useState(false);
    const formId = useId();

    const schliessen = (offen: boolean) => {
        if (!offen) {
            setAktuell('');
            setNeu('');
            setWiederholung('');
            setFehler(null);
            setFertig(false);
        }
        onOpenChange(offen);
    };

    const zuKurz = neu.length > 0 && neu.length < PASSWORT_MIN;
    const ungleich = wiederholung.length > 0 && wiederholung !== neu;

    const absenden = async (e: FormEvent) => {
        e.preventDefault();
        if (laeuft || zuKurz || ungleich) return;
        setLaeuft(true);
        setFehler(null);
        const meldung = await senden({ aktuell, neu, wiederholung });
        setLaeuft(false);
        if (meldung) {
            setFehler(meldung);
            return;
        }
        setAktuell('');
        setNeu('');
        setWiederholung('');
        setFertig(true);
    };

    return (
        <Dialog
            open={open}
            onOpenChange={schliessen}
            size="sm"
            title="Passwort ändern"
            description="Gilt für die Anmeldung auf diesem DEV-Server. Andere angemeldete Geräte werden abgemeldet."
            footer={
                fertig ? (
                    <Button onClick={() => schliessen(false)}>Schliessen</Button>
                ) : (
                    <>
                        <Button variant="outline" onClick={() => schliessen(false)}>
                            Abbrechen
                        </Button>
                        <Button type="submit" form={formId} loading={laeuft} disabled={!aktuell || !neu || !wiederholung || zuKurz || ungleich}>
                            Passwort ändern
                        </Button>
                    </>
                )
            }
        >
            {fertig ? (
                <Alert variant="success" announce>
                    Passwort geändert. Ab jetzt gilt das neue Passwort.
                </Alert>
            ) : (
                <form id={formId} onSubmit={absenden} className="grid gap-4">
                    {fehler && (
                        <Alert variant="destructive" announce>
                            {fehler}
                        </Alert>
                    )}
                    {/* Für Passwort-Manager: Benutzername unsichtbar mitgeben */}
                    <input type="text" name="username" autoComplete="username" value={benutzer} readOnly hidden />
                    <Field label="Aktuelles Passwort" required>
                        <Input type="password" name="current-password" autoComplete="current-password" value={aktuell} onChange={(e) => setAktuell(e.target.value)} autoFocus />
                    </Field>
                    <Field label="Neues Passwort" required hint={`Mindestens ${PASSWORT_MIN} Zeichen.`} error={zuKurz ? `Noch ${PASSWORT_MIN - neu.length} Zeichen.` : undefined}>
                        <Input type="password" name="new-password" autoComplete="new-password" value={neu} onChange={(e) => setNeu(e.target.value)} />
                    </Field>
                    <Field label="Neues Passwort wiederholen" required error={ungleich ? 'Stimmt nicht mit dem neuen Passwort überein.' : undefined}>
                        <Input type="password" name="new-password-repeat" autoComplete="new-password" value={wiederholung} onChange={(e) => setWiederholung(e.target.value)} />
                    </Field>
                </form>
            )}
        </Dialog>
    );
}
