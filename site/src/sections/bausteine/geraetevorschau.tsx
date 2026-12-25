import { AppHeader } from '../../../../src/components/app-header';
import { PREVIEW_DEVICE_SIZES, isDevicePreview } from '../../../../src/components/device-preview';
import { Example, Table } from '../../ui';
import { BausteinSeite } from './vorlage';

export function GeraetevorschauSeite() {
    const { phone, tablet } = PREVIEW_DEVICE_SIZES;
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="In der Kopfzeile dieser Testseite">
                        <p className="max-w-prose text-sm">
                            {isDevicePreview()
                                ? 'Diese Seite läuft gerade in der Gerätevorschau. «Desktop» in der Kopfzeile darüber beendet sie.'
                                : 'Oben neben dem Modulnamen Handy oder Tablet wählen: Diese Seite erscheint in Gerätegrösse. «Desktop» beendet die Vorschau.'}
                        </p>
                    </Example>
                    <Example label="Platz neben dem Modulnamen" className="p-0">
                        <AppHeader product="Glossary" homeUrl="#/geraetevorschau" brandActions={<span className="rounded-md border border-dashed border-border px-3 py-1.5 text-sm text-muted-foreground">brandActions</span>} />
                    </Example>
                    <Example label="Gerätegrössen">
                        <Table head={['Gerät', 'Hoch', 'Quer']} caption="Gerätegrössen">
                            {[
                                { name: 'Handy', ...phone },
                                { name: 'Tablet', ...tablet },
                            ].map((g) => (
                                <tr key={g.name}>
                                    <td>{g.name}</td>
                                    <td className="tabular-nums">
                                        {g.width} × {g.height} px
                                    </td>
                                    <td className="tabular-nums">
                                        {g.height} × {g.width} px
                                    </td>
                                </tr>
                            ))}
                        </Table>
                    </Example>
                </div>
            }
            code={`
import { AppHeader } from '@eduksx/ui';
import { DevicePreview } from '@eduksx/ui/experimental';

// Freigabe vom Server: nur DEV und TEST und nur mit dem Recht system.develop
<AppHeader product="Glossary" brandActions={darfEntwickeln && <DevicePreview allowed />} />
`}
            pruefen={[
                'Desktop, Handy und Tablet stehen in derselben Zeile wie der Modulname',
                'Handy zeigt das Handy-Menü, «Querformat» dreht das Gerät',
                'Seite in der Vorschau wechseln, dann «Desktop»: Diese Seite ist offen',
                'Suche in der Kopfzeile öffnet eine Seite: Die Vorschau folgt',
                'Farbschema umschalten: Die Vorschau folgt',
            ]}
        />
    );
}
