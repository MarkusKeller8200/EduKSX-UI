import './lab.css'
import React, {useLayoutEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Cockpit} from './Cockpit'
import {Button} from '../../../../src/components/button'
import {Badge} from '../../../../src/components/badge'
import {Dialog} from '../../../../src/components/dialog'
import {ToggleGroup} from '../../../../src/components/toggle'
import {Heading, Text} from '../../../../src/components/typography'
import {ModuleSymbol} from '../../../../src/components/module-symbol'


const labels = {original:'Original',klassisch:'Klassisch',campus:'Campus'}
const options = obj=>Object.entries(obj).map(([value,label])=>({value,label}))
const entries = Object.keys(labels)
const config = document.documentElement.dataset
const panel = config.panel
function mode(doc,dark) {
    doc.documentElement.classList.toggle('dark',dark)
    doc.documentElement.style.colorScheme=dark?'dark':'light'
    doc.defaultView?.setReferenceMode?.(dark)
}

// Nur Labor-Infrastruktur. Je Stil ein eigenes Dokument für :root, body und Medienabfragen.
function Preview({id,dark,fit,reset,visible}) {
    const ref=useRef(null)
    useLayoutEffect(()=>{
        const frame=ref.current
        const root=document.documentElement
        const script=document.getElementById('bundle').textContent
        const css=document.getElementById('system').outerHTML
        const model=document.getElementById('data').outerHTML
        frame.srcdoc=id==='original'?JSON.parse(document.getElementById('reference').textContent):
            '<!doctype html><html lang="de-CH" data-panel="'+id+'" data-stil="'+id+'" data-theme="violett" data-symbole="'+(id==='campus'?'campus-3d':'klar')+'"><head><meta charset="utf-8">'+css+'</head><body><div id="root"></div>'+model+'<script>'+script+'</scr'+'ipt></body></html>'
        frame.onload=()=>mode(frame.contentDocument,root.classList.contains('dark'))
        return ()=>{frame.onload=null}
    },[id,reset])
    useLayoutEffect(()=>{mode(ref.current.contentDocument,dark)},[dark])
    useLayoutEffect(()=>{
        const f=ref.current
        const resize=()=>{
            const width=f.parentElement.clientWidth
            if(!width)return
            const scale=fit&&width>=300&&innerWidth>=1024?Math.min(1,width/1360):1
            f.style.zoom=String(scale)
            f.style.width=Math.floor(width/scale)+'px'
            f.style.height=Math.floor(f.parentElement.clientHeight/scale)+'px'
        }
        const observer=new ResizeObserver(resize)
        observer.observe(f.parentElement)
        resize()
        return ()=>observer.disconnect()
    },[fit])
    return <div className={visible?'min-w-0 min-h-0 flex flex-col gap-2':'hidden'}>
        <div className="flex flex-wrap items-center justify-between gap-1">
            <Heading level={2}>{labels[id]}</Heading>
            <Badge variant="secondary">{id==='original'?'Studie · Campus 3D':id==='campus'?'UI · Campus 3D':'UI · Klar'}</Badge>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-border bg-background">
            <iframe title={'Registry '+labels[id]} ref={ref} className="block border-0"/>
        </div>
    </div>
}
function Lab() {
    const [view,setView]=useState(innerWidth>=1100?'pair':'campus')
    const [partner,setPartner]=useState('original')
    const [dark,setDark]=useState(false)
    const [fit,setFit]=useState(true)
    const [info,show]=useState(false)
    const [reset,reload]=useState(0)
    const ids=view==='all'?entries:view==='pair'?(partner==='first'?['original','klassisch']:[partner,'campus']):[view]
    useLayoutEffect(()=>mode(document,dark),[dark])
    return <div className="flex h-dvh flex-col gap-3 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3"><ModuleSymbol name="registry" set="campus-3d" size={40}/>
                <div><Heading level={1} className="text-lg">Registry · Cockpit</Heading>
                <Text size="small" muted>Designlabor · 36 fiktive Lernende</Text></div>
            </div>
            <ToggleGroup label="Darstellung" options={options({...labels,pair:'Duo',all:'Trio'})} value={view} onChange={setView} className="max-w-full"/>
            <div className="flex flex-wrap gap-2">
                <Button variant="outline" aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?'Hell':'Dunkel'}</Button>
                <Button variant="outline" onClick={()=>reload(reset+1)}>Zurücksetzen</Button>
                <Button onClick={()=>show(true)}>Bausteine</Button>
            </div>
        </div>
        {ids.length>1&&<div className="flex flex-wrap items-center gap-2">
            {view==='pair'&&<ToggleGroup label="Vergleichspaar" options={options({original:'Original + Campus',klassisch:'Klassisch + Campus',first:'Original + Klassisch'})} value={partner} onChange={setPartner}/>}
            <ToggleGroup label="Breite" options={options({fit:'Desktop einpassen',fluid:'Responsive'})} value={fit?'fit':'fluid'} onChange={v=>setFit(v==='fit')}/>
        </div>}
        <div className={'grid flex-1 gap-4 '+(ids.length>1?'min-h-[80vh] lg:min-h-0 ':'min-h-0 ')+(view==='all'?'grid-cols-1 grid-rows-3 lg:grid-rows-1 lg:grid-cols-3':view==='pair'?'grid-cols-1 grid-rows-2 lg:grid-rows-1 lg:grid-cols-2':'grid-cols-1 grid-rows-1')}>
            {entries.map(id=><Preview key={id} visible={ids.includes(id)} id={id} dark={dark} fit={ids.length>1&&fit} reset={reset}/>)}
        </div>
        <Dialog open={info} onOpenChange={show} title="Bausteine und Abweichungen" size="lg" description="EduKSX-UI · Referenz 9339b76 · Registry R01">
            <div className="grid gap-3">
                <div><Heading level={3} className="text-sm">Original · Designstudie</Heading><Text size="small" muted>Eigene Gestaltung der bisherigen Vorlage. Nur als Referenz eingebettet.</Text></div>
                <div><Heading level={3} className="text-sm">Klassisch und Campus · Theme Violett</Heading><Text size="small" muted>Identische Komponenten, Daten und Aktionen. Campus zeigt die 3D-Symbole.</Text></div>
                <div><Heading level={3} className="text-sm">EDX-UI:karten · stil</Heading><Text size="small" muted>PageHeader, Card, Metric, Button und ModuleSymbol</Text></div>
                <div><Heading level={3} className="text-sm">EDX-UI:diagramme · fortschritt</Heading><Text size="small" muted>DonutChart mit Gesamtzahl, horizontales BarChart und MeterBar</Text></div>
                <div><Heading level={3} className="text-sm">EDX-UI:eintrag · badges · eingabegruppe</Heading><Text size="small" muted>ItemList, Item, Avatar, Badge und SearchField</Text></div>
                <div><Heading level={3} className="text-sm">EDX-UI:button · dialog · text · umschalter</Heading><Text size="small" muted>Button, Dialog, Heading, Text und ToggleGroup</Text></div>
            </div>
            <Text size="small">Eigener Laborcode in Compare.jsx trennt und skaliert die Vorschauen. lab.css bindet vorhandene Farbvariablen für Diagramme ein. Der Vorschlag für Prozentwerte und Säulen liegt separat im Repository. Beide UI-Cockpits sind Leseansichten. Änderungen der Originalstudie bleiben dort und werden beim Zurücksetzen verworfen.</Text>
        </Dialog>
    </div>
}
createRoot(document.getElementById('root')).render(panel?<Cockpit model={window.registryModel()}/>:<Lab/>)
