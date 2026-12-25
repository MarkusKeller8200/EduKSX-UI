import { useSyncExternalStore } from 'react';

/** Handy, hoch oder quer: Gegenstück zur Variante `desk:` (KONZEPT-TOKENS 4.2), also unter 640 px oder niedrig ohne Maus. */
export const HANDY_MEDIA_QUERY = '(width < 40rem), (not (pointer: fine)) and (height < 501px)';

const media = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(HANDY_MEDIA_QUERY) : undefined);

function abonnieren(fn: () => void) {
    const mq = media();
    mq?.addEventListener('change', fn);
    return () => mq?.removeEventListener('change', fn);
}

/** Auf dem Server und ohne `matchMedia` gilt der Desktop. */
export function useHandy(): boolean {
    return useSyncExternalStore(
        abonnieren,
        () => media()?.matches ?? false,
        () => false,
    );
}
