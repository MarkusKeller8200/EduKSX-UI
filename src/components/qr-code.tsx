import { useMemo } from 'react';
import { cn } from '../lib/cn';
import { qrMatrix } from '../lib/qr';

/*
 * QR-Code (KONZEPT-BAUSTEINE §2.81). Entsteht im Browser (src/lib/qr.ts), der Inhalt geht an keinen fremden Dienst.
 * Immer Schwarz auf Weiss mit Ruhezone, auch im dunklen Modus und in jedem Theme: Viele Kameras lesen umgekehrte oder
 * farbige Codes nicht. Das ist die begründete Ausnahme von «nur Tokens» (DS34).
 */

const RUHEZONE = 4;

export type QrCodeProps = {
    value: string;
    /** Sagt, wofür der Code ist, z. B. «QR-Code für die Authenticator-App» */
    label: string;
    className?: string;
};

export function QrCode({ value, label, className }: QrCodeProps) {
    const { pfad, seite } = useMemo(() => {
        const matrix = qrMatrix(value);
        const pfad = matrix.map((zeile, y) => zeile.map((dunkel, x) => (dunkel ? `M${x + RUHEZONE} ${y + RUHEZONE}h1v1h-1z` : '')).join('')).join('');
        return { pfad, seite: matrix.length + 2 * RUHEZONE };
    }, [value]);
    return (
        <svg data-edx="zweiter-faktor" data-slot="qr-code" role="img" aria-label={label} viewBox={`0 0 ${seite} ${seite}`} shapeRendering="crispEdges" className={cn('size-52 shrink-0 rounded-md border border-border', className)}>
            <rect width={seite} height={seite} fill="white" />
            <path d={pfad} fill="black" />
        </svg>
    );
}
