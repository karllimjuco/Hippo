const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('assert')
if(fs.existsSync('build/Hippo.apk')){
 const zip=require('fflate').unzipSync(fs.readFileSync('build/Hippo.apk'))
 for(let f of ['app.js','style.css','index.html','samples/alice.txt','pdf.worker.mjs','eng.traineddata.gz','tamus.png','glasses.png'])assert.deepStrictEqual(Buffer.from(zip['assets/'+f]),fs.readFileSync('assets/'+f))
 console.log('APK assets match')
}
let server=http.createServer((req,res)=>{
 let f=req.url==='/'?'index.html':req.url.slice(1)
 if(f.includes('..')||!fs.existsSync('assets/'+f))return res.writeHead(404).end()
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',css:'text/css',html:'text/html',txt:'text/plain',woff2:'font/woff2'})[f.split('.').pop()]||'application/octet-stream')
 fs.createReadStream('assets/'+f).pipe(res)
})
server.listen(0,'127.0.0.1',async()=>{
 let br
 try{
 br=await chromium.launch({headless:true})
 let p=await br.newPage({viewport:{width:392,height:844},hasTouch:true})
 p.setDefaultTimeout(7000)
 p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,200)))
 let click=a=>p.locator('[data-a="'+a+'"]').first().click(),snap=name=>p.screenshot({path:'build/'+name+'.png'})
 await p.addInitScript(()=>{window.flips=0;let play=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.duration>.3)window.flips++;return play.apply(this,args)}});await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForSelector('.cover');await p.waitForSelector('.tamus img');await p.waitForTimeout(600);await snap('Tamus')
 await click('tamus:pick');await p.waitForSelector('.tamus [data-a^="read:"]');await click('tamus:hide');await p.reload();await p.waitForSelector('.cover');assert.equal(await p.locator('.tamus').count(),0)
 await click('tab:Home');await click('tamus:hello');await click('tamus:tips');await p.waitForSelector('.tamus img[src="glasses.png"]');await p.waitForTimeout(650);await snap('TamusTip')
 await click('settings');await p.selectOption('[data-key=tamus]','Off');await click('close');await p.reload();await click('tab:Home');assert.equal(await p.locator('.sayHi,.tamus').count(),0)
 await click('settings');await p.selectOption('[data-key=tamus]','Sometimes');await click('close');await click('tab:Library');await snap('Library');console.log('Tamus checks passed')
 await click('read:alice');await p.waitForSelector('.words');await snap('Reader')
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}}))
 const cdp=await p.context().newCDPSession(p)
 const fire=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))})
 async function pinchTest(){
 await fire('touchStart',[[158,390],[234,390]])
 await fire('touchMove',[[80,390],[312,390]])
 await fire('touchEnd',[])
 await p.waitForSelector('#resetZoom')
 assert((await p.locator('#page').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a))>2)
 await fire('touchStart',[[220,420]]);await fire('touchMove',[[80,410]]);await fire('touchEnd',[])
 assert(await p.locator('#page').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).e)<-440)
 await p.locator('#resetZoom').tap();await p.waitForSelector('#resetZoom',{state:'detached'});assert.equal(await p.locator('#page').evaluate(el=>getComputedStyle(el).transform),'none')
 assert.equal(await p.locator('.foldStage').count(),0)
 }
 await pinchTest()
 await fire('touchStart',[[50,112]]);await p.waitForTimeout(550);await fire('touchEnd',[])
 await p.waitForSelector('#choices');await snap('Select');await click('copyText')
 assert.equal(await p.evaluate(()=>window.copied),'Alice')
 console.log('Pinch, pan and selected word passed')
 await p.mouse.move(382,813);await p.mouse.down();await p.waitForTimeout(480);await p.mouse.move(240,690,{steps:6});await snap('Fold');await p.mouse.move(370,805);await p.mouse.up();await p.waitForTimeout(320);assert.equal(await p.locator('#page .words').evaluate(w=>w.scrollLeft),0)
 await p.mouse.move(65,114);await p.mouse.down();await p.waitForTimeout(520);await p.mouse.move(235,145,{steps:5});await p.mouse.up();await p.waitForSelector('[data-a=copyText]');await click('addNote');await p.waitForSelector('#annotation');await p.fill('#annotation','Test page highlight');await click('annotate');await snap('Highlighted')
 await p.mouse.click(355,450);await p.waitForTimeout(500);await p.mouse.click(195,400);await snap('Menu')
 assert.equal(await p.evaluate(()=>window.flips),1);console.log(await p.locator('#controls').innerText());assert(await p.locator('.words').evaluate(w=>w.scrollLeft)>0)
 await click('notes');await p.fill('#quote','Alice was beginning');await click('saveNote');await p.waitForSelector('[data-a="deleteNote:0"]');await click('close');await click('bookmark');await p.keyboard.press('Escape');await click('settings');await click('mode:E Ink');await snap('Ink');await click('tab:Activity');await p.waitForTimeout(3000);await snap('Activity')
 await click('tab:Library');await click('settings');await click('mode:Liquid Glass');await click('more:alice')
 const dl=p.waitForEvent('download');await click('export');await (await dl).saveAs('build/sample.epub');await click('close')
 await p.setInputFiles('#file','build/sample.epub');await p.waitForFunction(()=>document.querySelectorAll('.book').length===5)
 let aux=await br.newPage();await aux.setContent('<h1>Book sample</h1><p>A PDF to EPUB conversion test</p>');await aux.pdf({path:'build/test.pdf'})
 await p.setInputFiles('#file','build/test.pdf');await p.waitForFunction(()=>document.querySelectorAll('.book').length===6)
 await snap('Imports');await p.locator('.cover').first().click();await p.waitForSelector('#page canvas');await snap('Pdf');await pinchTest()
 assert(await p.locator('#page canvas').evaluate(c=>c.getContext('2d').getImageData(2,2,1,1).data[3]===0))
 await p.mouse.move(50,221);await p.mouse.down();await p.waitForTimeout(500);await p.mouse.move(245,246);await p.mouse.up();await click('quickMark');await p.waitForSelector('.mark');await p.keyboard.press('Escape');await p.locator('footer button').first().click();await click('convert');await click('run:text');await p.waitForSelector('[data-a=export]');assert((await p.locator('dialog').innerText()).includes('conversion test'));await p.locator('dialog [data-a^="read:"]').click();await p.waitForSelector('#page .words');assert((await p.locator('#page .words').innerText()).includes('conversion test'));await p.keyboard.press('Escape')
 await p.reload();await click('read:alice');await p.waitForSelector('.words');assert(await p.locator('.words').evaluate(w=>w.scrollLeft)>0)
 await p.keyboard.press('Escape')
 await aux.setContent('<p>Header</p><canvas width="850" height="400"></canvas><script>let ctx=document.querySelector("canvas").getContext("2d");ctx.font="38px Arial";ctx.fillText("A printed page for testing",40,120)</script>')
 await aux.pdf({path:'build/scan.pdf'})
 await p.setInputFiles('#file','build/scan.pdf');await p.waitForFunction(()=>document.querySelectorAll('.book').length===7)
 await p.locator('footer button').first().click();await click('convert');await click('run:ocr');await p.waitForSelector('[data-a=export]',{timeout:25000});assert((await p.locator('dialog').innerText()).includes('printed page'));const exportScan=p.waitForEvent('download');await click('export');await (await exportScan).saveAs('build/ocr.epub');const archive=require('fflate').unzipSync(fs.readFileSync('build/ocr.epub'));assert(Buffer.from(archive['text.xhtml']).toString().includes('printed page'));console.log('Mixed scan OCR and EPUB export passed');await click('close')
 await p.setInputFiles('#file',{name:'sample.cbz',mimeType:'application/zip',buffer:Buffer.from(require('fflate').zipSync({'1.png':fs.readFileSync('build/Library.png'),'2.png':fs.readFileSync('build/Reader.png')}))})
 await p.waitForFunction(()=>document.querySelectorAll('.book').length===8);await p.locator('.cover').first().click();await p.waitForSelector('#page img');await pinchTest();await p.mouse.click(30,400);await p.waitForTimeout(450);await p.mouse.click(200,400);assert((await p.locator('#controls').innerText()).includes('2 / 2'));console.log('PASS')
 }catch(err){console.error(err);process.exitCode=1}finally{await br?.close();server.close()}
})









