import { useState } from 'react';
import { buttonClasses } from '../../../../src/components/button';
import { ErrorPage } from '../../../../src/components/error-page';
import { ToggleGroup } from '../../../../src/components/toggle';
import { FEHLERSEITEN_HTML } from '../../../../src/generated/fehlerseiten';
import { ERROR_PAGES, type ErrorPageKind } from '../../../../src/lib/error-pages';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';
import { Rahmen } from './wartungsseite';

const AKTION: Record<ErrorPageKind, string> = { forbidden: 'Zur Startseite', 'not-found': 'Zur Startseite', expired: 'Neu anmelden', server: 'Nochmals versuchen' };

/** Fehlerseiten (#395): als Seite im Modul und als fertige Dateien für den Fall, dass das Modul nicht antwortet. */
export function FehlerseitenSeite() {
    const [art, setArt] = useState<ErrorPageKind>('not-found');
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Im Modul (mit Kopf- und Fusszeile)" className="grid gap-4">
                        <ToggleGroup label="Fehler" value={art} onChange={setArt} options={(Object.keys(ERROR_PAGES) as ErrorPageKind[]).map((k) => ({ value: k, label: `${ERROR_PAGES[k].code}` }))} />
                        <ErrorPage
                            kind={art}
                            level={2}
                            reference={art === 'server' ? '7F3A-21C9' : undefined}
                            actions={
                                <a href="#/fehlerseiten" className={buttonClasses()}>
                                    {AKTION[art]}
                                </a>
                            }
                        />
                    </Example>
                    <Example label="Fertige HTML-Datei" className="space-y-6">
                        <Rahmen ansicht="hell" titel="Hell" html={FEHLERSEITEN_HTML[ERROR_PAGES[art].code]!} />
                        <Rahmen ansicht="dunkel" titel="Dunkel, Handy (360 px)" html={FEHLERSEITEN_HTML[ERROR_PAGES[art].code]!} schmal />
                    </Example>
                </div>
            }
            code={`
import { ErrorPage, errorPageKind } from '@eduksx/ui/experimental';

<ErrorPage kind={errorPageKind(status)} reference={kennung} actions={<Button onClick={neuLaden}>Nochmals versuchen</Button>} />

# Fertige Dateien ohne JavaScript, für Server und Proxy
@eduksx/ui/fehlerseiten/403.html · 404.html · 419.html · 500.html
`}
            pruefen={['Titel sagt, was los ist; darunter, was man tun kann', 'Keine technischen Angaben, höchstens eine Kennung', '404 verrät nicht, ob es den Inhalt gibt, wenn das Recht fehlt', 'Dateien folgen dem Gerät: hell, dunkel, Kontrast erhöht']}
        />
    );
}
