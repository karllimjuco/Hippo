import {get,setMany} from 'idb-keyval'
const enc=new TextEncoder(),dec=new TextDecoder()
const header='HIPPO1'
const random=n=>crypto.getRandomValues(new Uint8Array(n))
async function key(pass,salt){
 if(pass.length<10)throw Error('Use at least 10 characters. Keep your passphrase safe.')
 const raw=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
const fields=['books','log','opt','insights','focus.history','focus.settings']
export async function pack(pass){
 const salt=random(16),iv=random(12),k=await key(pass,salt),meta={when:Date.now(),storage:{},files:[]},files=[]
 for(const name of fields)meta.storage[name]=JSON.parse(localStorage.getItem(name)||'null')
 let keys=[...(meta.storage.opt.fonts||[])]
 for(let b of meta.storage.books){
  delete b.offline
  keys.push(b.id,b.id+'text',b.id+'cover')
 }
 for(let id of keys){
  let f=await get(id);if(f==null)continue
  let blob=typeof f==='string'?new Blob([f]):f
  meta.files.push([id,blob.size,typeof f==='string'?'string':blob.type]);files.push(blob)
 }
 let manifest=enc.encode(JSON.stringify(meta)),size=new DataView(new ArrayBuffer(4));size.setUint32(0,manifest.length)
 const plain=new Blob([size,manifest,...files])
 if(plain.size>190000000)throw Error('This library exceeds the 190 MB encrypted snapshot limit.')
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,await plain.arrayBuffer())
 return new Blob([header,salt,iv,bytes],{type:'application/octet-stream'})
}
export async function unpack(pass,file){
 if(file.size>191000000||await file.slice(0,6).text()!==header)throw Error('Choose a Hippo backup.')
 const k=await key(pass,await file.slice(6,22).arrayBuffer())
 let bytes
 try{bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:await file.slice(22,34).arrayBuffer()},k,await file.slice(34).arrayBuffer())}catch{throw Error('Wrong passphrase or damaged backup.')}
 let end=4+new DataView(bytes).getUint32(0)
 const meta=JSON.parse(dec.decode(bytes.slice(4,end))),s=meta.storage
 const invalid=()=>{throw Error('Invalid Hippo snapshot.')}
 const ids=new Set()
 for(let b of s.books){
  if(!/^[a-z0-9-]{1,80}$/.test(b.id)||!['pdf','cbz','txt','epub','manga'].includes(b.kind)||!Number.isFinite(b.pos)||!Number.isFinite(b.progress))invalid()
  if(b.remoteCover&&!b.remoteCover.startsWith('/dex?url=https%3A%2F%2Fuploads.mangadex.org%2F'))invalid()
  if(b.chapter&&!/^[a-f0-9-]+$/.test(b.chapter))invalid()
  if(!Array.isArray(b.marks)||b.marks.some(m=>!Number.isFinite(m)))invalid()
  ids.add(b.id);ids.add(b.id+'text');ids.add(b.id+'cover')
 }
 for(let name of s.opt.fonts||[]){if(!/^Font [0-9]+$/.test(name))invalid();ids.add(name)}
 if(!Number.isFinite(s.opt.goal)||Object.keys(s.log).some(k=>!/^\d{4}-\d\d-\d\d$/.test(k)))invalid()
 const rows=[]
 for(let [id,n,type] of meta.files){
  if(!ids.has(id)||!Number.isSafeInteger(n)||n<0||end+n>bytes.byteLength)invalid()
  let slice=bytes.slice(end,end+n);end+=n
  let value=type==='string'?dec.decode(slice):new Blob([slice],{type})
  if(id.endsWith('cover')&&!/^data:image\//.test(value))invalid()
  rows.push([id,value])
 }
 if(end!==bytes.byteLength)invalid()
 return {count:s.books.length,date:new Date(meta.when).toLocaleString(),async apply(){
  const previous=Object.fromEntries(fields.map(k=>[k,localStorage.getItem(k)]))
  try{
   for(let k of fields)if(s[k]!=null)localStorage.setItem(k,JSON.stringify(s[k]));else localStorage.removeItem(k)
   await setMany(rows)
  }catch(err){
   for(let k of fields)if(previous[k]!=null)localStorage.setItem(k,previous[k]);else localStorage.removeItem(k)
   throw err
  }
  localStorage.removeItem('focus.timer');localStorage.removeItem('resumeBook')
  location.reload()
 }}
}
export async function deliver(blob,mode){
 const native=window.HippoNative
 if(native){
  native.beginBackup()
  for(let i=0;i<blob.size;i+=262144){
   const part=await new Promise((ok,fail)=>{let r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=fail;r.readAsDataURL(blob.slice(i,i+262144))})
   if(!native.appendBackup(part))throw Error('Unable to stage the backup.')
  }
  native.finishBackup(mode)
 }else{
  let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Hippo-'+new Date().toISOString().slice(0,10)+'.hippo';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
 }
}
