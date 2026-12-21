const studies = [
    { path: 'prototypes/eduksx', title: 'EduKSX entdecken', icon: 'glossary', description: 'Erlebe einen Schultag mit vier Modulen und erkunde das gesamte Portfolio.' },
    { path: 'gallery', title: 'Icons vergleichen', icon: 'registry', description: 'Stelle zwei Varianten nebeneinander und teste Grösse, Hintergrund und Export.' },
];

export function Designlabor() {
    return (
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
    );
}
