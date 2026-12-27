import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useStil, type Stil } from '../lib/stil';

/*
 * Baustein «Seitenkopf mit Bild» (KONZEPT-BAUSTEINE 2.38a, #444). Jede Zeile hält ihren Platz frei, auch wenn sie leer ist:
 * Der Kopf bleibt beim Seitenwechsel gleich hoch und der Titel an derselben Stelle. Ein langer Titel vergrössert den Kopf.
 * Im Stil Klassisch erscheint kein Bild. Die Bilder liefert das Modul.
 */

export type PictureHeaderProps = {
    title: ReactNode;
    /** kleine Zeile über dem Titel, z. B. der Bereich */
    eyebrow?: ReactNode;
    /** Rücksprung als Link, z. B. `<a href="/klassen">Zurück zu den Klassen</a>` */
    back?: ReactNode;
    /** Kennzeichen unter dem Titel (`Badge`) */
    badges?: ReactNode;
    /** eine Hauptaktion */
    action?: ReactNode;
    /** Werkzeuge oben rechts, z. B. Drucken */
    tools?: ReactNode;
    /** Adresse des Bilds, reiner Schmuck (leerer Alternativtext) */
    image?: string;
    /** Bild für das dunkle Farbschema */
    imageDark?: string;
    /** Fester Stil; ohne Angabe gilt der Stil der Seite */
    stil?: Stil;
    className?: string;
};

const BILD = 'size-full object-cover';

export function PictureHeader({ title, eyebrow, back, badges, action, tools, image, imageDark, stil, className }: PictureHeaderProps) {
    const seite = useStil();
    const s = stil ?? seite;
    const bild = s === 'klassisch' ? undefined : image;
    return (
        <header
            data-edx="karten"
            data-slot="picture-header"
            data-darstellung={s}
            className={cn('relative isolate overflow-hidden', bild ? 'rounded-xl border border-border bg-card text-card-foreground' : 'border-b border-border', className)}
        >
            {bild && (
                <div
                    aria-hidden="true"
                    data-edx="karten"
                    data-slot="picture-header-image"
                    className="h-32 [mask-image:linear-gradient(to_bottom,black_55%,transparent)] lg:absolute lg:inset-y-0 lg:right-0 lg:-z-1 lg:h-auto lg:w-1/2 lg:[mask-image:linear-gradient(to_right,transparent,black_60%)]"
                >
                    <img src={bild} alt="" className={cn(BILD, imageDark && 'dark:hidden')} />
                    {imageDark && <img src={imageDark} alt="" className={cn('hidden dark:block', BILD)} />}
                </div>
            )}
            <div className={cn('grid gap-2', bild ? 'p-4 lg:p-6' : 'pb-4')}>
                <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
                    <div className="text-sm [&_a]:text-link [&_a]:underline [&_a]:underline-offset-4">{back}</div>
                    {tools && <div className={cn('flex flex-wrap items-center gap-1', bild && 'lg:rounded-md lg:bg-card lg:p-1 lg:-m-1')}>{tools}</div>}
                </div>
                <div className={cn('grid gap-2', bild && 'lg:max-w-[52%]')}>
                    <p className={cn('min-h-5 text-sm font-medium text-muted-foreground', s === 'buehne' && 'font-mono')}>{eyebrow}</p>
                    <h1 className="font-title text-2xl font-bold tracking-tight text-balance break-words lg:text-3xl">{title}</h1>
                    <div className="flex min-h-6 flex-wrap items-center gap-2">{badges}</div>
                    <div className="mt-1 flex min-h-9 flex-wrap items-center gap-2">{action}</div>
                </div>
            </div>
        </header>
    );
}
