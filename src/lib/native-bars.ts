/*
 * Native Balken und Regler in den Farben des Themes (#323). Der Browser färbt sie sonst selbst (Balken grün, leere Schiene
 * fast schwarz). Im Modus «Hoher Kontrast» des Betriebssystems (`forced-colors`) bleibt die Darstellung des Browsers.
 */

/** `<progress>` wie der Baustein `Progress` */
export const PROGRESS_CLASSES =
    'overflow-hidden rounded-full accent-primary-mark [@media(forced-colors:none)]:appearance-none [@media(forced-colors:none)]:bg-muted ' +
    '[@media(forced-colors:none)]:[&::-webkit-progress-bar]:bg-muted [@media(forced-colors:none)]:[&::-webkit-progress-value]:bg-primary-mark ' +
    '[@media(forced-colors:none)]:[&::-moz-progress-bar]:bg-primary-mark';

/** `<input type="range">`: gefüllter Teil in `primary-mark`, Rest in `input` (3 : 1); `--anteil` von 0 bis 1 */
export const RANGE_CLASSES =
    'accent-primary-mark [@media(forced-colors:none)]:appearance-none [@media(forced-colors:none)]:bg-transparent ' +
    '[@media(forced-colors:none)]:[&::-webkit-slider-runnable-track]:h-1.5 [@media(forced-colors:none)]:[&::-webkit-slider-runnable-track]:rounded-full ' +
    '[@media(forced-colors:none)]:[&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--primary-mark)_calc(0.5rem+(100%-1rem)*var(--anteil)),var(--input)_0)] ' +
    '[@media(forced-colors:none)]:[&::-webkit-slider-thumb]:-mt-[0.3125rem] [@media(forced-colors:none)]:[&::-webkit-slider-thumb]:size-4 ' +
    '[@media(forced-colors:none)]:[&::-webkit-slider-thumb]:appearance-none [@media(forced-colors:none)]:[&::-webkit-slider-thumb]:rounded-full ' +
    '[@media(forced-colors:none)]:[&::-webkit-slider-thumb]:bg-primary-mark ' +
    '[@media(forced-colors:none)]:[&::-moz-range-track]:h-1.5 [@media(forced-colors:none)]:[&::-moz-range-track]:rounded-full [@media(forced-colors:none)]:[&::-moz-range-track]:bg-input ' +
    '[@media(forced-colors:none)]:[&::-moz-range-progress]:h-1.5 [@media(forced-colors:none)]:[&::-moz-range-progress]:rounded-full [@media(forced-colors:none)]:[&::-moz-range-progress]:bg-primary-mark ' +
    '[@media(forced-colors:none)]:[&::-moz-range-thumb]:size-4 [@media(forced-colors:none)]:[&::-moz-range-thumb]:rounded-full [@media(forced-colors:none)]:[&::-moz-range-thumb]:border-0 ' +
    '[@media(forced-colors:none)]:[&::-moz-range-thumb]:bg-primary-mark';
