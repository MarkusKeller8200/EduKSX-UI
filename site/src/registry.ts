import type { ComponentType } from 'react';
import type { Status } from './ui';
import { Farben } from './sections/farben';
import { Kontrast } from './sections/kontrast';
import { Guideline } from './sections/guideline';
import { Themes } from './sections/themes';
import { Typografie } from './sections/typografie';
import { Abstaende } from './sections/abstaende';
import { Ansichten } from './sections/ansichten';
import { Animation } from './sections/animation';
import { Ebenen } from './sections/ebenen';
import { Druck } from './sections/druck';
import { Zustaende } from './sections/zustaende';
import { Wortmarken } from './sections/wortmarken';
import { Icons } from './sections/icons';
import { BrandWordmarkSeite } from './sections/bausteine/brand-wordmark';
import { EduksxIconSeite } from './sections/bausteine/eduksx-icon';
import { AppHeaderSeite } from './sections/bausteine/app-header';
import { AppFooterSeite } from './sections/bausteine/app-footer';
import { ModuleSwitcherSeite } from './sections/bausteine/module-switcher';
import { HistoryListSeite } from './sections/bausteine/history-list';
import { ColorSchemeToggleSeite } from './sections/bausteine/color-scheme-toggle';
import { ViewWidthToggleSeite } from './sections/bausteine/view-width-toggle';
import { ButtonSeite } from './sections/bausteine/button';
import { TooltipSeite } from './sections/bausteine/tooltip';
import { FieldSeite } from './sections/bausteine/field';
import { TableSeite } from './sections/bausteine/table';
import { DialogSeite } from './sections/bausteine/dialog';
import { AlertSeite } from './sections/bausteine/alert';
import { StatCountSeite } from './sections/bausteine/stat-count';
import { ErscheinungsbildSeite } from './sections/bausteine/erscheinungsbild';
import { SucheSeite } from './sections/bausteine/suche';
import { StartseiteSeite } from './sections/bausteine/startseite';
import { ArbeitsflaecheSeite } from './sections/bausteine/arbeitsflaeche';
import { AkkordeonSeite, BadgesSeite, BegriffSeite, CodeblockSeite, DiagrammeSeite, EintragSeite, FortschrittSeite, KartenSeite, ScrollbereichSeite, TabellenSeite, TextSeite, ZeitleisteSeite } from './sections/bausteine/daten';
import { AuswahlSucheSeite, DateiHochladenSeite, DatumsauswahlSeite, DragDropSeite, DropdownSeite, EingabegruppeSeite, FragebogenSeite, KnopfgruppeSeite, MehrfachauswahlSeite, OptionsfelderSeite, SchalterSeite, SchiebereglerSeite } from './sections/bausteine/eingabe';
import { GeteilteAnsichtSeite, KontextmenueSeite, MenueSeite, ReiterSeite, SchrittanzeigeSeite, SeitenpanelSeite, SeitenweiseSeite, UmschalterSeite } from './sections/bausteine/navigation';
import { BannerSeite, LadezustaendeSeite, PopoverSeite, ToastSeite, VorschaukarteSeite } from './sections/bausteine/rueckmeldung';
import { AnmeldungSeite } from './sections/bausteine/anmeldung';
import { Schriftgewichte } from './sections/schriftgewichte';
import { GuiTester } from './sections/gui-tester';
import { CoreMailSeite } from './sections/core/mail';
import { MusterDetailSeite, MusterListeDetailSeite, MusterListeSeite } from './sections/muster/liste';
import { MusterAssistentSeite, MusterFormularSeite } from './sections/muster/formular';
import { MusterEinstellungenSeite, MusterImportExportSeite, MusterSuchtrefferSeite } from './sections/muster/weitere';

export type Group = 'Grundlagen' | 'Marke' | 'Bausteine' | 'Seitenmuster' | 'Core' | 'Werkzeuge' | 'Prüfseiten';
export const GROUPS: Group[] = ['Grundlagen', 'Marke', 'Bausteine', 'Seitenmuster', 'Core', 'Werkzeuge', 'Prüfseiten'];

