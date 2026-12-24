// Übernommen aus EduKSX-Glossary resources/js/components/brand-wordmark.tsx (Autor: Markus Keller; hier unter MIT).
import { cn } from '../lib/cn';

/**
 * Wortmarke nach CI MarKusSXCH (CI-Manual v1.0, Abschnitte 3, 4 und 10; Markenfortschreibung v1.1).
 * Segmente in fester Reihenfolge, Farben nur über Tokens, Gesamtname für Bildschirmleser, Segmente dekorativ.
 * `data-wortmarke` kennzeichnet den Schriftzug als Logo (WCAG 1.4.3: keine Kontrastanforderung, KONZEPT-MARKE 5.1);
 * Prüfwerkzeuge wie der GUI-Tester nehmen ihn von der Kontrastprüfung aus (#86). Die Segmente erscheinen über
 * `::before`, damit auch axe-core sie als Bild und nicht als Fliesstext behandelt (#266); vorgelesen wird der Name.
 */
type Tone = 'violet' | 'orange' | 'blue' | 'neutral';
type Segment = { text: string; tone: Tone };

const WORDMARKS = {
    developer: [
        { text: 'M', tone: 'violet' },
        { text: 'ar', tone: 'neutral' },
        { text: 'K', tone: 'orange' },
        { text: 'us', tone: 'neutral' },
        { text: 'SXCH', tone: 'blue' },
    ],
    education: [
        { text: 'E', tone: 'violet' },
        { text: 'du', tone: 'neutral' },
        { text: 'K', tone: 'orange' },
        { text: 'SX', tone: 'blue' },
    ],
} satisfies Record<string, Segment[]>;

const COLOR: Record<Tone, string> = {
    violet: 'text-brand-violet',
    orange: 'text-brand-orange',
    blue: 'text-brand-blue',
    neutral: 'text-brand-neutral',
};

export type BrandKey = keyof typeof WORDMARKS;

export type BrandWordmarkProps = {
    brand?: BrandKey;
    /** Produktzusatz, neutral nach Bindestrich, z. B. «Glossary» → «EduKSX-Glossary» */
    suffix?: string;
    className?: string;
};

export function BrandWordmark({ brand = 'education', suffix, className }: BrandWordmarkProps) {
    const segments: Segment[] = [
        ...WORDMARKS[brand],
        ...(suffix ? [{ text: `-${suffix}`, tone: 'neutral' as const }] : []),
    ];
    const name = segments.map((s) => s.text).join('');
    return (
        <span data-edx="brand-wordmark" role="img" aria-label={name} translate="no" data-wortmarke="" className={cn('font-semibold whitespace-nowrap', className)}>
            {segments.map((s, i) => (
                <span key={i} aria-hidden="true" data-tone={s.tone} data-text={s.text} className={cn('before:content-[attr(data-text)]', COLOR[s.tone])} />
            ))}
        </span>
    );
}
