/**
 * Abgleich der GUI-Prototypen zu GitHub (#133, KONZEPT-BAUSTEINE §6.6): GitHub kann die SQLite-Datei auf dem
 * DEV-Server nicht lesen, darum schickt der Server den Stand. Er schreibt `site/src/stand.json` auf den Branch
 * `gui-prototypen/stand` und öffnet dazu einen Pull Request (oder ergänzt den offenen). Der Merge ist der Nachweis.
 *
 * Token nur auf dem Server: `GUI_PROTOTYP_GITHUB_TOKEN` (fein eingeschränkt auf dieses Repo: Contents und
 * Pull requests lesen/schreiben). Repo: `GUI_PROTOTYP_GITHUB_REPO` (Vorgabe MarkusKeller8200/EduKSX-UI).
 */
import { Hinweis } from './fehler.mjs';
import { standName } from './prototypen.mjs';

export const PFAD = 'site/src/stand.json';
export const BRANCH = 'gui-prototypen/stand';

/** Inhalt von stand.json: Schlüssel sortiert, zwei Leerzeichen, Zeilenende – gleich wie im Repo. */
export function standText(alle) {
    const sortiert = Object.fromEntries(Object.keys(alle).sort().map((k) => [k, alle[k]]));
    return `${JSON.stringify(sortiert, null, 2)}\n`;
}

export function githubEinstellungen(env = process.env) {
    const token = (env.GUI_PROTOTYP_GITHUB_TOKEN ?? '').trim();
    const repo = (env.GUI_PROTOTYP_GITHUB_REPO ?? 'MarkusKeller8200/EduKSX-UI').trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error(`GUI_PROTOTYP_GITHUB_REPO ungültig: «${repo}».`);
    return token ? { token, repo } : null;
}

/** Kurze Zusammenfassung für den PR: verbindliche und offene Version je Baustein. */
export function zusammenfassung(alle) {
    return Object.keys(alle)
        .sort()
        .map((k) => {
            const v = alle[k].versionen ?? [];
            const verbindlich = [...v].reverse().find((x) => x.status === 'freigegeben');
            const offen = v.find((x) => x.status === 'entwicklung' || x.status === 'pruefung');
            return `| ${k} | ${verbindlich ? standName(verbindlich) : '–'} | ${offen ? `${standName(offen)} (${offen.status})` : '–'} |`;
        })
        .join('\n');
}

/**
 * Stand nach GitHub schicken. `holen` ist austauschbar (Tests).
 * @returns {{ status: 'unveraendert' | 'aktualisiert' | 'neu', url?: string }}
 */
export async function standNachGithub(alle, { token, repo }, { holen = fetch, person = '' } = {}) {
    const api = async (pfad, opt = {}) => {
        const res = await holen(`https://api.github.com/repos/${repo}${pfad}`, {
            ...opt,
            headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json', 'User-Agent': 'eduksx-gui-prototypen' },
        });
        if (res.status === 404 && opt.leer404) return null;
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            throw new Hinweis(res.status === 401 || res.status === 403 ? 'GitHub lehnt das Token ab (Rechte: Contents und Pull requests lesen/schreiben).' : `GitHub antwortet mit ${res.status}: ${text.slice(0, 200)}`);
        }
        return res.status === 204 ? null : res.json();
    };
    const inhalt = standText(alle);
    const main = await api('/git/ref/heads/main');
    const offenePrs = await api(`/pulls?state=open&head=${encodeURIComponent(`${repo.split('/')[0]}:${BRANCH}`)}`);
    const pr = offenePrs[0];
    const ref = await api(`/git/ref/heads/${BRANCH}`, { leer404: true });
    if (!ref) await api('/git/refs', { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${BRANCH}`, sha: main.object.sha }) });
    else if (!pr) await api(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: main.object.sha, force: true }) });
    const datei = await api(`/contents/${PFAD}?ref=${encodeURIComponent(BRANCH)}`, { leer404: true });
    const alt = datei ? Buffer.from(datei.content, 'base64').toString('utf8') : '';
    if (alt === inhalt) return { status: 'unveraendert', url: pr?.html_url };
    await api(`/contents/${PFAD}`, {
        method: 'PUT',
        body: JSON.stringify({ message: 'GUI-Prototypen: Stand vom DEV-Server\n\nRefs #133', content: Buffer.from(inhalt, 'utf8').toString('base64'), branch: BRANCH, ...(datei ? { sha: datei.sha } : {}) }),
    });
    if (pr) return { status: 'aktualisiert', url: pr.html_url };
    const neu = await api('/pulls', {
        method: 'POST',
        body: JSON.stringify({
            title: 'GUI-Prototypen: Stand vom DEV-Server',
            head: BRANCH,
            base: 'main',
            body: `Freigegebener Arbeitsstand der GUI-Prototypen aus der SQLite-Datei des DEV-Servers${person ? ` (ausgelöst von ${person})` : ''} (KONZEPT-BAUSTEINE §6.6). Nach dem Merge zeigen GitHub Pages und die Module diesen Stand.\n\n| Baustein | Verbindlich | Offen |\n| --- | --- | --- |\n${zusammenfassung(alle)}\n\nRefs #133`,
        }),
    });
    return { status: 'neu', url: neu.html_url };
}
