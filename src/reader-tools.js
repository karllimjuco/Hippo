import {get,set} from 'idb-keyval'
import {soundscape} from './focus-audio.js'
export const colors=['Gold','Mint','Sky','Rose']
export const rooms=[
 ['Rainy Window','Newsprint','Lora','Rain',13],
 ['Old Library','Vintage','Georgia','Fireplace',18],
 ['Japanese Garden','Ivory','Lora','Forest',8],
 ['Midnight Study','Midnight','Inter','Rain',6],
 ['Morning Café','Sepia','Georgia','Café',10],
 ['Pocket Reader','Cotton','Inter','Off',0]
]
const ambient=soundscape()
export const roomSound=(o,on)=>{if(on&&o.ambience&&o.ambience!=='Off')ambient.play(o.ambience);else ambient.stop()}
export async function fontLoad(name,blob){
 if(!/^Font [0-9]+$/.test(name))throw Error('Invalid font name')
 const face=new FontFace(name,await blob.arrayBuffer())
 document.fonts.add(await face.load())
}
export async function importFont(file,opt){
 if(!/\.(ttf|otf)$/i.test(file.name)||file.size>16000000)throw Error('Choose a TTF or OTF file under 16 MB.')
 let name='Font '+((opt.fonts?.length||0)+1)
 await fontLoad(name,file);await set(name,file)
 ;(opt.fonts??=[]).push(name);opt.font=name
}
export async function define(q){
 const word=q.trim().match(/[a-z]+(?:[-'][a-z]+)*/i)?.[0]?.toLowerCase()
 if(!word)throw Error('Select an English word first.')
 const key='dict-'+word,stored=await get(key)
 if(stored)return stored
 let res=await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(word),{credentials:'omit',signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error('No entry available. Check the word or connection.')
 const info=(await res.json())[0],entry={word,phonetic:info.phonetic,items:info.meanings.slice(0,4).map(m=>[m.partOfSpeech,m.definitions[0].definition])}
 await set(key,entry);return entry
}
// Keep marks in uncropped source coordinates so toggling crop preserves alignment.
export function trim(c){
 const w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data
 let x0=w,y0=h,x1=0,y1=0
 const rows=new Uint32Array(h),cols=new Uint32Array(w)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4
  if(p[i]+p[i+1]+p[i+2]<615){rows[y]++;cols[x]++}
 }
 rows.forEach((n,y)=>{if(n>2){y0=Math.min(y0,y);y1=y}})
 cols.forEach((n,x)=>{if(n>2){x0=Math.min(x0,x);x1=x}})
 if(x1-x0<w*.12||y1-y0<h*.04)return c
 let pad=Math.ceil(w*.035)
 x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(w,x1+pad);y1=Math.min(h,y1+pad)
 let canvas=document.createElement('canvas');canvas.width=x1-x0;canvas.height=y1-y0
 canvas.getContext('2d').drawImage(c,-x0,-y0)
 canvas.crop=[x0/w,y0/h,canvas.width/w,canvas.height/h]
 return canvas
}
export function previewCorner(page,forward){
 if(page.querySelector('.corner'))return
 let tip=document.createElement('div');tip.className='corner '+(forward?'rightCorner':'leftCorner');page.append(tip)
 setTimeout(()=>tip.remove(),500)
}
export function magnify(x,y,text){
 let lens=document.querySelector('#lens')
 if(!lens){lens=document.createElement('div');lens.id='lens';document.querySelector('#reader').append(lens)}
 lens.textContent=text.trim().split(/\s+/).slice(-2).join(' ').slice(-18)
 lens.style.left=Math.max(8,Math.min(innerWidth-176,x-84))+'px'
 lens.style.top=(y>90?y-80:y+36)+'px'
}
export function openTransition(source,reader){
 if(!source||matchMedia('(prefers-reduced-motion:reduce)').matches)return
 let {left,top,width,height}=source
 reader.animate([{clipPath:'inset('+top+'px '+(innerWidth-left-width)+'px '+(innerHeight-top-height)+'px '+left+'px round 6px)',opacity:.65},{clipPath:'inset(0 round 0)',opacity:1}],{duration:290,easing:'cubic-bezier(.2,.7,.25,1)'})
}
