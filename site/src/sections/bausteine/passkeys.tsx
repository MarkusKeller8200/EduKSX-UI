import { useRef, useState } from 'react';
import { PasskeyList, type PasskeyActionResult, type PasskeyEntry } from '../../../../src/components/passkey-list';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';
import { BEISPIEL_CODE } from './zweiter-faktor';

/* Seite «Passkeys» (KONZEPT-BAUSTEINE §2.101). Erfundene Einträge; es wird kein Passkey auf dem Gerät angelegt. */

const LAPTOP: PasskeyEntry = { id: 'a', name: 'Laptop Büro', createdOn: '2026-11-03', lastUsedOn: '2026-12-22' };
const SCHLUESSEL: PasskeyEntry = { id: 'b', name: 'Sicherheitsschlüssel', createdOn: '2026-12-01', lastUsedOn: null };
const warten = () => new Promise((r) => setTimeout(r, 600));

/** Das Entfernen verlangt im Beispiel einmal eine frische Bestätigung, wie es der Server täte. */
function Verwalten() {
    const [liste, setListe] = useState([LAPTOP, SCHLUESSEL]);
    const frisch = useRef(false);
    const mit = async (aendern: () => void): Promise<PasskeyActionResult> => {
        await warten();
        aendern();
        return { status: 'ok' };
    };
    return (
        <PasskeyList
            passkeys={liste}
            onCreate={(name) => mit(() => setListe((l) => [...l, { id: crypto.randomUUID(), name, createdOn: '2027-01-02', lastUsedOn: null }]))}
            onRename={(p, name) => mit(() => setListe((l) => l.map((x) => (x.id === p.id ? { ...x, name } : x))))}
            onRemove={async (p) => {
                if (!frisch.current) return { status: 'step-up' };
                return mit(() => setListe((l) => l.filter((x) => x.id !== p.id)));
            }}
            stepUp={{
                onConfirm: async ({ code }) => {
                    await warten();
                    if (code !== BEISPIEL_CODE) return 'Der Code stimmt nicht.';
                    frisch.current = true;
                },
            }}
        />
    );
}

export function PasskeysSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Eigene Passkeys">
                        <Verwalten />
                    </Example>
                    <Example label="Letzter Passkey, Hinweise für Lernende">
                        <PasskeyList
                            passkeys={[{ ...LAPTOP, name: 'Schulgerät', locked: 'Der letzte Passkey lässt sich nicht entfernen.' }]}
                            recommendSecond={false}
                            sharedDeviceHint="Nur auf dem eigenen Schulgerät einrichten, nie auf einem Gerät aus dem Klassensatz."
                            onCreate={async () => ({ status: 'error', message: 'Auf diesem Gerät ist schon ein Passkey für dieses Konto eingerichtet.' })}
                            onRemove={async () => ({ status: 'cancelled' })}
                        />
                    </Example>
                </div>
            }
            code={`
import { createPasskey, PasskeyList, signInWithPasskey } from '@eduksx/ui/experimental';

// Anmelden: Ein Ergebnis ohne Erfolg geht unverändert zurück, ein Abbruch bleibt ohne Meldung
<LoginForm onPasskey={async () => {
  const r = await signInWithPasskey({ options: '/anmelden/passkey/optionen' });
  if (r.status !== 'ok') return r;
  return anmelden(r.credential);               // an den Server des Moduls, dort prüft Core
}} … />

// Verwalten: eigene Passkeys der angemeldeten Person
<PasskeyList
  passkeys={passkeys}                          // { id, name, createdOn, lastUsedOn, locked }
  onCreate={async (name) => {
    const r = await createPasskey({ options: '/konto/passkeys/optionen' });
    return r.status === 'ok' ? speichern(name, r.credential) : r;
  }}
  onRemove={(p) => entfernen(p.id)}            // { status: 'ok' } oder { status: 'step-up' }
  stepUp={{ onConfirm: bestaetigen }}
/>
`}
            pruefen={[
                `Entfernen fragt nach, verlangt danach den zweiten Faktor (im Beispiel ${BEISPIEL_CODE}) und läuft von selbst weiter`,
                'Abbrechen zeigt keine Fehlermeldung und ändert nichts',
                'Nach jeder Aktion steht der Fokus auf der Meldung',
                'Gesperrter Eintrag nennt den Grund',
                'Hinweis zu geteilten Geräten steht vor dem Knopf und wird an ihm vorgelesen',
                'Echtes Einrichten und Anmelden lässt sich nur in einem Modul prüfen',
            ]}
        />
    );
}
