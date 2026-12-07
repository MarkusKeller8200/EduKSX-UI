import { AppFooter } from '../../../../src/components/app-footer';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

// Erfundene Adressen (AGENTS.md: keine echten Daten in Beispielen).
const PFLICHT = {
    version: '0.17.1',
    versionHref: '#/app-footer',
    helpHref: '#/app-footer',
    privacyHref: '#/app-footer',
    legalHref: '#/app-footer',
    sourceUrl: 'https://github.com/MarkusKeller8200/EduKSX-UI',
    issuesUrl: 'https://github.com/MarkusKeller8200/EduKSX-UI/issues/new/choose',
};

export function AppFooterSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="AppFooter mit Pflichtlinks und Modullinks" className="p-0">
                        <AppFooter {...PFLICHT} sticky={false} links={[{ label: 'API', href: '#/app-footer' }, { label: 'Daten CC BY 4.0', href: '#/app-footer' }]} />
                    </Example>
                    <Example label="AppFooter auf einer langen Seite (sticky)" className="p-0">
                        <div className="h-56 overflow-y-auto" tabIndex={0} aria-label="Lange Beispielseite">
                            <div className="space-y-3 p-4">
                                {Array.from({ length: 12 }, (_, i) => (
                                    <p key={i} className="max-w-prose">
                                        Absatz {i + 1}: Beim Scrollen bleibt die Fusszeile unten sichtbar und verdeckt keinen Inhalt.
                                    </p>
                                ))}
                            </div>
                            <AppFooter {...PFLICHT} />
                        </div>
                    </Example>
                    <Example label="AppFooter ohne Signatur (M4, vom Admin abgeschaltet)" className="p-0">
                        <AppFooter {...PFLICHT} sticky={false} signature={false} />
                    </Example>
                </div>
            }
            code={`
import { AppFooter, viewWidthClass, useViewWidth } from '@eduksx/ui';

const [view] = useViewWidth();

<AppFooter
    version="0.17.1"
    versionHref="/versionen"
    helpHref="/hilfe"
    privacyHref="/datenschutz"
    legalHref="/rechtliches"
    sourceUrl="https://github.com/MarkusKeller8200/EduKSX-Glossary/tree/v0.17.1"
    issuesUrl="https://github.com/MarkusKeller8200/EduKSX-Glossary/issues/new/choose"
    links={[{ label: 'API', href: '/api' }]}
    widthClassName={viewWidthClass(view)}
/>
`}
            pruefen={[
                'Desktop: links Version · Hilfe · Datenschutz · Rechtliches · Modullinks · Quellcode (AGPL-3.0) · Fehler melden, rechts «Developed by MarKusSXCH»',
                'Handy hoch: eingeklappt, nur Kurzversion, Ausklapp-Knopf und Signatur; Knopf mit Tab erreichbar, Enter/Leertaste klappt auf, Bildschirmleser sagt «ausgeklappt»/«eingeklappt»',
                'Lange Seite: Fusszeile bleibt unten, der letzte Absatz lässt sich ganz darüber scrollen',
                'Links hell und dunkel gut lesbar (Kontrast 4,5 : 1), Fokus sichtbar',
            ]}
        />
    );
}
