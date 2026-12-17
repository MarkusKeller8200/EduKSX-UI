// Abgleich der axe-Funde aus dem Browserlauf mit der Liste der bekannten Funde (#224, bildvergleich.mjs).
/**
 * axe-Funde gegen die Liste der bekannten Funde: neue Funde scheitern, erledigte Einträge werden gemeldet.
 *
 * @param {Record<string, string[]>} funde    «variante/seite» → Regel-IDs (nur serious und critical)
 * @param {Record<string, string[]>} bekannt  dieselbe Form, aus axe-bekannt.json
 * @param {string[] | null} geprueft          geprüfte Schlüssel; null = alle (Einträge ausserhalb gelten nicht als erledigt)
 */
export function axeAbgleich(funde, bekannt, geprueft = null) {
    const neu = [];
    const erledigt = [];
    for (const [ort, regeln] of Object.entries(funde)) {
        for (const regel of regeln) if (!(bekannt[ort] ?? []).includes(regel)) neu.push(`${ort}: ${regel}`);
    }
    for (const [ort, regeln] of Object.entries(bekannt)) {
        if (geprueft !== null && !geprueft.includes(ort)) continue;
        for (const regel of regeln) if (!(funde[ort] ?? []).includes(regel)) erledigt.push(`${ort}: ${regel}`);
    }
    return { neu: neu.sort(), erledigt: erledigt.sort() };
}
