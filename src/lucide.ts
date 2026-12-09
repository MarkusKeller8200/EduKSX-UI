// Lucide-Bediensymbole für alle Module (#195, DS35, KONZEPT-MARKE §6.2): `lucide-react` ist eine Abhängigkeit von
// `@eduksx/ui`, damit alle Module dieselbe Version nutzen. Module importieren Bediensymbole nur von hier:
//
//     import { Sun, Moon } from '@eduksx/ui/lucide';
//
// Nicht direkt aus `lucide-react`. Welche Symbole ein Modul nutzt, erfasst `scripts/verwendung.mjs` automatisch;
// die Testseite zeigt sie je Modul. Lizenz Lucide: ISC (Hinweis in docs/LIZENZEN.md und in lucide-react selbst).
export * from 'lucide-react';
