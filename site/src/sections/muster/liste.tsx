import { useMemo, useState } from 'react';
import { AlertDialog } from '../../../../src/components/dialog';
import { Badge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { Card, CardContent, CardHeader, EmptyState, PageHeader } from '../../../../src/components/card';
import { Field, NativeSelect } from '../../../../src/components/field';
import { HistoryList } from '../../../../src/components/history-list';
import { SearchField } from '../../../../src/components/input-group';
import { Item, ItemList } from '../../../../src/components/item';
import { Breadcrumbs, MoreMenu } from '../../../../src/components/menu';
import { Pagination } from '../../../../src/components/pagination';
import { Sheet } from '../../../../src/components/sheet';
import { SplitView } from '../../../../src/components/split-view';
import { ChevronLeftSymbol, SearchSymbol, XSymbol } from '../../../../src/components/symbols';
import { normalizeSearch } from '../../../../src/components/combobox';
import { HISTORY } from '../bausteine/beispieldaten';
import { GERAETE, MusterSeite, useBreit, useHinweis, ZUSTAND_TEXT, ZUSTAND_VARIANTE, type Geraet } from './muster-seite';

/* Seitenmuster Liste, Detail, Liste mit Detail (KONZEPT-OBERFLAECHE 3.8–3.10, #147). */

const PRO_SEITE = 5;
type Sortierung = 'name' | 'zustand' | 'gekauft';
const SORT_TEXT: Record<Sortierung, string> = { name: 'Name', zustand: 'Zustand', gekauft: 'Kaufdatum (neueste zuerst)' };
const datumWert = (d: string) => d.split('.').reverse().join('');

function sortieren(liste: Geraet[], s: Sortierung) {
    const kopie = [...liste];
    if (s === 'name') kopie.sort((a, b) => a.name.localeCompare(b.name, 'de-CH', { numeric: true }));
    if (s === 'zustand') kopie.sort((a, b) => ZUSTAND_TEXT[a.zustand].localeCompare(ZUSTAND_TEXT[b.zustand], 'de-CH'));
    if (s === 'gekauft') kopie.sort((a, b) => datumWert(b.gekauft).localeCompare(datumWert(a.gekauft)));
    return kopie;
}

function ZustandBadge({ z }: { z: Geraet['zustand'] }) {
    return <Badge variant={ZUSTAND_VARIANTE[z]}>{ZUSTAND_TEXT[z]}</Badge>;
}

/** Liste mit Suche, Filter (sichtbar und im Seitenpanel), Sortierung, Leerzuständen und Seiten. */
function ListeBeispiel() {
    const [daten, setDaten] = useState<Geraet[]>(GERAETE);
    const [suche, setSuche] = useState('');
    const [art, setArt] = useState('');
    const [zustand, setZustand] = useState('');
    const [sort, setSort] = useState<Sortierung>('name');
    const [seite, setSeite] = useState(1);
    const [filterOffen, setFilterOffen] = useState(false);

    const treffer = useMemo(() => {
        const q = normalizeSearch(suche);
        return sortieren(
            daten.filter((g) => (!art || g.art === art) && (!zustand || g.zustand === zustand) && (!q || normalizeSearch(`${g.name} ${g.ort} ${g.inventar}`).includes(q))),
            sort,
        );
    }, [daten, suche, art, zustand, sort]);
    const seiten = Math.max(1, Math.ceil(treffer.length / PRO_SEITE));
    const aktuell = Math.min(seite, seiten);
    const sichtbar = treffer.slice((aktuell - 1) * PRO_SEITE, aktuell * PRO_SEITE);
    const filter = [art && { key: 'art', text: `Art: ${art}`, weg: () => setArt('') }, zustand && { key: 'zustand', text: `Zustand: ${ZUSTAND_TEXT[zustand as Geraet['zustand']]}`, weg: () => setZustand('') }].filter(Boolean) as {
        key: string;
        text: string;
        weg: () => void;
    }[];
    const zuruecksetzen = () => {
        setSuche('');
        setArt('');
        setZustand('');
        setSeite(1);
    };
    const zustandFilter = (
        <Field label="Zustand">
            <NativeSelect value={zustand} onChange={(e) => (setZustand(e.target.value), setSeite(1))}>
                <option value="">Alle</option>
                {Object.entries(ZUSTAND_TEXT).map(([k, v]) => (
                    <option key={k} value={k}>
                        {v}
                    </option>
                ))}
            </NativeSelect>
        </Field>
    );

    return (
        <div className="grid gap-4">
            <PageHeader
                title="Geräte"
                description={`${daten.length} Geräte der Schule`}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => setDaten(daten.length ? [] : GERAETE)}>
                            {daten.length ? 'Leere Liste zeigen' : 'Beispieldaten zeigen'}
                        </Button>
                        <Button>Gerät erfassen</Button>
                    </div>
                }
            />
            {daten.length === 0 ? (
                <EmptyState icon={<SearchSymbol />} title="Noch keine Geräte" description="Hier erscheinen die Geräte, sobald sie erfasst oder importiert sind." action={<Button>Gerät erfassen</Button>} />
            ) : (
                <>
                    <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                        <Field label="Suchen">
                            <SearchField value={suche} onValueChange={(v) => (setSuche(v), setSeite(1))} placeholder="Name, Ort oder Inventarnummer" />
                        </Field>
                        <Field label="Art">
                            <NativeSelect value={art} onChange={(e) => (setArt(e.target.value), setSeite(1))}>
                                <option value="">Alle</option>
                                <option>Laptop</option>
                                <option>Tablet</option>
                                <option>Beamer</option>
                            </NativeSelect>
                        </Field>
                        <div className="flex flex-wrap items-end gap-2">
                            <Field label="Sortieren nach">
                                <NativeSelect value={sort} onChange={(e) => setSort(e.target.value as Sortierung)}>
                                    {Object.entries(SORT_TEXT).map(([k, v]) => (
                                        <option key={k} value={k}>
                                            {v}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <Button variant="outline" onClick={() => setFilterOffen(true)}>
                                Weitere Filter
                            </Button>
                        </div>
                    </div>
                    {filter.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2" aria-label="Gesetzte Filter" role="group">
                            {filter.map((f) => (
                                <span key={f.key} className="inline-flex items-center gap-1 rounded-full border border-border py-0.5 pr-1 pl-2.5 text-sm">
                                    {f.text}
                                    <button type="button" onClick={f.weg} aria-label={`Filter ${f.text} entfernen`} className="grid size-6 place-items-center rounded-full hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                                        <XSymbol className="size-3.5" />
                                    </button>
                                </span>
                            ))}
                            <Button variant="link" onClick={zuruecksetzen}>
                                Alle zurücksetzen
                            </Button>
                        </div>
                    )}
                    <p role="status" className="text-sm text-muted-foreground">
                        {treffer.length === 1 ? '1 Gerät' : `${treffer.length} Geräte`}
                        {treffer.length > PRO_SEITE && ` · Seite ${aktuell} von ${seiten}`}
                    </p>
                    {treffer.length === 0 ? (
                        <EmptyState icon={<SearchSymbol />} title="Keine Treffer" description="Kein Gerät passt zu Suche und Filtern." action={<Button variant="outline" onClick={zuruecksetzen}>Filter zurücksetzen</Button>} />
                    ) : (
                        <ItemList label="Geräte">
                            {sichtbar.map((g) => (
                                <Item key={g.id} variant="plain" href="#/muster-detail" title={g.name} description={`${g.art} · ${g.ort}`} meta={g.inventar} actions={<ZustandBadge z={g.zustand} />} />
                            ))}
                        </ItemList>
                    )}
                    {seiten > 1 && <Pagination page={aktuell} pageCount={seiten} onPageChange={setSeite} />}
                </>
            )}
            <Sheet open={filterOffen} onOpenChange={setFilterOffen} title="Filter" side="right" size="sm" footer={<Button onClick={() => setFilterOffen(false)}>{`${treffer.length} Geräte anzeigen`}</Button>}>
                <div className="grid gap-4">{zustandFilter}</div>
            </Sheet>
        </div>
    );
}

function Angaben({ g }: { g: Geraet }) {
    const zeilen: [string, string | undefined][] = [
        ['Art', g.art],
        ['Ort', g.ort],
        ['Inventarnummer', g.inventar],
        ['Gekauft', g.gekauft],
        ['Notiz', g.notiz],
        ['Seriennummer', undefined],
        ['Garantie bis', undefined],
    ];
    const leer = zeilen.filter(([, w]) => !w).map(([k]) => k);
    return (
        <>
            <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-sm">
                {zeilen
                    .filter(([, w]) => w)
                    .map(([k, w]) => (
                        <div key={k} className="contents">
                            <dt className="text-muted-foreground">{k}</dt>
                            <dd className="min-w-0 break-words">{w}</dd>
                        </div>
                    ))}
            </dl>
            {leer.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Ohne Angabe: {leer.join(', ')}</p>}
        </>
    );
}

/** Detailseite: Pfad, Kopf mit Status und Aktionen, Abschnitte als Karten, Verlauf. */
function DetailInhalt({ g, zurueck }: { g: Geraet; zurueck?: () => void }) {
    const [hinweis, melden] = useHinweis();
    const [loeschen, setLoeschen] = useState(false);
    return (
        <div className="grid gap-4">
            {zurueck ? (
                <div>
                    <Button variant="ghost" size="sm" icon={<ChevronLeftSymbol />} onClick={zurueck}>
                        Zurück zur Liste
                    </Button>
                </div>
            ) : (
                <Breadcrumbs items={[{ label: 'Geräte', href: '#/muster-liste' }, { label: g.name }]} />
            )}
            <PageHeader
                title={
                    <span className="flex flex-wrap items-center gap-2">
                        {g.name} <ZustandBadge z={g.zustand} />
                    </span>
                }
                description={`${g.art} · ${g.inventar}`}
                actions={
                    <div className="flex items-center gap-2">
                        <Button onClick={() => melden('«Bearbeiten» öffnet das Formular.')}>Bearbeiten</Button>
                        <MoreMenu
                            items={[
                                { id: 'ausleihen', label: 'Ausleihen', onSelect: () => melden('«Ausleihen» gewählt.') },
                                { id: 'drucken', label: 'Etikett drucken', onSelect: () => melden('«Etikett drucken» gewählt.') },
                                { id: 'loeschen', label: 'Löschen', destructive: true, onSelect: () => setLoeschen(true) },
                            ]}
                        />
                    </div>
                }
            />
            {hinweis}
            <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader title="Angaben" level={2} />
                    <CardContent>
                        <Angaben g={g} />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader title="Verlauf" level={2} />
                    <CardContent>
                        <HistoryList entries={HISTORY} />
                    </CardContent>
                </Card>
            </div>
            <AlertDialog open={loeschen} onOpenChange={setLoeschen} title={`${g.name} löschen?`} description="Das Gerät und sein Verlauf werden gelöscht. Das lässt sich nicht rückgängig machen." confirmLabel="Löschen" onConfirm={() => melden('Gelöscht (Beispiel, nichts geändert).')} />
        </div>
    );
}

/** Liste mit Detail: breit nebeneinander (SplitView), schmal Detail als eigene Seite mit «Zurück». */
function ListeDetailBeispiel() {
    const breit = useBreit();
    const [gewaehlt, setGewaehlt] = useState<string | null>('g2');
    const [schmalDetail, setSchmalDetail] = useState(false);
    const g = GERAETE.find((x) => x.id === gewaehlt);
    const liste = (
        <ul aria-label="Geräte" className="grid grid-cols-1 gap-1 p-2">
            {GERAETE.map((x, i) => (
                <li key={x.id}>
                    <button
                        type="button"
                        data-geraet={x.id}
                        aria-current={x.id === gewaehlt ? 'true' : undefined}
                        onClick={() => {
                            setGewaehlt(x.id);
                            if (!breit) setSchmalDetail(true);
                        }}
                        onKeyDown={(e) => {
                            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
                            e.preventDefault();
                            const n = GERAETE[i + (e.key === 'ArrowDown' ? 1 : -1)];
                            if (!n) return;
                            if (breit) setGewaehlt(n.id);
                            (e.currentTarget.closest('ul')?.querySelector(`[data-geraet="${n.id}"]`) as HTMLElement | null)?.focus();
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-[current=true]:bg-accent aria-[current=true]:font-semibold"
                    >
                        <span className="min-w-0">
                            <span className="block truncate">{x.name}</span>
                            <span className="block truncate text-xs font-normal text-muted-foreground">{x.ort}</span>
                        </span>
                        <ZustandBadge z={x.zustand} />
                    </button>
                </li>
            ))}
        </ul>
    );
    const detail = g ? <div className="p-4"><DetailInhalt g={g} zurueck={breit ? undefined : () => setSchmalDetail(false)} /></div> : <p className="p-4 text-sm text-muted-foreground">Gerät links wählen.</p>;
    if (breit) return <SplitView label="Breite der Liste" defaultSize={32} min={22} max={60} height="34rem" start={liste} end={detail} />;
    return schmalDetail && g ? detail : liste;
}

export function MusterListeSeite() {
    return (
        <MusterSeite
            abschnitt="§3.8"
            beispiel={<ListeBeispiel />}
            aufbau={[
                'Seitenkopf mit Titel, Anzahl und Hauptaktion «Erfassen»',
                'Werkzeugleiste: Suche, häufige Filter, Sortieren nach; weitere Filter im Seitenpanel',
                'Gesetzte Filter als entfernbare Kennzeichen mit «Alle zurücksetzen»',
                'Anzahl der Treffer als Status (wird angesagt)',
                'Zwei Leerzustände: «Noch keine Einträge» und «Keine Treffer»',
                'Seitenweise, Vorgabe 25 je Seite (im Beispiel 5); Suche, Filter, Sortierung und Seite in der Adresse',
            ]}
            code={`
import { PageHeader, SearchField, NativeSelect, ItemList, Item, Pagination, EmptyState, Sheet } from '@eduksx/ui';

<PageHeader title="Geräte" description="12 Geräte" actions={<Button>Gerät erfassen</Button>} />
<SearchField value={q} onValueChange={setQ} />
<p role="status">{treffer.length} Geräte</p>
{treffer.length === 0
  ? <EmptyState title="Keine Treffer" action={<Button onClick={reset}>Filter zurücksetzen</Button>} />
  : <ItemList label="Geräte">{seite.map((g) => <Item key={g.id} href={…} title={g.name} />)}</ItemList>}
<Pagination page={p} pageCount={n} onPageChange={setP} />
`}
            pruefen={['Suche, Filter, Sortierung ändern die Anzahl; Filter-Kennzeichen entfernen', '«Leere Liste zeigen» und «Filter zurücksetzen»: beide Leerzustände', 'Seitenpanel «Weitere Filter» öffnet und schliesst mit Esc, Fokus zurück']}
        />
    );
}

export function MusterDetailSeite() {
    return (
        <MusterSeite
            abschnitt="§3.9"
            beispiel={<DetailInhalt g={GERAETE[1]} />}
            aufbau={[
                'Pfad (Breadcrumbs) zurück zur Liste',
                'Seitenkopf mit Titel, Status als Kennzeichen (Text) und Beschreibung',
                'Eine Hauptaktion «Bearbeiten», Weiteres im Menü «…», Löschen zuletzt mit Rückfrage',
                'Abschnitte als Karten; leere Angaben zusammengefasst («Ohne Angabe: …») statt vieler «–»',
                'Verlauf als letzter Abschnitt',
            ]}
            code={`
import { Breadcrumbs, PageHeader, Badge, Button, MoreMenu, Card, CardHeader, CardContent, HistoryList, AlertDialog } from '@eduksx/ui';

<Breadcrumbs items={[{ label: 'Geräte', href: '/geraete' }, { label: g.name }]} />
<PageHeader title={<>{g.name} <Badge variant="info">Ausgeliehen</Badge></>}
  actions={<><Button>Bearbeiten</Button><MoreMenu items={[…, { id: 'loeschen', label: 'Löschen', destructive: true, onSelect }]} /></>} />
<Card><CardHeader title="Angaben" /><CardContent><dl>…</dl></CardContent></Card>
`}
            pruefen={['Menü «…» mit Pfeiltasten, Löschen fragt nach (Fokus zuerst auf «Abbrechen»)', 'Handy: Karten untereinander, Aktionen bleiben erreichbar']}
        />
    );
}

export function MusterListeDetailSeite() {
    return (
        <MusterSeite
            abschnitt="§3.10"
            beispiel={<ListeDetailBeispiel />}
            aufbau={[
                'Breit (ab 64rem, Ansichten Breit und Voll): Liste links, Detail rechts, Trennlinie verschiebbar',
                'Gewählter Eintrag markiert (aria-current), ↑/↓ wechselt den Eintrag',
                'Schmal (Handy, Tablet hoch): Eintrag öffnet das Detail als eigene Seite mit «Zurück zur Liste»',
                'Ohne Auswahl: «Gerät links wählen»',
            ]}
            code={`
import { SplitView } from '@eduksx/ui';

breit
  ? <SplitView label="Breite der Liste" defaultSize={32} start={<Liste />} end={<Detail />} />
  : detailOffen ? <Detail zurueck={() => setDetailOffen(false)} /> : <Liste />
`}
            pruefen={['Desktop Breit: ↑/↓ in der Liste wechselt das Detail', 'Handy und Tablet hoch: Liste → Detail → «Zurück zur Liste»']}
        />
    );
}
