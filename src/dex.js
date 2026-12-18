const endpoint='https://api.mangadex.org/'
export const route=url=>'/dex?url='+encodeURIComponent(url)
const wait=ms=>new Promise(r=>setTimeout(r,ms))
let last=0
async function api(path){
 let at=Math.max(last+280,Date.now());last=at;await wait(at-Date.now())
 const res=await fetch(route(endpoint+path),{cache:'no-store'})
 if(!res.ok)throw Error(res.status===429?'MangaDex is busy. Wait a minute and try again.':'MangaDex unavailable ('+res.status+'). Check your connection and try again.')
 return res.json()
}
export async function lookup(q){
 let data=await api('manga?limit=12&contentRating[]=safe&contentRating[]=suggestive&includes[]=cover_art&includes[]=author&title='+encodeURIComponent(q))
 return data.data.map(m=>{
 const file=m.relationships.find(r=>r.type==='cover_art')?.attributes?.fileName
 return {series:m.id,title:m.attributes.title.en||Object.values(m.attributes.title)[0],author:m.relationships.find(r=>r.type==='author')?.attributes?.name||'',img:file?route('https://uploads.mangadex.org/covers/'+m.id+'/'+file+'.256.jpg'):''}
 })
}
export async function feed(series,lang,offset=0){
 let data=await api('manga/'+series+'/feed?limit=60&offset='+offset+'&translatedLanguage[]='+encodeURIComponent(lang)+'&includes[]=scanlation_group&order[chapter]=asc&order[volume]=asc&contentRating[]=safe&contentRating[]=suggestive&includeExternalUrl=0')
 return {total:data.total,items:data.data.filter(c=>!c.attributes.externalUrl&&c.attributes.pages).map(c=>({
  chapter:c.id,label:c.attributes.chapter||c.attributes.title||'Special',groups:c.relationships.filter(r=>r.type==='scanlation_group').map(r=>r.attributes?.name).filter(Boolean).join(', ')||'No group credited'
 }))}
}
let manifest,expires=0,current,cache=new Map()
export async function connect(b){
 let data=await api('at-home/server/'+b.chapter+'?forcePort443=true')
 if(!data.chapter?.data?.length)throw Error('No readable pages in this edition.')
 manifest=data;expires=Date.now()+12*60*1000;current=b.chapter;b.count=data.chapter.data.length
 cache.clear()
}
export function disconnect(){cache.clear();current=manifest=null}
export async function pageImage(b,i,retry=true){
 if(current!==b.chapter)throw Error('Reopen the chapter to continue.')
 if(!cache.has(i)){
  if(Date.now()>expires)await connect(b)
  const url=manifest.baseUrl+'/data/'+manifest.chapter.hash+'/'+manifest.chapter.data[i]
  if(cache.size>=3)cache.delete(cache.keys().next().value)
  cache.set(i,fetch(route(url),{cache:'no-store'}).then(async r=>{
   if(!r.ok)throw Error('Page unavailable ('+r.status+').')
   return r.blob()
  }))
 }
 try{return await cache.get(i)}catch(err){
  cache.delete(i)
  if(retry&&current===b.chapter){await connect(b);return pageImage(b,i,false)}
  throw err
 }
}
