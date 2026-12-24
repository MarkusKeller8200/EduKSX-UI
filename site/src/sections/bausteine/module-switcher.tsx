import { ModuleSwitcher } from '../../../../src/components/module-switcher';
import { Example } from '../../ui';
import { MODULES } from './beispieldaten';
import { BausteinSeite } from './vorlage';

export function ModuleSwitcherSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="ModuleSwitcher" className="flex min-h-80 justify-end">
                        <ModuleSwitcher modules={MODULES} current="codex" />
                    </Example>
                    <Example label="Liste lädt" className="flex min-h-28 justify-end">
                        <ModuleSwitcher modules={[]} loading />
                    </Example>
                    <Example label="Liste leer" className="flex min-h-28 justify-end">
                        <ModuleSwitcher modules={[]} showEmpty />
                    </Example>
                    <Example label="Nur ein Modul" className="flex min-h-32 justify-end">
                        <ModuleSwitcher modules={MODULES.filter((m) => m.key === 'codex')} current="codex" />
                    </Example>
                </div>
            }
            code={`
import { ModuleSwitcher, moduleLinks } from '@eduksx/ui';

<ModuleSwitcher modules={moduleLinks(antwort)} current="codex" />   // antwort aus GET /api/v1/me/modules (S7)
<ModuleSwitcher modules={[]} loading />                               // Liste lädt noch
<ModuleSwitcher modules={[]} showEmpty />                             // leere Liste sagen statt Knopf weglassen
`}
            pruefen={['Enter/Leertaste öffnet, Escape schliesst und setzt den Fokus zurück', 'Aktuelles Modul ist hervorgehoben und als aria-current markiert', 'Tab hinter das letzte Modul oder Shift+Tab vor den Knopf schliesst die Liste (#12)']}
        />
    );
}
