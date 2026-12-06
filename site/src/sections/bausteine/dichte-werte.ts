import tokens from '../../../../tokens/tokens.json';

/** Abstandsraster je Dichte (DS21) aus tokens.json, für das Vergleichsbeispiel. */
export const TOKENS_DENSITY = {
    kompakt: tokens.size.density.kompakt.$value,
    normal: tokens.size.spacing.$value,
    komfortabel: tokens.size.density.komfortabel.$value,
} as const;
