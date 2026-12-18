import {zipSync} from 'fflate'
const base='https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize&iiextmetadatafilter=LicenseShortName&format=json&origin=*&'
export async function commons(q){
 const url=base+(q?'generator=search&gsrnamespace=6&gsrlimit=35&gsrsearch='+encodeURIComponent(q+' filetype:document'):'generator=categorymembers&gcmtitle=Category%3AHokusai_manga&gcmtype=file&gcmlimit=45')
 const res=await (await fetch(url)).json()
 if(res.error)throw Error(res.error.info)
 return Object.values(res.query?.pages||{}).map(p=>({title:p.title.slice(5),...p.imageinfo?.[0]})).filter(p=>p.url?.startsWith('https://upload.wikimedia.org/')&&['Public domain','CC0'].includes(p.extmetadata?.LicenseShortName?.value)&&p.size<150000000&&(q?/\.pdf$/i:/\.(jpg|png)$/i).test(p.title))
}
export async function gallery(request){
 let files={},n=0
 for(let p of await commons('')){
 if(!/hokusai|MET 2013/i.test(p.title)||p.size>4000000)continue
 let r=await request(p.url);files[++n+'.jpg']=new Uint8Array(await r.arrayBuffer())
 if(n===5)break
 }
 if(!n)throw Error('No public domain plates available.')
 return new Blob([zipSync(files,{level:0})],{type:'application/vnd.comicbook+zip'})
}
