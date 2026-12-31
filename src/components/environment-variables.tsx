import { useMemo, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';
import { Badge } from './badge';
import { DataTable, type DataColumn } from './data-table';
import { NativeSelect } from './field';
import { LockSymbol } from './symbols';

/*
 * Baustein «Umgebungsvariablen» (KONZEPT-BAUSTEINE 2.97, #480, KONZEPT-ADMINSEITEN D1): Gruppen, Suche, Bedeutung, Herkunft und Wert oder
 * «gesetzt / nicht gesetzt». Nur lesen (ADS4), kein Export, nichts im Browser gemerkt.
 *
 * Datenschutz (ADS3, ADS9): Eine Variable gilt als geheim, bis das Modul sie mit `visible: true` ausdrücklich freigibt. Für geheime
 * gibt es im Typ kein Feld für den Wert, und kommt trotzdem einer an, zeigt der Baustein ihn nicht. Das ersetzt die Prüfung auf dem
 * Server nicht: Was der Server schickt, steht im Browser. Er darf geheime Werte, auch deren Länge oder Anfang, nie mitgeben.
 * Auch bei sichtbaren Variablen verbirgt er Zugangsdaten, Benutzernamen und Abfragewerte in Adressen sowie persönliche Mailadressen
 * (ADS9): Der Baustein zeigt den Wert, wie er kommt.
 * Eigenes Recht, frischer zweiter Faktor, `no-store` und Protokoll (ADS7, ADS10, ADS11) sind Sache des Moduls.
 */

type VariableBase = {
    name: string;
    /** Was die Variable bewirkt, in einem Satz */
    description?: string;
    /** Woher der Wert kommt, z. B. «Umgebung», «Datei .env», «Vorgabe» */
    origin?: string;
};

export type EnvironmentVariable = VariableBase &
    (
        | { /** auf der Positivliste des Servers: Wert darf erscheinen */ visible: true; /** `null`: nicht gesetzt */ value: string | null; set?: never }
        | { visible?: false; /** nur ob gesetzt, nie der Wert */ set: boolean; value?: never }
    );

export type EnvironmentGroup = { id: string; label: string; variables: EnvironmentVariable[] };

export type EnvironmentVariablesProps = {
    groups: EnvironmentGroup[];
    /** Name der Tabelle für Bildschirmleser */
    caption?: string;
    loading?: boolean;
    error?: ReactNode;
    onRetry?: () => void;
    className?: string;
};

type Zeile = { id: string; name: string; description: string; origin: string; gesetzt: boolean; wert: string | null };

export function EnvironmentVariables({ groups, caption = tr('Umgebungsvariablen'), loading, error, onRetry, className }: EnvironmentVariablesProps) {
    const sprache = useUiLanguage();
    const [stand, setStand] = useState('');
    const zeilen = useMemo<Zeile[]>(
        () =>
            groups.flatMap((g) =>
                g.variables.map((v) => ({
                    id: `${g.id}:${v.name}`,
                    name: v.name,
                    description: v.description ?? '',
                    origin: v.origin ?? '',
                    gesetzt: v.visible === true ? v.value !== null : v.set === true,
                    wert: v.visible === true ? v.value : null,
                })),
            ),
        [groups],
    );
    const sichtbar = useMemo(() => (stand ? zeilen.filter((z) => z.gesetzt === (stand === 'gesetzt')) : zeilen), [zeilen, stand]);
    const spalten = useMemo<DataColumn<Zeile>[]>(
        () => [
            { key: 'name', label: tr('Variable'), pin: 'left', card: 'title', cell: (z) => <code className="font-mono text-sm font-medium break-all">{z.name}</code> },
            { key: 'description', label: tr('Bedeutung'), wrap: true, width: 320 },
            { key: 'origin', label: tr('Herkunft') },
            // Schlüssel steht nicht in der Zeile, damit die Suche den angezeigten Stand findet
            { key: 'anzeige', label: tr('Wert'), wrap: true, width: 280, sortValue: (z) => z.wert ?? (z.gesetzt ? tr('gesetzt') : tr('nicht gesetzt')), cell: (z) => <Wert zeile={z} /> },
        ],
        // `sprache`: Texte neu holen, wenn die Sprache wechselt
        [sprache],
    );
    return (
        <div data-edx="umgebungsvariablen" data-slot="environment-variables" className={cn('min-w-0', className)}>
            <DataTable
                caption={caption}
                columns={spalten}
                rows={sichtbar}
                groups={groups.map((g) => ({ key: g.id, label: g.label, rowIds: g.variables.map((v) => `${g.id}:${v.name}`) }))}
                exportable={false}
                filterable={false}
                columnPicker={false}
                scroll="page"
                loading={loading}
                error={error}
                onRetry={onRetry}
                filtered={stand !== ''}
                onResetFilters={() => setStand('')}
                toolbarStart={
                    <NativeSelect aria-label={tr('Nach Stand filtern')} value={stand} onChange={(e) => setStand(e.target.value)} className="w-auto">
                        <option value="">{tr('Alle Variablen')}</option>
                        <option value="gesetzt">{tr('Nur gesetzte')}</option>
                        <option value="leer">{tr('Nur nicht gesetzte')}</option>
                    </NativeSelect>
                }
            />
        </div>
    );
}

function Wert({ zeile }: { zeile: Zeile }) {
    if (!zeile.gesetzt) return <Badge variant="outline">{tr('nicht gesetzt')}</Badge>;
    if (zeile.wert === null)
        return (
            <Badge variant="secondary">
                <LockSymbol className="size-3" />
                {tr('gesetzt')}
            </Badge>
        );
    return zeile.wert === '' ? <span className="text-muted-foreground">{tr('leerer Text')}</span> : <code className="font-mono text-sm break-all">{zeile.wert}</code>;
}
