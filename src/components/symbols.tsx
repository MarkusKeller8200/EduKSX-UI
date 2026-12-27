// Bediensymbole, die die Bausteine selbst brauchen. Pfade kopiert aus Lucide (https://lucide.dev); Hinweis auch in
// docs/third-party.json. Keine Abhängigkeit von lucide-react: Module nutzen für eigene Symbole weiterhin Lucide
// (KONZEPT-MARKE 6.2), hier stehen nur die wenigen festen Symbole der Bausteine.
/*!
 * ISC License – Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT).
 * All other copyright (c) for Lucide are held by Lucide Contributors 2022.
 * Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby
 * granted, provided that the above copyright notice and this permission notice appear in all copies.
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
 * INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN
 * AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
 * PERFORMANCE OF THIS SOFTWARE.
 */
import type { ReactNode, SVGProps } from 'react';

type SymbolProps = Omit<SVGProps<SVGSVGElement>, 'children'>;

function make(paths: ReactNode) {
    return function Symbol({ className, ...rest }: SymbolProps) {
        return (
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
                className={className ?? 'size-4'}
                {...rest}
            >
                {paths}
            </svg>
        );
    };
}

/** Lucide `X` – Schliessen */
export const XSymbol = make(
    <>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
    </>,
);
/** Lucide `ChevronDown` – Auswahlfeld */
export const ChevronDownSymbol = make(<path d="m6 9 6 6 6-6" />);
export const ChevronUpSymbol = make(<path d="m18 15-6-6-6 6" />);
/** Lucide `ChevronsUpDown` – Spalte nicht sortiert */
export const ChevronsUpDownSymbol = make(
    <>
        <path d="m7 15 5 5 5-5" />
        <path d="m7 9 5-5 5 5" />
    </>,
);
/** Lucide `ArrowUp` – aufsteigend sortiert */
export const ArrowUpSymbol = make(
    <>
        <path d="m5 12 7-7 7 7" />
        <path d="M12 19V5" />
    </>,
);
/** Lucide `ArrowDown` – absteigend sortiert */
export const ArrowDownSymbol = make(
    <>
        <path d="M12 5v14" />
        <path d="m19 12-7 7-7-7" />
    </>,
);
/** Lucide `Clock` – wartet (#141) */
export const ClockSymbol = make(
    <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
    </>,
);
/** Lucide `WifiOff` – offline (#141) */
export const WifiOffSymbol = make(
    <>
        <path d="M12 20h.01" />
        <path d="M8.5 16.429a5 5 0 0 1 7 0" />
        <path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
        <path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
        <path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
        <path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
        <path d="m2 2 20 20" />
    </>,
);
/** Lucide `Eye` – Passwort anzeigen */
export const EyeSymbol = make(
    <>
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
    </>,
);
/** Lucide `EyeOff` – Passwort verbergen */
export const EyeOffSymbol = make(
    <>
        <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
        <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
        <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
        <path d="m2 2 20 20" />
    </>,
);
/** Lucide `LogIn` – Anmelden */
export const LogInSymbol = make(
    <>
        <path d="m10 17 5-5-5-5" />
        <path d="M15 12H3" />
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
    </>,
);
/** Lucide `Info` – Hinweis */
export const InfoSymbol = make(
    <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
    </>,
);
/** Lucide `CircleCheck` – Erfolg */
export const SuccessSymbol = make(
    <>
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
    </>,
);
/** Lucide `TriangleAlert` – Warnung */
export const WarningSymbol = make(
    <>
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
    </>,
);
/** Lucide `CircleAlert` – Fehler */
export const ErrorSymbol = make(
    <>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" x2="12" y1="8" y2="12" />
        <line x1="12" x2="12.01" y1="16" y2="16" />
    </>,
);
/** Lucide `LoaderCircle` – lädt (dreht sich; Ladeanzeigen sind von WCAG 2.2.2 ausgenommen) */
export const SpinnerSymbol = make(<path d="M21 12a9 9 0 1 1-6.219-8.56" />);

export const SunSymbol = make(
    <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
    </>,
);

export const MoonSymbol = make(
    <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />,
);

