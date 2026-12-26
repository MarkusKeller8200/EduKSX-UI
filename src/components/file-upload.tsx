import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { PROGRESS_CLASSES } from '../lib/native-bars';
import { Button, IconButton } from './button';
import { ErrorSymbol, FileSymbol, RefreshSymbol, UploadSymbol, XSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Datei hochladen» (Eingabe, KONZEPT-BAUSTEINE 2.33): Ablagefläche zum Hineinziehen oder Anklicken
 * (Liste, Export aus einem Fremdsystem, Dokument, PDF) mit Prüfung von Typ und Grösse **im Browser**. Die Dateien bleiben
 * im Browser, bis das Formular gesendet wird. Die Fläche ist ein beschrifteter Knopf (Tastatur: Enter/Leertaste öffnet
 * die Dateiauswahl). Liste mit Entfernen; `Attachment` zeigt einen Anhang mit Vorschaubild, Fortschritt und Fehler.
 */

export type FileCheck = { file: File; error?: string };

export function formatBytes(n: number): string {
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
    return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

/** Passt die Datei zu `accept` (z. B. «.csv,.xlsx,application/pdf,image/*»)? */
export function acceptsFile(file: File, accept?: string): boolean {
    if (!accept) return true;
    const name = file.name.toLowerCase();
    return accept
        .split(',')
        .map((a) => a.trim().toLowerCase())
        .filter(Boolean)
        .some((a) => (a.startsWith('.') ? name.endsWith(a) : a.endsWith('/*') ? file.type.startsWith(a.slice(0, -1)) : file.type === a));
}

export function checkFiles(files: File[], { accept, maxSize, typeLabel }: { accept?: string; maxSize?: number; typeLabel?: string }): FileCheck[] {
    return files.map((file) => {
        if (!acceptsFile(file, accept)) return { file, error: tr('Dateityp nicht erlaubt{0}.', typeLabel ? tr(' (erlaubt: {0})', typeLabel) : '') };
        if (maxSize && file.size > maxSize) return { file, error: tr('Datei zu gross ({0}, höchstens {1}).', formatBytes(file.size), formatBytes(maxSize)) };
        return { file };
    });
}

export type FileDropProps = {
    /** gültige Dateien (gesteuert) */
    files: File[];
    onFilesChange: (files: File[]) => void;
    label?: string;
    /** z. B. «.csv,.xlsx» */
    accept?: string;
    /** lesbare Liste der Typen, z. B. «CSV oder Excel» */
    typeLabel?: string;
    /** Höchstgrösse je Datei in Bytes */
    maxSize?: number;
    multiple?: boolean;
    disabled?: boolean;
    className?: string;
};

export function FileDrop({ files, onFilesChange, label = tr('Datei hierher ziehen oder auswählen'), accept, typeLabel, maxSize, multiple = false, disabled, className }: FileDropProps) {
    useUiLanguage();
    const feld = useRef<HTMLInputElement>(null);
    const hinweisId = useId();
    const [ueber, setUeber] = useState(false);
    const [fehler, setFehler] = useState<FileCheck[]>([]);
    const annehmen = (liste: File[]) => {
        const geprueft = checkFiles(multiple ? liste : liste.slice(0, 1), { accept, maxSize, typeLabel });
        const gut = geprueft.filter((c) => !c.error).map((c) => c.file);
        setFehler(geprueft.filter((c) => c.error));
        if (gut.length) onFilesChange(multiple ? [...files, ...gut.filter((g) => !files.some((f) => f.name === g.name && f.size === g.size))] : gut);
    };
    const hinweis = [typeLabel, maxSize ? tr('höchstens {0}', formatBytes(maxSize)) : '', multiple ? tr('mehrere möglich') : ''].filter(Boolean).join(' · ');
    return (
        <div data-edx="datei-hochladen" className={cn('grid gap-3', className)} data-slot="file-drop">
            <button
                type="button"
                disabled={disabled}
                aria-describedby={hinweis ? hinweisId : undefined}
                onClick={() => feld.current?.click()}
                data-drop-target={(ueber && !disabled) || undefined}
                onDragOver={(e) => {
                    e.preventDefault();
                    setUeber(true);
                }}
                onDragLeave={() => setUeber(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setUeber(false);
                    if (!disabled) annehmen(Array.from(e.dataTransfer.files));
                }}
                className={cn(
                    'grid cursor-pointer place-items-center gap-2 rounded-lg border-2 border-dashed border-input bg-background px-6 py-8 text-center text-sm transition-colors',
                    'hover:border-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
                    ueber && 'border-ring bg-accent',
                )}
            >
                <UploadSymbol className="size-6 text-muted-foreground" />
                <span className="font-medium text-foreground">{ueber && !disabled ? tr('Hier ablegen') : label}</span>
                {hinweis && (
                    <span id={hinweisId} className="text-muted-foreground">
                        {hinweis}
                    </span>
                )}
            </button>
            <input
                ref={feld}
                type="file"
                hidden
                tabIndex={-1}
                accept={accept}
                multiple={multiple}
                onChange={(e) => {
                    annehmen(Array.from(e.target.files ?? []));
                    e.target.value = '';
                }}
            />
            <div aria-live="polite" className="grid gap-2">
                {fehler.map((f) => (
                    <p key={f.file.name} className="flex items-start gap-1.5 text-sm font-medium text-destructive-foreground">
                        <ErrorSymbol className="mt-0.5 size-4 shrink-0" />
                        <span>
                            <span className="sr-only">{tr('Fehler:')}</span> {f.file.name}: {f.error}
                        </span>
                    </p>
                ))}
            </div>
            {files.length > 0 && (
                <ul aria-label={tr('Gewählte Dateien')} className="grid gap-2">
                    {files.map((f) => (
                        <li key={`${f.name}-${f.size}`}>
                            <Attachment file={f} onRemove={() => onFilesChange(files.filter((x) => x !== f))} />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export type AttachmentProps = {
    file: File | { name: string; size: number; type?: string };
    /** 0–100 während des Hochladens */
    progress?: number;
    error?: ReactNode;
    /** Zeigt bei einem Fehler den Knopf «Nochmals versuchen» */
    onRetry?: () => void;
    onRemove?: () => void;
    className?: string;
};

/** Anhang als Zeile: Vorschaubild (Bilder) oder Symbol, Name, Grösse, Fortschritt oder Fehler, Nochmals versuchen, Entfernen. */
export function Attachment({ file, progress, error, onRetry, onRemove, className }: AttachmentProps) {
    useUiLanguage();
    // Vorschau über ein Canvas statt <img src>: Die Datei wird nie als URL ins DOM geschrieben (CodeQL js/xss-through-dom, #170).
    const leinwand = useRef<HTMLCanvasElement>(null);
    const [bild, setBild] = useState(false);
    useEffect(() => {
        setBild(false);
        if (!(typeof File !== 'undefined' && file instanceof File) || !file.type.startsWith('image/') || typeof createImageBitmap !== 'function') return;
        let aktiv = true;
        createImageBitmap(file)
            .then((bmp) => {
                const c = leinwand.current;
                const ctx = c?.getContext('2d');
                if (!aktiv || !c || !ctx) return bmp.close();
                // Ausschnitt wie object-cover: kürzere Seite füllt die quadratische Fläche
                const seite = Math.min(bmp.width, bmp.height);
                ctx.drawImage(bmp, (bmp.width - seite) / 2, (bmp.height - seite) / 2, seite, seite, 0, 0, c.width, c.height);
                bmp.close();
                setBild(true);
            })
            .catch(() => undefined);
        return () => {
            aktiv = false;
        };
    }, [file]);
    return (
        <div data-edx="datei-hochladen" data-slot="attachment" className={cn('flex items-center gap-3 rounded-md border border-border bg-card p-2 text-sm', Boolean(error) && 'border-destructive', className)}>
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-sm bg-muted text-muted-foreground">
                <canvas ref={leinwand} width={80} height={80} aria-hidden="true" className={cn('size-full', !bild && 'hidden')} />
                {!bild && <FileSymbol className="size-5" />}
            </span>
            <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{file.name}</p>
                {error ? (
                    <p className="text-destructive-foreground">
                        <span className="sr-only">{tr('Fehler:')}</span> {error}
                    </p>
                ) : progress !== undefined && progress < 100 ? (
                    <div className="mt-1 flex items-center gap-2">
                        <progress max={100} value={progress} aria-label={tr('{0} wird hochgeladen', file.name)} className={cn('h-1.5 flex-1', PROGRESS_CLASSES)} />
                        <span className="text-xs tabular-nums text-muted-foreground">{progress} %</span>
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                )}
            </div>
            {Boolean(error) && onRetry && (
                <Button variant="outline" size="sm" className="shrink-0" onClick={onRetry} aria-label={tr('Nochmals versuchen: {0}', file.name)}>
                    <RefreshSymbol /> <span className="sr-only desk:not-sr-only">{tr('Nochmals versuchen')}</span>
                </Button>
            )}
            {onRemove && <IconButton label={tr('{0} entfernen', file.name)} icon={<XSymbol />} size="icon-sm" onClick={onRemove} />}
        </div>
    );
}
