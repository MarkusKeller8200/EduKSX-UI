function persist(){try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{notify('Einstellungen gelten nur für diese Sitzung.')}render()}
function jump(i){
 const pane=document.querySelector('[data-pane="'+i+'"]')
 const main=pane?.querySelector('main')
 if(main){pane.querySelector('.app').scrollTop=0;main.tabIndex=-1;main.focus({preventScroll:true});if(main.getBoundingClientRect().top<0||main.getBoundingClientRect().top>innerHeight*.65)main.scrollIntoView({block:'start'})}
}
function openRecord(id){m.select(id);s.detail=true;s.sub='Dossier'}
function go(section){s.section=section;s.detail=false}
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-do]');if(!el)return
 const [k,v,w]=el.dataset.do.split(':'),i=el.closest('.pane')?.dataset.pane||0
 let err='',moveFocus=false
 switch(k){
  case 'layout':if(s.section==='home'&&prefs.panels[v].layout===4&&m.drafts.has(s.id))s.detail=true;prefs.panels[v].layout=+w;s.section='home';persist();return
  case 'compare':prefs.dual=!prefs.dual;persist();return
  case 'prefs':rules=null;personal();return
  case 'hierarchy':hierarchy();return
  case 'apply':{
   const {style,layout}=resolveRules(rules)
   prefs.panels[0]={style,layout};s.section='home';persist();$('#settings').close();return
  }
  case 'dismiss':$('#settings').close();return
  case 'suggest':prefs.panels[0]=suggested();s.section='home';persist();$('#settings').close();return
  case 'defaults':prefs=defaults();persist();personal();return
  case 'help':message('Registry ausprobieren','<p>Wähle oben Design und Bedienkonzept. Im Vergleich lassen sich beide Seiten separat gestalten. Navigation, Filter, Dossier und Entwürfe sind gemeinsam.</p><p>Öffne eine Person, bestätige den Übertritt und wähle eine passende Klasse. Speichere oder verwirf den Entwurf. Unter Klassen kannst du bestätigte Lernende auch direkt verschieben.</p><p>Verwaltung darf bearbeiten. Schulleitung liest alle Dossiers, die Klassenlehrperson nur Sonnenrain. Die Rollen dienen zur Demonstration. Daten werden beim Neuladen zurückgesetzt.</p>');return
  case 'reset':message('Demo zurücksetzen?','<p>Alle Eingaben, Entwürfe und persönlichen Einstellungen werden zurückgesetzt.</p>',btn('restart','Zurücksetzen'));return
  case 'restart':try{localStorage.removeItem(prefKey)}catch{}location.reload();return
  case 'go':go(v);moveFocus=true;break
  case 'metric':case 'filter':case 'school':
   s.query=k==='school'?v:'';s.filter=k==='metric'?['all','pending','ready','assigned'][v]:k==='school'?'all':v;go('list');moveFocus=true;break
  case 'clear':s.query='';s.filter='all';break
  case 'open':openRecord(+v);moveFocus=true;break
  case 'draft':openRecord(m.drafts.keys().next().value);moveFocus=true;break
  case 'close':s.detail=false;break
  case 'remove':s.tabs=s.tabs.filter(x=>x!==+v);if(s.id===+v)m.select(s.tabs.at(-1));break
  case 'sub':s.sub=v;break
  case 'sort':s.asc=s.sort===v?!s.asc:true;s.sort=v;break
  case 'undo':err=m.rollback();notify(err||'Änderung rückgängig gemacht');break
  case 'discard':m.drafts.delete(s.id);break
  case 'save':err=m.commit(m.current(s.id));notify(err||'Dossier für diese Sitzung gespeichert');break
 }
 render();if(moveFocus)jump(i)
})
document.addEventListener('input',e=>{
 const k=e.target.dataset.field
 if(k==='search'){s.query=e.target.value;render()}
 if(k==='note'){
  m.edit(k,e.target.value)
  document.querySelectorAll('textarea').forEach(t=>{if(t!==e.target)t.value=e.target.value})
  const dirty=m.drafts.has(s.id)
  
  document.querySelectorAll('[data-info]').forEach(t=>t.textContent=dirty?'Ungespeicherter Entwurf':'Keine Änderungen')
  document.querySelectorAll('[data-do="save"],[data-do="discard"]').forEach(t=>t.disabled=!dirty)
 }
})
document.addEventListener('change',e=>{
 const k=e.target.dataset.field,v=e.target.value
 if(!k||k==='search'||k==='note')return
 if(k==='lock'||k.startsWith('rule-')){
  if(k==='lock')rules[1].locked=e.target.checked
  else{const [,level,key]=k.split('-');rules[level][key]=+v}
  hierarchy();$('#settings [data-field="'+k+'"]').focus();return
 }
 if(k==='role'){
  if(m.drafts.size){notify('Zuerst alle Entwürfe speichern oder verwerfen.');render();return}
  m.role(v)
 }else if(k==='filter')s.filter=v
 else if(['stage','room','group','support'].includes(k))m.edit(k,k==='stage'?+v:v)
 else if(k.startsWith('room'))notify(m.move(+k.slice(4),v)||'Klasse aktualisiert')
 else{
  if(k.startsWith('style'))prefs.panels[k.at(-1)].style=+v
  else prefs[k]=e.target.type==='checkbox'?e.target.checked:k==='font'?+v:v
  if(k==='color')prefs.accent='Eigene'
  persist()
  if($('#settings').open){personal();$('#settings [data-field="'+k+'"]')?.focus()}
  return
 }
 render()
})
document.addEventListener('dragstart',e=>{const card=e.target.closest('[data-person]');if(card)e.dataTransfer.setData('application/x-registry',card.dataset.person)})
document.addEventListener('dragover',e=>{const lane=e.target.closest('[data-room]');if(lane){e.preventDefault();lane.classList.add('over')}})
document.addEventListener('dragleave',e=>e.target.closest('[data-room]')?.classList.remove('over'))
document.addEventListener('drop',e=>{
 const lane=e.target.closest('[data-room]');if(!lane)return;e.preventDefault()
 const id=e.dataTransfer.getData('application/x-registry')
 if(id!==''&&m.row(+id))notify(m.row(+id).group===lane.dataset.group?m.move(+id,lane.dataset.room)||'Einteilung aktualisiert':'Die Abteilungen stimmen nicht überein.')
 render()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#settings').open&&s.detail){s.detail=false;render()}})
dark.addEventListener('change',render)
render()