export const SunMoonSymbol = make(
    <>
        <path d="M12 2v2" />
        <path d="M14.837 16.385a6 6 0 1 1-7.223-7.222c.624-.147.97.66.715 1.248a4 4 0 0 0 5.26 5.259c.589-.255 1.396.09 1.248.715" />
        <path d="M16 12a4 4 0 0 0-4-4" />
        <path d="m19 5-1.256 1.256" />
        <path d="M20 12h2" />
    </>,
);

export const SmartphoneSymbol = make(
    <>
        <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
        <path d="M12 18h.01" />
    </>,
);

/** Gerätevorschau (#365, Lucide «monitor», «tablet», «rectangle-horizontal») */
export const MonitorSymbol = make(
    <>
        <rect width="20" height="14" x="2" y="3" rx="2" />
        <path d="M8 21h8M12 17v4" />
    </>,
);

export const TabletSymbol = make(
    <>
        <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
        <path d="M12 18h.01" />
    </>,
);

export const RectangleHorizontalSymbol = make(<rect width="20" height="12" x="2" y="6" rx="2" />);

export const LaptopSymbol = make(
    <>
        <path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z" />
        <path d="M20.054 15.987H3.946" />
    </>,
);

export const MoveHorizontalSymbol = make(
    <>
        <path d="m18 8 4 4-4 4" />
        <path d="M2 12h20" />
        <path d="m6 8-4 4 4 4" />
    </>,
);

export const Maximize2Symbol = make(
    <>
        <path d="M15 3h6v6" />
        <path d="m21 3-7 7" />
        <path d="m3 21 7-7" />
        <path d="M9 21H3v-6" />
    </>,
);

export const ExpandSymbol = make(
    <>
        <path d="m15 15 6 6" />
        <path d="m15 9 6-6" />
        <path d="M21 16v5h-5" />
        <path d="M21 8V3h-5" />
        <path d="M3 16v5h5" />
        <path d="m3 21 6-6" />
        <path d="M3 8V3h5" />
        <path d="M9 9 3 3" />
    </>,
);

export const ShrinkSymbol = make(
    <>
        <path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8" />
        <path d="M9 19.8V15m0 0H4.2M9 15l-6 6" />
        <path d="M15 4.2V9m0 0h4.8M15 9l6-6" />
        <path d="M9 4.2V9m0 0H4.2M9 9 3 3" />
    </>,
);
/** Lucide `Contrast` – Kontrast erhöht (DS19) */
export const ContrastSymbol = make(
    <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 18a6 6 0 0 0 0-12v12z" />
    </>,
);
/** Lucide `Palette` – Erscheinungsbild */
export const PaletteSymbol = make(
    <>
        <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
        <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
        <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
        <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
        <path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z" />
    </>,
);
/** Lucide `Search` – Suche und Befehle */
export const SearchSymbol = make(
    <>
        <path d="m21 21-4.34-4.34" />
        <circle cx="11" cy="11" r="8" />
    </>,
);
/** Lucide `Move` – Fenster verschieben (Arbeitsfläche, #111) */
export const MoveSymbol = make(
    <>
        <path d="M12 2v20" />
        <path d="m15 19-3 3-3-3" />
        <path d="m19 9 3 3-3 3" />
        <path d="M2 12h20" />
        <path d="m5 9-3 3 3 3" />
        <path d="m9 5 3-3 3 3" />
    </>,
);
/** Lucide `MoveDiagonal2` – Fenstergrösse ändern (Arbeitsfläche, #111) */
export const MoveDiagonal2Symbol = make(
    <>
        <path d="M19 13v6h-6" />
        <path d="M5 11V5h6" />
        <path d="m5 5 14 14" />
    </>,
);
/** Lucide `Minus` – Fenster minimieren (Arbeitsfläche, #111) */
export const MinusSymbol = make(<path d="M5 12h14" />);
/** Lucide `LayoutGrid` – Fenster anordnen (Arbeitsfläche, #111) */
export const LayoutGridSymbol = make(
    <>
        <rect width="7" height="7" x="3" y="3" rx="1" />
        <rect width="7" height="7" x="14" y="3" rx="1" />
        <rect width="7" height="7" x="14" y="14" rx="1" />
        <rect width="7" height="7" x="3" y="14" rx="1" />
    </>,
);
/** Lucide `ChevronLeft` – zurück */
export const ChevronLeftSymbol = make(<path d="m15 18-6-6 6-6" />);
/** Lucide `ChevronRight` – weiter, Untermenü, Breadcrumb-Trenner */
export const ChevronRightSymbol = make(<path d="m9 18 6-6-6-6" />);
/** Lucide `Ellipsis` – Knopf «…» für weitere Aktionen */
export const EllipsisSymbol = make(
    <>
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
        <circle cx="5" cy="12" r="1" />
    </>,
);
/** Lucide `Check` – erledigter Schritt, gewählter Eintrag */
export const CheckSymbol = make(<path d="M20 6 9 17l-5-5" />);
/** Lucide `Menu` – Menü öffnen (Handy) */
export const MenuSymbol = make(
    <>
        <path d="M4 12h16" />
        <path d="M4 18h16" />
        <path d="M4 6h16" />
    </>,
);
/** Lucide `Copy` – kopieren */
export const CopySymbol = make(
    <>
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </>,
);
/** Lucide `Calendar` – Datumsauswahl */
export const CalendarSymbol = make(
    <>
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M3 10h18" />
    </>,
);
/** Lucide `Upload` – Datei hochladen */
export const UploadSymbol = make(
    <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" x2="12" y1="3" y2="15" />
    </>,
);
/** Lucide `GripVertical` – Griff zum Ziehen */
export const GripVerticalSymbol = make(
    <>
        <circle cx="9" cy="12" r="1" />
        <circle cx="9" cy="5" r="1" />
        <circle cx="9" cy="19" r="1" />
        <circle cx="15" cy="12" r="1" />
        <circle cx="15" cy="5" r="1" />
        <circle cx="15" cy="19" r="1" />
    </>,
);
/** Lucide `File` – Datei ohne Vorschau */
export const FileSymbol = make(
    <>
        <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
        <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    </>,
);

