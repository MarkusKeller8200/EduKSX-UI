'use strict'
const m=registryModel(),s=m.s,$=q=>document.querySelector(q)
const designs=['Classic','Campus 2D','Campus 3D','Enterprise'],layouts=['Classic','Kacheln','Cockpit','Tabelle','Dossier']
const defaults=()=>({panels:[{style:2,layout:2},{style:0,layout:3}],dual:false,mode:'System',density:'Normal',accent:'Automatisch',font:100,icons:'Automatisch',motion:false,contrast:false,solid:false,color:'#6543cb'})
const levels=['Plattform','Schule','Organisation','Rolle','Benutzer','Modul','Gerät']
const prefKey='eduksx.experience.registry.v1'
let prefs=defaults()
try{const saved=JSON.parse(localStorage.getItem(prefKey))
 if(saved?.panels?.length===2&&saved.panels.every(p=>Number.isInteger(p.style)&&Number.isInteger(p.layout)&&designs[p.style]&&layouts[p.layout])&&/^#[a-f0-9]{6}$/i.test(saved.color)&&Number.isInteger(saved.font)&&saved.font>=80&&saved.font<=150)prefs={...prefs,...saved}}catch{}
const dark=matchMedia('(prefers-color-scheme: dark)')
const isDark=()=>prefs.mode==='Dunkel'||(prefs.mode==='System'&&dark.matches)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const art={
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 users:'M15 21v-2a6 6 0 0 0-12 0v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 7 M18 14q4 1 4 7',
 arrow:'M4 7h16l-4-4 M20 17H4l4 4',school:'M2 9l10-6 10 6-10 5z M6 12v6q6 5 12 0v-6 M22 9v8',
 chart:'M4 20V9 M12 20V3 M20 20v-7',table:'M3 4h18v16H3z M3 10h18 M3 15h18 M10 10v10',
 file:'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h5',split:'M2 4h20v16H2z M12 4v16',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',settings:'M4 7h5m4 0h7 M4 17h9m4 0h3 M9 5v4h4V5z M13 15v4h4v-4z',
 check:'M4 13l5 5L20 6',close:'M6 6l12 12 M18 6L6 18',next:'M9 5l7 7-7 7',undo:'M9 5L3 11l6 6 M4 11h10q7 0 7 8',
 down:'M6 9l6 6 6-6',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 palette:'M12 3a9 9 0 1 0 0 18q3 0 2-3t3-4q6 0 4-5a10 10 0 0 0-9-6 M7 10v.5 M11 7v.5 M16 8v.5 M7 15v.5',
 box:'M3 4h18v16H3z M3 9h18 M9 9v11',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2 M12 21v2 M1 12h2 M21 12h2 M4 4l1 1 M19 19l1 1 M4 20l1-1 M19 5l1-1',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9c0-4 7-4 6 0q0 2-3 3v2 M12 17v.1'}
const ico=k=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+art[k]+'"/></svg>'
const opts=(values,key)=>values.map(v=>{const [k,t]=Array.isArray(v)?v:[v,v];return '<option value="'+esc(k)+'" '+(String(k)===String(key)?'selected':'')+'>'+esc(t)+'</option>'}).join('')
const sel=(id,label,a,value)=>'<label class="select">'+label+'<select aria-label="'+label+'" data-field="'+id+'">'+opts(a,value)+'</select></label>'
const btn=(act,text,cl='',title='',more='')=>'<button type="button" class="'+cl+'" data-do="'+act+'" '+(title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+' '+more+'>'+text+'</button>'
const iconSrc=(n,style)=>{
 const kind=prefs.icons==='Automatisch'?['Original','2D','3D','Original'][style]:prefs.icons
 const path=(kind==='Original'?'../../../../icons/svg/':'../../icons/campus/v4/'+kind.toLowerCase()+(isDark()?'-dark':'')+'/')+'eduksx-'+n+'-color.svg'
 return typeof embeddedIcons==='undefined'?path:embeddedIcons[path]
}
const image=(n,style)=>'<img alt="" class="product" src="'+iconSrc(n,style)+'">'
const sections={home:['grid','Übersicht','registry'],list:['users','Lernende','ident'],flow:['arrow','Übertritt','flow'],rooms:['school','Klassen','staffing'],stats:['chart','Statistik','planner']}
const avatar=p=>'<span class="avatar a'+(p.id%5)+'">'+p.name.split(' ').map(n=>n[0]).join('')+'</span>'
const badge=p=>'<span class="status st'+p.stage+'">'+m.stages[p.stage]+'</span>'
const flt=[['all','Alle'],['pending','In Klärung'],['0','Offen'],['1','Gespräch'],['2','Bestätigt'],['ready','Zuteilung offen'],['assigned','Eingeteilt'],...['A','B','C'].map(n=>[n,'Abteilung '+n]),...m.classes.map(n=>[n,'Klasse '+n])]
const search=()=>'<div class="filters"><label>'+ico('search')+'<input aria-label="Lernende suchen" type="search" data-field="search" value="'+esc(s.query)+'" placeholder="Name, Klasse, Schule …"></label>'+sel('filter','Filter',flt,s.filter)+((s.filter!=='all'||s.query)?btn('clear',ico('close'),'','Filter löschen'):'')+'</div>'
function workbench(i){
 const p=prefs.panels[i]
 return '<div class="chooser">'+(prefs.dual?'<b class="letter">'+'AB'[i]+'</b>':'')+sel('style'+i,'Design',designs.map((n,j)=>[j,n]),p.style)+
 '<div class="layouts" role="group" aria-label="Bedienkonzept">'+layouts.map((n,j)=>btn('layout:'+i+':'+j,ico(['box','grid','chart','table','file'][j])+'<span>'+n+'</span>',p.layout===j?'active':'',n,'aria-pressed="'+(p.layout===j)+'"')).join('')+'</div></div>'
}
const title=(t,small='',action='')=>'<div class="title"><div><h1>'+t+'</h1><p>'+small+'</p></div>'+action+'</div>'
function pane(i){
 const {style,layout}=prefs.panels[i],all=m.visible(),rows=m.results()
 const nav=Object.entries(sections).map(([id,[ic,label]])=>btn('go:'+id,ico(ic)+label,s.section===id?'chosen':'')).join('')
 const name=['Swiss','Campus','Glass','Pro'][style]
 let inner=''
 if(s.section==='rooms')inner=rooms(all)
 else if(s.section==='stats')inner=title('Statistik','Übertritt · Schuljahr 2027/28')+charts(all)+schools(all)
 else if(s.section==='flow')inner=title('Übertritt','Primarstufe → Sekundarstufe · '+rows.length+' Lernende')+search()+flow(rows)
 else if(s.section==='list')inner=title('Lernende',rows.length+' von '+all.length+' Dossiers')+search()+list(rows,layout===3,layout===1)
 else if(layout===0)inner=title('Schulverwaltung','Sekundarschule Seeblick · 2027/28')+metrics(all,style)+recent(rows)
 else if(layout===1)inner=title('Mein Schreibtisch','Sekundarschule Seeblick · 2027/28')+tiles(all,style)+recent(rows)
 else if(layout===2)inner=title('Überblick','Übertritt Primar → Sek · Schuljahr 2027/28',btn('go:rooms',ico('school')+'Klassen planen','primary'))+metrics(all,style)+charts(all)+recent(rows)
 else if(layout===3)inner=title('Klassenliste',rows.length+' von '+all.length+' Lernenden · Sortieren über die Spaltenköpfe')+search()+list(rows,true)
 else inner=dossiers(rows)
 if(s.section==='home'&&layout!==3&&layout!==4&&(s.query||s.filter!=='all'))inner='<div class="row"><small>Filter für Listen · '+rows.length+' von '+all.length+' Treffern</small>'+btn('clear','Filter löschen','link')+'</div>'+inner
 if(s.detail&&!(s.section==='home'&&layout===4))inner='<div class="box focus">'+editor(m.current(s.id),true)+'</div>'+inner
 return '<section aria-label="Ansicht '+'AB'[i]+'" class="pane '+name+' l'+layout+'" data-pane="'+i+'">'+workbench(i)+
 '<div class="app"><div class="school">'+image('registry',style)+'<strong>Registry</strong><span>Seeblick · 2027/28</span><div class="spacer"></div>'+
 (m.drafts.size?btn('draft','Entwurf · '+m.drafts.size,'warn'):'')+
 (m.undo.length&&m.write()?btn('undo',ico('undo'),'','Letzte Änderung rückgängig'):'')+'<b class="demo">Demo</b></div>'+
 '<div class="frame"><nav>'+nav+'</nav><main>'+inner+'</main></div></div></section>'
}
function counts(a){return [a.length,a.filter(p=>p.stage<2).length,a.filter(p=>p.stage===2&&!p.room).length,a.filter(p=>p.room).length]}
function metrics(a,style){
 const v=counts(a)
 return '<div class="metrics">'+['Lernende','In Klärung','Zuteilung offen','Eingeteilt'].map((n,i)=>btn('metric:'+i,'<div><small>'+n+'</small><strong>'+v[i]+'</strong></div>'+image(['ident','time','staffing','checklist'][i],style),'box metric m'+i)).join('')+'</div>'
}
function tiles(a,k){
 return '<div class="tiles">'+Object.entries(sections).slice(1).map(([id,[,n,ic]],j)=>btn('go:'+id,image(ic,k)+'<strong>'+n+'</strong><small>'+[a.length+' Dossiers',counts(a)[1]+' in Klärung',m.classes.length+' Klassen','Belegung und Herkunft'][j]+'</small>','box m'+j)).join('')+'</div>'
}
function charts(a){
 const c=counts(a),done=Math.round(100*c[3]/a.length),middle=100*(c[3]+c[2])/a.length
 return '<div class="charts"><div class="box"><h2>Stand der Einteilung</h2><div class="progress"><div class="donut" style="--done:'+done+'%;--mid:'+middle+'%"><b>'+done+'%</b></div><div class="key">'+['Eingeteilt','Zuteilung offen','In Klärung'].map((x,j)=>btn('metric:'+(3-j),'<i class="dot d'+j+'"></i>'+x+'<b>'+c[3-j]+'</b>')).join('')+'</div></div></div>'+
 '<div class="box"><div class="row"><h2>Klassenbelegung</h2><small>von je 10 Plätzen</small></div><div class="bars">'+m.classes.map((n,j)=>{let num=a.filter(p=>p.room===n).length;return btn('filter:'+n,'<span><i class="bar d'+(j>>1)+'" style="height:'+num*10+'%"></i><b style="bottom:'+num*10+'%">'+num+'</b></span>'+n)}).join('')+'</div></div></div>'
}
function schools(a){
 return '<div class="box"><h2>Herkunftsschulen</h2>'+m.schools.map(n=>{const v=a.filter(p=>p.school===n);return v.length?btn('school:'+n,n+'<span>'+counts(v)[3]+' von '+v.length+' eingeteilt</span>'+ico('next'),'line'):''}).join('')+'</div>'
}
function recent(rows){return '<div class="box"><div class="row"><h2>Offene Aufgaben</h2>'+btn('go:flow','Zum Übertritt '+ico('next'),'link')+'</div>'+compact(rows.filter(p=>!p.room).slice(0,5),'Keine offenen Aufgaben in der Auswahl.')+'</div>'}
const empty=t=>'<p class="empty">'+t+'</p>'
function compact(rows,msg='Keine Treffer.'){
 return rows.map(p=>btn('open:'+p.id,avatar(p)+'<div class="who"><b>'+p.name+'</b><small>'+p.school+'</small></div><span class="action">'+['Angaben prüfen','Gespräch führen','Klasse wählen'][p.stage]+'</span>'+badge(p)+ico('next'),'line')).join('')||empty(msg)
}
function roomOptions(p){
 return '<select data-field="room'+p.id+'" aria-label="Klasse für '+p.name+'" '+(!m.write()||p.stage!==2||m.drafts.has(p.id)?'disabled':'')+'>'+opts([['','–'],...m.classes.filter(n=>n[0]===p.group)],p.room)+'</select>'
}
function list(rows,dense=false,grid=false){
 if(!rows.length)return empty('Keine passenden Lernenden.')
 if(grid)return '<div class="tiles">'+rows.map(p=>btn('open:'+p.id,avatar(p)+'<b>'+p.name+'</b>'+badge(p)+'<small>'+p.school+' · '+(p.room||p.group)+'</small>','box')).join('')+'</div>'
 return '<div class="box scroll '+(dense?'tight':'')+'"><table><thead><tr>'+Object.entries({name:'Name',school:'Primarschule',stage:'Übertritt',group:'Abt.',room:'Klasse'}).map(([key,label])=>'<th>'+btn('sort:'+key,label+(s.sort===key?s.asc?' ↑':' ↓':''))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(p=>'<tr><td>'+btn('open:'+p.id,(dense?'':avatar(p))+p.name+(m.drafts.has(p.id)?' •':''),'link')+'</td><td>'+p.school+'</td><td>'+badge(p)+'</td><td>'+p.group+'</td><td>'+roomOptions(p)+'</td></tr>').join('')+'</tbody></table></div>'
}
function card(p,drag=false){return btn('open:'+p.id,avatar(p)+'<div class="who"><b>'+p.name+'</b><small>'+p.school+' · '+p.group+'</small></div>'+(m.drafts.has(p.id)?'•':''),'person','Dossier '+p.name,drag&&m.write()?'draggable="true" data-person="'+p.id+'"':'')}
function flow(rows){
 return '<div class="board">'+m.stages.map((n,i)=>{let a=rows.filter(p=>p.stage===i);return '<div class="lane"><h2><i class="dot d'+(2-i)+'"></i>'+n+' · '+a.length+'</h2>'+ (a.map(p=>card(p)).join('')||empty('Keine Einträge'))+'</div>'}).join('')+'</div>'
}
function rooms(rows){
 const grouped=['A','B','C'].map(n=>'<div class="board">'+['',n+1,n+2].map(k=>{
 const people=rows.filter(p=>p.stage===2&&p.group===n&&p.room===k)
 return '<div class="lane" data-room="'+k+'" data-group="'+n+'"><h2>'+(k?'Klasse '+k:'Offen · '+n)+' <small>'+people.length+(k?' / 10':'')+'</small></h2>'+(people.map(p=>card(p,true)).join('')||empty('Keine Zuteilungen'))+'</div>'}).join('')+'</div>').join('')
 return title('Klassenplanung',m.write()?'Bestätigte Lernende ziehen oder im Dossier einteilen.':'Bestätigte Übertritte · Leseansicht')+grouped
}

function dossiers(rows){
 return '<div class="tabs">'+s.tabs.map(id=>'<div>'+btn('open:'+id,m.row(id).name+(m.drafts.has(id)?' •':''),id===s.id?'active':'')+(s.tabs.length>1?btn('remove:'+id,ico('close'),'','Tab '+m.row(id).name+' schliessen'):'')+'</div>').join('')+'</div><div class="dossier"><aside>'+search()+'<div class="people">'+(rows.map(p=>card(p)).join('')||empty('Keine Treffer'))+'</div></aside><div class="box">'+editor(m.current(s.id),false)+'</div></div>'
}
function editor(p,close){
 const dirty=m.drafts.has(p.id)
 let form=''
 if(s.sub==='Dossier')form='<div class="form">'+sel('group','Abteilung',['A','B','C'],p.group)+sel('stage','Übertritt',m.stages.map((v,i)=>[i,v]),p.stage)+sel('room','Klasse',[['','Nicht zugeteilt'],...(p.stage===2?m.classes.filter(k=>k[0]===p.group):[])],p.room)+'</div><p>'+(p.stage!==2?'Eine Zuteilung erfordert einen bestätigten Übertritt.':'Bei einem Abteilungswechsel entfällt die bisherige Zuteilung.')+'</p><label>Planungsnotiz · nur fiktive Angaben<textarea maxlength="300" data-field="note" placeholder="Notiz zum Übertritt">'+esc(p.note)+'</textarea></label>'
 if(s.sub==='Schullaufbahn')form='<div class="history"><b>2026/27</b> 6. Klasse · '+p.school+'<br><b>2027/28</b> Sekundarschule Seeblick · '+(p.room?'Klasse '+p.room:'Zuteilung offen')+'</div>'
 if(s.sub==='Förderung')form=sel('support','Massnahme',['Keine','DaZ','Integrative Förderung','Logopädie'],p.support)
 return '<div class="row">'+avatar(p)+'<div class="who"><h2>'+p.name+'</h2><small>R'+(1001+p.id)+' · '+p.school+'</small></div>'+(close?btn('close',ico('close'),'','Dossier schliessen'):'')+'</div><div class="tabs">'+['Dossier','Schullaufbahn','Förderung'].map(n=>btn('sub:'+n,n,s.sub===n?'active':'')).join('')+'</div><fieldset '+(m.write()?'':'disabled')+'>'+form+'</fieldset>'+
 (m.write()?'<div class="save"><small data-info>'+(dirty?'Ungespeicherter Entwurf':'Keine Änderungen')+'</small>'+btn('discard','Verwerfen','','',dirty?'':'disabled')+btn('save',ico('check')+'Speichern','primary','',dirty?'':'disabled')+'</div>':'<p>Nur lesen · '+s.role+'</p>')
}
function suggested(){
 const byRole={'Verwaltung':[3,3],'Schulleitung':[2,2],'Klassenlehrperson':[1,4]}
 const [style,layout]=byRole[s.role]
 return {style,layout:matchMedia('(max-width:600px)').matches?1:layout}
}
let timeout
function notify(t){clearTimeout(timeout);$('#notice').textContent=t;timeout=setTimeout(()=>$('#notice').textContent='',3600)}
function render(){
 const root=$('#lab'),focus=document.activeElement,field=focus?.dataset.field,act=focus?.dataset.do,side=focus?.closest('.pane')?.dataset.pane,caret=focus?.selectionStart
 const pos=[...document.querySelectorAll('.people')].map(x=>x.scrollTop)
 const y=scrollY,offsets=[...document.querySelectorAll('.app')].map(el=>el.scrollTop)
 const b=document.body;b.classList.toggle('dark',isDark());b.classList.toggle('still',prefs.motion);b.classList.toggle('contrast',prefs.contrast);b.classList.toggle('solid',prefs.solid)
 document.documentElement.style.fontSize=prefs.font+'%'
 b.dataset.density=prefs.density
 const color=({Orange:'#c54c00',Blau:'#006aac',Violett:'#6745c9',Grün:'#087357',Rot:'#b33144',Eigene:prefs.color})[prefs.accent]
 if(color)b.style.setProperty('--user',color);else b.style.removeProperty('--user')
 root.innerHTML='<header><div class="brand"><span class="mark"><i></i><i></i><i></i><i></i></span>EduKSX <span>Experience</span></div><div class="spacer"></div>'+
 sel('role','Rolle',['Verwaltung','Schulleitung','Klassenlehrperson'],s.role)+sel('mode','Farbmodus',['System','Hell','Dunkel'],prefs.mode)+
 btn('compare',ico('split')+(prefs.dual?'Einzelansicht':'Vergleichen'),'compare','','aria-pressed="'+prefs.dual+'"')+btn('prefs',ico('settings'),'','Erscheinungsbild')+btn('help',ico('help'),'','So funktioniert die Demo')+'</header>'+
 '<div class="panels '+(prefs.dual?'dual':'')+'">'+pane(0)+(prefs.dual?pane(1):'')+'</div><footer>EduKSX Designlabor · Nur fiktive Daten · '+(m.write()?'Änderungen bleiben bis zum Neuladen.':'Rollenansicht simuliert · nur Lesen')+' '+btn('reset','Demo zurücksetzen','link')+'</footer>'
 document.querySelectorAll('.people').forEach((x,i)=>x.scrollTop=pos[i]||0)
 const area=side!==undefined?root.querySelector('[data-pane="'+side+'"]'):root
 const target=field?area?.querySelector('[data-field="'+field+'"]'):act?area?.querySelector('[data-do="'+act+'"]'):null
 if(target){target.focus({preventScroll:true});if(caret!=null)target.setSelectionRange(caret,caret)}
 document.querySelectorAll('.app').forEach((el,i)=>el.scrollTop=offsets[i]||0)
 window.scrollTo(0,y)
}
function personal(){
 const d=$('#settings')
 d.innerHTML='<div class="row"><h2>Erscheinungsbild</h2>'+btn('dismiss',ico('close'),'','Schliessen')+'</div>'+
 '<p>Diese Einstellungen gelten für beide Ansichten und bleiben in diesem Browser gespeichert.</p><div class="options">'+
 sel('density','Informationsdichte',['Kompakt','Normal','Komfortabel'],prefs.density)+sel('icons','Icons',['Automatisch','Original','2D','3D'],prefs.icons)+
 sel('accent','Akzentfarbe',['Automatisch','Orange','Blau','Violett','Grün','Rot','Eigene'],prefs.accent)+
 '<label>Eigene Akzentfarbe<input type="color" data-field="color" value="'+esc(prefs.color)+'"></label>'+
 '<label>Schriftgrösse · '+prefs.font+' %<input type="range" data-field="font" min="80" max="150" step="5" value="'+prefs.font+'"></label></div>'+
 [['motion','Bewegung reduzieren'],['contrast','Kontrast erhöhen'],['solid','Transparenz deaktivieren']].map(([k,v])=>'<label class="tick"><input type="checkbox" data-field="'+k+'" '+(prefs[k]?'checked':'')+'>'+v+'</label>').join('')+
 '<div class="recommend"><b>Vorschlag für '+s.role+'</b><p>'+designs[suggested().style]+' · '+layouts[suggested().layout]+(suggested().layout===1?' · Mobilgerät':'')+'</p>'+btn('suggest','Für Ansicht A übernehmen','link')+'</div>'+
 '<div class="save">'+btn('hierarchy','Vererbung testen')+btn('defaults','Standard wiederherstellen')+btn('dismiss','Fertig','primary')+'</div>'
 if(!d.open)d.showModal()
}
function message(t,html,action=''){
 const d=$('#settings')
 d.innerHTML='<h2>'+t+'</h2>'+html+'<div class="save">'+btn('dismiss',action?'Abbrechen':'Verstanden','primary')+action+'</div>'
 d.showModal()
}

let rules=null
function hierarchy(){
 const names=['EduKSX','Seeblick','Sekundarstufe',s.role,'Mein Profil','Registry',innerWidth<601?'Mobil':'Desktop']
 if(!rules)rules=[{style:1,layout:0},{style:2,layout:-1},{style:-1,layout:-1},suggested(),prefs.panels[0],{style:-1,layout:-1},{style:-1,layout:innerWidth<601?1:-1}].map(r=>({...r,locked:false}))
 const resolved=resolveRules(rules)
 const options=items=>[[-1,'Erben'],...items.map((n,i)=>[i,n])]
 $('#settings').innerHTML='<div class="row"><h2>Vererbung testen</h2>'+btn('dismiss',ico('close'),'','Schliessen')+'</div><p>Simulation für Ansicht A. Die letzte Auswahl gewinnt. Eine feste Schulvorgabe sperrt nur die dort gesetzten Werte. Die Regeln selbst werden nicht gespeichert.</p>'+
 levels.map((n,i)=>'<div class="level"><b>'+n+'<small>'+names[i]+'</small></b>'+['style','layout'].map((key,j)=>'<select data-field="rule-'+i+'-'+key+'" aria-label="'+n+' '+(j?'Bedienkonzept':'Design')+'" '+(i>1&&rules[1].locked&&rules[1][key]!==-1?'disabled':'')+'>'+opts(options(j?layouts:designs).slice(i?0:1),rules[i][key])+'</select>').join('')+'</div>').join('')+
 '<label class="tick"><input type="checkbox" data-field="lock" '+(rules[1].locked?'checked':'')+'>Schulvorgaben verbindlich machen</label><div class="recommend"><b>'+designs[resolved.style]+' · '+layouts[resolved.layout]+'</b><p>Design von '+levels[resolved.source.style]+' · Bedienkonzept von '+levels[resolved.source.layout]+'</p></div><div class="save">'+btn('prefs','Zurück')+btn('apply','Ergebnis übernehmen','primary')+'</div>'
}
