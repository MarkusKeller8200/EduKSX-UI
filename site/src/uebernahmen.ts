import { ABSCHNITTE, UNVEROEFFENTLICHT, vergleiche, type VersionsAbschnitt } from './aenderungen';
import MODUL_STAND from './modul-stand.json';
import type { ProtoDaten } from './versionen';

/*
 * Überarbeitungen je Modul (#420, KONZEPT-BAUSTEINE §6.4). Ein Punkt entsteht nur, wenn ein veröffentlichter Eintrag im
 * CHANGELOG «Übernahme nötig» sagt und einen Baustein nennt, den das Modul verwendet: einer je Modul und Änderung, nicht je
 * Datei. Gespeichert ist nur, was abgehakt ist; Korrekturen und Erweiterungen kommen mit der Paketversion von selbst.
 */
export type ModulStand = Record<string, { /** verwendete Paketversion, null = noch nicht erfasst */ version: string | null; /** Baustein erst seit dieser Version verwendet */ seit: Record<string, string> }>;

export type Punkt = {
    /** Baustein, bei dem der Haken gespeichert wird (erste Kennung des Eintrags) */
    key: string;
    modul: string;
    /** `<Paketversion>/<Baustein>`, bei mehreren Einträgen mit `-2`, `-3` … */
    aenderung: string;
    version: string;
    text: string;
    /** betroffene Bausteine, die das Modul verwendet */
    bausteine: string[];
    /** Dateien des Moduls, die einen davon importieren */
    dateien: string[];
    /** true/false: das Modul hat die nötige Paketversion (nicht); undefined = Version nicht bekannt */
    versionVorhanden?: boolean;
    erledigt: boolean;
    erledigtAm?: string;
};

export const MODULE = MODUL_STAND as ModulStand;

/** Alle Punkte, neueste Version zuerst, je Version nach Modul. */
export function uebernahmen(daten: Pick<ProtoDaten, 'stand' | 'verwendung'>, abschnitte: VersionsAbschnitt[] = ABSCHNITTE, module: ModulStand = MODULE): Punkt[] {
    return abschnitte
        .filter((a) => a.version !== UNVEROEFFENTLICHT)
        .flatMap((a) => {
            const zaehler: Record<string, number> = {};
            return a.eintraege
                .filter((e) => e.uebernahme && e.seiten.length > 0)
                .flatMap((e) => {
                    const key = e.seiten[0]!;
                    const nr = (zaehler[key] = (zaehler[key] ?? 0) + 1);
                    const aenderung = `${a.version}/${key}${nr > 1 ? `-${nr}` : ''}`;
                    return Object.entries(module).flatMap(([modul, m]): Punkt[] => {
                        const dateienVon = (id: string) => (daten.verwendung[id] ?? []).filter((v) => v.modul === modul).map((v) => v.seite);
                        const bausteine = e.seiten.filter((id) => dateienVon(id).length > 0 && !(m.seit[id] && vergleiche(m.seit[id], a.version) >= 0));
                        if (bausteine.length === 0) return [];
                        const haken = daten.stand[key]?.uebernahmen?.find((u) => u.modul === modul && u.aenderung === aenderung);
                        return [
                            {
                                key,
                                modul,
                                aenderung,
                                version: a.version,
                                text: e.text,
                                bausteine,
                                dateien: [...new Set(bausteine.flatMap(dateienVon))].sort(),
                                versionVorhanden: m.version ? vergleiche(m.version, a.version) >= 0 : undefined,
                                erledigt: Boolean(haken),
                                erledigtAm: haken?.erledigtAm,
                            },
                        ];
                    });
                });
        });
}
