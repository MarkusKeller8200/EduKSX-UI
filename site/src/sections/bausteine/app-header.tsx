import { useState } from 'react';
import { AppHeader } from '../../../../src/components/app-header';
import { IconButton } from '../../../../src/components/button';
import { ColorSchemeToggle, type ColorScheme } from '../../../../src/components/color-scheme-toggle';
import { NavMenu } from '../../../../src/components/menu';
import { EduksxIcon } from '../../../../src/components/eduksx-icon';
import { CircleHelp, Search, UserRound } from 'lucide-react';
import { Dialog } from '../../../../src/components/dialog';
import { Example } from '../../ui';
import { MODULES } from './beispieldaten';
import { BausteinSeite } from './vorlage';

const MENUE = [
    { id: 'begriffe', label: 'Begriffe', href: '#/app-header' },
    { id: 'bereiche', label: 'Bereiche', href: '#/app-header' },
    { id: 'quellen', label: 'Quellen', href: '#/app-header' },
];

function KopfMitMenue() {
    const [schema, setSchema] = useState<ColorScheme>('system');
    const [suche, setSuche] = useState(false);
    return (
        <div className="h-72 overflow-y-auto" tabIndex={0} role="region" aria-label="Lange Beispielseite">
            <AppHeader
                product="Glossary"
                icon={<EduksxIcon name="glossary" />}
                area="Administration"
                homeUrl="#/app-header"
                className="sticky top-0"
                modules={MODULES}
                currentModule="glossary"
                mobileMenu={(close) => (
                    <>
                        <button type="button" onClick={() => close(() => setSuche(true))} className="-mb-5 flex min-h-9 items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                            <Search aria-hidden="true" className="size-4" /> Suchen
                        </button>
                        <nav aria-label="Menü" className="grid gap-1">
                            {MENUE.map((m) => (
                                <a key={m.id} href={m.href} className="flex min-h-9 items-center rounded-md px-2 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                                    {m.label}
                                </a>
                            ))}
                        </nav>
                    </>
                )}
                mobileMenuFooter={<ColorSchemeToggle value={schema} onChange={setSchema} />}
                mobileActions={
                    <>
                        <IconButton label="Hilfe" icon={<CircleHelp />} tooltipSide="bottom" />
                        <IconButton label="Konto" icon={<UserRound />} tooltipSide="bottom" />
                    </>
                }
                secondRow={<NavMenu groups={MENUE} current="begriffe" label="Bereich" />}
            >
                <ColorSchemeToggle value={schema} onChange={setSchema} />
                <IconButton label="Hilfe" icon={<CircleHelp />} tooltipSide="bottom" />
            </AppHeader>
            <Dialog open={suche} onOpenChange={setSuche} title="Suche" size="sm">
                <p className="text-sm">Hier öffnet das Modul seine Suche.</p>
            </Dialog>
            <div className="space-y-3 p-4">
                {Array.from({ length: 14 }, (_, i) => (
                    <p key={i}>Absatz {i + 1}: Beim Scrollen bleibt die Kopfzeile oben stehen.</p>
                ))}
            </div>
        </div>
    );
}

export function AppHeaderSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="AppHeader" className="p-0">
                        <AppHeader product="Glossary" homeUrl="#/app-header" modules={MODULES} currentModule="glossary" />
                    </Example>
                    <Example label="Mit Symbol und Bereich" className="p-0">
                        <AppHeader product="Glossary" icon={<EduksxIcon name="glossary" />} area="Administration" homeUrl="#/app-header" modules={MODULES} currentModule="glossary" />
                    </Example>
                    <Example label="AppHeader ohne Modulwechsel" className="p-0">
                        <AppHeader homeUrl="#/app-header" />
                    </Example>
                    <Example label="Stehende Kopfzeile mit zweiter Zeile, auf dem Handy mit Menü" className="p-0!">
                        <KopfMitMenue />
                    </Example>
                </div>
            }
            code={`
import { AppHeader } from '@eduksx/ui';

<AppHeader product="Glossary" modules={modules} currentModule="glossary">
    {/* rechts: Suche, Ansicht, Farbschema, Person */}
</AppHeader>

<AppHeader
    product="Glossary"
    icon={<EduksxIcon name="glossary" />}    // Symbol vor dem Schriftzug
    area="Administration"                    // Bereich, nur auf dem PC
    sticky                                   // bleibt oben, setzt --kopf-hoehe
    linkComponent={InertiaLink}
    widthClassName={viewWidthClass(view)}
    alignClassName={viewAlignClass(align)}
    mobileMenu={(close) => <Menue onSuche={() => close(sucheOeffnen)} />}
    mobileMenuFooter={<Darstellung />}       // bleibt unten stehen
    mobileActions={<HilfeUndKonto />}        // Handy: Symbole rechts
    secondRow={<NavMenu groups={gruppen} />}
/>
`}
            pruefen={['Bereich «Administration»: neben dem Schriftzug auf dem PC, auf dem Handy ausgeblendet', 'Handy: Menü oben mit Symbol und Schriftzug, unten das Farbschema; Handy quer: Einträge scrollen, der untere Bereich bleibt', 'Handy: «Suchen» im Menü schliesst das Menü und öffnet die Suche', 'Lange Seite scrollen: Kopfzeile bleibt sichtbar', 'Handy: Menü öffnen, Seite wählen, Menü schliesst; Esc schliesst, der Fokus kehrt zurück', '320 px Breite: kein seitliches Scrollen', 'Wortmarke ist Link zur Startseite, Fokus sichtbar', 'Module öffnen, mit Tab hinter das letzte Modul oder Shift+Tab vor den Knopf: Liste schliesst (#12)', 'Handy hoch: Wortmarke bleibt ganz sichtbar (EduKSX-Glossary nicht abgeschnitten)']}
        />
    );
}
