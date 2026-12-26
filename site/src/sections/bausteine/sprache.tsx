import { useState } from 'react';
import { CalendarView, type CalendarEvent, type CalendarViewMode } from '../../../../src/components/calendar';
import { DataTable, type DataColumn } from '../../../../src/components/data-table';
import { DeleteButton } from '../../../../src/components/delete-button';
import { NativeSelect } from '../../../../src/components/field';
import { FileDrop } from '../../../../src/components/file-upload';
import { ToggleGroup } from '../../../../src/components/toggle';
import { UI_LANGUAGES, useUiLanguage } from '../../../../src/lib/i18n';
import { spracheWaehlen } from '../../sprache';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

type Zeile = { id: string; name: string; klasse: string };
const ZEILEN: Zeile[] = [
    { id: '1', name: 'Mia Muster', klasse: '3a' },
    { id: '2', name: 'Noah Beispiel', klasse: '3b' },
];
const SPALTEN: DataColumn<Zeile>[] = [
    { key: 'name', label: 'Name' },
    { key: 'klasse', label: 'Klasse' },
];
const TERMINE: CalendarEvent[] = [{ id: 't1', title: 'Elterngespräch', date: '2027-03-16', start: '10:00', end: '11:30' }];

function Muster() {
    const [tag, setTag] = useState('2027-03-15');
    const [ansicht, setAnsicht] = useState<CalendarViewMode>('woche');
    const [dateien, setDateien] = useState<File[]>([]);
    return (
        <div className="grid gap-6">
            <DataTable caption="Lernende" rows={ZEILEN} columns={SPALTEN} />
            <CalendarView view={ansicht} onViewChange={setAnsicht} date={tag} onDateChange={setTag} events={TERMINE} today="2027-03-15" nowTime="10:20" />
            <FileDrop files={dateien} onFilesChange={setDateien} />
            <div>
                <DeleteButton itemName="Entwurf" onDelete={() => undefined} />
            </div>
        </div>
    );
}

/** Sprache der Bausteine (#400): gilt für die ganze Testseite, damit sich jeder Baustein in jeder Sprache ansehen lässt. */
export function SpracheSeite() {
    const sprache = useUiLanguage();
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Sprache der Bausteine wählen (gilt für alle Seiten der Testseite, je Browser)" className="grid gap-3">
                        <ToggleGroup label="Sprache der Bausteine" value={sprache} onChange={(c) => void spracheWaehlen(c)} options={UI_LANGUAGES.map((l) => ({ value: l.code, label: l.label }))} />
                        <p className="text-sm text-muted-foreground">
                            Übersetzt sind die Texte, die in den Bausteinen stecken, auch Tooltips, Platzhalter und Texte für Screenreader. Texte des Moduls (Titel, Spalten, Namen) bleiben, wie das Modul sie liefert.
                            Ist eine andere Sprache gewählt, steht die Sprachwahl unten in der Seitenleiste.
                        </p>
                    </Example>
                    <Example label="Tabelle, Kalender, Datei hochladen und Löschen in der gewählten Sprache">
                        <Muster />
                    </Example>
                    <Example label="Einfache Auswahl für die Einstellungen">
                        <div className="max-w-64">
                            <NativeSelect aria-label="Sprache" value={sprache} onChange={(e) => void spracheWaehlen(e.target.value)}>
                                {UI_LANGUAGES.map((l) => (
                                    <option key={l.code} value={l.code} lang={l.code}>
                                        {l.label}
                                    </option>
                                ))}
                            </NativeSelect>
                        </div>
                    </Example>
                </div>
            }
            code={`import { setUiLanguage, UI_LANGUAGES, useUiLanguage } from '@eduksx/ui/experimental';

// Katalog erst laden, wenn er gebraucht wird
async function sprache(code: string) {
    if (code === 'en') setUiLanguage((await import('@eduksx/ui/languages/en')).en);
    else if (code.startsWith('gsw')) setUiLanguage((await import('@eduksx/ui/languages/gsw')).gsw);
    else setUiLanguage(null); // Deutsch
    document.documentElement.lang = code;
}`}
            pruefen={[
                'Sprache umschalten: Texte wechseln sofort, ohne neu zu laden',
                'Auch Tooltips, Platzhalter und Texte für Screenreader',
                'Namen, Titel und Spalten des Moduls bleiben unverändert',
                'Andere Seiten der Testseite zeigen dieselbe Sprache; zurück über die Seitenleiste',
            ]}
        />
    );
}
