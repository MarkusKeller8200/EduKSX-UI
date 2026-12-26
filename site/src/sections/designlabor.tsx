import { eduksxIcons } from '../../../src/components/eduksx-icons.data';

const lab = './designlabor/chatgpt/';
const claude = './designlabor/claude/';
const home = lab + 'prototypes/eduksx/index.html';
const gallery = lab + 'gallery/index.html';
const variants = [
    ['2d', '2D hell'], ['3d', '3D hell'], ['2d-dark', '2D dunkel'], ['3d-dark', '3D dunkel'],
] as const;
const studies = [
    [home, 'EduKSX entdecken', 'glossary', 'Vier Stationen eines Schultags mit drehbaren Glaskacheln und Modulübersicht.'],
    [lab + 'prototypes/cockpit/Registry-Cockpit.html', 'Registry-Cockpit', 'registry', 'Original, Klassisch und Campus einzeln, zu zweit oder im Trio vergleichen.'],
    [gallery, 'Icons vergleichen', 'registry', 'Originale und Entwürfe nebeneinander ansehen und als SVG oder PNG speichern.'],
    [lab + 'prototypes/glossary/index.html', 'Glossary', 'codex', 'Begriffe suchen und zwischen Campus Classic und den Originalen wechseln.'],
    [lab + 'prototypes/landingpage/index.html', 'Erste Landingpage', 'intranet', 'Den frühen Entwurf des Schultags mit den ursprünglichen Icons ansehen.'],
] as const;
const pages = [
    ['index', 'EduKSX-Microsite (Claude)'], ['module', 'Alle Module (Claude)'], ['glossary', 'Glossary'],
    ['codex', 'Codex'], ['prinzipien', 'Prinzipien'], ['mitmachen', 'Mitmachen'],
] as const;
const link = 'text-link underline underline-offset-4';
const tile = 'rounded-xl border border-border bg-card p-4 text-card-foreground hover:border-primary-mark';

export function Designlabor() {
    return (
        <div className="space-y-10">
            <section className="space-y-4" aria-label="Campus V4">
                <h2 className="text-xl font-semibold">Campus V4 und Prototypen</h2>
                <p>Diese Entwürfe gehören zum <a className={link} href={lab + 'index.html'} target="_top">ChatGPT-Designlabor</a>. Die freigegebenen Symbole findest du unter <a className={link} href="#/icons">Icons</a>.</p>
                <div className="grid gap-4 md:grid-cols-2">
                    {studies.map(([href, title, icon, description]) => (
                        <a key={href} className={tile} href={href} target="_top">
                            <img width="80" height="80" alt="" src={lab + 'icons/campus/v4/3d/eduksx-' + icon + '-color.svg'} />
                            <h3 className="my-2 text-lg font-semibold">{title} <span aria-hidden="true">↗</span></h3>
                            <p>{description}</p>
                        </a>
                    ))}
                </div>
            </section>
            <section className="space-y-4" aria-label="Claude-Microsite">
                <h2 className="text-xl font-semibold">Claude-Microsite</h2>
                <p>Vergleiche das Würfellogo und die Modulbühne der <a className={link} href={claude + 'prototypes/landingpage/index.html'} target="_top">ersten Landingpage</a> mit den sechs Seiten der Microsite.</p>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {pages.map(([path, title]) => (
                        <a className={tile} key={path} href={claude + 'microsite/' + path + '.html'} target="_top">{title} <span aria-hidden="true">↗</span></a>
                    ))}
                </div>
                <a className={link} href={claude + 'index.html'} target="_top">Claude-Designlabor öffnen</a>
            </section>
            <section className="space-y-4" aria-label="Markenstudien">
                <h2 className="text-xl font-semibold">Wortmarke und Signet</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                    {['', '-dark'].map(mode => (
                        <div key={mode} className={'flex items-center justify-center gap-2 rounded-xl p-4 ' + (mode ? 'bg-[#181832]' : 'bg-white')}>
                            <img alt="" width="54" height="54" src={lab + 'icons/campus/v4/2d' + mode + '/eduksx-color.svg'} />
                            <img className="min-w-0" width="164" alt={mode ? 'EduKSX auf Dunkel' : 'EduKSX auf Hell'} src={lab + 'branding/wordmark/eduksx' + mode + '.svg'} />
                        </div>
                    ))}
                </div>
                <h3 className="font-semibold">Animationen im Schultag</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {['Glossary', 'Codex', 'Shop', 'Connect'].map(name => (
                        <a key={name} className={tile + ' text-center'} href={home + '#' + name.toLowerCase()} target="_top">
                            <img className="mx-auto mb-2" width="72" height="72" alt="" src={lab + 'animations/' + name.toLowerCase() + '.svg'} />
                            {name}
                        </a>
                    ))}
                </div>
            </section>
            <section className="space-y-4" aria-label="Icon-Übersicht">
                <h2 className="text-xl font-semibold">Campus V4 · {Object.keys(eduksxIcons).length} Motive</h2>
                <p>Jede Reihe zeigt 2D und 3D zuerst auf hellem, dann auf dunklem Grund. Öffne ein Motiv als SVG oder nutze den <a className={link} href={gallery} target="_top">direkten Vergleich</a>.</p>
                <div className="grid gap-4 lg:grid-cols-2">
                    {Object.entries(eduksxIcons).map(([id, { name }]) => (
                        <figure key={id} className="min-w-0">
                            <figcaption className="mb-2 font-semibold">{name.replace('EduKSX-', '')}</figcaption>
                            <div className="grid grid-cols-4">
                                {variants.map(([folder, label]) => {
                                    const src = lab + 'icons/campus/v4/' + folder + '/eduksx' + (id === 'eduksx' ? '' : '-' + id) + '-color.svg';
                                    return (
                                        <a key={folder} className={'flex min-h-12 items-center justify-center p-1 first:rounded-l-xl last:rounded-r-xl focus-visible:z-10 ' + (folder.endsWith('dark') ? 'bg-[#181832]' : 'bg-white')} href={src} target="_top">
                                            <img src={src} loading="lazy" width="88" height="88" alt={name + ' · ' + label} />
                                        </a>
                                    );
                                })}
                            </div>
                        </figure>
                    ))}
                </div>
            </section>
        </div>
    );
}
