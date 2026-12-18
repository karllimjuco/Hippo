// Orthographic projection of an inextensible sheet wrapped around a cylinder.
// Coordinates along the axis are unchanged. Across it, arc length Rθ maps to R sin θ.
const limit=(n,a,b)=>Math.min(b,Math.max(a,n))
export function shouldTurn(dx,v,width){
 const distance=Math.abs(dx),speed=v*Math.sign(dx)
 if(distance<Math.max(14,width*.045)||speed<-.32)return false
 return distance+limit(speed*135,-width*.25,width*.42)>width*.32
}
export function geometry(W,H,d,x,y,reach,fy){
 const inset=d>0?W-x:x
 const grip=inset*Math.min(1,reach/Math.min(72,W*.2))
 const travel=reach/2+grip
 const edge=1-Math.min(1,Math.min(y,H-y)/(H*.38))
 const corner=Math.sign(y-H/2)*edge*.28*Math.exp(-Math.abs(fy-y)/38)
 const slope=limit((y-fy)/Math.max(42,reach)+corner,-1.4,1.4)
 const lean=slope*Math.min(1,reach/40)
 // Keep both ends of the binding outside the bending region.
 const bound=lean>0?H-y:y
 const budget=Math.max(0,W-travel)
 const k=Math.sign(lean)*Math.min(Math.abs(lean),2*budget/(bound+Math.sqrt(bound*bound+2*reach*budget)||1))
 const nx=d/Math.hypot(1,k),ny=k*Math.abs(nx)
 const c=nx*(d>0?W:0)+ny*y-Math.abs(nx)*grip-reach/(2*Math.abs(nx))
 const radius=Math.max(0,Math.min(W*.088,reach*.26,(c-Math.min(0,nx*W)-Math.max(0,ny*H))*.61))
 return {nx,ny,c,radius}
}
function texture(page,W,H,scale){
 const src=document.createElement('canvas')
 src.width=Math.ceil(W*scale);src.height=Math.ceil(H*scale)
 const g=src.getContext('2d'),words=page.querySelector('.words'),m=page.querySelector('canvas,img')
 g.scale(scale,scale)
 if(m){
  const w=m.naturalWidth||m.width,h=m.naturalHeight||m.height,s=Math.min(W/w,H/h)
  g.drawImage(m,(W-s*w)/2,(H-s*h)/2,w*s,h*s)
 }else if(words?.firstChild){
  // Snapshot only visible lines. Leave the live selectable text in place underneath.
  const style=getComputedStyle(words),box=words.getBoundingClientRect(),h=parseFloat(style.lineHeight)
  const node=words.firstChild,range=new Range(),touch=document.getElementById('touch')
  g.fillStyle=style.color;g.font=style.fontSize+' '+style.fontFamily;g.textBaseline='middle'
  const old=touch.style.pointerEvents;touch.style.pointerEvents='none'
  try{
   for(let y=box.top+h/2;y<box.bottom;y+=h){
    const a=document.caretRangeFromPoint(box.left+1,y),b=document.caretRangeFromPoint(box.right-1,y)
    if(a?.startContainer!==node||b?.startContainer!==node||b.startOffset<=a.startOffset)continue
    range.setStart(node,a.startOffset);range.setEnd(node,b.startOffset)
    const line=range.getClientRects()[0]
    if(line&&Math.abs(line.y+line.height/2-y)<h*.55)g.fillText(range.toString(),line.x,line.y+line.height/2,line.width)
   }
  }finally{touch.style.pointerEvents=old}
 }
 return src
}
export function prepareFold(page){
 const W=page.clientWidth,H=page.clientHeight
 const S=Math.min(devicePixelRatio,1.25,1320/Math.max(W,H))
 return {W,H,S,ink:texture(page,W,H,S),paper:getComputedStyle(page).backgroundColor}
}
export function beginFold(page,under,d,startY,startX=d>0?page.clientWidth:0,prepared){
 const {W,H,S,ink,paper}=prepared||prepareFold(page)
 page.querySelector('.corner')?.remove()
 const end=Math.max(72,2*(d>0?startX:W-startX))
 const persistent=!!under.parentNode
 const stage=under.parentNode||document.createElement('div'),flap=document.createElement('canvas')
 stage.className='foldStage';flap.className='foldFlap'
 if(persistent)stage.style.visibility='visible';else{page.before(stage);stage.append(under)}
 page.after(flap)
 flap.width=ink.width;flap.height=ink.height
 const g=flap.getContext('2d'),extent=Math.hypot(W,H)+2
 let lastX=0,lastY=startY,removed=false,frame=0
 function draw(){
  frame=0
  const {nx,ny,c,radius:r}=geometry(W,H,d,startX,startY,lastX,lastY)
  const base=c-Math.PI*r/2
  const point=(u,v)=>(nx*u-ny*v)+'px '+(ny*u+nx*v)+'px'
  page.style.clipPath='polygon('+[point(-extent,-extent),point(base+.65,-extent),point(base+.65,extent),point(-extent,extent)].join(',')+')'
  g.setTransform(S,0,0,S,0,0);g.clearRect(0,0,W,H)
  g.transform(nx,ny,-ny,nx,0,0)
  const strength=Math.min(1,lastX/38,Math.max(0,end-lastX)/55)
  const shade=g.createLinearGradient(base+r,0,base+r+12+r,0)
  shade.addColorStop(0,'rgba(0,0,0,'+.24*strength+')');shade.addColorStop(1,'transparent')
  g.fillStyle=shade;g.fillRect(base+r,-extent,12+r,2*extent)
  function strip(u,v,a,b,back,light,flat=false){
   if(Math.abs(b-a)<.001)return
   g.save()
   const ratio=(b-a)/(v-u)
   g.beginPath();g.rect(Math.min(a,b)-.5,-extent,Math.abs(b-a)+1,extent*2);g.clip()
   g.translate(a,0);g.scale(ratio,1);g.translate(-u,0)
   g.transform(nx,-ny,ny,nx,0,0)
   if(flat){
    // A narrow penumbra along the free edge avoids a full-page blur per frame.
    const edge=d>0?W:0,spread=8+12*strength
    const shadow=g.createLinearGradient(edge,0,edge+d*spread,0)
    shadow.addColorStop(0,'rgba(0,0,0,'+.24*strength+')');shadow.addColorStop(1,'transparent')
    g.fillStyle=shadow;g.fillRect(edge,0,d*spread,H)
   }
   g.fillStyle=paper;g.fillRect(0,0,W,H)
   g.globalAlpha=back ? .105 : 1;g.drawImage(ink,0,0,W,H)
   g.globalAlpha=Math.abs(light)*strength;g.fillStyle=light>0?'white':'black';g.fillRect(0,0,W,H)
   g.restore()
  }
  if(r>.01){
   const steps=r<15?6:10
   for(let i=0;i<steps;i++){
    const a=i*Math.PI/steps,b=(i+1)*Math.PI/steps,theta=(a+b)/2
    const light=.18*Math.sin(2*theta)**2-.32*Math.sin(theta)**6-.045*theta/Math.PI
    strip(base+r*a,base+r*b,base+r*Math.sin(a),base+r*Math.sin(b),i>=steps/2,light)
   }
  }
  strip(2*c-base,extent,base,2*c-extent,true,-.045,true)
 }
 function move(length,y){
  if(removed)return
  lastX=Math.max(0,length);lastY=y
  if(!frame)frame=requestAnimationFrame(draw)
 }
 return {d,move,finish(commit,velocity=0,interrupt=false){
  cancelAnimationFrame(frame)
  const from=lastX,initial=lastY,start=performance.now(),delta=(commit?end:0)-from
  const duration=interrupt?80:limit((commit?210:155)*Math.sqrt(Math.abs(delta)/(2*W))/(1+Math.abs(velocity)*.47),85,210)
  const tangent=limit(velocity*duration/(delta||1),commit?1.15:.8,2.8)
  return new Promise(resolve=>{function animate(now){
   if(removed)return resolve()
   const u=limit((now-start)/duration,0,1),t=u*u*(3-2*u)+tangent*u*(1-u)**2
   lastX=from+delta*t;lastY=initial+(startY-initial)*t
   draw()
   if(u<1)requestAnimationFrame(animate);else resolve()
  }requestAnimationFrame(animate)})
 },remove(){removed=true;cancelAnimationFrame(frame);if(persistent)stage.style.visibility='hidden';else stage.remove();flap.remove();page.style.clipPath=''}}
}

const rustles=new WeakMap()
function rustleBuffer(ctx){
 if(rustles.has(ctx))return rustles.get(ctx)
 const size=Math.floor(.36*ctx.sampleRate),buf=ctx.createBuffer(1,size,ctx.sampleRate)
 const ch=buf.getChannelData(0)
 let low=0,mid=0
 for(let i=0;i<size;i++){
  const u=i/size,v=Math.random()*2-1
  low+=.08*(v-low);mid+=(.25+.36*u)*(v-mid)
  const env=Math.sin(Math.PI*u)**1.7*(.32+.68*Math.cos(8*u)**2)+.25*Math.exp(-((u-.12)**2)*1300)
  ch[i]=.37*(mid-low)*env*(.8+.2*Math.sin(u*165))
 }
 rustles.set(ctx,buf);return buf
}
export function paperSound(ctx,rate=1){
 const buf=rustleBuffer(ctx)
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
