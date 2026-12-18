import {commons,gallery} from './online.js'
import {art} from './art.js'
import {get,set,del} from 'idb-keyval'
import {createElement,BookOpen,Library,ChartNoAxesColumn,Search,Ellipsis,ArrowDownWideNarrow,Plus,FilePlus,Link,Image,Download,Trash2,X,ChevronLeft,Bookmark,Clock,Settings,Sun,Moon,Book,Check,PenLine,Folder,ArrowRight,Spade,KeyRound,Leaf,AlignLeft,Glasses,ScanText,CloudDownload} from 'lucide'
import {esc as e,parse,data,pdf,render,convert,archive,images,pic,epub} from './formats'
const $=s=>document.querySelector(s),main=$('main'),nav=$('nav'),dialog=$('dialog'),reader=$('#reader'),page=$('#page'),controls=$('#controls'),touch=$('#touch')
const icon=i=>createElement(i).outerHTML,button=(a,i,t='',cls='',name='')=>'<button class="'+cls+'" data-a="'+e(a)+'" aria-label="'+e(name||t||a.split(':')[0])+'">'+(i?icon(i):'')+t+'</button>',item=(a,i,t)=>button(a,i,t,'item'),circle=(a,i,name)=>button(a,i,'','circle',name)
const read=(k,d)=>JSON.parse(localStorage.getItem(k)||'null')??d,write=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
let books=read('books',null),log=read('log',{}),opt={mode:'glass',dark:false,sort:'Recent',size:19,margin:25,spacing:1.65,font:'Lora',paper:'Ivory',turn:'Curl',haptic:true,sound:false,grain:12,align:'left',goal:20,...read('opt',{})}
let tab='Library',filter='',query='',picked,active,content,doc,z,keys,num=1,index=0,last,session=0,stamp=0,timer,version=0,network=[],searchMode='Library'
const save=()=>{write('books',books.map(({img,...b})=>b));write('opt',opt);write('log',log)}
const book=id=>books.find(x=>x.id===id)
function toast(msg,duration=3000){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',duration)}
function sheet(title,html){dialog.innerHTML='<div class="row"><h2>'+e(title)+'</h2>'+circle('close',X,'Close')+'</div>'+html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function fail(err){console.error(err);sheet('Something went wrong','<p>'+e(err.message||err)+'</p>')}
function date(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function ago(n){let d=new Date();d.setDate(d.getDate()-n);return date(d)}
const time=s=>s<60?Math.floor(s)+'s':(s>=3600?Math.floor(s/3600)+'h ':'')+Math.floor(s%3600/60)+'m'
const total=d=>Object.values(log[d]||{}).reduce((a,b)=>a+b,0)
async function start(){
 if(!books){books=[]
 for(let [id,title,author] of [['alice','Alice’s Adventures in Wonderland','Lewis Carroll'],['holmes','The Adventures of Sherlock Holmes','Arthur Conan Doyle'],['pride','Pride and Prejudice','Jane Austen'],['whale','Moby-Dick','Herman Melville']]){
 let txt=(await (await fetch('/samples/'+id+'.txt')).text()).replaceAll('\r','')
 let offset=id==='pride'?txt.indexOf('Chapter I.]'):id==='whale'?txt.lastIndexOf('CHAPTER 1. Loomings.'):txt.search(id==='alice'?/^CHAPTER I\.$/m:/^I\. A SCANDAL/m)
 let text=txt.slice(offset).replaceAll('.]', '.').replace(/([^\n])\n(?=[^\n])/g,'$1 ').replace(/\n{3,}/g,'\n\n')
 await set(id+'text',text);books.push({id,title,author,kind:'txt',pos:0,time:0,progress:0,marks:[],added:0,chapters:Array.from(text.matchAll(/^(?:CHAPTER |Chapter )?[IVX0-9L]+\.(?: [^\n]{3,65})?$/gm),m=>[m[0],m.index])})
 }save()}
 for(let b of books)b.img=await get(b.id+'cover')||art(b.id)
 draw()
}
function theme(){document.body.className=opt.mode==='ink'?'ink':opt.dark?'dark':'';document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.body).getPropertyValue('--bg').trim()}
function tabs(list,chosen,key){return '<div class="tabs">'+list.map(t=>button(key+':'+t,null,t,chosen===t?'active':'')).join('')+'</div>'}
function cover(b){
 let colors=b.id==='alice'?['#397263','#0d3733']:b.id==='holmes'?['#b24524','#521912']:['#3f628b','#101f39']
 return b.img?'<img alt="'+e(b.title)+'" src="'+e(b.img)+'">':'<div class="generated" style="background:linear-gradient(157deg,'+colors+')">'+e(b.title.slice(0,55))+icon(b.id==='alice'?Spade:b.id==='holmes'?KeyRound:Leaf)+'<span>'+e(b.author.slice(0,32))+'</span></div>'
}
function grid(list){return '<div class="grid">'+list.map(b=>'<div class="book">'+button('read:'+b.id,null,cover(b),'cover',b.title)+'<footer>'+b.progress+'%'+button('more:'+b.id,Ellipsis,'','','Options for '+b.title)+'</footer></div>').join('')+'</div>'+(list.length?'':'<p class="mut">No books here yet.</p>'+button('add',Plus,'Add a book','primary'))}
function draw(){
 theme();nav.innerHTML=['Home','Library','Activity','Search'].map((t,i)=>button('tab:'+t,[BookOpen,Library,ChartNoAxesColumn,Search][i],t,tab===t?'selected':'')).join('')
 let list=books.slice().sort((a,b)=>opt.sort==='Title'?a.title.localeCompare(b.title):opt.sort==='Progress'?b.progress-a.progress:(b.last||b.added)-(a.last||a.added))
 let html='<header><h1>'+tab+'</h1><div class="row">'+(tab==='Library'?circle('sort',ArrowDownWideNarrow,'Sort and filter'):'')+circle('add',Plus,'Add book')+circle('settings',Ellipsis,'Settings')+'</div></header>'
 if(tab==='Library')html+=tabs(['Liquid Glass','E Ink'],opt.mode==='ink'?'E Ink':'Liquid Glass','mode')+(filter?button('clear',X,e(filter)):'')+grid(list.filter(b=>!filter||(filter==='Reading'?b.progress<100&&b.last:filter==='Finished'?b.progress===100:b.folder===filter)))
 if(tab==='Home')html+='<div class="panel"><div class="row"><div><small>Today’s reading</small><h2>'+time(total(date()))+' / '+opt.goal+'m</h2></div>'+circle('tab:Activity',ArrowRight,'Activity')+'</div><progress style="width:100%;accent-color:var(--accent)" max="'+opt.goal*60+'" value="'+total(date())+'"></progress></div><h2>Continue reading</h2>'+grid(books.filter(b=>b.last&&b.progress<100).sort((a,b)=>b.last-a.last).slice(0,2))+'<h2>Recently added</h2>'+grid(books.slice().sort((a,b)=>b.added-a.added).slice(0,4))
 if(tab==='Activity')html+=activity()
 if(tab==='Search')html+=tabs(['Library','PDFs','Classics','Manga'],searchMode,'source')+'<form id="search" class="row"><input aria-label="Search titles" placeholder="Title or author" value="'+e(query)+'">'+circle('submit',Search,'Search')+'</form><div id="results">'+(searchMode==='Library'?grid(list.filter(b=>(b.title+' '+b.author).toLowerCase().includes(query.toLowerCase()))):(searchMode==='Manga'?item('gallery',Download,'Hokusai Manga · historic prints'):'')+'<p class="mut">'+(searchMode==='PDFs'?'Search public domain PDF scans on Wikimedia Commons.':searchMode==='Manga'?'Search manga metadata on AniList. Import your own CBZ or PDF to read chapters.':'Search Project Gutenberg via Gutendex for downloadable classics.')+'</p>')+'</div>'
 main.innerHTML=html
 if($('#search'))$('#search').onsubmit=ev=>{ev.preventDefault();search().catch(fail)}
 if($('.scroll'))$('.scroll').scrollLeft=9999
}
function activity(){
 let colors=['var(--line)','#b7ddc0','#74bf8d','#329262','#11573a'],days=Array.from({length:365+((new Date().getDay()+6)%7)},(_,i)=>ago(364+(new Date().getDay()+6)%7-i))
 let sum=Object.keys(log).reduce((a,d)=>a+total(d),0),streak=0
 while(total(ago(streak)))streak++
 let week=days.slice(-7),max=Math.max(60,...week.map(total))
 return '<h2>'+time(sum)+' read</h2><p class="mut">'+streak+' day streak · '+books.filter(b=>b.progress===100).length+' finished</p><div class="panel"><h3>Reading calendar</h3><small>'+days[0]+' — '+date()+'</small><div class="scroll"><div class="heat">'+days.map(d=>'<button data-a="day:'+d+'" aria-label="'+d+' '+time(total(d))+'" style="background:'+colors[total(d)===0?0:total(d)<600?1:total(d)<1800?2:total(d)<3600?3:4]+'"></button>').join('')+'</div></div><small class="legend">Less '+colors.map(c=>'<i class="sq" style="background:'+c+'"></i>').join('')+' More</small><p>Tap a square for that day’s books and reading time.</p><small>Light to dark · under 10, 10–29, 30–59, 60+ minutes</small></div><div class="panel"><h3>Last 7 days · '+time(week.reduce((s,d)=>s+total(d),0))+'</h3><div class="bars">'+week.map(d=>'<div data-a="day:'+d+'" style="height:'+Math.max(2,total(d)/max*100)+'%"><small>'+Number(d.slice(-2))+'</small></div>').join('')+'</div></div>'+books.filter(b=>b.time).map(b=>item('more:'+b.id,Book,e(b.title)+' · '+time(b.time))).join('')
}
function details(b){
 picked=b;sheet(b.title,'<small>'+e(b.author)+' · '+b.kind.toUpperCase()+'</small><div class="panel"><strong>'+b.progress+'% complete</strong><p>'+time(b.time)+' read'+(b.progress>2&&b.progress<100?' · ~'+time(b.time*(100-b.progress)/b.progress)+' left':'')+'</p></div>'+item('read:'+b.id,BookOpen,'Read')+item('covers',Image,'Find a cover online')+item('picture',Image,'Choose cover from device')+item('edit',PenLine,'Edit details & collection')+(b.kind==='pdf'?item('convert',ScanText,'Convert to EPUB')+(b.converted?item('switch',Book,b.original?'Read converted text':'Read original PDF'):''):'')+((b.converted||b.kind==='txt')?item('export',Download,'Save EPUB'):'')+item('remove',Trash2,'Remove from library'))
}
async function add(file,name=file.name){
 sheet('Importing…','<p>'+e(name)+'</p>');let {b,content}=await parse(file,name)
 await set(b.id,file);if(content)await set(b.id+'text',content)
 if(b.cover){b.img=b.cover;delete b.cover;await set(b.id+'cover',b.img)}
 books.unshift(b);tab='Library';filter='';save();draw();dialog.close();toast('Added '+b.title)
}
async function request(url){
 let res=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(45000)})
 if(!res.ok)throw Error('Download failed ('+res.status+'). Try importing the file from your device.')
 return res
}
async function search(){
 query=$('#search input').value.trim();if(searchMode==='Library')return draw()
 let el=$('#results');el.textContent='Searching…'
 if(searchMode==='PDFs'){
 if(!query)return el.textContent='Enter a book title.'
 network=await commons(query)
 el.innerHTML=network.map((p,i)=>item('scan:'+i,Download,e(p.title)+' · '+Math.ceil(p.size/1048576)+' MB')).join('')||'No public domain PDFs found.'
 }else if(searchMode==='Classics'){
 let res=await (await request('https://gutendex.com/books/?copyright=false&search='+encodeURIComponent(query))).json()
 network=res.results.filter(x=>x.formats['application/epub+zip'])
 el.innerHTML=network.map((x,i)=>item('fetch:'+i,CloudDownload,e(x.title)+' · EPUB')).join('')||'No matches'
 }else{
 if(!query)return el.textContent='Enter a manga title.'
 let res=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:'query($q:String){Page(perPage:12){media(type:MANGA,isAdult:false,search:$q){title{romaji english} chapters siteUrl}}}',variables:{q:query}})})
 let list=(await res.json()).data.Page.media
 el.innerHTML='<p>Catalog only · Import CBZ to read</p>'+list.map(x=>'<p>'+e(x.title.english||x.title.romaji)+' · '+(x.chapters||'–')+' chapters</p>').join('')+item('file',FilePlus,'Import comic')
 }}
