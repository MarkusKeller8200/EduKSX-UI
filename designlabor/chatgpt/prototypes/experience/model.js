// Registry · lokale Simulation. Dieses Modell kennt keine DOM-Elemente.
function registryModel(){
 const names='Lina Keller,Noah Meier,Amira Frei,Leo Baumann,Elin Roth,Jonas Weber,Malik Fischer,Sofia Koch,Levin Müller,Mia Huber,Aron Weiss,Elena Braun,Ali Yilmaz,Emma Kunz,Lio Brunner,Alina Graf,Diego Costa,Nora Wolf,Jan Hess,Lea Steiner,Noel Schmid,Olivia Frank,Nils König,Aya Berger,Sami Wild,Zoe Martin,Emil Lang,Livia Ott,Yara Ruiz,Ben Fuchs,Leon Schär,Elif Kaya,Finn Schuler,Anja Rossi,Tim Maurer,Mila Winter'.split(',')
 const classes=['A1','A2','B1','B2','C1','C2']
 const stages=['Offen','Gespräch','Bestätigt']
 const schools=['Sonnenrain','Lindenhof','Bachwiesen','Rosenau']
 const fresh=()=>names.map((name,i)=>{
  const group='ABACBAACB'[i%9]
  return {id:i,name,school:schools[i%4],group,stage:i%6===0?0:i%9===1?1:2,
   room:i%6===0||i%9===1||i%7===0?'':group+(1+Math.floor(i/3)%2),
   note:'',support:i%8===0?'DaZ':i%11===0?'Integrative Förderung':'Keine'}
 })
 let data=fresh(),undo=[],drafts=new Map()
 const s={id:0,tabs:[0],query:'',filter:'all',role:'Verwaltung',section:'home',detail:false,sub:'Dossier',sort:'id',asc:true}
 function visible(){return data.filter(p=>s.role!=='Klassenlehrperson'||p.school===schools[0])}
 const row=id=>visible().find(p=>p.id===id)
 const current=id=>drafts.get(id)||row(id)
 const write=()=>s.role==='Verwaltung'
 const normalized=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 function results(){
  const q=normalized(s.query.trim())
  return visible().filter(p=>normalized([p.name,p.school,p.room,'R'+(1001+p.id)].join(' ')).includes(q))
   .filter(p=>s.filter==='all'||(s.filter==='pending'?p.stage<2:s.filter==='ready'?p.stage===2&&!p.room:s.filter==='assigned'?!!p.room:String(p.stage)===s.filter||p.group===s.filter||p.room===s.filter))
   .sort((a,b)=>String(a[s.sort]).localeCompare(String(b[s.sort]),'de-CH',{numeric:true})*(s.asc?1:-1))
 }
 function select(id){
  if(!row(id))return
  s.id=id
  if(!s.tabs.includes(id))s.tabs.push(id)
 }
 function edit(key,value){
  if(!write()||!row(s.id))return
  const p={...current(s.id),[key]:value}
  if(p.stage!==2||!p.room.startsWith(p.group))p.room=''
  if(JSON.stringify(row(s.id))===JSON.stringify(p))drafts.delete(p.id)
  else drafts.set(p.id,p)
 }
 function commit(p){
  if(!write()||!row(p.id))return 'Nur die Verwaltung darf Änderungen speichern.'
  if(p.room&&(!classes.includes(p.room)||p.stage!==2||p.room[0]!==p.group))return 'Abteilung oder Übertritt passt nicht zur Klasse.'
  if(p.room&&data.filter(r=>r.room===p.room&&r.id!==p.id).length>=10)return 'Diese Klasse ist voll.'
  undo.push(data[p.id]); data[p.id]={...p};drafts.delete(p.id)
  return ''
 }
 function move(id,room){
  if(!row(id))return 'Dossier nicht verfügbar.'
  if(drafts.has(id))return 'Bitte zuerst den Entwurf im Dossier abschliessen.'
  return commit({...row(id),room})
 }
 function rollback(){
  if(!write()||!undo.length)return
  if(drafts.size)return 'Bitte zuerst die Entwürfe abschliessen.'
  const p=undo.pop();data[p.id]=p;return ''
 }
 function role(value){
  s.role=value;s.id=visible()[0].id;s.tabs=[s.id];s.detail=false;s.query='';s.filter='all';s.sub='Dossier'
 }
 return {s,classes,stages,schools,results,visible,current,row,write,select,edit,commit,move,rollback,role,drafts,undo}
}

function resolveRules(rules){
 const result={source:{}}
 for(const key of ['style','layout']){
  for(const [index,rule] of rules.entries()){
   if(rule[key]===-1)continue
   result[key]=rule[key];result.source[key]=index
   if(index===1&&rule.locked)break
  }
 }
 return result
}
