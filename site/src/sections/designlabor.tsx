const studies = [
    { path: 'prototypes/eduksx', title: 'EduKSX entdecken', icon: 'glossary', description: 'Erlebe einen Schultag mit vier Modulen und erkunde das gesamte Portfolio.' },
    { path: 'gallery', title: 'Icons vergleichen', icon: 'registry', description: 'Stelle zwei Varianten nebeneinander und teste Grösse, Hintergrund und Export.' },
];

const claudeSeiten = [
    { path: 'index', title: 'EduKSX-Microsite (Claude)', description: 'Scroll-Story mit 3D-Würfel-Logo und Modulbühne, dazu Module, Glossary, Codex, Prinzipien und Mitmachen.' },
    { path: 'module', title: 'Alle Module (Claude)', description: 'Die 16 Bausteine der Produktfamilie, filterbar nach Bereich und Stand.' },
];

export function Designlabor() {
    return (
        <div className="space-y-10">
        <section aria-label="Campus V4" className="space-y-4">
            <p>Campus V4 ist eine Designstudie. Die freigegebenen Symbole findest du unter <a className="text-link underline" href="#/icons">Icons</a>.</p>
            <div className="grid gap-4 sm:grid-cols-2">
                {studies.map(({ path, title, icon, description }) => (
                    <a key={path} className="block rounded-xl border border-border bg-card p-6 text-card-foreground hover:border-primary"
                        href={`./designlabor/chatgpt/${path}/index.html`} target="_top">
                        <img width="88" height="88" alt="" src={`./designlabor/chatgpt/icons/campus/v4/3d/eduksx-${icon}-color.svg`} />
                        <h2 className="my-2 text-xl font-semibold">{title} <span aria-hidden="true">↗</span></h2>
                        <p>{description}</p>
                    </a>
                ))}
            </div>
        </section>
        <section aria-label="Claude-Microsite" className="space-y-4">
            <p>Microsite-Studie aus dem Bereich Claude (#247). Sie nutzt das freigegebene Icon-Set; die Würfel im Logo sind ein Entwurf.</p>
            <div className="grid gap-4 sm:grid-cols-2">
                {claudeSeiten.map(({ path, title, description }) => (
                    <a key={path} className="block rounded-xl border border-border bg-card p-6 text-card-foreground hover:border-primary"
                        href={`./designlabor/claude/microsite/${path}.html`} target="_top">
                        <img width="88" height="88" alt="" src="./icons/svg/eduksx-tile-dark.svg" />
                        <h2 className="my-2 text-xl font-semibold">{title} <span aria-hidden="true">↗</span></h2>
                        <p>{description}</p>
                    </a>
                ))}
            </div>
        </section>
        </div>
    );
}
