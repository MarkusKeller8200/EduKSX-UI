import { AppFooter } from '../../../../src/components/app-footer';
import { Example } from '../../ui';
import { LeisteFusszeileBeispiel } from './registry-runde-2';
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
                    <Example label="AppFooter mit allen Pflichtlinks (MV8)" className="p-0">
                        <AppFooter
                            {...PFLICHT}
                            sticky={false}
                            imprintHref="#/app-footer"
                            apiHref="#/app-footer"
                            developerHref="#/app-footer"
                            aiHref="#/app-footer"
                            dataLicense="Daten CC BY 4.0"
                            dataLicenseUrl="https://creativecommons.org/licenses/by/4.0/deed.de"
                            pagesUrl="https://markuskeller8200.github.io/EduKSX-UI/"
                            sponsorUrl="https://ko-fi.com/markussxch"
                            links={[{ label: 'Text prüfen', href: '#/app-footer' }, { label: 'Administration', href: '#/app-footer' }]}
                        />
                    </Example>
                    <LeisteFusszeileBeispiel />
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
    imprintHref="/impressum"
    apiHref="/api/docs"
    developerHref="/entwickler"
    aiHref="/ki-hinweise"
    dataLicense="Daten CC BY 4.0"
    dataLicenseUrl="https://creativecommons.org/licenses/by/4.0/deed.de"
    pagesUrl={einstellungen.pages}      // leer: Link entfällt
    sponsorUrl={einstellungen.kofi}
    sourceUrl="https://github.com/MarkusKeller8200/EduKSX-Glossary/tree/v0.17.1"
    issuesUrl="https://github.com/MarkusKeller8200/EduKSX-Glossary/issues/new/choose"
    links={[{ label: 'Text prüfen', href: '/text-pruefen' }]}
    widthClassName={viewWidthClass(view)}
/>
`}
            pruefen={[
                'Desktop: links Version · Hilfe · Datenschutz · Rechtliches · Impressum · API · Entwickler · KI-Hinweise · Modullinks · Datenlizenz · GitHub Pages · Quellcode · Ko-fi · Fehler melden, rechts «Developed by MarKusSXCH»',
                'Handy hoch: eingeklappt, eine Zeile mit Signatur, Kurzversion und Ausklapp-Knopf; die Links öffnen darüber, der Knopf bleibt am selben Ort; Knopf mit Tab erreichbar, Enter/Leertaste klappt auf, Bildschirmleser sagt «ausgeklappt»/«eingeklappt»',
                'Lange Seite: Fusszeile bleibt unten, der letzte Absatz lässt sich ganz darüber scrollen',
                'Links hell und dunkel gut lesbar (Kontrast 4,5 : 1), Fokus sichtbar',
            ]}
        />
    );
}
