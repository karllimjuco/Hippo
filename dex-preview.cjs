module.exports=async function dex(req,res,url){
 const start=Date.now()
 let report=false,success=false,cached=false,bytes=0,status=502
 try{
  const u=new URL(url),host=u.hostname,p=u.pathname
  if(req.method!=='GET'||u.protocol!=='https:'||u.port||u.username||u.password||req.headers['sec-fetch-site']==='cross-site')throw Error()
  report=/^[a-z0-9-]+\.mangadex\.network$/.test(host)&&/^\/([\w-]+\/)*data(-saver)?\/[\w-]+\/[\w.-]+$/.test(p)
  const api=host==='api.mangadex.org'&&/^\/(manga|manga\/[a-f0-9-]+\/feed|at-home\/server\/[a-f0-9-]+)$/.test(p)
  const cover=host==='uploads.mangadex.org'&&/^\/covers\/[a-f0-9-]+\/[\w.-]+$/.test(p)
  if(!api&&!cover&&!report)throw Error()
  const r=await fetch(u,{headers:{'User-Agent':'Hippo/0.3 (https://github.com/karllimjuco/Hippo)'},redirect:'error',signal:AbortSignal.timeout(24000)})
  if(!r.ok){status=r.status;throw Error()}
  const mime=r.headers.get('content-type').split(';')[0]
  if(api?mime!=='application/json':!/^image\/(jpeg|webp|png|gif|avif)$/.test(mime))throw Error()
  const buf=Buffer.from(await r.arrayBuffer())
  bytes=buf.length;cached=r.headers.get('x-cache')?.startsWith('HIT')||false
  success=true;res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'}).end(buf)
 }catch{res.writeHead(status).end()}
 finally{if(report)fetch('https://api.mangadex.network/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,success,cached,bytes,duration:Date.now()-start}),signal:AbortSignal.timeout(8000)}).catch(()=>{})}
}
