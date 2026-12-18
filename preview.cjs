const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'assets')
http.createServer((req,res)=>{
 let url=new URL(req.url,'http://127.0.0.1'),f=path.resolve(root,url.pathname==='/'?'index.html':url.pathname.slice(1))
 if(url.pathname==='/dex')return require('./dex-preview.cjs')(req,res,url.searchParams.get('url'))
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end()
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',css:'text/css',html:'text/html',txt:'text/plain; charset=utf-8',png:'image/png',woff2:'font/woff2'})[f.split('.').pop()]||'application/octet-stream')
 fs.createReadStream(f).pipe(res)
}).listen(4173,'127.0.0.1',()=>console.log('Hippo is running at http://127.0.0.1:4173'))


