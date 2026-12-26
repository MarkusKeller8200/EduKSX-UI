import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ChevronDownSymbol, ChevronRightSymbol, FileSymbol, FolderOpenSymbol, FolderSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Bausteine «Ablage» (Fachbaustein Dateien, KONZEPT-BAUSTEINE 2.66, #186, DS32).
 * Herkunft: Prototyp EduKSX-Sign («Meine Ablage» mit Ordnerbaum und Dateiliste), EduKSX-Codex (Dokumente je Thema).
 * - `FolderTree`: Ordnerbaum nach ARIA-Muster «Tree View»: ↑/↓ wechseln, → öffnet bzw. geht zum ersten Unterordner,
 *   ← schliesst bzw. geht zum übergeordneten Ordner, Pos1/Ende, Enter wählt. Nur ein Eintrag im Tab-Ablauf.
 *   Zahl der Dateien rechts (optional). Ziehen von Dateien auf Ordner macht das Modul (`onDropFiles`).
 * - `FileList`: Dateien eines Ordners als Tabelle mit Name (Typ-Symbol), Typ, Grösse, Geändert, Aktionen; Grösse in
 *   kB/MB (de-CH), Datum DD.MM.YYYY. Leerer Ordner: Hinweis mit Aufforderung zum Hochladen (`FileDrop`, 2.33).
 * - Dateivorschau (PDF, Word) bleibt Sache des Moduls (Render-Komponente), siehe KATALOG-LUECKEN.
 */

export type FolderNode = { id: string; name: string; count?: number; children?: FolderNode[] };

type Flach = { node: FolderNode; level: number; parent?: string };

function flach(nodes: FolderNode[], offen: Set<string>, level = 1, parent?: string, out: Flach[] = []): Flach[] {
    for (const n of nodes) {
        out.push({ node: n, level, parent });
        if (n.children?.length && offen.has(n.id)) flach(n.children, offen, level + 1, n.id, out);
    }
    return out;
}

export type FolderTreeProps = {
    label: string;
    folders: FolderNode[];
    selected?: string;
    onSelect: (id: string) => void;
    /** anfangs offene Ordner */
    defaultExpanded?: string[];
    onDropFiles?: (folderId: string, files: FileList) => void;
    className?: string;
};

export function FolderTree({ label, folders, selected, onSelect, defaultExpanded = [], onDropFiles, className }: FolderTreeProps) {
    useUiLanguage();
    const [offen, setOffen] = useState(() => new Set(defaultExpanded));
    const [fokus, setFokus] = useState<string | undefined>(selected ?? folders[0]?.id);
    const [ziel, setZiel] = useState<string>();
    const liste = useMemo(() => flach(folders, offen), [folders, offen]);
    const rahmen = useRef<HTMLUListElement>(null);
    const fokussieren = (id: string) => {
        setFokus(id);
        requestAnimationFrame(() => rahmen.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus());
    };
    const umschalten = (id: string, auf?: boolean) =>
        setOffen((o) => {
            const n = new Set(o);
            if (auf ?? !n.has(id)) n.add(id);
            else n.delete(id);
            return n;
        });
    const taste = (e: KeyboardEvent, f: Flach) => {
        const i = liste.findIndex((x) => x.node.id === f.node.id);
        const kinder = Boolean(f.node.children?.length);
        const tun: Record<string, () => void> = {
            ArrowDown: () => liste[i + 1] && fokussieren(liste[i + 1].node.id),
            ArrowUp: () => liste[i - 1] && fokussieren(liste[i - 1].node.id),
            Home: () => liste[0] && fokussieren(liste[0].node.id),
            End: () => liste.length && fokussieren(liste[liste.length - 1].node.id),
            ArrowRight: () => {
                if (!kinder) return;
                if (!offen.has(f.node.id)) umschalten(f.node.id, true);
                else fokussieren(f.node.children![0].id);
            },
            ArrowLeft: () => {
                if (kinder && offen.has(f.node.id)) umschalten(f.node.id, false);
                else if (f.parent) fokussieren(f.parent);
            },
            Enter: () => onSelect(f.node.id),
            ' ': () => onSelect(f.node.id),
        };
        if (tun[e.key]) {
            e.preventDefault();
            tun[e.key]();
        }
    };
    return (
        <ul data-edx="ablage" ref={rahmen} role="tree" aria-label={label} data-slot="folder-tree" className={cn('grid gap-0.5 text-sm', className)}>
            {liste.map((f) => {
                const kinder = Boolean(f.node.children?.length);
                const auf = offen.has(f.node.id);
                const gewaehlt = selected === f.node.id;
                return (
                    <li
                        key={f.node.id}
                        role="treeitem"
                        data-id={f.node.id}
                        aria-level={f.level}
                        aria-expanded={kinder ? auf : undefined}
                        aria-selected={gewaehlt}
                        tabIndex={(fokus ?? liste[0]?.node.id) === f.node.id ? 0 : -1}
                        onKeyDown={(e) => taste(e, f)}
                        onFocus={() => setFokus(f.node.id)}
                        onClick={() => onSelect(f.node.id)}
                        onDragOver={onDropFiles ? (e) => { e.preventDefault(); setZiel(f.node.id); } : undefined}
                        onDragLeave={onDropFiles ? () => setZiel(undefined) : undefined}
                        onDrop={onDropFiles ? (e) => { e.preventDefault(); setZiel(undefined); onDropFiles(f.node.id, e.dataTransfer.files); } : undefined}
                        className={cn(
                            'flex cursor-pointer items-center gap-1.5 rounded-md py-1 pr-2 outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
                            gewaehlt && 'bg-accent font-medium text-accent-foreground',
                            ziel === f.node.id && 'ring-2 ring-primary-mark',
                        )}
                        style={{ paddingLeft: `${(f.level - 1) * 1 + 0.25}rem` }}
                    >
                        <span
                            aria-hidden="true"
                            className="inline-flex size-4 items-center justify-center text-muted-foreground"
                            onClick={(e) => {
                                if (!kinder) return;
                                e.stopPropagation();
                                umschalten(f.node.id);
                            }}
                        >
                            {kinder && (auf ? <ChevronDownSymbol className="size-3.5" /> : <ChevronRightSymbol className="size-3.5" />)}
                        </span>
                        {auf ? <FolderOpenSymbol className="size-4 text-muted-foreground" /> : <FolderSymbol className="size-4 text-muted-foreground" />}
                        <span className="min-w-0 flex-1 truncate">{f.node.name}</span>
                        {f.node.count !== undefined && (
                            <span className="tabular-nums text-xs text-muted-foreground">
                                {f.node.count}
                                <span className="sr-only"> {tr('Dateien')}</span>
                            </span>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toLocaleString('de-CH', { maximumFractionDigits: 0 })} kB`;
    return `${(kb / 1024).toLocaleString('de-CH', { maximumFractionDigits: 1 })} MB`;
}

export type FileEntry = {
    id: string;
    name: string;
    /** «PDF», «Word», «Excel», «Bild» */
    type: string;
    size: number;
    /** DD.MM.YYYY */
    modified: string;
    /** Kennzeichen, z. B. <Badge>signiert</Badge> */
    badge?: ReactNode;
};

export type FileListProps = {
    caption: string;
    files: FileEntry[];
    onOpen?: (id: string) => void;
    /** Aktionen je Datei, z. B. <MoreMenu …/> */
    actions?: (file: FileEntry) => ReactNode;
    /** Inhalt, wenn der Ordner leer ist (z. B. FileDrop) */
    empty?: ReactNode;
    className?: string;
};

export function FileList({ caption, files, onOpen, actions, empty, className }: FileListProps) {
    useUiLanguage();
    if (files.length === 0)
        return (
            <div data-edx="ablage" data-slot="file-list" className={cn('rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground', className)}>
                {empty ?? tr('Dieser Ordner ist leer.')}
            </div>
        );
    return (
        <div data-edx="ablage" data-slot="file-list" className={cn('relative overflow-x-auto rounded-lg border border-border', className)}>
            <table className="w-full text-sm">
                <caption className="sr-only">{caption}</caption>
                <thead className="bg-muted text-left text-xs text-muted-foreground">
                    <tr>
                        <th scope="col" className="p-2 font-medium">{tr('Name')}</th>
                        <th scope="col" className="hidden p-2 font-medium sm:table-cell">{tr('Typ')}</th>
                        <th scope="col" className="p-2 text-right font-medium">{tr('Grösse')}</th>
                        <th scope="col" className="hidden p-2 font-medium sm:table-cell">{tr('Geändert')}</th>
                        {actions && (
                            <th scope="col" className="p-2">
                                <span className="sr-only">{tr('Aktionen')}</span>
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {files.map((f) => (
                        <tr key={f.id} className="border-t border-border hover:bg-accent/50">
                            <td className="p-2">
                                <span className="flex items-center gap-2">
                                    <FileSymbol className="size-4 shrink-0 text-muted-foreground" />
                                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                        {onOpen ? (
                                            <button type="button" className="text-left wrap-anywhere text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring" onClick={() => onOpen(f.id)}>
                                                {f.name}
                                            </button>
                                        ) : (
                                            <span className="wrap-anywhere">{f.name}</span>
                                        )}
                                        {f.badge}
                                    </span>
                                </span>
                            </td>
                            <td className="hidden p-2 text-muted-foreground sm:table-cell">{f.type}</td>
                            <td className="p-2 text-right whitespace-nowrap tabular-nums text-muted-foreground">{formatFileSize(f.size)}</td>
                            <td className="hidden p-2 whitespace-nowrap tabular-nums text-muted-foreground sm:table-cell">{f.modified}</td>
                            {actions && <td className="p-1 text-right">{actions(f)}</td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
