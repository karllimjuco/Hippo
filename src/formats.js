import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate'
import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist'
import {createWorker} from 'tesseract.js'
GlobalWorkerOptions.workerSrc='/pdf.worker.mjs'
export const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const data=file=>new Promise((resolve,reject)=>{let f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(file)})
export const pdf=async file=>getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise
export async function render(doc,n,width=1200){
 let p=await doc.getPage(n+1),base=p.getViewport({scale:1}),viewport=p.getViewport({scale:Math.min(width/base.width,2500/base.height)})
 let canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height
 await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;return canvas
}
export async function convert(doc,progress,ocr){
 let parts=[],worker
 try{for(let i=1;i<=doc.numPages;i++){
  progress(i,doc.numPages)
  let p=await doc.getPage(i),items=(await p.getTextContent()).items,lines=[],line=''
  for(let t of items){line+=t.str||'';if(t.hasEOL){lines.push(line.trim());line=''}}
  lines.push(line.trim())
  let s=lines.filter(Boolean).filter(l=>!/^\d{1,4}$/.test(l)).join('\n').replace(/-\n(?=[a-z])/g,'').replace(/([^.!?:”])\n/g,'$1 ').replaceAll('\n','\n\n')
  if(ocr&&s.trim().length<100){
   // A scan can have only a page number or a short searchable header.
   const previous=s.trim()
   worker??=await createWorker('eng',1,{workerPath:location.origin+'/worker.js',corePath:location.origin+'/core.wasm.js',langPath:location.origin,workerBlobURL:false})
   const recognized=(await worker.recognize(await render(doc,i-1,1550))).data.text.trim();s=recognized.length>previous.length?recognized:previous
  }
  if(s.trim())parts.push(s.trim())
 }}finally{await worker?.terminate()}
 if(!parts.length)throw Error('No readable text found. Try English OCR.')
 return parts.join('\n\n')
}
export async function archive(file){
 let total=0
 return unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{total+=f.originalSize;if(total>240000000)throw Error('Unpacked book exceeds 240 MB');return true}})
}
export const images=z=>Object.keys(z).filter(k=>/\.(jpe?g|png|webp|gif)$/i.test(k)&&!k.includes('__MACOSX')).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
export const pic=(z,k)=>new Blob([z[k]],{type:'image/'+k.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')})
export async function parse(file,name){
 let b={id:crypto.randomUUID(),title:name.replace(/\.\w+$/,''),author:'',time:0,pos:0,progress:0,added:Date.now(),marks:[],kind:name.split('.').pop().toLowerCase()},content=''
 if(file.size>150000000)throw Error('Please choose a file under 150 MB.')
 if(b.kind==='pdf'){
  let doc=await pdf(file),m=(await doc.getMetadata()).info
  b.title=m.Title||b.title;b.author=m.Author||'';b.count=doc.numPages;b.cover=(await render(doc,0,390)).toDataURL('image/jpeg',.83);await doc.destroy()
 }else if(b.kind==='txt'){content=await file.text()}
 else if(['epub','cbz'].includes(b.kind)){
  let z=await archive(file)
  if(b.kind==='cbz'){let keys=images(z);if(!keys.length)throw Error('No images in comic');b.count=keys.length;b.rtl=true;b.cover=await data(pic(z,keys[0]))}
  else{
   const xml=k=>new DOMParser().parseFromString(strFromU8(z[k]),'application/xml')
   let opf=xml('META-INF/container.xml').querySelector('rootfile').getAttribute('full-path'),meta=xml(opf)
   b.title=meta.querySelector('title')?.textContent||b.title;b.author=meta.querySelector('creator')?.textContent||''
   let map=new Map(),cover=meta.querySelector('meta[name=cover]')?.getAttribute('content')
   for(let i of meta.querySelectorAll('manifest item')){
    let id=i.id,k=decodeURIComponent(new URL(i.getAttribute('href'),'https://book/'+opf).pathname.slice(1))
    map.set(id,k)
    if((id===cover||i.getAttribute('properties')?.includes('cover-image'))&&z[k]&&/\.(png|jpe?g|webp)$/i.test(k))b.cover=await data(pic(z,k))
   }
   b.chapters=[]
   for(let ref of meta.querySelectorAll('spine itemref')){
    let k=map.get(ref.getAttribute('idref'));if(!z[k])continue
    let doc=xml(k),body=doc.querySelector('body');if(!body)continue
    body.querySelectorAll('script,style').forEach(e=>e.remove())
    body.querySelectorAll('p,h1,h2,h3,h4,li,br,div').forEach(e=>e.after('\n\n'))
    let text=body.textContent.trim().replace(/\n\s*\n/g,'\n\n')
    if(text){b.chapters.push([body.querySelector('h1,h2,h3')?.textContent||text.slice(0,45),content.length]);content+=text+'\n\n'}
   }
   if(!content.trim())throw Error('This EPUB has no readable text. Try an unencrypted text edition.')
  }
 }else throw Error('Choose a PDF, EPUB, CBZ or TXT file.')
 return {b,content}
}
export function epub(b,txt){
 let html=txt.split(/\n\s*\n/).map(s=>'<p>'+esc(s)+'</p>').join('')
 let xml='<?xml version="1.0" encoding="utf-8"?>'
 return zipSync({'mimetype':[strToU8('application/epub+zip'),{level:0}],
 'META-INF/container.xml':strToU8(xml+'<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
 'book.opf':strToU8(xml+'<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:'+b.id+'</dc:identifier><dc:title>'+esc(b.title)+'</dc:title><dc:creator>'+esc(b.author)+'</dc:creator><dc:language>en</dc:language><meta property="dcterms:modified">'+new Date().toISOString().split('.')[0]+'Z</meta></metadata><manifest><item id="text" href="text.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="text"/></spine></package>'),
 'text.xhtml':strToU8(xml+'<html xmlns="http://www.w3.org/1999/xhtml"><head><title>'+esc(b.title)+'</title></head><body>'+html+'</body></html>'),
 'nav.xhtml':strToU8(xml+'<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><ol><li><a href="text.xhtml">'+esc(b.title)+'</a></li></ol></nav></body></html>')})
}

