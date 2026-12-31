import { useState } from 'react';
import { AppHeader } from '../../../../src/components/app-header';
import { Button } from '../../../../src/components/button';
import { ColorSchemeToggle, type ColorScheme } from '../../../../src/components/color-scheme-toggle';
import { ContrastToggle } from '../../../../src/components/contrast-toggle';
import { Checkbox } from '../../../../src/components/field';
import { ToggleGroup } from '../../../../src/components/toggle';
import {
    FullscreenButton,
    VIEW_ALIGNS,
    VIEW_ALIGN_LABELS,
    VIEW_WIDTH_CLASSES,
    VIEW_WIDTH_LABELS,
    PAGE_KINDS,
    PAGE_KIND_LABELS,
    PAGE_KIND_MAX_WIDTH,
    ViewAlignToggle,
    ViewWidthToggle,
    resolveViewAlign,
    viewAlignClass,
    viewWidthClass,
    type ViewAlign,
    type ViewWidth,
} from '../../../../src/components/view-width-toggle';
import { cn } from '../../../../src/lib/cn';
import { Example } from '../../ui';
import { MODULES } from './beispieldaten';
import { BausteinSeite } from './vorlage';

export function ViewWidthToggleSeite() {
    // Nur Anzeige: Das Beispiel ändert die Testseite nicht (dafür ist die Kopfzeile da).
    const [view, setView] = useState<ViewWidth>('optimized');
    const [scheme, setScheme] = useState<ColorScheme>('system');
    const [kontrast, setKontrast] = useState(false);
    const [align, setAlign] = useState<ViewAlign>('auto');
    const [mitLeiste, setMitLeiste] = useState(true);
    const wirkt = resolveViewAlign(align, mitLeiste);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="ViewWidthToggle und FullscreenButton">
                        <div className="flex flex-wrap items-center gap-2">
                            <ViewWidthToggle value={view} onChange={setView} />
                            <FullscreenButton />
                        </div>
                        <div className="mt-4 rounded-md border border-dashed border-border p-2">
                            <div className={cn('mx-auto rounded-sm bg-muted p-3 text-center text-sm', VIEW_WIDTH_CLASSES[view])} aria-live="polite">
                                Seitenbereich: {VIEW_WIDTH_LABELS[view]} (<code>{VIEW_WIDTH_CLASSES[view]}</code>)
                            </div>
                        </div>
                    </Example>
                    <Example label="Seitenart: Höchststufe je Seite (#215)" className="space-y-2">
                        <p className="text-sm text-muted-foreground">
                            Gewählt: {VIEW_WIDTH_LABELS[view]}. Info-Seiten gehen bis «Breit», Arbeitsseiten (Eingaben, Tabellen, Listen) bis «Voll», schmale Seiten bleiben darstellungsoptimiert.
                        </p>
                        <div className="space-y-2 rounded-md border border-dashed border-border p-2" aria-live="polite">
                            {PAGE_KINDS.map((k) => (
                                <div key={k} className={cn('mx-auto rounded-sm bg-muted p-2 text-center text-sm', viewWidthClass(view, k))}>
                                    {PAGE_KIND_LABELS[k]} (bis {VIEW_WIDTH_LABELS[PAGE_KIND_MAX_WIDTH[k]]}): <code>{viewWidthClass(view, k)}</code>
                                </div>
                            ))}
                        </div>
                    </Example>
                    <Example label="Ausrichtung zentriert oder links" className="space-y-3">
                        <div className="flex flex-wrap items-center gap-4">
                            <ToggleGroup label="Ausrichtung" options={VIEW_ALIGNS.map((a) => ({ value: a, label: VIEW_ALIGN_LABELS[a] }))} value={align} onChange={setAlign} />
                            <Checkbox label="Modul mit Seitenleiste" checked={mitLeiste} onChange={(e) => setMitLeiste(e.currentTarget.checked)} />
                        </div>
                        {/* Fenster im Kleinen: Seitenbereich 60 % breit, damit die Ausrichtung sichtbar wird */}
                        <div className="rounded-md border border-dashed border-border p-2">
                            <div className={cn('flex w-3/5 flex-wrap gap-2 rounded-sm bg-muted p-2 text-sm', viewAlignClass(align, mitLeiste))} aria-live="polite">
                                {mitLeiste && <div className="min-w-fit basis-1/4 rounded-sm bg-sidebar p-2 text-xs text-sidebar-foreground">Seitenleiste</div>}
                                <div className="min-w-24 flex-1 p-1">
                                    Seitenbereich: {wirkt === 'start' ? 'links' : 'zentriert'}
                                    {align === 'auto' && ' (automatisch)'}
                                </div>
                            </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Die Person wählt im Fenster «Erscheinungsbild». Wirkt nur, wenn die Seite schmaler als das Fenster ist (nicht bei «Voll»).
                        </p>
                    </Example>
                    <Example label="Kopfzeile rechts: Ansicht, Vollbild, Farbschema, Kontrast – alles 36 px hoch (DS19)" className="p-0">
                        <AppHeader product="Glossary" homeUrl="#/ansicht" modules={MODULES} currentModule="glossary">
                            <div className="hidden items-center gap-2 desk:flex">
                                <ViewWidthToggle value={view} onChange={setView} />
                                <ViewAlignToggle sideNav always />
                                <FullscreenButton />
                            </div>
                            <ColorSchemeToggle value={scheme} onChange={setScheme} />
                            <ContrastToggle value={kontrast} onChange={setKontrast} />
                            <Button variant="outline">Abmelden</Button>
                        </AppHeader>
                    </Example>
                </div>
            }
            code={`
import { AppFooter, FullscreenButton, ViewWidthToggle, useViewAlign, useViewWidth, viewAlignClass, viewWidthClass } from '@eduksx/ui';

const [view, setView] = useViewWidth();   // speichert «eduksx:ansicht», Vorgabe «Darstellungsoptimiert»
const [align] = useViewAlign();           // «eduksx:ausrichtung», Vorgabe «Automatisch»; wählen im Erscheinungsbild
const sideNav = true;                     // Modul mit Seitenleiste (SidebarLayout) → automatisch links

<ViewWidthToggle value={view} onChange={setView} />
<ViewAlignToggle sideNav={sideNav} />     // erscheint nur, wenn die Person es im Erscheinungsbild einschaltet
<FullscreenButton />
<div className={cn('w-full', viewWidthClass(view, 'work'), viewAlignClass(align, sideNav))}>…</div>
// Seitenart (#215): 'info' bis Breit, 'work' bis Voll, 'narrow' immer darstellungsoptimiert (true = 'narrow')
<AppFooter … widthClassName={viewWidthClass(view)} alignClassName={viewAlignClass(align, sideNav)} />
`}
            pruefen={[
                'Vier Symbol-Knöpfe Handy, Laptop, Pfeil, Maximieren; Tooltip und Bildschirmleser sagen die Ansicht',
                'Seitenbereich wird 384 px, 1152 px, 1536 px bzw. ganz breit',
                'Seitenart: bei «Voll» bleibt die Info-Seite auf Breit, die Arbeitsseite wird ganz breit, die schmale Seite bleibt 1152 px',
                'Erscheinungsbild › «Ausrichtung in der Kopfzeile zeigen» blendet die drei Knöpfe neben der Breite ein',
                'Ausrichtung: Automatisch = links mit Seitenleiste, zentriert ohne; Zentriert und Links übersteuern',
                'Vorgabe der Schule: Die Ausrichtung gilt, bis die Person selbst wählt; «Auf Vorgabe zurücksetzen» stellt sie wieder her',
                'Vollbild startet, Knopf heisst danach «Vollbild beenden», Escape beendet',
                'In der Kopfzeile: auf dem Handy ist die Ansicht ausgeblendet (desk:), Farbschema bleibt',
            ]}
        />
    );
}
