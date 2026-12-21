const cv=$('canvas'),ctx=cv.getContext('2d')
const palette=[
['#d4b7ff','#9b6afe','#7241df','#4620b2','#2d117b'],
['#ffffff','#fafaff','#dce6ff','#b1c3e8','#7484b3'],
['#ffde8a','#ffac36','#ff8a00','#ec5104','#a82e06'],
['#93eaff','#2eb9ff','#0385ed','#004ac4','#042772']]
const sides=palette.slice();palette.splice(0,4,...[["#eee1ff", "#d0b8ff", "#b190ff", "#8053ec", "#39436f"], ["#e2fbff", "#a9ecff", "#75d8fd", "#279bdc", "#39436f"], ["#fff4cf", "#ffda91", "#ffbb55", "#fc870d", "#39436f"], ["#e0f2ff", "#abdaff", "#78bcff", "#3487e8", "#39436f"]]);sides[1]=["#b7f9ff","#74edff","#43cbff","#21afdd","#0377a8"];const images=scenes.map((s,i)=>{let im=new Image();im.src=facesData[key(i)];return im})
let pitch=.35,yaw=-.48,roll=-.18,drag=0,px=0,py=0,down=null,hit=[],visible=true
function rotate(x,y,z,a,b,c){
 let u=Math.cos(b)*x+Math.sin(b)*z,v=Math.cos(b)*z-Math.sin(b)*x,w=Math.cos(a)*y-Math.sin(a)*v
 return [Math.cos(c)*u-Math.sin(c)*w,Math.sin(c)*u+Math.cos(c)*w,Math.sin(a)*y+Math.cos(a)*v]
}
function grad(c,x,y,u,v,colors){
 let g=c.createLinearGradient(x,y,u,v);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
}
function face(i){
 let surface=document.createElement('canvas');surface.width=surface.height=660
 let c=surface.getContext('2d'),p=palette[i]
 c.scale(3,3);c.translate(110,110)
 c.beginPath();c.roundRect(-108,-108,216,216,41);c.clip()
 c.fillStyle=grad(c,-65,-120,56,123,[p[0],p[1],p[2],p[3]]);c.fill()
 let glow=c.createRadialGradient(0,0,0,0,0,109);glow.addColorStop(0,"#ffffff99");glow.addColorStop(1,"#ffffff00");c.fillStyle=glow;c.fill();let shine=c.createRadialGradient(70,115,0,70,115,147)
 shine.addColorStop(0,'#ffffff94');shine.addColorStop(.22,p[0]+'70');shine.addColorStop(1,'#ffffff00')
 c.fillStyle=shine;c.fill()
 c.lineWidth=12;c.strokeStyle=grad(c,-103,0,105,20,['#ffffffb5','#ffffff11','#ffffff00','#ffffff55']);c.stroke()
 c.lineWidth=4;c.strokeStyle=grad(c,-92,-100,95,98,['white','#ffffff55','#ffffff11','#ffffffed']);c.stroke()
 c.beginPath();c.roundRect(-101,-101,202,202,35);c.lineWidth=1;c.strokeStyle='#ffffff66';c.stroke()
 c.fillStyle=grad(c,-65,-108,35,40,['#ffffff7a','#ffffff0a'])
 c.beginPath();c.moveTo(-115,-112);c.lineTo(115,-112);c.lineTo(115,-65);c.quadraticCurveTo(-32,-40,-112,85);c.fill()
 c.shadowColor=p[4]+'80';c.shadowBlur=7;c.shadowOffsetY=5
 c.drawImage(images[i],-83,-83,166,166)
 return surface
}
let faces=[]
function block(o){
 const {x,y,a,b,c,k,i}=o,p=palette[i],u=rotate(1,0,0,a,b,c),v=rotate(0,1,0,a,b,c),w=rotate(0,0,1,a,b,c)
 ctx.save();ctx.translate(x,y);ctx.scale(k,k)
 const mat=new DOMMatrix([u[0],u[1],v[0],v[1],0,0])
 const rim=sides[i];const side=grad(ctx,-136,-30,121,23,[rim[4],rim[3],rim[2],rim[1],rim[3],rim[4],rim[3],rim[0],rim[3]])
 const box=new Path2D();box.roundRect(-108,-108,216,216,41)
 for(let d=-32;d<=32;d+=2){
  ctx.save();ctx.translate(d*w[0],d*w[1]);ctx.transform(...[mat.a,mat.b,mat.c,mat.d,0,0])
  ctx.fillStyle=d===-30||d===26?p[0]:d===-32?p[4]:side;ctx.fill(box)
  ctx.lineWidth=2.4;ctx.strokeStyle=ctx.fillStyle;ctx.stroke(box)
  ctx.restore()
 }
 ctx.translate(32*w[0],32*w[1]);ctx.transform(mat.a,mat.b,mat.c,mat.d,0,0)
 hit.push([ctx.getTransform().inverse(),box,i])
 ctx.drawImage(faces[i],-110,-110,220,220)
 ctx.restore()
}
function bead(x,y,r,i){
 const p=sides[i];ctx.save();ctx.translate(x,y)
 const g=ctx.createRadialGradient(-.38*r,-.52*r,.03*r,0,0,r)
 ;['#ffffff',p[0],p[1],p[2],p[3],p[0]].forEach((s,j)=>g.addColorStop([0,.16,.38,.7,.88,1][j],s))
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.restore()
}
function draw(t){
 let size=Math.min(1800,Math.round(cv.clientWidth*Math.min(2,devicePixelRatio)))
 if(size!==cv.width)cv.width=cv.height=size
 ctx.setTransform(size/730,0,0,size/730,size/2,size/2)
 ctx.clearRect(-365,-365,730,730);hit=[]
 const motion=reduced.matches?0:1
 t*=motion
 let s=reduced.matches?Math.round(progress):progress
 let focus=scenes.map((_,i)=>{let f=Math.max(0,1-Math.abs(i+1-Math.min(s,4)));return f*f*(3-2*f)})
 const strength=Math.min(1,focus.reduce((a,b)=>a+b,0))
 const a=pitch+py*.14+.04*Math.cos(t),b=yaw+px*.2+drag+.06*Math.sin(t*.77),c=roll+.035*Math.cos(t*.9)+.11*Math.sin(s*3.14)
 ctx.save();ctx.translate(5,284);ctx.scale(1,.16)
 let shadow=ctx.createRadialGradient(0,0,0,0,0,258);shadow.addColorStop(0,'#5344ae54');shadow.addColorStop(1,'#748aff00');ctx.fillStyle=shadow;ctx.fillRect(-270,-270,540,540);ctx.restore()
 bead(-259+px*10,-160+14*Math.cos(t),21,2);bead(243,-236+15*Math.sin(t),14,0);bead(287,111+12*Math.cos(t),26,3);bead(-193,238+9*Math.sin(t),11,0)
 const list=focus.map((f,i)=>{
 let [x,y,z]=rotate(i%2?122:-122,i<2?-122:122,0,a,b,c)
 const rest=strength-f
 const theta=(i*1.43-2.9)
 x=x*(1-strength)+rest*Math.cos(theta)*244
 y=y*(1-strength)+rest*Math.sin(theta)*238
 return {x:x+12+Math.sin(t+i)*4,y:y-12+9*Math.cos(t*1.28+i)+Math.sin(t)*7,z:z+f*440,k:(1+z/1550)*(1-.61*rest)+.57*f,a:a*(1-.7*f),b:b*(1-.72*f),c:c*(1-.7*f)+rest*.23}
 }).map((o,i)=>({...o,i})).sort((a,b)=>a.z-b.z)
 list.forEach(block)
}
function pick(e){
 let r=cv.getBoundingClientRect(),pt=new DOMPoint((e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height)
 ctx.save();ctx.resetTransform()
 let found=hit.slice().reverse().find(([m,path])=>{let p=pt.matrixTransform(m);return ctx.isPointInPath(path,p.x,p.y)})
 ctx.restore();return found?.[2]
}
cv.onpointerdown=e=>{down=e.clientX;cv.setPointerCapture(e.pointerId)}
cv.onpointermove=e=>{let r=cv.getBoundingClientRect();if(down!==null){drag=Math.min(1.32,Math.max(-.43,(e.clientX-down)*.005));cv.style.cursor='grabbing'}else{cv.style.cursor=pick(e)!=null?'pointer':'grab';px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5}}
cv.onpointerup=e=>{let i=pick(e);if(down!==null&&Math.abs(e.clientX-down)<6&&i!=null){if(Math.abs(progress-i-1)<.2)detail(i);else chapters[i+1].scrollIntoView()}down=null}
cv.onpointercancel=()=>down=null
cv.onpointerleave=()=>{px=py=0}
new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(cv)
let last=0,previous=''
function tick(ms){
 if(visible&&ms-last>16){
  if(down===null)drag*=.91
  let state=[progress,cv.clientWidth,drag,px,py].join()
  if(!reduced.matches||state!==previous)draw(ms/1100)
  previous=state;last=ms
 }
 requestAnimationFrame(tick)
}
window.addEventListener("load",()=>{faces=images.map((_,i)=>face(i));draw(0);requestAnimationFrame(tick)})