/**
 * Inhaltsverzeichnis der Testseite. Eine Zeile je Seite; neue Bausteine (#27) bekommen eine Datei unter
 * site/src/sections/bausteine/ und hier einen Eintrag in der Gruppe «Bausteine» (Anleitung: docs/TESTSEITE.md).
 */
export type Entry = {
    /** Pfad in der Adresse (#/<id>), klein, mit Bindestrich */
    id: string;
    title: string;
    group: Group;
    status: Status;
    /** Ein Satz: was die Seite zeigt bzw. wofür der Baustein da ist */
    summary: string;
    /** Massgebliches Konzept: Pfad in diesem Repo oder volle Adresse (anderes Repo), dazu Abschnitt */
    concept: { path: string; label: string };
    issues: number[];
    Page: ComponentType;
};

export const ENTRIES: Entry[] = [
    { id: 'guideline', title: 'Guideline', group: 'Grundlagen', status: 'beta', summary: 'Wann was eingesetzt wird: Farben, Bausteine, Seitenaufbau, GUI-Profile und Texte, mit Beispielen.', concept: { path: 'docs/GUIDELINE.md', label: 'GUIDELINE' }, issues: [28, 43], Page: Guideline },
    { id: 'farben', title: 'Farben', group: 'Grundlagen', status: 'freigegeben', summary: 'Alle Farb-Tokens hell und dunkel mit Wert und Verwendung.', concept: { path: 'docs/KONZEPT-MARKE.md', label: 'KONZEPT-MARKE §5' }, issues: [3], Page: Farben },
    { id: 'kontrast', title: 'Kontrast', group: 'Grundlagen', status: 'freigegeben', summary: 'Prüfpaare Schrift/Fläche 4,5 : 1 und Linien/Fokus 3 : 1, hell und dunkel nachgerechnet.', concept: { path: 'docs/KONZEPT-MARKE.md', label: 'KONZEPT-MARKE §5.2' }, issues: [4, 11], Page: Kontrast },
    { id: 'themes', title: 'Themes', group: 'Grundlagen', status: 'beta', summary: 'Je Wortmarkenfarbe ein Theme (Orange Standard, Blau, Violett, Neutral) mit Abweichungen und Kontrastprüfung, auch im Kontrastmodus.', concept: { path: 'https://github.com/MarkusKeller8200/EduKSX-Architektur/blob/main/docs/KONZEPT-DESIGN.md', label: 'KONZEPT-DESIGN 5, DS11' }, issues: [42, 105], Page: Themes },
    { id: 'typografie', title: 'Typografie', group: 'Grundlagen', status: 'freigegeben', summary: 'Schriften Inter und JetBrains Mono (M6), Gewichte (M7), Grössen und Textrollen (T1, T2).', concept: { path: 'docs/KONZEPT-TOKENS.md', label: 'KONZEPT-TOKENS §2' }, issues: [25, 138], Page: Typografie },
    { id: 'abstaende', title: 'Abstände, Radien, Schatten', group: 'Grundlagen', status: 'freigegeben', summary: '4-px-Raster, fünf Radien und vier Schatten (im Dunkelmodus kräftiger).', concept: { path: 'docs/KONZEPT-TOKENS.md', label: 'KONZEPT-TOKENS §3' }, issues: [26], Page: Abstaende },
    { id: 'ansichten', title: 'Breakpoints und Ansichten', group: 'Grundlagen', status: 'entwicklung', summary: 'Breakpoints, Variante desk, Seitenbreiten und die Pflicht-Ansichten Handy, Tablet und Desktop.', concept: { path: 'docs/KONZEPT-TOKENS.md', label: 'KONZEPT-TOKENS §4' }, issues: [26, 19], Page: Ansichten },
    { id: 'animation', title: 'Animation', group: 'Grundlagen', status: 'freigegeben', summary: 'Dauern und Kurven, weniger Bewegung auf Wunsch (WCAG 2.3.3).', concept: { path: 'docs/KONZEPT-TOKENS.md', label: 'KONZEPT-TOKENS §5' }, issues: [26], Page: Animation },
    { id: 'ebenen', title: 'Ebenen', group: 'Grundlagen', status: 'entwicklung', summary: 'Feste Reihenfolge der Überlagerungen als Tokens layer.*: alle Ebenen übereinander und Live-Test mit Dialog, Tooltip, Menü und Meldung.', concept: { path: 'docs/KONZEPT-TOKENS.md', label: 'KONZEPT-TOKENS §5a' }, issues: [142], Page: Ebenen },
    { id: 'zustaende', title: 'Zustände', group: 'Grundlagen', status: 'entwicklung', summary: 'Ausgewählt, Angehakt, Aufgeklappt, Nur lesen, Pflicht, Ungültig, Erfolg/Warnung, Wartet, Lädt, Leer, Offline, Ziehen und Ablegen – je mit Merkmal im Code.', concept: { path: 'docs/KONZEPT-MARKE.md', label: 'KONZEPT-MARKE §5.4' }, issues: [141], Page: Zustaende },
    { id: 'druck', title: 'Druck', group: 'Grundlagen', status: 'entwicklung', summary: 'Gemeinsame Druckregeln: hell, ohne Bedienung, Tabellenkopf auf jeder Seite, Wortmarke und Titel oben, Druckdatum und Seitenzahl unten.', concept: { path: 'docs/KONZEPT-TOKENS.md', label: 'KONZEPT-TOKENS §5b' }, issues: [143], Page: Druck },
    { id: 'wortmarken', title: 'Wortmarken und Schreibweisen', group: 'Marke', status: 'freigegeben', summary: 'EduKSX, EduKSX-<Begriff> und MarKusSXCH mit Farbsegmenten, Grössen und Signatur.', concept: { path: 'docs/KONZEPT-MARKE.md', label: 'KONZEPT-MARKE §3' }, issues: [5], Page: Wortmarken },
    { id: 'icons', title: 'Icons', group: 'Marke', status: 'freigegeben', summary: 'Freigegebenes Icon-Set: farbig, einfarbig, Kachel hell und dunkel, Dateien im Paket.', concept: { path: 'docs/KONZEPT-MARKE.md', label: 'KONZEPT-MARKE §6' }, issues: [31, 30, 49, 59, 61, 75], Page: Icons },
    { id: 'brand-wordmark', title: 'BrandWordmark', group: 'Bausteine', status: 'beta', summary: 'Wortmarke als Text mit Farbsegmenten, ein Name für Bildschirmleser.', concept: { path: 'docs/KONZEPT-MARKE.md', label: 'KONZEPT-MARKE §3.3' }, issues: [5], Page: BrandWordmarkSeite },
    { id: 'eduksx-icon', title: 'EduksxIcon', group: 'Bausteine', status: 'beta', summary: 'Icons im Code, Farben über die Markentokens.', concept: { path: 'docs/KONZEPT-MARKE.md', label: 'KONZEPT-MARKE §6.1' }, issues: [31], Page: EduksxIconSeite },
    { id: 'app-header', title: 'AppHeader', group: 'Bausteine', status: 'beta', summary: 'Gemeinsame Kopfzeile aller Module mit Wortmarke und Modulwechsel.', concept: { path: 'https://github.com/MarkusKeller8200/EduKSX-Architektur/blob/main/docs/KONZEPT-DESIGN.md', label: 'KONZEPT-DESIGN 6, Plattform S7' }, issues: [6], Page: AppHeaderSeite },
    { id: 'app-footer', title: 'AppFooter', group: 'Bausteine', status: 'entwicklung', summary: 'Gemeinsame Fusszeile aller Module: Version, Pflichtlinks und Signatur, auf dem Handy eingeklappt.', concept: { path: 'docs/GUIDELINE.md', label: 'GUIDELINE §4.1' }, issues: [123], Page: AppFooterSeite },
    { id: 'module-switcher', title: 'ModuleSwitcher', group: 'Bausteine', status: 'beta', summary: 'Modulwechsel als Knopf mit Liste, per Tastatur bedienbar.', concept: { path: 'https://github.com/MarkusKeller8200/EduKSX-Architektur/blob/main/docs/KONZEPT-DESIGN.md', label: 'KONZEPT-DESIGN 6, Plattform S7' }, issues: [6, 12], Page: ModuleSwitcherSeite },
    { id: 'history-list', title: 'HistoryList', group: 'Bausteine', status: 'beta', summary: 'Ansicht «Verlauf», gleich in allen Modulen (DB A7).', concept: { path: 'https://github.com/MarkusKeller8200/EduKSX-Architektur/blob/main/docs/KONZEPT-DESIGN.md', label: 'KONZEPT-DESIGN 4, DB A7' }, issues: [7, 13], Page: HistoryListSeite },
    { id: 'farbschema', title: 'ColorSchemeToggle', group: 'Bausteine', status: 'beta', summary: 'Umschalter Hell / Dunkel / Wie System mit Symbolen, Pflicht in allen Modulen.', concept: { path: 'https://github.com/MarkusKeller8200/EduKSX-Architektur/blob/main/docs/KONZEPT-DESIGN.md', label: 'KONZEPT-DESIGN 5, 6' }, issues: [17], Page: ColorSchemeToggleSeite },
    { id: 'ansicht', title: 'ViewWidthToggle', group: 'Bausteine', status: 'beta', summary: 'Umschalter der Ansicht Mobil / Darstellungsoptimiert / Breit / Voll und Vollbild.', concept: { path: 'docs/KONZEPT-TOKENS.md', label: 'KONZEPT-TOKENS 4.3' }, issues: [19, 70], Page: ViewWidthToggleSeite },
    { id: 'erscheinungsbild', title: 'AppearanceDialog (Erscheinungsbild)', group: 'Bausteine', status: 'entwicklung', summary: 'Fenster «Erscheinungsbild»: Theme, Dichte Kompakt / Normal / Komfortabel, Animationen reduzieren, Transparenz deaktivieren.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §2' }, issues: [107], Page: ErscheinungsbildSeite },
    { id: 'suche', title: 'CommandPalette (Suche)', group: 'Bausteine', status: 'entwicklung', summary: 'Suche und Befehle mit Ctrl/⌘ K und /, Pflicht in jedem Modul; Treffer in Gruppen, ganz per Tastatur.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.1' }, issues: [108, 136], Page: SucheSeite },
    { id: 'startseite', title: 'Startseite: Kacheln und Cockpit', group: 'Bausteine', status: 'entwicklung', summary: 'Tile, TileGrid und Dock für die Startseite; ProgressRing und TrendLine für das Cockpit.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.2' }, issues: [109, 138], Page: StartseiteSeite },
    { id: 'arbeitsflaeche', title: 'Workspace (Arbeitsfläche)', group: 'Bausteine', status: 'entwicklung', summary: 'Optionale Arbeitsfläche mit verschiebbaren Fenstern, Taskleiste und «Anordnen», nur auf dem Desktop in Breit und Voll; ganz per Tastatur.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.7' }, issues: [111], Page: ArbeitsflaecheSeite },
    { id: 'button', title: 'Button', group: 'Bausteine', status: 'beta', summary: 'Haupt-, Neben-, Umriss-, Text-, Gefahr-Knopf und Link, Symbol-Knöpfe mit Tooltip.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.1' }, issues: [27, 137], Page: ButtonSeite },
    { id: 'tooltip', title: 'Tooltip', group: 'Bausteine', status: 'beta', summary: 'Zusatzinfo beim Darüberfahren und beim Fokus (WCAG 1.4.13).', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.2' }, issues: [27], Page: TooltipSeite },
    { id: 'formularfelder', title: 'Formularfelder', group: 'Bausteine', status: 'beta', summary: 'Field mit Beschriftung, Hinweis und Fehler; Input, Textarea, NativeSelect, Checkbox.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.3' }, issues: [27, 137], Page: FieldSeite },
    { id: 'tabelle', title: 'Tabelle', group: 'Bausteine', status: 'beta', summary: 'Einfache Tabelle mit Sortierknopf, Auswahl, Zahlenspalten und leerem Zustand.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.4' }, issues: [27, 138], Page: TableSeite },
    { id: 'dialog', title: 'Dialog und Rückfrage', group: 'Bausteine', status: 'beta', summary: 'Dialog und Rückfrage (AlertDialog) auf dem nativen <dialog>.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.5' }, issues: [27], Page: DialogSeite },
    { id: 'hinweisbox', title: 'Hinweisbox', group: 'Bausteine', status: 'beta', summary: 'Info, Erfolg, Warnung und Fehler, immer mit Symbol und Text.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.7' }, issues: [27, 11], Page: AlertSeite },
    { id: 'kleinzahl', title: 'StatCount (Kleinzahl)', group: 'Bausteine', status: 'beta', summary: 'Fallzahlen in Statistiken mit Personen: «< 5» für 1–4, «–» für sekundär unterdrückte Zellen, 0 sichtbar.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.8' }, issues: [73], Page: StatCountSeite },
    { id: 'knopfgruppe', title: 'ButtonGroup (Knopfgruppe)', group: 'Bausteine', status: 'entwicklung', summary: 'Zusammengehörende Knöpfe ohne Abstand: Export, Ansicht, Textformat.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.25' }, issues: [137], Page: KnopfgruppeSeite },
    { id: 'eingabegruppe', title: 'InputGroup (Eingabegruppe)', group: 'Bausteine', status: 'entwicklung', summary: 'Feld mit Symbol, Text davor/danach oder Knopf: Suche, Domäne, CHF, Kopieren.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.26' }, issues: [137], Page: EingabegruppeSeite },
    { id: 'dropdown', title: 'Dropdown', group: 'Bausteine', status: 'entwicklung', summary: 'Auswahlfeld ohne und mit Vorauswahl, gesperrt, mit Fehler; kurze Mehrfachauswahl.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.27' }, issues: [137], Page: DropdownSeite },
    { id: 'optionsfelder', title: 'RadioGroup (Optionsfelder)', group: 'Bausteine', status: 'entwicklung', summary: 'Genau eine Wahl aus 2–5 sichtbaren Möglichkeiten.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.27' }, issues: [137], Page: OptionsfelderSeite },
    { id: 'schalter', title: 'Switch (Schalter)', group: 'Bausteine', status: 'entwicklung', summary: 'Ein/Aus für Einstellungen, die sofort gelten; sonst Kontrollkästchen.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.28' }, issues: [137], Page: SchalterSeite },
    { id: 'auswahl-suche', title: 'Combobox (Auswahl mit Suche)', group: 'Bausteine', status: 'entwicklung', summary: 'Auswahl aus langen Listen mit Suchfeld, ohne Akzente und Gross/Klein.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.30' }, issues: [137], Page: AuswahlSucheSeite },
    { id: 'mehrfachauswahl', title: 'MultiSelect (Mehrfachauswahl)', group: 'Bausteine', status: 'entwicklung', summary: 'Mehrere Werte mit Suche, «Alle»/«Keine» und entfernbaren Kennzeichen.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.31' }, issues: [137], Page: MehrfachauswahlSeite },
    { id: 'datumsauswahl', title: 'DatePicker (Datumsauswahl)', group: 'Bausteine', status: 'entwicklung', summary: 'Datum eintippen (TT.MM.JJJJ) oder im Kalender wählen, Woche ab Montag.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.32' }, issues: [137], Page: DatumsauswahlSeite },
    { id: 'datei-hochladen', title: 'FileDrop (Datei hochladen)', group: 'Bausteine', status: 'entwicklung', summary: 'Ablagefläche mit Prüfung von Typ und Grösse, Anhang mit Vorschau und Fortschritt.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.33' }, issues: [137], Page: DateiHochladenSeite },
    { id: 'schieberegler', title: 'Slider (Schieberegler)', group: 'Bausteine', status: 'entwicklung', summary: 'Wert in einem Bereich, der Wert steht immer daneben.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.29' }, issues: [137], Page: SchiebereglerSeite },
    { id: 'drag-drop', title: 'Drag & Drop', group: 'Bausteine', status: 'entwicklung', summary: 'Liste umsortieren, Zuordnen und Kanban – alles auch ohne Ziehen.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.34' }, issues: [137], Page: DragDropSeite },
    { id: 'fragebogen', title: 'Questionnaire (Fragebogen)', group: 'Bausteine', status: 'entwicklung', summary: 'Umfrage in Schritten mit Übersicht vor dem Absenden.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.35' }, issues: [137], Page: FragebogenSeite },
    { id: 'tabellen', title: 'DataTable (bearbeitbare Tabelle)', group: 'Bausteine', status: 'entwicklung', summary: 'Personenliste mit Suche, Filter je Spalte, Sortierung in Stufen, Spalten, Ansichten, Auswahl, Export und Bearbeiten wie in Excel.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.4a' }, issues: [138], Page: TabellenSeite },
    { id: 'text', title: 'Typografie (Text)', group: 'Bausteine', status: 'entwicklung', summary: 'Überschriften H1–H4, Einleitung, Text, Listen, Zitat, leiser Text, Code im Text, Tasten und Trennlinie.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.36' }, issues: [138], Page: TextSeite },
    { id: 'eintrag', title: 'Item (Eintrag)', group: 'Bausteine', status: 'entwicklung', summary: 'Zeile mit Symbol oder Bild, Titel, Beschreibung, Zusatzangabe und Aktionen; als Liste mit Trennlinien.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.37' }, issues: [138], Page: EintragSeite },
    { id: 'karten', title: 'Karten & Seitenkopf', group: 'Bausteine', status: 'entwicklung', summary: 'Seitenkopf mit Aktion, Karte mit Kopf, Inhalt und Fuss, Kennzahl und leerer Zustand.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.38' }, issues: [138], Page: KartenSeite },
    { id: 'badges', title: 'Badges, Status & Avatar', group: 'Bausteine', status: 'entwicklung', summary: 'Kennzeichen für Status, Auswahlwerte im Farbkonzept, Zähler und Avatar mit Initialen.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.39' }, issues: [138], Page: BadgesSeite },
    { id: 'akkordeon', title: 'Accordion (Akkordeon)', group: 'Bausteine', status: 'entwicklung', summary: 'Mehrere aufklappbare Abschnitte, einer oder mehrere offen, Überschrift als Knopf.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.40' }, issues: [138], Page: AkkordeonSeite },
    { id: 'fortschritt', title: 'Progress (Fortschritt)', group: 'Bausteine', status: 'entwicklung', summary: 'Fortschrittsbalken mit Prozent oder unbestimmt, Kennzahl mit Balken (Lizenzen).', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.41' }, issues: [138], Page: FortschrittSeite },
    { id: 'diagramme', title: 'Diagramme', group: 'Bausteine', status: 'entwicklung', summary: 'Balken, zwei Werte je Zeile, Linien und Ring in chart-1…5, immer auch als Tabelle.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.42' }, issues: [138], Page: DiagrammeSeite },
    { id: 'zeitleiste', title: 'Timeline (Zeitleiste)', group: 'Bausteine', status: 'entwicklung', summary: 'Verlauf mit Datum, neueste oben, Farbe nach Art (Erfolg, Warnung, Hinweis).', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.43' }, issues: [138], Page: ZeitleisteSeite },
    { id: 'scrollbereich', title: 'ScrollArea (Scrollbereich)', group: 'Bausteine', status: 'entwicklung', summary: 'Bereich mit fester Höhe oder Breite, schmale Bildlaufleiste, mit Tastatur erreichbar.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.44' }, issues: [138], Page: ScrollbereichSeite },
    { id: 'codeblock', title: 'CodeBlock (Codeblock)', group: 'Bausteine', status: 'entwicklung', summary: 'Code, Konsolenausgabe und Vergleich mit Kopfzeile, Zeilennummern und Kopieren.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.45' }, issues: [138], Page: CodeblockSeite },
    { id: 'begriff', title: 'Term (Begriff)', group: 'Bausteine', status: 'entwicklung', summary: 'Begriff aus dem Glossar mit Tooltip, mehrdeutige Abkürzungen, Begriffe im Freitext, abschaltbar je Person.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.46' }, issues: [138], Page: BegriffSeite },
    { id: 'menue', title: 'Menü (SideNav, Aktionsmenü, Breadcrumbs)', group: 'Bausteine', status: 'entwicklung', summary: 'Seitenleiste mit Hauptmenüs und Untermenüs, Aktionsmenü, Breadcrumbs und Navigationsmenü oben.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.17' }, issues: [136], Page: MenueSeite },
    { id: 'seitenpanel', title: 'Sheet (Seitenpanel)', group: 'Bausteine', status: 'entwicklung', summary: 'Fährt von rechts, links oder unten ein: Details, Filter, Bearbeiten, auf dem Handy Menü und Aktionen.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.18' }, issues: [136], Page: SeitenpanelSeite },
    { id: 'reiter', title: 'Tabs (Reiter)', group: 'Bausteine', status: 'entwicklung', summary: 'Teilt eine Seite in Bereiche; Pfeiltasten, Pos1/Ende, Symbole und gesperrte Reiter.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.19' }, issues: [136], Page: ReiterSeite },
    { id: 'seitenweise', title: 'Pagination (seitenweise Anzeige)', group: 'Bausteine', status: 'entwicklung', summary: 'Blättern in langen Listen ausserhalb der Tabelle, Seitenzahlen mit «…».', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.20' }, issues: [136], Page: SeitenweiseSeite },
    { id: 'schrittanzeige', title: 'Stepper (Schrittanzeige)', group: 'Bausteine', status: 'entwicklung', summary: 'Abläufe in Schritten: erledigt, aktuell, offen; auf dem Handy untereinander.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.21' }, issues: [136], Page: SchrittanzeigeSeite },
    { id: 'umschalter', title: 'Umschalter und Aufklappen', group: 'Bausteine', status: 'entwicklung', summary: 'Umschaltgruppe, Ein/Aus-Knopf (Toggle) und aufklappbarer Bereich (Collapsible).', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.22' }, issues: [136], Page: UmschalterSeite },
    { id: 'kontextmenue', title: 'ContextMenu (Kontextmenü)', group: 'Bausteine', status: 'entwicklung', summary: 'Aktionen mit Rechtsklick, langem Drücken oder Shift+F10 – immer auch als Knopf «…».', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.23' }, issues: [136], Page: KontextmenueSeite },
    { id: 'geteilte-ansicht', title: 'SplitView (geteilte Ansicht)', group: 'Bausteine', status: 'entwicklung', summary: 'Zwei Bereiche mit verschiebbarer Trennlinie, z. B. Liste und Details.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.24' }, issues: [136], Page: GeteilteAnsichtSeite },
    { id: 'meldungen', title: 'Toast (kurze Meldungen)', group: 'Bausteine', status: 'entwicklung', summary: 'Kurze Meldung nach einer Aktion, mit «Rückgängig»; verschwindet nach 6 s, Fehler bleiben.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.16' }, issues: [139], Page: ToastSeite },
    { id: 'popover', title: 'Popover', group: 'Bausteine', status: 'entwicklung', summary: 'Kleines Fenster an einem Knopf für Hilfe, Filter oder kurze Auswahl.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.14' }, issues: [139], Page: PopoverSeite },
    { id: 'vorschaukarte', title: 'HoverCard (Vorschaukarte)', group: 'Bausteine', status: 'entwicklung', summary: 'Vorschau beim Darüberfahren oder Fokussieren eines Links, nur Zusatzinformation.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.15' }, issues: [139], Page: VorschaukarteSeite },
    { id: 'banner', title: 'Banner', group: 'Bausteine', status: 'entwicklung', summary: 'Hinweis über die ganze Breite: Wartung, Prototyp, neue Version; mit Aktion und schliessbar.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.12' }, issues: [139], Page: BannerSeite },
    { id: 'ladezustaende', title: 'Ladezustände', group: 'Bausteine', status: 'entwicklung', summary: 'Spinner und Platzhalter (Skeleton) in der Form des Inhalts.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.13' }, issues: [139], Page: LadezustaendeSeite },
    { id: 'anmeldung', title: 'Anmeldung (LoginForm)', group: 'Bausteine', status: 'entwicklung', summary: 'Anmeldeseite mit Marke, Benutzername und Passwort, Passwort anzeigen, allgemeiner Fehlermeldung und Rückkehr zur aufgerufenen Seite.', concept: { path: 'docs/KONZEPT-BAUSTEINE.md', label: 'KONZEPT-BAUSTEINE §2.47' }, issues: [166], Page: AnmeldungSeite },
    { id: 'muster-liste', title: 'Liste', group: 'Seitenmuster', status: 'entwicklung', summary: 'Suche, Filter, Sortierung, gesetzte Filter, Anzahl, zwei Leerzustände und Seiten.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.8' }, issues: [146, 147], Page: MusterListeSeite },
    { id: 'muster-detail', title: 'Detail', group: 'Seitenmuster', status: 'entwicklung', summary: 'Pfad, Seitenkopf mit Status und Aktionen, Abschnitte als Karten, Verlauf.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.9' }, issues: [146, 147], Page: MusterDetailSeite },
    { id: 'muster-liste-detail', title: 'Liste mit Detail', group: 'Seitenmuster', status: 'entwicklung', summary: 'Breit nebeneinander mit verschiebbarer Trennlinie, schmal Detail als eigene Seite.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.10' }, issues: [146, 147], Page: MusterListeDetailSeite },
    { id: 'muster-formular', title: 'Formular', group: 'Seitenmuster', status: 'entwicklung', summary: 'Abschnitte, Pflichtfelder, Fehlerübersicht, Speichern/Abbrechen und ungespeicherte Änderungen.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.11' }, issues: [146, 148], Page: MusterFormularSeite },
    { id: 'muster-assistent', title: 'Assistent', group: 'Seitenmuster', status: 'entwicklung', summary: 'Schritte mit Zurück/Weiter, Prüfung je Schritt und Übersicht vor dem Abschluss (Wizard).', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.12' }, issues: [146, 148], Page: MusterAssistentSeite },
    { id: 'muster-einstellungen', title: 'Einstellungen', group: 'Seitenmuster', status: 'entwicklung', summary: 'Gruppen mit Schaltern, die sofort gelten, und Gruppen mit eigenem Speichern.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.13' }, issues: [146, 149], Page: MusterEinstellungenSeite },
    { id: 'muster-suchtreffer', title: 'Suchtreffer', group: 'Seitenmuster', status: 'entwicklung', summary: 'Volle Trefferliste aus der Suche mit Filter nach Art und hervorgehobenem Begriff.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.14' }, issues: [146, 149], Page: MusterSuchtrefferSeite },
    { id: 'muster-import-export', title: 'Import/Export', group: 'Seitenmuster', status: 'entwicklung', summary: 'Import als Assistent mit Datei, Spaltenzuordnung, Prüfung und Rückfrage; Export mit Format und Umfang.', concept: { path: 'docs/KONZEPT-OBERFLAECHE.md', label: 'KONZEPT-OBERFLAECHE §3.15' }, issues: [146, 149], Page: MusterImportExportSeite },
    { id: 'core-mail', title: 'E-Mail-Versand (MailConnections)', group: 'Core', status: 'entwicklung', summary: 'Test-UI für EduKSX-Core: Verbindungen für den E-Mail-Versand mit SMTP, Microsoft 365 und Google Workspace, Standard, Signatur und Testmail; mit Beispieldaten oder gegen den Core-Testhost.', concept: { path: 'https://github.com/MarkusKeller8200/EduKSX-Core/issues/85', label: 'EduKSX-Core #85' }, issues: [129], Page: CoreMailSeite },
    { id: 'gui-tester', title: 'GUI-Tester', group: 'Werkzeuge', status: 'beta', summary: 'Eine Oberfläche gegen alle Regeln von EduKSX-UI prüfen und einen Bericht erstellen (nur lokal über start.ps1).', concept: { path: 'gui-tester/README.md', label: 'GUI-Tester' }, issues: [82], Page: GuiTester },
    { id: 'schriftgewichte', title: 'Schriftgewichte (M7)', group: 'Prüfseiten', status: 'freigegeben', summary: 'Vergleich der Inter-Gewichte, Grundlage von Entscheid M7.', concept: { path: 'docs/KONZEPT-MARKE.md', label: 'KONZEPT-MARKE §3.4' }, issues: [], Page: Schriftgewichte },
];