export const DownloadSymbol = make(
    <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" x2="12" y1="15" y2="3" />
    </>,
);

export const ColumnsSymbol = make(
    <>
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M9 3v18" />
        <path d="M15 3v18" />
    </>,
);

export const UndoSymbol = make(
    <>
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
    </>,
);

/* Planner- und KI-Bausteine (#150–#156) */
export const PlusSymbol = make(
    <>
        <path d="M5 12h14" />
        <path d="M12 5v14" />
    </>,
);

export const SparklesSymbol = make(
    <>
        <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
        <path d="M20 3v4" />
        <path d="M22 5h-4" />
        <path d="M4 17v2" />
        <path d="M5 18H3" />
    </>,
);

export const SendSymbol = make(
    <>
        <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
        <path d="m21.854 2.147-10.94 10.939" />
    </>,
);

export const StopSymbol = make(<rect width="14" height="14" x="5" y="5" rx="2" />);

export const RefreshSymbol = make(
    <>
        <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
        <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
        <path d="M8 16H3v5" />
    </>,
);

export const ThumbsUpSymbol = make(
    <>
        <path d="M7 10v12" />
        <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </>,
);

export const ThumbsDownSymbol = make(
    <>
        <path d="M17 14V2" />
        <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" />
    </>,
);

export const RepeatSymbol = make(
    <>
        <path d="m17 2 4 4-4 4" />
        <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
        <path d="m7 22-4-4 4-4" />
        <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </>,
);

export const MapPinSymbol = make(
    <>
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
        <circle cx="12" cy="10" r="3" />
    </>,
);

export const ServerSymbol = make(
    <>
        <rect width="20" height="8" x="2" y="2" rx="2" ry="2" />
        <rect width="20" height="8" x="2" y="14" rx="2" ry="2" />
        <line x1="6" x2="6.01" y1="6" y2="6" />
        <line x1="6" x2="6.01" y1="18" y2="18" />
    </>,
);

export const GlobeSymbol = make(
    <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
        <path d="M2 12h20" />
    </>,
);

export const ShieldCheckSymbol = make(
    <>
        <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
        <path d="m9 12 2 2 4-4" />
    </>,
);

export const WrenchSymbol = make(
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
);

export const UserSymbol = make(
    <>
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
    </>,
);

export const DiamondSymbol = make(
    <path d="M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41l-7.59-7.59a2.41 2.41 0 0 0-3.41 0Z" />,
);

