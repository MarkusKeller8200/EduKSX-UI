import type { NavGroup, NavLink } from '../components/side-nav';

/*
 * Sitemap aus den Menüdaten (#206, KONZEPT-BAUSTEINE §2.72; Pflicht: EduKSX-Architektur KONZEPT-MODULVORLAGE §4.5,
 * Regeln S1–S7). Das Modul gibt seine Menüdaten (schon nach Rechten gefiltert) und die Seiten ohne eigenen Menüpunkt
 * je Menü-ID; daraus entsteht der Baum für den Baustein `Sitemap`.
 */

/** Wie man auf eine Seite kommt: Menüpunkt, Link auf einer Seite, Ablauf (Assistent, Formular), Mail oder Brief. */
export type SitemapReach = 'menu' | 'link' | 'flow' | 'mail';

/** Seite ohne eigenen Menüpunkt (oder echte Adresse eines Menüpunkts mit fester Weiterleitung). */
export type SitemapPage = {
    /** Adresse mit Platzhaltern wie in der Route, z. B. '/verwaltung/kinder/{student}' */
    path: string;
    label: string;
    /** 'menu' = echte Adresse des Menüpunkts; sonst wie man hinkommt */
    reach: SitemapReach;
    /** Weg dorthin als Text, z. B. 'Klassen und Kinder › Klasse' */
    via?: string;
    /**
     * Einstieg für Adressen mit Platzhalter (#465): Menü-ID, über die der Weg führt, wenn es nicht der eigene Menüpunkt
     * ist. Nicht sichtbar oder geplant: es gilt der eigene. `false` = ohne Link.
     */
    entry?: string | false;
    /** strengeres Recht als der Menüpunkt: das Modul setzt `hidden`, die Seite fällt weg */
    hidden?: boolean;
};

/** Menüpunkt, den der Link einer Seite ohne feste Adresse öffnet. */
export type SitemapEntry = { href: string; label: string };

export type SitemapNode = {
    id: string;
    label: string;
    /** Link, nur wenn die Adresse keinen Platzhalter hat */
    href?: string;
    /** Einstieg, wenn die Seite selbst keine feste Adresse hat: letzter Menüpunkt davor, der sich direkt öffnen lässt (#465) */
    entry?: SitemapEntry;
    /** echte Adresse, falls anders als `href` oder mit Platzhalter */
    path?: string;
    reach: SitemapReach;
    via?: string;
    planned?: boolean;
    /** nach dem Filtern: passt selbst nicht, steht nur als Weg zu einem Treffer da (zählt nicht) */
    context?: boolean;
    children: SitemapNode[];
};

export type SitemapSection = {
    id: string;
    label: string;
    description?: string;
    /** Farbe der Menügruppe als CSS-Wert eines Tokens (wie `NavGroup.color`), nie ein fester Farbwert */
    color?: string;
    nodes: SitemapNode[];
};

/** Adressen mit Platzhalter (`{…}`) werden nie zu Links. */
export function hasPlaceholder(path: string): boolean {
    return /[{}]/.test(path);
}

/** Menüpunkte mit direkt aufrufbarer Adresse, je Menü-ID. */
type Einstiege = Map<string, SitemapEntry>;

function direkt(link: Pick<NavLink, 'label' | 'href' | 'planned'>): SitemapEntry | undefined {
    return link.href && !link.planned && !hasPlaceholder(link.href) ? { href: link.href, label: link.label } : undefined;
}

function sammeln(links: Pick<NavLink, 'id' | 'label' | 'href' | 'planned' | 'items'>[], out: Einstiege) {
    for (const l of links) {
        const e = direkt(l);
        if (e) out.set(l.id, e);
        sammeln(l.items ?? [], out);
    }
}

function seitenKnoten(parentId: string, p: SitemapPage, n: number, davor: SitemapEntry | undefined, alle: Einstiege | null): SitemapNode {
    const entry = alle && p.entry !== false && hasPlaceholder(p.path) ? ((p.entry && alle.get(p.entry)) || davor) : undefined;
    return {
        id: `${parentId}~${n}`,
        label: p.label,
        href: hasPlaceholder(p.path) ? undefined : p.path,
        ...(entry && { entry }),
        path: p.path,
        reach: p.reach,
        via: p.via,
        children: [],
    };
}

