# Lizenzen

Eigene Einschätzungen (Rechte am Code, Dienste, Vorlagen) gehören hierher; beim Neuerzeugen ersetzt `third_party.py --lizenzen` nur den markierten Block unten.

## Komponenten und Lizenzen

<!-- third-party:liste -->

Erzeugt aus `docs/third-party.json` mit `python3 .github/blueprint/third_party.py --lizenzen`. Die Spalte «Vermarkten» sagt, ob ein vermarktetes bzw. kostenpflichtiges Angebot die Komponente so einsetzen darf.

### Dieses Projekt

| Komponente                                                 | Verwendung     | Lizenz | Vermarkten |
| ---------------------------------------------------------- | -------------- | ------ | ---------- |
| [EduKSX-UI](https://github.com/MarkusKeller8200/EduKSX-UI) | Dieses Projekt | MIT    | ❔ offen   |

### Im Programm bzw. auf dem Server enthalten

| Komponente                                                                                                            | Verwendung                                                                                                                                                     | Lizenz                                                           | Vermarkten |
| --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------- |
| [React](https://react.dev)                                                                                            | Grundlage der Bausteine (peerDependency, vom Modul installiert)                                                                                                | MIT                                                              | ❔ offen   |
| [React DOM](https://react.dev)                                                                                        | Darstellung im Browser (peerDependency)                                                                                                                        | MIT                                                              | ❔ offen   |
| [Lucide (kopierte Symbolpfade)](https://lucide.dev)                                                                   | Bediensymbole der Bausteine (Schliessen, Pfeile, Hinweis, Erfolg, Warnung, Fehler, Laden, Kalender, KI-Funken u. a.) in src/components/symbols.tsx, ohne Paket | ISC                                                              | ❔ offen   |
| [QR Code generator library (Project Nayuki)](https://www.nayuki.io/page/qr-code-generator-library)                    | Aufbau und Tabellen der QR-Code-Erzeugung in src/lib/qr.ts (#374), übertragen, ohne Paket                                                                      | MIT                                                              | ❔ offen   |
| [Logo Microsoft (Anmeldeknopf)](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps) | Knopf «Mit Microsoft anmelden» (#374), unverändert, src/components/provider-logos.data.ts                                                                      | Marke von Microsoft, nicht unter MIT; Vorgaben für Anmeldeknöpfe | ❔ offen   |
| [Logo Google (Anmeldeknopf)](https://developers.google.com/identity/branding-guidelines)                              | Knopf «Mit Google anmelden» (#374), aus signin-assets.zip gerastert, src/components/provider-logos.data.ts                                                     | Marke von Google, nicht unter MIT; Vorgaben für Anmeldeknöpfe    | ❔ offen   |
| [Lucide (lucide-react)](https://lucide.dev)                                                                           | Bediensymbole für alle Module, weitergereicht über @eduksx/ui/lucide (DS35, KONZEPT-MARKE 6.2); Abhängigkeit des Pakets, auch auf der Testseite                | ISC                                                              | ❔ offen   |

### Bau, Tests und Entwicklung (nicht ausgeliefert)

| Komponente                                                                                                                | Verwendung                                                                                                                     | Lizenz     | Vermarkten |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------- |
| [TypeScript](https://www.typescriptlang.org)                                                                              | Typen und Deklarationen                                                                                                        | Apache-2.0 | ❔ offen   |
| [Vite](https://vite.dev)                                                                                                  | Build der Bibliothek                                                                                                           | MIT        | ❔ offen   |
| [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react)                                                       | JSX im Build und in den Tests                                                                                                  | MIT        | ❔ offen   |
| [axe-core](https://github.com/dequelabs/axe-core)                                                                         | Barrierefreiheitsprüfung in den Tests (DS7, #14) und im GUI-Tester (#82); nicht im Paket enthalten                             | MPL-2.0    | ❔ offen   |
| [Vitest](https://vitest.dev)                                                                                              | Tests                                                                                                                          | MIT        | ❔ offen   |
| [jsdom](https://github.com/jsdom/jsdom)                                                                                   | Browser-Umgebung für Tests                                                                                                     | MIT        | ❔ offen   |
| [@testing-library/react](https://testing-library.com)                                                                     | Tests der Bausteine                                                                                                            | MIT        | ❔ offen   |
| [@testing-library/user-event](https://testing-library.com)                                                                | Tastatur und Maus in Tests                                                                                                     | MIT        | ❔ offen   |
| [@testing-library/jest-dom](https://testing-library.com)                                                                  | Prüfungen im DOM                                                                                                               | MIT        | ❔ offen   |
| [@types/react, @types/react-dom](https://github.com/DefinitelyTyped/DefinitelyTyped)                                      | Typen für React                                                                                                                | MIT        | ❔ offen   |
| [Tailwind CSS 4 (tailwindcss, @tailwindcss/vite)](https://tailwindcss.com)                                                | CSS der Testseite (site/), damit die Bausteine wie in den Modulen aussehen; nicht im Paket                                     | MIT        | ❔ offen   |
| [Inter Variable (über @fontsource-variable/inter 5.3.0)](https://rsms.me/inter/)                                          | Schrift der Testseite, selbst gehostet unter site/public/fonts/ (M6); nicht im Paket                                           | OFL-1.1    | ❔ offen   |
| [JetBrains Mono Variable (über @fontsource-variable/jetbrains-mono 5.3.0)](https://www.jetbrains.com/lp/mono/)            | Schrift für Code und IDs der Testseite, selbst gehostet unter site/public/fonts/ (M6); nicht im Paket                          | OFL-1.1    | ❔ offen   |
| [Space Grotesk Variable (über @fontsource-variable/space-grotesk 5.3.1)](https://github.com/floriankarsten/space-grotesk) | Titelschrift der Stile Campus und Bühne auf der Testseite, selbst gehostet unter site/public/fonts/ (M6, #287); nicht im Paket | OFL-1.1    | ❔ offen   |
| [Playwright](https://playwright.dev)                                                                                      | GUI-Tester (#82): Prüf-Browser Chromium, nur lokal bzw. DEV; nicht im Paket                                                    | Apache-2.0 | ❔ offen   |
| [Playwright Docker-Abbild](https://mcr.microsoft.com/en-us/artifact/mar/playwright)                                       | Basis des DEV-Abbilds des GUI-Testers (gui-tester/Dockerfile)                                                                  | Apache-2.0 | ❔ offen   |

### Online-Dienste

| Komponente                                                                                                     | Verwendung                                                       | Lizenz | Vermarkten |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------ | ---------- |
| [GitHub Pages mit actions/configure-pages, upload-pages-artifact, deploy-pages](https://docs.github.com/pages) | Veröffentlichung der Testseite (.github/workflows/testseite.yml) | MIT    | ❔ offen   |

### Vorlagen, Formatbeschreibungen und Texte

| Komponente                                                                  | Verwendung                                   | Lizenz                 | Vermarkten |
| --------------------------------------------------------------------------- | -------------------------------------------- | ---------------------- | ---------- |
| [CI-Manual MarKusSXCH v1.0](https://github.com/MarkusKeller8200/markussxch) | Wortmarke, Markenfarben, Komponentenkontrakt | Eigentum Markus Keller | ❔ offen   |
| [Design Tokens Format (W3C DTCG)](https://www.designtokens.org)             | Format von tokens/tokens.json                | W3C Community Group    | ❔ offen   |

**Noch zu klären (Vermarkten):** React, React DOM, Lucide (kopierte Symbolpfade), QR Code generator library (Project Nayuki), Logo Microsoft (Anmeldeknopf), Logo Google (Anmeldeknopf), Lucide (lucide-react), TypeScript, Vite, @vitejs/plugin-react, axe-core, Vitest, jsdom, @testing-library/react, @testing-library/user-event, @testing-library/jest-dom, @types/react, @types/react-dom, Tailwind CSS 4 (tailwindcss, @tailwindcss/vite), Inter Variable (über @fontsource-variable/inter 5.3.0), JetBrains Mono Variable (über @fontsource-variable/jetbrains-mono 5.3.0), Space Grotesk Variable (über @fontsource-variable/space-grotesk 5.3.1), GitHub Pages mit actions/configure-pages, upload-pages-artifact, deploy-pages, CI-Manual MarKusSXCH v1.0, Design Tokens Format (W3C DTCG), Playwright, Playwright Docker-Abbild

<!-- /third-party:liste -->
