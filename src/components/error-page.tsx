import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ERROR_PAGES, type ErrorPageKind } from '../lib/error-pages';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Fehlerseiten» (Rückmeldung, KONZEPT-BAUSTEINE 2.88): ganze Seite, wenn ein Aufruf nicht geht. Dieselben Texte gibt
 * es als fertige HTML-Dateien (`@eduksx/ui/fehlerseiten/404.html` usw.), falls das Modul selbst nicht antworten kann.
 * Nie technische Angaben zeigen (Pfade, Abfragen, Versionen); eine Kennung genügt, damit der Support die Meldung findet.
 */

export type ErrorPageProps = {
    kind: ErrorPageKind;
    /** Nächster Schritt: ein Haupt- und höchstens ein weiterer Knopf */
    actions?: ReactNode;
    /** Eigener Text statt der Vorgabe, z. B. wer das Recht vergibt */
    children?: ReactNode;
    /** Kennung der Meldung für den Support */
    reference?: string;
    /** Ebene des Titels, Vorgabe 1 */
    level?: 1 | 2;
    className?: string;
};

export function ErrorPage({ kind, actions, children, reference, level = 1, className }: ErrorPageProps) {
    useUiLanguage();
    const t = ERROR_PAGES[kind];
    const H = `h${level}` as 'h1';
    return (
        <section data-edx="fehlerseiten" data-slot="error-page" data-kind={kind} className={cn('mx-auto grid w-full max-w-prose justify-items-start gap-4 py-12', className)}>
            <p className="text-sm font-medium text-muted-foreground">{tr('Fehlercode')} {t.code}</p>
            <H className="typo-h1">{tr(t.title)}</H>
            <div className="text-base text-muted-foreground">{children ?? <p>{tr(t.text)}</p>}</div>
            {actions && <div className="flex flex-wrap gap-3 pt-2">{actions}</div>}
            {reference && (
                <p className="text-sm text-muted-foreground">
                    {tr('Kennung für den Support:')} <span className="font-mono select-all">{reference}</span>
                </p>
            )}
        </section>
    );
}
