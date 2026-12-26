// Aus dem Repository-Stamm nach npm run tokens. Keine Veröffentlichung.
import {readFileSync, writeFileSync, mkdtempSync, unlinkSync, rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, dirname, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {build} from 'vite'
import tailwind from '@tailwindcss/vite'

const here=dirname(fileURLToPath(import.meta.url))
const repo=resolve(here,'../../../..')
const read=p=>readFileSync(resolve(here,p),'utf8')
const dest=resolve(process.argv[2]||join(here,'Registry-Cockpit.html'))
const tmp=mkdtempSync(join(tmpdir(),'registry-'))
const ref=join(tmp,'ref.html')
execFileSync(process.execPath,[resolve(here,'../experience/pack.mjs'),ref])
const reference=readFileSync(ref,'utf8')
    .replace('localStorage.getItem(prefKey)','null')
    .replace('localStorage.setItem(prefKey,JSON.stringify(prefs))','void 0')
    .replace('</head>','<style>#lab>header,#lab>footer,.chooser{display:none!important}.panels{padding-top:16px}</style></head>')
    .replace('</body>','<script>window.setReferenceMode=d=>{prefs.mode=d?"Dunkel":"Hell";render()}</script></body>')
unlinkSync(ref)
rmdirSync(tmp)
const result=await build({
    root:repo,configFile:false,publicDir:false,plugins:[tailwind()],
    build:{write:false,lib:{entry:resolve(here,'Compare.jsx'),formats:['iife'],name:'RegistryLab'},
        rollupOptions:{output:{codeSplitting:false}}},
    define:{'process.env.NODE_ENV':'"production"'}
})
const output=(Array.isArray(result)?result[0]:result).output
const js=output.find(x=>x.type==='chunk'&&x.isEntry).code
const css=output.find(x=>x.fileName.endsWith('.css')).source
const fonts=read('../../../../site/public/fonts/fonts.css').replace(/url\(\.\/([\w.-]+\.woff2)\)/g,(_,name)=>
    'url(data:font/woff2;base64,'+readFileSync(join(repo,'site/public/fonts',name),'base64')+')')
const titleFont=read('../../assets/space.css').replace('font-family:Space;', 'font-family:"Space Grotesk";')
const safe=s=>s.replace(/<\/script/gi,'<\\/script')
const html='<!doctype html><html lang="de-CH" data-theme="violett"><head><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Registry · Cockpit im Vergleich</title>'+
    '<style id="system">'+fonts+titleFont+css+'</style></head><body><div id="root"></div>'+
    '<script id="reference" type="application/json">'+safe(JSON.stringify(reference))+'</script>'+
    '<script id="data">'+safe(read('../experience/model.js'))+'</script>'+
    '<script id="bundle">'+safe(js)+'</script></body></html>'
writeFileSync(dest,html)
console.log(dest)
