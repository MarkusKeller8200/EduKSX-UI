import type { ReactNode } from 'react';
import { AdminFrame, type AdminPageProps } from '../lib/admin-page';
import { Facts } from '../lib/portal';
import { tr, useUiLanguage } from '../lib/i18n';
import { Alert } from './alert';
import { PageSection } from './page-section';

/*
 * Baustein «Laufzeit» (KONZEPT-BAUSTEINE 2.109, #515; KONZEPT-ADMINSEITEN D4, E3-8), zu `runtime` aus EduKSX-Core: Versionen, Treiber,
 * Schalter und Migrationen. Nur lesen, ohne Werte der Umgebung.
 */

export type RuntimeInfoData = {
    versions: { module: { key: string; version: string }; core: string | null; php: string; laravel: string; database: string | null };
    stage: string;
    /** Art des Treibers, `other` für unbekannte */
    drivers: Partial<Record<'database' | 'cache' | 'queue' | 'session' | 'mail' | 'storage' | 'log', string>>;
    switches: Partial<Record<'debug' | 'maintenance' | 'config_cached' | 'routes_cached' | 'events_cached' | 'opcache', boolean>>;
    /** `null`: Die Tabelle der Migrationen fehlt */
    migrations: { applied: number; pending: string[]; last: string | null } | null;
};

export type RuntimeInfoProps = AdminPageProps<RuntimeInfoData>;

export function RuntimeInfo({ data, ...frame }: RuntimeInfoProps) {
    useUiLanguage();
    return (
        <AdminFrame data-edx="core-laufzeit" slot="runtime-info" data={data} {...frame}>
            {() => <Inhalt data={data!} />}
        </AdminFrame>
    );
}

function Inhalt({ data: { versions, stage, drivers, switches, migrations } }: { data: RuntimeInfoData }) {
    const stufe: Record<string, string> = { dev: tr('Entwicklung'), test: tr('Test'), prod: tr('Produktion') };
    const treiber: [string, string | undefined][] = [
        [tr('Datenbank'), drivers.database],
        [tr('Zwischenspeicher'), drivers.cache],
        [tr('Warteschlange'), drivers.queue],
        [tr('Sitzungen'), drivers.session],
        [tr('E-Mail'), drivers.mail],
        [tr('Ablage'), drivers.storage],
        [tr('Protokoll'), drivers.log],
    ];
    const schalter: [string, boolean | undefined][] = [
        [tr('Fehleranzeige (Debug)'), switches.debug],
        [tr('Wartungsmodus'), switches.maintenance],
        [tr('Konfiguration vorbereitet'), switches.config_cached],
        [tr('Routen vorbereitet'), switches.routes_cached],
        [tr('Ereignisse vorbereitet'), switches.events_cached],
        [tr('PHP-Beschleuniger (OPcache)'), switches.opcache],
    ];
    const unbekannt = tr('unbekannt');
    const code = (text: string | null | undefined): ReactNode => (text ? <span translate="no">{text}</span> : unbekannt);
    return (
        <>
            {switches.debug && stage !== 'dev' && (
                <Alert variant="warning" title={tr('Die Fehleranzeige ist eingeschaltet')}>
                    {tr('Sie kann Einzelheiten zur Anwendung zeigen und gehört ausserhalb der Entwicklung ausgeschaltet.')}
                </Alert>
            )}
            <PageSection title={tr('Versionen')} level={3} columns={1}>
                <Facts
                    items={[
                        [tr('Modul'), code(versions.module.version)],
                        [tr('Umgebung'), stufe[stage] ?? unbekannt],
                        ['EduKSX-Core', code(versions.core)],
                        ['PHP', code(versions.php)],
                        ['Laravel', code(versions.laravel)],
                        [tr('Datenbank'), code(versions.database)],
                    ]}
                />
            </PageSection>
            <PageSection title={tr('Treiber')} level={3} columns={1}>
                <Facts items={treiber.map(([name, wert]) => [name, wert === 'other' ? tr('anderer') : code(wert)])} />
            </PageSection>
            <PageSection title={tr('Schalter')} level={3} columns={1}>
                <Facts items={schalter.map(([name, an]) => [name, an === undefined ? unbekannt : an ? tr('ein') : tr('aus')])} />
            </PageSection>
            <PageSection title={tr('Migrationen der Datenbank')} level={3} columns={1}>
                {migrations === null ? (
                    <Alert variant="warning">{tr('Die Datenbank ist noch nicht eingerichtet.')}</Alert>
                ) : (
                    <div className="grid gap-3">
                        <Facts
                            items={[
                                [tr('Ausgeführt'), migrations.applied],
                                [tr('Letzte'), migrations.last ? <code className="font-mono text-xs break-all">{migrations.last}</code> : '–'],
                            ]}
                        />
                        {migrations.pending.length > 0 ? (
                            <Alert variant="warning" title={tr('{0} Migrationen stehen noch aus', migrations.pending.length)}>
                                <ul className="grid gap-1">
                                    {migrations.pending.map((m) => (
                                        <li key={m}>
                                            <code className="font-mono text-xs break-all">{m}</code>
                                        </li>
                                    ))}
                                </ul>
                            </Alert>
                        ) : (
                            <p className="text-sm text-muted-foreground">{tr('Keine ausstehend.')}</p>
                        )}
                    </div>
                )}
            </PageSection>
        </>
    );
}
