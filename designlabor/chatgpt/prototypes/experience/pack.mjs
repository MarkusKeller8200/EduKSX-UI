// Statische Einzeldatei aus der lokalen Designlabor-Studie. Keine Fremdabrufe.
import {readFileSync,writeFileSync} from 'node:fs'
const read=(name,encoding='utf8')=>readFileSync(new URL(name,import.meta.url),encoding)
const icons={}
for(const name of ['registry','ident','flow','staffing','planner','time','checklist']){
 for(const folder of ['2d','2d-dark','3d','3d-dark','original']){
  const path=(folder==='original'?'../../../../icons/svg/':'../../icons/campus/v4/'+folder+'/')+'eduksx-'+name+'-color.svg'
  icons[path]='data:image/svg+xml;base64,'+read(path,'base64')
 }
}
const html=read('index.html')
 .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>'+read(file)+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>')
 .replace('<body>',()=>'<body><!-- '+read('../../assets/OFL.txt').replaceAll('--','–')+' --><script>const embeddedIcons='+JSON.stringify(icons)+'</script>')
if(!process.argv[2])throw Error('Zielpfad für die HTML-Vorschau fehlt')
writeFileSync(process.argv[2],html)
