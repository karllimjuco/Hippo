// Reflect the lifted region across the perpendicular bisector of the drag.
export function beginFold(page,under,d,startY){
 const W=page.clientWidth,H=page.clientHeight
 const el=(cls,parent)=>{let x=document.createElement('div');x.className=cls;parent.append(x);return x}
 const stage=el('foldStage',page.parentNode)
 page.before(stage)
 stage.append(under)
 const flap=el('foldFlap',page.parentNode)
 const back=el('foldBack',flap)
 const words=page.querySelector('.words')
 const media=page.querySelector('canvas,img')
 if(media){let ghost=document.createElement('canvas');ghost.width=media.naturalWidth||media.width;ghost.height=media.naturalHeight||media.height;ghost.getContext('2d').drawImage(media,0,0);back.append(ghost)}
 if(words){let copy=words.cloneNode(true);back.append(copy);copy.scrollLeft=words.scrollLeft}
 let lastX=0,lastY=startY
 const origin=d>0?W:0
 let removed=false
 // Keep the binding stationary. Constrain the fold's slope by its distance
 // from both spine ends, easing it flat toward the end of a turn.
 function move(length,y){
  if(removed)return
  lastX=length;lastY=y
  const reach=Math.min(2*W,Math.max(.05,length))
  const bias=Math.max(-1,Math.min(1,(startY/H-.5)*2))
  const slope=Math.max(-.65,Math.min(.65,(y-startY)/Math.max(140,reach)-bias*.36))
  const bound=slope<0?startY:H-startY
  const limit=(W-reach/2)/(Math.max(1,bound)+reach*.5)
  const tilt=Math.sign(slope)*Math.min(Math.abs(slope),limit)*Math.min(1,reach/28)
  const dx=-d*reach,dy=reach*tilt
  const len=Math.hypot(dx,dy),nx=dx/len,ny=dy/len
  const c=nx*origin+ny*startY+len/2
  function clip(sign){
   let a=[[0,0],[W,0],[W,H],[0,H]],out=[]
   for(let i=0;i<4;i++){
    let [x,y]=a[i],[u,v]=a[(i+1)%4]
    let p=(x*nx+y*ny-c)*sign,q=(u*nx+v*ny-c)*sign
    if(p>=0)out.push([x,y])
    if((p<0)!==(q<0))out.push([x+(u-x)*p/(p-q),y+(v-y)*p/(p-q)])
   }
   return out.length<3?'inset(100%)':'polygon('+out.map(([x,y])=>x+'px '+y+'px').join(',')+')'
  }
  page.style.clipPath=clip(1)
  back.style.clipPath=clip(-1)
  back.style.transform='matrix('+[1-2*nx*nx,-2*nx*ny,-2*nx*ny,1-2*ny*ny,2*c*nx,2*c*ny]+')'
  const angle=Math.atan2(-nx,ny)*180/Math.PI
  let stop=(Math.abs(nx)*W+Math.abs(ny)*H)/2 + nx*W/2+ny*H/2-c
  back.style.setProperty('--shade','linear-gradient('+angle+'deg, transparent '+(stop-1)+'px,#0003 '+stop+'px,#fff3 '+(stop+12)+'px,transparent '+(stop+65)+'px)')
 }
 return {d,move,finish(commit){
  let from=lastX,initial=lastY,start=performance.now()
  return new Promise(resolve=>{function animate(now){
   let u=Math.max(0,Math.min(1,(now-start)/(commit?290:180))),t=u*u*(3-2*u)
   move(from+(commit?2*W-from:-from)*t,initial+(startY-initial)*t)
   if(!removed&&u<1)requestAnimationFrame(animate);else resolve()
  }requestAnimationFrame(animate)})
 },remove(){removed=true;stage.remove();flap.remove();page.style.clipPath=''}}
}
export function paperSound(ctx,rate=1){
 const size=Math.floor(.36*ctx.sampleRate),buf=ctx.createBuffer(1,size,ctx.sampleRate)
 const ch=buf.getChannelData(0)
 let low=0,mid=0
 for(let i=0;i<size;i++){
  const u=i/size,v=Math.random()*2-1
  low+=.08*(v-low);mid+=(.25+.36*u)*(v-mid)
  const env=Math.sin(Math.PI*u)**1.7*(.32+.68*Math.cos(8*u)**2)+.25*Math.exp(-((u-.12)**2)*1300)
  ch[i]=.37*(mid-low)*env*(.8+.2*Math.sin(u*165))
 }
 let src=ctx.createBufferSource();src.playbackRate.value=rate;src.buffer=buf;src.connect(ctx.destination);src.start()
}
export function tint(canvas,paper,text){
 let ctx=canvas.getContext('2d'),data=ctx.getImageData(0,0,canvas.width,canvas.height),p=data.data
 let ink=text.match(/\w\w/g).map(x=>parseInt(x,16))
 for(let i=0;i<p.length;i+=4){
  let r=p[i],g=p[i+1],b=p[i+2]
  if(Math.max(r,g,b)-Math.min(r,g,b)>26)continue
  p[i+3]=Math.max(0,255-(r+g+b)/3*1.035)
  p[i]=ink[0];p[i+1]=ink[1];p[i+2]=ink[2]
 }
 ctx.putImageData(data,0,0);return canvas
}
