import { useId, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { CodeBlock } from './code-block';
import { ChevronDownSymbol, ChevronRightSymbol } from './symbols';
import { WideContent } from './wide-content';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Schnittstelle» und Seitenmuster «Entwickler» (KONZEPT-BAUSTEINE 2.71, #187, DS32).
 * Herkunft: alle Modul-Prototypen (Staffing, Flow, Sign, Time, AI) haben eine Seite «Entwickler» mit Datenbank,
 * API und Pflichtenheft; INTRANET (API-Referenz).
 * - `ApiEndpoint`: ein Aufruf mit **Methode als Text** (GET, POST, PUT, PATCH, DELETE; Farbe nur zusätzlich), Pfad in
 *   Mono, Kurzbeschreibung, aufklappbar Parameter, Beispiel-Anfrage und -Antwort (CodeBlock mit Kopieren).
 * - Seitenmuster «Entwickler»: Reiter **Schnittstelle** (Gruppen nach Ressource, je Gruppe `ApiEndpoint`), **Datenmodell**,
 *   **Anforderungen**; Kopf mit Version der Schnittstelle und Link auf die OpenAPI-Datei. Eine interaktive Referenz
 *   (Scalar, Swagger UI) darf das Modul zusätzlich einbinden – ausserhalb von `@eduksx/ui` (keine Abhängigkeit im Paket).
 * - Beispiele nur mit erfundenen Daten.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const METHODE: Record<HttpMethod, string> = {
    GET: 'bg-info-soft text-foreground border-info',
    POST: 'bg-success-soft text-foreground border-success',
    PUT: 'bg-warning-soft text-foreground border-warning',
    PATCH: 'bg-warning-soft text-foreground border-warning',
    DELETE: 'bg-destructive-soft text-destructive-foreground border-destructive',
};

export type ApiParameter = { name: string; in: 'path' | 'query' | 'body' | 'header'; type: string; required?: boolean; description?: ReactNode };

export type ApiEndpointProps = {
    method: HttpMethod;
    path: string;
    summary: ReactNode;
    description?: ReactNode;
    parameters?: ApiParameter[];
    request?: string;
    response?: string;
    /** Rolle bzw. Berechtigung, z. B. «staffing.admin» */
    permission?: string;
    defaultOpen?: boolean;
    /** Stufe der Überschrift (Vorgabe 4), passend zur Überschrift darüber */
    level?: 2 | 3 | 4 | 5 | 6;
    className?: string;
};

export function ApiEndpoint({ method, path, summary, description, parameters = [], request, response, permission, defaultOpen = false, level = 4, className }: ApiEndpointProps) {
    useUiLanguage();
    const [auf, setAuf] = useState(defaultOpen);
    const id = useId();
    const H = `h${level}` as 'h4';
    const mehr = Boolean(description || parameters.length || request || response || permission);
    return (
        <article data-edx="muster-entwickler" data-slot="api-endpoint" data-method={method} className={cn('rounded-lg border border-border bg-card', className)}>
            <H className="m-0">
                <button
                    type="button"
                    aria-expanded={mehr ? auf : undefined}
                    aria-controls={mehr ? id : undefined}
                    disabled={!mehr}
                    onClick={() => setAuf(!auf)}
                    className="flex w-full flex-wrap items-center gap-2 rounded-lg p-3 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:hover:bg-transparent"
                >
                    {mehr && (auf ? <ChevronDownSymbol className="size-4 text-muted-foreground" /> : <ChevronRightSymbol className="size-4 text-muted-foreground" />)}
                    <span className={cn('inline-flex w-16 justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-semibold', METHODE[method])}>{method}</span>
                    <code className="font-mono text-sm break-all">{path}</code>
                    <span className="text-muted-foreground">{summary}</span>
                </button>
            </H>
            {mehr && auf && (
                <div id={id} className="grid gap-3 border-t border-border p-3 text-sm">
                    {description && <div>{description}</div>}
                    {permission && (
                        <p className="text-xs text-muted-foreground">
                            {tr('Berechtigung:')} <code className="font-mono">{permission}</code>
                        </p>
                    )}
                    {parameters.length > 0 && (
                        <WideContent label={tr('Parameter')}>
                            <table className="w-full text-left text-xs">
                                <caption className="sr-only">{tr('Parameter')}</caption>
                                <thead className="text-muted-foreground">
                                    <tr>
                                        <th scope="col" className="p-1 font-medium">{tr('Name')}</th>
                                        <th scope="col" className="p-1 font-medium">{tr('Ort')}</th>
                                        <th scope="col" className="p-1 font-medium">{tr('Typ')}</th>
                                        <th scope="col" className="p-1 font-medium">{tr('Beschreibung')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {parameters.map((p) => (
                                        <tr key={`${p.in}-${p.name}`} className="border-t border-border">
                                            <td className="p-1 font-mono">
                                                {p.name}
                                                {p.required && <span className="text-destructive-foreground"> *<span className="sr-only"> {tr('Pflicht')}</span></span>}
                                            </td>
                                            <td className="p-1">{p.in}</td>
                                            <td className="p-1 font-mono">{p.type}</td>
                                            <td className="p-1">{p.description}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </WideContent>
                    )}
                    {request && <CodeBlock title={tr('Beispiel-Anfrage')} language="json" code={request} />}
                    {response && <CodeBlock title={tr('Beispiel-Antwort')} language="json" code={response} />}
                </div>
            )}
        </article>
    );
}
