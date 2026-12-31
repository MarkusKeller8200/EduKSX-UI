import { APPEARANCE_STYLES, MODULE_SYMBOLS_LABELS } from '../../../../src/components/appearance';
import { Button } from '../../../../src/components/button';
import { Card, CardContent, CardHeader, Metric, PageHeader } from '../../../../src/components/card';
import { EDUKSX_ICON_NAMES } from '../../../../src/components/eduksx-icon';
import { eduksxIcons } from '../../../../src/components/eduksx-icons.data';
import { ModuleSymbol } from '../../../../src/components/module-symbol';
import { PublicHero, type PublicHeroModule } from '../../../../src/components/public-hero';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../../src/components/table';
import type { ModuleSymbolSet, Stil } from '../../../../src/lib/stil';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

const MODULE: PublicHeroModule[] = [
    { icon: 'glossary', name: 'Glossary', description: 'Begriffe und Abkürzungen der Schule' },
    { icon: 'codex', name: 'Codex', description: 'Rechtssammlungen der Gemeinden' },
    { icon: 'registry', name: 'Registry', description: 'Lernende, Klassen und Übertritte' },
    { icon: 'connect', name: 'Connect', description: 'Verbindet Module und Dienste' },
];

// Nur erfundene Beispieldaten (AGENTS.md).
function Anwendung({ stil }: { stil: Stil }) {
    return (
        <div data-stil={stil} className="grid gap-4 p-5 text-foreground">
            <PageHeader title="Übersicht" description="Übertritt, Schuljahr 2027/28" actions={<Button>Klassen planen</Button>} />
            <div className="grid grid-cols-2 gap-3">
                <Metric label="Lernende" value="36" tone="violet" />
                <Metric label="Zuteilung offen" value="4" tone="orange" />
            </div>
            <Card>
                <CardHeader title="Lernende" level={2} action={<Button variant="outline">Filter</Button>} />
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {[['Muster Anna', 'bestätigt'], ['Beispiel Ben', 'in Klärung'], ['Test Carla', 'offen']].map(([n, s]) => (
                                <TableRow key={n}>
                                    <TableCell>{n}</TableCell>
                                    <TableCell>{s}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

export function StilSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    {APPEARANCE_STYLES.map((s) => (
                        <Example key={s.key} label={`Startbild ${s.name}`} className="p-0">
                            <div data-stil={s.key}>
                                <PublicHero
                                    stil={s.key}
                                    level={2}
                                    eyebrow="Open Source aus der Schweiz"
                                    title="Schule, die"
                                    highlight="verbindet."
                                    description="EduKSX verbindet Wissen, Menschen und Abläufe. Modulare Software für Schulen und Gemeinden."
                                    actions={
                                        <>
                                            <Button size="lg">Module ansehen</Button>
                                            <Button size="lg" variant="outline">
                                                Mehr erfahren
                                            </Button>
                                        </>
                                    }
                                    modules={MODULE}
                                />
                            </div>
                        </Example>
                    ))}
                    {APPEARANCE_STYLES.map((s) => (
                        <Example key={s.key} label={`Anwendung ${s.name}`} className="p-0">
                            <Anwendung stil={s.key} />
                        </Example>
                    ))}
                    {(['klar', 'campus-2d', 'buehne-flach', 'clay', 'campus-3d', 'buehne-podest'] as ModuleSymbolSet[]).map((set) => (
                        <Example key={set} label={`Modul-Symbole ${MODULE_SYMBOLS_LABELS[set].name}`}>
                            <ul className="grid grid-cols-3 gap-4 text-center text-xs sm:grid-cols-6 lg:grid-cols-10">
                                {EDUKSX_ICON_NAMES.map((n) => (
                                    <li key={n} className="grid justify-items-center gap-1">
                                        <ModuleSymbol name={n} size={set === 'buehne-podest' ? 72 : 48} set={set} />
                                        <span className="max-w-full break-words">{eduksxIcons[n].name.replace('EduKSX-', '')}</span>
                                    </li>
                                ))}
                            </ul>
                        </Example>
                    ))}
                </div>
            }
            code={`
import { AppearanceButton, APPEARANCE_DEFAULTS, APPEARANCE_STYLES } from '@eduksx/ui';
import { ModuleSymbol, PublicHero } from '@eduksx/ui/experimental';

// Vorgabe des Moduls bzw. der Organisation, die Person darf wechseln
<AppearanceButton
    defaults={{ ...APPEARANCE_DEFAULTS, stil: 'campus' }}
    styles={APPEARANCE_STYLES}        // freigegebene Stile; nur einer = keine Auswahl
/>

// Symbol eines Moduls im gewählten Set (Klar, Campus 2D, Bühne, Clay)
<ModuleSymbol name="glossary" size={32} />

// Internet- und Produktseiten: plastische Symbole fest setzen, nicht wählbar
<ModuleSymbol name="glossary" size={96} set="buehne-podest" />

// Startbild einer öffentlichen Seite, folgt dem Stil der Seite
<PublicHero title="Schule, die" highlight="verbindet." description="…" actions={<Button>Module ansehen</Button>}
    modules={[{ icon: 'glossary', name: 'Glossary', description: '…' }]} />

// Fester Stil nur für einen Bereich
<section data-stil="buehne">…</section>
`}
            pruefen={[
                'Oben im Fenster «Erscheinungsbild» den Stil wechseln: Theme, Inhalt und Bedienung bleiben gleich',
                'Modul-Symbole unabhängig vom Stil wechseln; «Wie Stil» zeigt in den Stilen Campus und Glas die 2D-Symbole, im Stil Bühne die flachen Bühne-Symbole und im Stil Clay die Clay-Symbole',
                'Fenster «Erscheinungsbild»: genau fünf Kacheln (Wie Stil, Klar, Campus 2D, Bühne, Clay); Campus 3D und Bühne Podest nur hier unten',
                'Glas: Karten, Seitenleiste und Kopfzeile lassen den Verlauf durchscheinen; Fenster, Menüs und Felder bleiben deckend. Mit «Transparenz deaktivieren» und im Kontrastmodus ist alles deckend',
                'Clay: Karten, Kacheln und Kennzahlen wirken plastisch ohne Rand, Felder und Knöpfe bleiben ruhig; Kopf- und Fusszeile in der Farbe der Seite',
                'Alle fünf Stile hell, dunkel und mit erhöhtem Kontrast; im Kontrastmodus ohne Verlauf und Schatten',
                'Campus und Bühne: Titel in Space Grotesk, Fliesstext, Bedienung und Wortmarke in Inter',
                'Startbild auf dem Handy: Text zuerst, Bild darunter, nichts läuft seitlich hinaus',
                'Neu laden behält Stil und Symbole ohne Aufblitzen',
            ]}
        />
    );
}