export const PrinterSymbol = make(
    <>
        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" />
        <rect x="6" y="14" width="12" height="8" rx="1" />
    </>,
);
/** Lucide `ChevronsDownUp` – alle Menüs zuklappen (#174) */
export const ChevronsDownUpSymbol = make(
    <>
        <path d="m7 20 5-5 5 5" />
        <path d="m7 4 5 5 5-5" />
    </>,
);
/** Lucide `ListCollapse` – nur ein Menü offen (#174) */
export const ListCollapseSymbol = make(
    <>
        <path d="m3 10 2.5-2.5L3 5" />
        <path d="m3 19 2.5-2.5L3 14" />
        <path d="M10 6h11" />
        <path d="M10 12h11" />
        <path d="M10 18h11" />
    </>,
);
/** Lucide `ExternalLink` – öffnet ausserhalb (#174) */
export const ExternalLinkSymbol = make(
    <>
        <path d="M15 3h6v6" />
        <path d="M10 14 21 3" />
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>,
);
/** Lucide `Tag` – Version (#174) */
export const TagSymbol = make(
    <>
        <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
        <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
    </>,
);
/** Lucide `PanelLeft` – Seitenleiste ein-/ausblenden (#174) */
export const PanelLeftSymbol = make(
    <>
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M9 3v18" />
    </>,
);

/* Fachbausteine (#183–#187, DS32) */
export const BellSymbol = make(
    <>
        <path d="M10.268 21a2 2 0 0 0 3.464 0" />
        <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
    </>,
);
export const FolderSymbol = make(<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />);
export const FolderOpenSymbol = make(
    <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />,
);
export const TrashSymbol = make(
    <>
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </>,
);
export const ScaleSymbol = make(
    <>
        <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
        <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
        <path d="M7 21h10" />
        <path d="M12 3v18" />
        <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
    </>,
);
export const CloudCheckSymbol = make(
    <>
        <path d="m17 15-5.5 5.5L9 18" />
        <path d="M5 17.743A7 7 0 1 1 15.71 10h1.79a4.5 4.5 0 0 1 1.5 8.742" />
    </>,
);
export const InboxSymbol = make(
    <>
        <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
        <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </>,
);

/** Ausrichtung «Zentriert» (#212, Lucide «align-horizontal-justify-center») */
export const AlignCenterSymbol = make(
    <>
        <rect width="6" height="14" x="2" y="5" rx="2" />
        <rect width="6" height="10" x="16" y="7" rx="2" />
        <path d="M12 2v20" />
    </>,
);

/** Ausrichtung «Links» (#212, Lucide «align-start-vertical») */
export const AlignStartSymbol = make(
    <>
        <rect width="9" height="6" x="6" y="14" rx="2" />
        <rect width="16" height="6" x="6" y="4" rx="2" />
        <path d="M2 2v20" />
    </>,
);

export const SlidersSymbol = make(
    <>
        <path d="M10 5H3M12 19H3M14 3v4M16 17v4M21 12h-9M21 19h-5M21 5h-7M8 10v4M8 12H3" />
    </>,
);

export const RedoSymbol = make(
    <>
        <path d="m15 14 5-5-5-5" />
        <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13" />
    </>,
);

export const PinSymbol = make(
    <>
        <path d="M12 17v5" />
        <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
    </>,
);

export const ListFilterSymbol = make(<path d="M2 5h20M6 12h12M9 19h6" />);

export const BookmarkPlusSymbol = make(<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16zM12 7v6M15 10H9" />);

/** Lucide `KeyRound` – Passkey, Schlüssel */
export const KeySymbol = make(
    <>
        <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />
        <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />
    </>,
);
export const LockSymbol = make(
    <>
        <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>,
);
export const CircleSymbol = make(<circle cx="12" cy="12" r="10" />);
export const CircleDashedSymbol = make(
    <>
        <path d="M10.1 2.182a10 10 0 0 1 3.8 0" />
        <path d="M13.9 21.818a10 10 0 0 1-3.8 0" />
        <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" />
        <path d="M2.182 13.9a10 10 0 0 1 0-3.8" />
        <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" />
        <path d="M21.818 10.1a10 10 0 0 1 0 3.8" />
        <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" />
        <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" />
    </>,
);
export const CircleDotSymbol = make(
    <>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
    </>,
);
export const HelpSymbol = make(
    <>
        <circle cx="12" cy="12" r="10" />
        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
        <path d="M12 17h.01" />
    </>,
);