function menuKnoten(link: Pick<NavLink, 'id' | 'label' | 'href' | 'planned' | 'items'>, pages: Record<string, SitemapPage[]>, davor: SitemapEntry | undefined, alle: Einstiege | null): SitemapNode {
    const einstieg = direkt(link) ?? davor;
    const eigene = (pages[link.id] ?? []).filter((p) => !p.hidden);
    const echt = eigene.find((p) => p.reach === 'menu');
    const href = link.planned || !link.href || hasPlaceholder(link.href) ? undefined : link.href;
    const path = echt?.path ?? (link.href && (hasPlaceholder(link.href) || link.planned) ? link.href : undefined);
    return {
        id: link.id,
        label: link.label,
        href,
        path: path && path !== href ? path : undefined,
        reach: 'menu',
        planned: link.planned || undefined,
        children: [
            ...(link.items ?? []).map((i) => menuKnoten(i, pages, einstieg, alle)),
            ...eigene.filter((p) => p.reach !== 'menu').map((p, n) => seitenKnoten(link.id, p, n, einstieg, alle)),
        ],
    };
}

/**
 * Baum aus den Menüdaten (`NavGroup[]`, schon nach Rechten gefiltert) und den Seiten ohne Menüpunkt je Menü-ID.
 * Seiten unter einem nicht sichtbaren Menüpunkt fallen weg (Regel S3), ebenso Seiten mit `hidden`. Reihenfolge = Menü.
 * Eine Gruppe mit eigener Adresse wird selbst ein Knoten; ihre Untereinträge folgen danach. Seiten mit Platzhalter in
 * der Adresse führen auf den letzten Menüpunkt davor (#465); `entryLinks: false` lässt sie ohne Link, z. B. für
 * Abschnitte, die nur zur Orientierung dastehen.
 */
export function buildSitemap(groups: NavGroup[], pages: Record<string, SitemapPage[]> = {}, { entryLinks = true }: { entryLinks?: boolean } = {}): SitemapSection[] {
    const alle: Einstiege | null = entryLinks ? new Map() : null;
    if (alle)
        for (const g of groups) {
            const e = direkt(g);
            if (e) alle.set(g.id, e);
            sammeln(g.items ?? [], alle);
        }
    return groups.map((g) => {
        const nodes: SitemapNode[] = [];
        if (g.href || pages[g.id]?.length) nodes.push({ ...menuKnoten({ id: g.id, label: g.label, href: g.href }, pages, undefined, alle) });
        nodes.push(...(g.items ?? []).map((i) => menuKnoten(i, pages, direkt(g), alle)));
        return { id: g.id, label: g.label, color: g.color, nodes };
    });
}

/** Ist der Knoten eine Seite (mit Adresse, nicht nur geplant)? */
function istSeite(n: SitemapNode): boolean {
    return !n.planned && !n.context && Boolean(n.href || n.path);
}

function walk(nodes: SitemapNode[], f: (n: SitemapNode) => void) {
    for (const n of nodes) {
        f(n);
        walk(n.children, f);
    }
}

/**
 * Zählt Seiten gesamt und ohne Menüpunkt (für die Kopfzahlen). Geplante Einträge, reine Untermenüs und Knoten, die nach
 * dem Filtern nur als Weg dastehen (`context`), zählen nicht.
 */
export function countSitemap(sections: SitemapSection[]): { total: number; withoutMenu: number } {
    let total = 0;
    let withoutMenu = 0;
    for (const s of sections)
        walk(s.nodes, (n) => {
            if (!istSeite(n)) return;
            total += 1;
            if (n.reach !== 'menu') withoutMenu += 1;
        });
    return { total, withoutMenu };
}

/** Text für die Suche: klein, ohne Akzente. */
export function sitemapSearchText(text: string): string {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('de-CH').replace(/\s+/g, ' ').trim();
}

export type SitemapFilter = {
    /** sucht in Name, Adresse und Weg */
    query?: string;
    /** nur Seiten ohne Menüpunkt (Menüpunkte bleiben als Weg dorthin stehen) */
    withoutMenuOnly?: boolean;
};

function passt(n: SitemapNode, f: SitemapFilter, q: string): boolean {
    if (f.withoutMenuOnly && (n.reach === 'menu' || !istSeite(n))) return false;
    if (!q) return true;
    return [n.label, n.path, n.href, n.via].some((t) => t && sitemapSearchText(t).includes(q));
}

function filterNodes(nodes: SitemapNode[], f: SitemapFilter, q: string): SitemapNode[] {
    const out: SitemapNode[] = [];
    for (const n of nodes) {
        const children = filterNodes(n.children, f, q);
        if (passt(n, f, q)) out.push({ ...n, children });
        else if (children.length > 0) out.push({ ...n, context: true, children });
    }
    return out;
}

/**
 * Filtert den Baum: ein Knoten bleibt, wenn er passt oder ein Kind passt (dann als Weg dorthin). Abschnitte ohne
 * Treffer fallen weg.
 */
export function filterSitemap(sections: SitemapSection[], filter: SitemapFilter): SitemapSection[] {
    const q = sitemapSearchText(filter.query ?? '');
    if (!q && !filter.withoutMenuOnly) return sections;
    return sections.map((s) => ({ ...s, nodes: filterNodes(s.nodes, filter, q) })).filter((s) => s.nodes.length > 0);
}