async function download(url){
 if(!url.startsWith('https://'))throw Error('Use a direct HTTPS file link.')
 sheet('Downloading…','<p>Fetching your book</p>');let r=await request(url),name=new URL(r.url).pathname.split('/').pop(),blob=await r.blob()
 if(!/\.(pdf|epub|txt|cbz)$/i.test(name))name+=blob.type.includes('pdf')?'.pdf':'.epub'
 await add(blob,decodeURIComponent(name))
}
async function covers(){
 let b=picked;sheet('Find a cover','<p>Searching Open Library…</p>')
 let res=await (await request('https://openlibrary.org/search.json?fields=title,cover_i&limit=18&title='+encodeURIComponent(b.title)+(b.author?'&author='+encodeURIComponent(b.author):''))).json()
 let ids=[...new Set(res.docs.map(d=>d.cover_i).filter(Number.isInteger))]
 if(dialog.open&&picked===b)sheet('Choose cover','<div class="choices">'+ids.map(id=>button('cover:'+id,null,'<img alt="Edition '+id+'" src="https://covers.openlibrary.org/b/id/'+id+'-M.jpg">')).join('')+'</div>'+(ids.length?'':'<p>No matches. Check the title and author.</p>')+item('picture',Image,'Choose from device'))
}
function options(readerMode=false){
 let choose=(k,label,list)=>'<label>'+label+'<select data-key="'+k+'">'+list.map(v=>'<option '+(opt[k]==v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
 let range=(k,label,min,max,step=1)=>'<label>'+label+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-key="'+k+'" value="'+opt[k]+'"></label>'
 let check=(k,label)=>'<label>'+label+'<input type="checkbox" data-key="'+k+'" '+(opt[k]?'checked':'')+'></label>'
 sheet(readerMode?'Reading preferences':'Hippo settings',check('dark','Dark appearance')+choose('paper','Paper',['Ivory','Cotton','Vintage','Newsprint','Sepia','Midnight','OLED'])+range('grain','Paper grain',0,45)+choose('font','Typeface',['Lora','Inter','Georgia','monospace'])+range('size','Text size',14,36)+range('margin','Margins',12,55)+range('spacing','Line spacing',1.2,2.2,.05)+choose('align','Alignment',['left','justify'])+choose('turn','Page turn',['Curl','Slide','Fade','Instant','Scroll'])+check('haptic','Page haptics')+check('sound','Paper sound')+choose('goal','Daily goal (min)',[5,10,15,20,30,45,60,90])+'<p class="mut">E Ink uses grayscale and instant turns. Reading time pauses after 3 idle minutes. Books and stats stay on this device.</p>'+item('close',Check,'Done'))
}
function saveFile(bytes){
 let blob=new Blob([bytes],{type:'application/epub+zip'})
 if(window.HippoNative)data(blob).then(url=>HippoNative.exportBook(url.split(',')[1]))
 else{let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=picked.title+'.epub';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)}
}

let scrolling=false,drag,flip,turning=false,audio
function tick(){
 let now=Date.now()
 if(active&&!document.hidden&&!dialog.open&&now-last<180000&&stamp){
 let s=Math.min((now-stamp)/1000,3);if(s>0){session+=s;active.time+=s;let d=log[date()]??={};d[active.id]=(d[active.id]||0)+s}
 }stamp=now
}
setInterval(()=>{if(active){tick();save()}},3000)
document.addEventListener('visibilitychange',()=>{stamp=last=Date.now();if(active)save()})
document.addEventListener('pointerdown',()=>{if(active){tick();last=Date.now()}})
async function openBook(b){
 dialog.close();toast('Opening…')
 let text=await get(b.id+'text'),file=await get(b.id)
 content=b.original?'':text
 if(!content){
 if(b.kind==='pdf')doc=await pdf(file)
 else{z=await archive(file);keys=images(z)}
 }
 active=b;b.last=last=stamp=Date.now();session=0;toast('');reader.hidden=false;main.hidden=nav.hidden=controls.hidden=true
 await document.fonts.load('19px Lora');await layout()
}
function position(){
 if(!active)return
 active.pos=num===1?0:index/(num-1);active.progress=num===1?100:Math.max(index?1:0,Math.round(active.pos*100))
}
function stylePage(){
 let [paper,text]=opt.mode==='ink'?['#efefe9','#161616']:{Ivory:['#fbf6e9','#2a261e'],Cotton:['#fff','#212121'],Vintage:['#e2c699','#442919'],Newsprint:['#d7d8d4','#171816'],Sepia:['#eedabd','#5f3f2b'],Midnight:['#23242b','#dfdce2'],OLED:['#000','#ddd']}[opt.paper]
 let grain=document.createElement('canvas');grain.width=grain.height=120;let ctx=grain.getContext('2d'),pixels=ctx.createImageData(120,120)
 for(let i=0;i<pixels.data.length;i+=4){let c=Math.random()>.5?255:0;pixels.data.set([c,c,c,Math.random()*opt.grain],i)}
 ctx.putImageData(pixels,0,0)
 for(let [k,v] of Object.entries({paper,text,grain:'url('+grain.toDataURL()+')',size:opt.size+'px',font:opt.font,margin:opt.margin+'px',spacing:opt.spacing,align:opt.align}))reader.style.setProperty('--'+k,v)
}
async function layout(){
 if(!active)return
 stylePage();scrolling=!!content&&opt.turn==='Scroll'&&opt.mode!=='ink'
 touch.hidden=scrolling;reader.style.touchAction=scrolling?'pan-y':'none';page.innerHTML=''
 if(content){
 let words=document.createElement('div');words.className='words';words.textContent=content;page.append(words);paintHighlights()
 if(scrolling){words.style.cssText='column-width:auto;overflow:auto;touch-action:pan-y';num=1+Math.ceil((words.scrollHeight-words.clientHeight)/words.clientHeight)
 words.onscroll=()=>{if(!active)return;last=Date.now();active.pos=words.scrollTop/Math.max(1,words.scrollHeight-words.clientHeight);active.progress=Math.max(index?1:0,Math.round(active.pos*100));index=Math.round(active.pos*(num-1))};words.onclick=()=>toggle()}
 else num=Math.max(1,Math.round((words.scrollWidth+2*opt.margin)/innerWidth))
 }else num=active.count
 index=Math.round(active.pos*(num-1));await show(index);if(!controls.hidden)menu()
}
async function show(i){
 let v=++version
 if(content){
 let w=$('.words')
 if(scrolling)w.scrollTop=active.pos*(w.scrollHeight-w.clientHeight)
 else w.scrollLeft=i*innerWidth
 }else if(doc){
 let canvas=await render(doc,i,Math.min(2000,innerWidth*devicePixelRatio*1.4));if(v===version)page.replaceChildren(canvas)
 }else{
 let img=new window.Image(),url=URL.createObjectURL(pic(z,keys[i]));img.src=url
 try{await img.decode();if(v===version)page.replaceChildren(img)}finally{URL.revokeObjectURL(url)}
 }}
function menu(){
 controls.hidden=false
 controls.innerHTML='<div class="bar">'+button('exit',ChevronLeft,'','','Library')+button('contents',AlignLeft,'','','Contents')+button('bookmark',Bookmark,active.marks.some(m=>Math.abs(m-active.pos)<.0001)?'✓':'','','Bookmark')+button('prefs',null,'Aa')+button('stats',Ellipsis,'','','Reading details')+'</div><div class="bar bottom"><span>'+(index+1)+' / '+num+'</span><span>'+active.progress+'%</span><input aria-label="Reading progress" type="range" min="0" max="'+(num-1)+'" value="'+index+'" id="seek"></div>'
}
function toggle(){if(!controls.hidden)controls.hidden=true;else menu()}
function exit(){
 if(!active)return;tick();save();active=null;version++;drag=null;flip?.remove();flip=null;reader.hidden=true;main.hidden=nav.hidden=false;doc?.destroy();doc=z=keys=content=null;page.innerHTML='';draw()
}
function feedback(){
 if(opt.haptic){if(window.HippoNative)HippoNative.pulse();else navigator.vibrate?.(9)}
 if(opt.sound){audio??=new AudioContext();let src=audio.createBufferSource(),buf=audio.createBuffer(1,Math.floor(audio.sampleRate*.14),audio.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=.035*(Math.random()*2-1)*Math.sin(Math.PI*i/ch.length);src.buffer=buf;src.connect(audio.destination);src.start()}
}
function jump(p){
 active.pos=Math.max(0,Math.min(1,p));index=Math.round(active.pos*(num-1));active.progress=Math.max(index?1:0,Math.round(active.pos*100));show(index).catch(fail);save();if(!controls.hidden)menu()
}
function effect(){return opt.mode==='ink'||matchMedia('(prefers-reduced-motion:reduce)').matches?'Instant':opt.turn}
function fold(d,p,y){
 if(!flip){flip=document.createElement('div');flip.className='sheet';reader.insertBefore(flip,touch)
 if(content){let ghost=$('.words').cloneNode(true);ghost.style.cssText='width:calc(100vw - 2 * var(--margin));opacity:.13;transform:scaleX(-1);pointer-events:none';flip.append(ghost);ghost.scrollLeft=index*innerWidth}}
 let x=p*innerWidth,skew=(y/innerHeight-.5)*12*d
 flip.style.cssText='overflow:hidden;width:'+x+'px;'+(d>0?'right':'left')+':0;'+(d>0?'left':'right')+':auto;transform-origin:'+(d>0?'right':'left')+' center;transform:skewY('+skew+'deg);background-image:linear-gradient('+(d>0?90:270)+'deg,#0003,transparent 14%,#fff3 45%,#0001 80%,#0004),var(--grain);border-radius:'+Math.min(x*.08,20)+'px;'
}
async function turn(d,y=innerHeight/2){
 if(!active||turning)return
 let dest=index+d*(active.rtl?-1:1)
 if(dest<0||dest>=num){flip?.remove();flip=null;toast(dest<0?'Beginning of book':'End of book');return}
 turning=true;controls.hidden=true
 try{
 let mode=effect()
 if(mode==='Curl'){
 fold(d,Math.max(.05,(flip?.offsetWidth||0)/innerWidth),y)
 await flip.animate([{width:flip.offsetWidth+'px'},{width:'105%'}],{duration:195,easing:'ease-out',fill:'forwards'}).finished
 }else if(mode==='Slide'||mode==='Fade')await page.animate([{opacity:1},{opacity:0,transform:mode==='Slide'?'translateX('+(-d*32)+'%)':'none'}],{duration:135}).finished
 if(!active)return
 await show(dest);if(!active)return;index=dest;position();save();feedback()
 if(mode!=='Instant')page.animate([{opacity:.62},{opacity:1}],{duration:140})
 }catch(err){if(active)fail(err)}finally{flip?.remove();flip=null;turning=false}
}
touch.onpointerdown=ev=>{if(turning)return;touch.setPointerCapture(ev.pointerId);drag=[ev.clientX,ev.clientY]}
touch.onpointermove=ev=>{if(!drag||effect()!=='Curl')return;let dx=drag[0]-ev.clientX;if(Math.abs(dx)>8)fold(Math.sign(dx),Math.abs(dx)/innerWidth,ev.clientY)}
touch.onpointercancel=()=>{drag=null;flip?.remove();flip=null}
touch.onpointerup=ev=>{
 if(!drag)return;let dx=drag[0]-ev.clientX,x=drag[0]/innerWidth;drag=null
 if(Math.abs(dx)>innerWidth*.16)return turn(Math.sign(dx),ev.clientY)
 if(flip){let f=flip;flip=null;f.animate([{width:f.offsetWidth+'px'},{width:0}],{duration:155}).finished.then(()=>f.remove());return}
 if(x<.27||x>.73)turn(x<.27?-1:1,ev.clientY);else toggle()
}
window.onresize=()=>{if(active)layout().catch(fail)}
window.hippoBack=()=>{if(dialog.open)dialog.close();else if(active)exit();else if(tab!=='Library'){tab='Library';draw()}else return false;return true}
window.onkeydown=ev=>{if(dialog.open||!active)return;if(ev.key==='Escape')exit();if(ev.key==='ArrowRight')turn(1);if(ev.key==='ArrowLeft')turn(-1)}
async function action(a){
 let [k,id]=a.split(':'),b=picked
 switch(k){
 case 'tab':tab=id;query='';draw();window.scrollTo(0,0);break
 case 'mode':opt.mode=id==='E Ink'?'ink':'glass';save();draw();break
 case 'source':searchMode=id;query='';draw();break
 case 'submit':$('#search')?.requestSubmit();break
 case 'scan':await download(network[id].url);break
 case 'gallery':sheet('Hokusai Manga','<p>Downloading public domain plates from Wikimedia Commons…</p>');await add(await gallery(request),'Hokusai Manga — Selected prints.cbz');break
 case 'fetch':await download(network[id].formats['application/epub+zip']);break
 case 'settings':options();break
 case 'sort':sheet('Sort & filter',['Recent','Title','Progress'].map(t=>item('order:'+t,opt.sort===t?Check:ArrowDownWideNarrow,t)).join('')+'<h3>Collections</h3>'+['All','Reading','Finished',...new Set(books.map(x=>x.folder).filter(Boolean))].map(t=>item('filter:'+t,Folder,e(t))).join(''));break
 case 'order':opt.sort=id;save();dialog.close();draw();break
 case 'filter':filter=id==='All'?'':a.slice(7);dialog.close();draw();break
 case 'clear':filter='';draw();break
 case 'close':dialog.close();break
 case 'add':sheet('Add books',item('file',FilePlus,'Choose PDF, EPUB, TXT or CBZ')+item('url',Link,'Import from a direct link')+item('classics',BookOpen,'Find free classics')+item('manga',Book,'Search manga catalog'));break
 case 'classics':case 'manga':dialog.close();tab='Search';searchMode=k==='manga'?'Manga':'Classics';query='';draw();break
 case 'url':sheet('Import from URL','<p>Use a direct HTTPS link to a book you have permission to download. Some sites require downloading first.</p><input id="url" type="url" placeholder="https://…">'+item('download',Download,'Import'));break
 case 'download':await download($('#url').value.trim());break
 case 'file':dialog.close();$('#file').click();break
 case 'day':sheet(id,'<h3>'+time(total(id))+' read</h3>'+Object.entries(log[id]||{}).map(([i,s])=>'<p>'+e(book(i)?.title||'Removed book')+' · '+time(s)+'</p>').join(''));break
 case 'read':await openBook(book(id));break
 case 'more':details(book(id));break
 case 'edit':sheet('Book details',['title','author','folder'].map(t=>'<label>'+t+'<input id="'+t+'" maxlength="160" value="'+e(b[t])+'"></label>').join('')+item('update',Check,'Save changes'));break
 case 'update':for(let t of ['title','author','folder'])b[t]=$('#'+t).value.trim();b.title||='Untitled';save();draw();dialog.close();break
 case 'covers':await covers();break
 case 'picture':dialog.close();$('#picture').click();break
 case 'cover':await changeCover(await (await request('https://covers.openlibrary.org/b/id/'+id+'-L.jpg')).blob());break
 case 'remove':sheet('Remove book?','<p>This removes the local copy of '+e(b.title)+' and its bookmarks.</p>'+item('delete',Trash2,'Remove this book')+item('close',X,'Cancel'));break
 case 'delete':books=books.filter(x=>x!==b);save();for(let s of ['','text','cover'])await del(b.id+s);dialog.close();draw();break
 case 'convert':sheet('PDF to EPUB','<p>Keep the PDF and add a reflowable text version. Tables, images and complex layouts may be lost. English OCR can take several minutes.</p>'+item('run:text',Book,'Extract text')+item('run:ocr',ScanText,'Use OCR on image-only pages'));break
 case 'run':{
 let d=await pdf(await get(b.id))
 try{let txt=await convert(d,(i,n)=>sheet('Converting…','<p>Page '+i+' of '+n+'</p>'),id==='ocr')
 await set(b.id+'text',txt);b.converted=true;b.original=false;save();sheet('Converted','<p>'+e(txt.slice(0,260))+'…</p>'+item('read:'+b.id,BookOpen,'Read now')+item('export',Download,'Save EPUB'))}finally{await d.destroy()}break}
 case 'switch':b.original=!b.original;save();await openBook(b);break
 case 'export':saveFile(epub(b,await get(b.id+'text')));break
 case 'exit':exit();break
 case 'bookmark':{let m=active.marks.findIndex(p=>Math.abs(p-active.pos)<.0001);if(m===-1)active.marks.push(active.pos);else active.marks.splice(m,1);save();menu();toast(m===-1?'Bookmark added':'Bookmark removed');break}
 case 'prefs':options(true);break
 case 'stats':tick();sheet(active.title,'<h3>'+active.progress+'% complete</h3><p>Session · '+time(session)+'<br>Total · '+time(active.time)+'</p>'+item('contents',Bookmark,'Bookmarks & chapters')+item('notes',PenLine,'Highlights & notes')+item('prefs',Settings,'Reading preferences')+(!content?item('direction',ArrowRight,active.rtl?'Switch to left-to-right':'Switch to right-to-left'):'')+(content?item('find',Search,'Search in book'):''));break
 case 'notes':showNotes();break
 case 'saveNote':{
 let q=$('#quote')?.value.trim()||'',note=$('#note').value.trim()
 if(!note&&!q)break
 let off=q?content.indexOf(q,Math.max(0,Math.floor(active.pos*content.length)-4000)):-1
 if(q&&off<0)off=content.indexOf(q)
 if(q&&off<0){$('#noteError').textContent='Enter an exact phrase from the book.';break}
 let pos=q?locate(off):active.pos
 ;(active.notes??=[]).push({note,q,off,pos});save();paintHighlights();showNotes();break}
 case 'deleteNote':active.notes.splice(+id,1);save();paintHighlights();showNotes();break
 case 'direction':active.rtl=!active.rtl;save();dialog.close();break
 case 'contents':sheet('Bookmarks & chapters',active.marks.map(p=>item('jump:'+p,Bookmark,Math.round(p*100)+'%')).join('')+(active.chapters||[]).map(([t,o])=>item('jump:'+locate(o),Book,e(t))).join('')+'<p class="mut">Tap the bookmark icon to save a page.</p>');break
 case 'find':sheet('Find text','<input id="phrase" placeholder="Word or phrase">'+item('matches',Search,'Find')+'<div id="matches"></div>');break
 case 'matches':{let q=$('#phrase').value.toLowerCase().trim(),txt=content.toLowerCase(),i=-1,s='';if(q)for(let n=0;n<25;n++){i=txt.indexOf(q,i+1);if(i<0)break;s+=item('jump:'+locate(i),Search,e(content.slice(Math.max(i-18,0),i+50)))}$('#matches').innerHTML=s||'No matches';break}
 case 'jump':dialog.close();jump(+id);controls.hidden=true;break
 }}
function locate(i){let w=$('.words'),r=new Range();r.setStart(w.firstChild,Math.min(i,content.length));r.collapse(true);let box=r.getBoundingClientRect();return scrolling?(box.y-w.getBoundingClientRect().y+w.scrollTop)/Math.max(1,w.scrollHeight-w.clientHeight):Math.floor((box.x+w.scrollLeft)/innerWidth)/Math.max(1,num-1)}
async function changeCover(file){
 let bitmap=await createImageBitmap(file),c=document.createElement('canvas');c.width=420;c.height=Math.min(900,420*bitmap.height/bitmap.width);c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();picked.img=c.toDataURL('image/jpeg',.89);await set(picked.id+'cover',picked.img);draw();dialog.close()
}
document.onclick=ev=>{let target=ev.target.closest('[data-a]');if(target){ev.preventDefault();action(target.dataset.a).catch(fail)}}
document.onchange=ev=>{
 let t=ev.target,k=t.dataset.key
 if(k){opt[k]=t.type==='checkbox'?t.checked:t.type==='range'||k==='goal'?+t.value:t.value;save();theme();if(active)layout().catch(fail);else draw()}
 if(t.id==='seek')jump(+t.value/Math.max(1,num-1))
 if(t.id==='file'){let files=Array.from(t.files);t.value='';(async()=>{for(let f of files)await add(f)})().catch(fail)}
 if(t.id==='picture'&&t.files[0]){changeCover(t.files[0]).catch(fail);t.value=''}
}
function showNotes(){
 sheet('Highlights & notes',(content?'<input id="quote" maxlength="280" placeholder="Exact phrase to highlight (optional)">':'')+'<input id="note" maxlength="500" placeholder="Add a note here"><small id="noteError"></small>'+item('saveNote',PenLine,'Save')+(active.notes||[]).map((n,i)=>'<div class="row">'+item('jump:'+n.pos,Bookmark,e([n.q,n.note].filter(Boolean).join(' — ')))+circle('deleteNote:'+i,Trash2,'Delete note')+'</div>').join(''))
}
function paintHighlights(){
 if(!CSS.highlights)return
 let ranges=[]
 if(content)for(let n of active.notes||[]){if(!n.q||n.off+n.q.length>content.length)continue
 let r=new Range(),node=$('.words').firstChild;r.setStart(node,n.off);r.setEnd(node,n.off+n.q.length);ranges.push(r)}
 CSS.highlights.set('quotes',new Highlight(...ranges))
}
start().catch(fail)





