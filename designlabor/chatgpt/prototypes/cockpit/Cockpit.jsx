import React, {useState} from 'react'
import {Card, CardHeader, CardContent, Metric, PageHeader, EmptyState} from '../../../../src/components/card'
import {Button} from '../../../../src/components/button'
import {Badge, Avatar} from '../../../../src/components/badge'
import {ItemList, Item} from '../../../../src/components/item'
import {DonutChart, BarChart} from '../../../../src/components/charts'
import {ModuleSymbol} from '../../../../src/components/module-symbol'
import {Dialog} from '../../../../src/components/dialog'
import {SearchField} from '../../../../src/components/input-group'
import {MeterBar} from '../../../../src/components/progress'
import {Heading, Text} from '../../../../src/components/typography'
import {LayoutGridSymbol, UserSymbol, ColumnsSymbol, ListFilterSymbol, ChevronRightSymbol, InboxSymbol} from '../../../../src/components/symbols'

const menu = [
    ['home','Übersicht',LayoutGridSymbol], ['list','Lernende',UserSymbol],
    ['flow','Übertritt',InboxSymbol], ['rooms','Klassen',ColumnsSymbol], ['stats','Statistik',ListFilterSymbol],
].map(([id,label,Icon])=>({id,label,icon:<Icon className="size-4"/>}))

export function Cockpit({model}) {
    const all = model.visible()
    const [page, setPage] = useState('home')
    const [query, search] = useState('')
    const [detail, select] = useState(null)
    const [filter, setFilter] = useState('list')
    const metrics = [
        ['list','Lernende','ident','violet',all],
        ['pending','In Klärung','time','orange',all.filter(p=>p.stage<2)],
        ['ready','Zuteilung offen','staffing','blue',all.filter(p=>p.stage===2&&!p.room)],
        ['assigned','Eingeteilt','checklist','teal',all.filter(p=>p.room)],
    ]
    const occupancy = model.classes.map(label=>({label,secondary:10,value:all.filter(p=>p.room===label).length}))
    const open = all.filter(p=>!p.room)
    const actions = ['Angaben prüfen','Gespräch führen','Klasse wählen']
    const group = metrics.find(m=>m[0]===filter)
    const records = page==='flow' ? open : group ? group[4] : all.filter(p=>p.room===filter)
    const matches = records.filter(p=>(p.name+' '+p.school+' '+p.room).toLowerCase().includes(query.trim().toLowerCase()))
    function go(id) {
        if (id.startsWith('case-')) return select(model.row(Number(id.slice(5))))
        const list = metrics.some(m=>m[0]===id)||model.classes.includes(id)
        setFilter(list?id:'list')
        setPage(list?'list':id)
        search('')
        window.scrollTo(0,0)
        requestAnimationFrame(()=>document.querySelector('main')?.focus({preventScroll:true}))
    }
    // EDX-UI:eintrag, EDX-UI:badges
    const rows = people => <ItemList label="Lernende">{people.map(p=>
        <Item variant="plain" key={p.id} href={'#case-'+p.id} title={p.name} media={<Avatar name={p.name}/>}
            description={p.school+' · '+(p.room || actions[p.stage])}
            meta={<Badge variant={['warning','info','success'][p.stage]}>{model.stages[p.stage]}</Badge>}
            actions={<ChevronRightSymbol className="size-4"/>}/>)}</ItemList>
    const charts = <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardContent>
            <DonutChart title="Stand der Einteilung" data={metrics.slice(1).reverse().map(m=>({label:m[1],value:m[4].length}))}/>
            <Text muted size="small" className="mt-3">{Math.round(100*metrics[3][4].length/all.length)} % eingeteilt</Text>
        </CardContent></Card>
        <Card><CardContent>
            <BarChart title="Klassenbelegung" data={occupancy} valueLabel="Belegt" secondaryLabel="Plätze"/>
            <Text muted size="small" className="mt-3">Je 10 Plätze pro Klasse</Text>
        </CardContent></Card>
    </div>
    // Links sind lokale Aktionen. Keine Navigation aus dem Vergleichsrahmen.
    return <div className="mx-auto grid max-w-page-wide gap-4 p-3 sm:p-5" onClick={event=>{
        const a=event.target.closest('a[href^="#"]')
        if(a){event.preventDefault();go(a.getAttribute('href').slice(1))}
    }}>
        <Card><CardContent className="flex flex-wrap items-center gap-3">
            <ModuleSymbol name="registry" size={40}/>
            <Heading level={2}>Registry</Heading>
            <Text muted size="small">Seeblick · 2027/28</Text>
            <Badge className="ml-auto hidden sm:inline-flex" variant="secondary">Demo</Badge>
        </CardContent>
            <nav aria-label="Hauptmenü" className="flex flex-wrap gap-1 px-4">{menu.map(m=>
                <Button key={m.id} variant={m.id===page?'default':'ghost'} aria-pressed={m.id===page} onClick={()=>go(m.id)}>{m.icon}{m.label}</Button>)}</nav>
        </Card>
        <div className="grid min-w-0">
            <main tabIndex={-1} className="grid min-w-0 gap-4">
                {page==='home' ? <>
                    <PageHeader title="Überblick" description="Übertritt Primar → Sek · Schuljahr 2027/28"
                        actions={<Button onClick={()=>go('rooms')}><ColumnsSymbol/> Klassen planen</Button>}/>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {metrics.map(([id,label,name,tone,data])=>
                            <Metric key={id} label={label} value={data.length} tone={tone} href={'#'+id}
                                icon={<ModuleSymbol name={name} size={48}/>}/>)}
                    </div>
                    {charts}
                    <Card><CardHeader title="Offene Aufgaben" action={<Button variant="link" onClick={()=>go('flow')}>Zum Übertritt</Button>}/>
                        <CardContent>{rows(open.slice(0,5))}</CardContent></Card>
                </> : <>
                    <PageHeader title={page==='list'?(group?.[1]||'Klasse '+filter):menu.find(m=>m.id===page).label}
                        description="Sekundarschule Seeblick · Leseansicht" actions={<Button variant="outline" onClick={()=>go('home')}>Zur Übersicht</Button>}/>
                    {page==='stats'?charts:page==='rooms'?<Card><CardHeader title="Klassenplanung" description="Belegung je Klasse · 10 Plätze"/>
                        <CardContent className="grid gap-4">{occupancy.map(({label,value})=>
                            <MeterBar key={label} label={<Button variant="link" onClick={()=>go(label)}>Klasse {label}</Button>} value={value} max={10}/>)}</CardContent></Card>:
                        <Card><CardContent className="grid gap-3">
                            <SearchField aria-label="Lernende suchen" placeholder="Name, Schule oder Klasse" value={query} onValueChange={search}/>
                            <Text size="small" muted role="status">{matches.length} von {records.length} Dossiers</Text>
                            {matches.length?rows(matches):<EmptyState title="Keine Treffer" action={<Button onClick={()=>search('')}>Suche löschen</Button>}/>}
                        </CardContent></Card>}
                </>}
            </main>
        </div>
        <Dialog open={!!detail} onOpenChange={v=>{if(!v)select(null)}} title={detail?.name} description="Dossier · Leseansicht">
            {detail&&<ItemList><Item title="Primarschule" description={detail.school}/>
                <Item title="Übertritt" description={model.stages[detail.stage]}/>
                <Item title={'Abteilung '+detail.group} description={detail.room?'Klasse '+detail.room:actions[detail.stage]}/></ItemList>}
        </Dialog>
    </div>
}
