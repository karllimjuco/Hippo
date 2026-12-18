import * as tools from './reader-tools.js'
import {insights} from './insights.js'
import {pack,unpack,deliver} from './vault.js'
import {mascot} from './mascot.js'
import {createFocus} from './focus.js'
import {companion} from './tamus.js'
import * as dex from './dex.js'
import {prepareFold,shouldTurn,beginFold,paperSound,tint} from './turn.js'
import {commons,gallery} from './online.js'
import {art} from './art.js'
import {get,set,del} from 'idb-keyval'
import {createElement,BookOpen,Library,ChartNoAxesColumn,Search,Ellipsis,ArrowDownWideNarrow,Plus,FilePlus,Link,Image,Download,Trash2,X,ChevronLeft,Bookmark,Clock,Settings,Sun,Moon,Book,Check,PenLine,Folder,ArrowRight,Spade,KeyRound,Leaf,AlignLeft,Glasses,ScanText,CloudDownload} from 'lucide'
import {esc as e,parse,data,pdf,render,convert,archive,images,pic,epub} from './formats'
const $=s=>document.querySelector(s),main=$('main'),nav=$('nav'),dialog=$('dialog'),reader=$('#reader'),page=$('#page'),controls=$('#controls'),touch=$('#touch')
const icon=i=>createElement(i).outerHTML,button=(a,i,t='',cls='',name='')=>'<button class="'+cls+'" data-a="'+e(a)+'" aria-label="'+e(name||t||a.split(':')[0])+'">'+(i?icon(i):'')+t+'</button>',item=(a,i,t)=>button(a,i,t,'item'),circle=(a,i,name)=>button(a,i,'','circle',name)
const read=(k,d)=>JSON.parse(localStorage.getItem(k)||'null')??d,write=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
let books=read('books',null),log=read('log',{}),opt={autoDark:false,volume:false,crop:false,double:'Zoom',color:0,ambience:'Off',tamus:'Sometimes',mode:'glass',dark:false,sort:'Recent',size:19,margin:25,spacing:1.65,font:'Lora',paper:'Ivory',turn:'Curl',haptic:true,rustle:true,grain:12,align:'left',goal:20,...read('opt',{})}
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
const tamus=companion({read,write,button,esc:e,closeIcon:X,day:date})
const focus=createFocus({read,write,date,ago,sheet,dialog,reader,controls,button,opt,getBook:()=>active,resetIdle:()=>{last=stamp=Date.now()}})
async function start(){
 if(!books){books=[]
 for(let [id,title,author] of [['alice','Alice’s Adventures in Wonderland','Lewis Carroll'],['holmes','The Adventures of Sherlock Holmes','Arthur Conan Doyle'],['pride','Pride and Prejudice','Jane Austen'],['whale','Moby-Dick','Herman Melville']]){
 let txt=(await (await fetch('/samples/'+id+'.txt')).text()).replaceAll('\r','')
 let offset=id==='pride'?txt.indexOf('Chapter I.]'):id==='whale'?txt.lastIndexOf('CHAPTER 1. Loomings.'):txt.search(id==='alice'?/^CHAPTER I\.$/m:/^I\. A SCANDAL/m)
 let text=txt.slice(offset).replaceAll('.]', '.').replace(/([^\n])\n(?=[^\n])/g,'$1 ').replace(/\n{3,}/g,'\n\n')
 await set(id+'text',text);books.push({id,title,author,kind:'txt',pos:0,time:0,progress:0,marks:[],added:0,chapters:Array.from(text.matchAll(/^(?:CHAPTER |Chapter )?[IVX0-9L]+\.(?: [^\n]{3,65})?$/gm),m=>[m[0],m.index])})
 }save()}
 for(let font of opt.fonts||[])try{await tools.fontLoad(font,await get(font))}catch{opt.font='Lora'}
 for(let b of books)b.img=await get(b.id+'cover')||b.remoteCover||art(b.id)
 draw()
}
function theme(){document.body.className=opt.mode==='ink'?'ink':night()?'dark':'';document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.body).getPropertyValue('--bg').trim()}
function tabs(list,chosen,key){return '<div class="tabs">'+list.map(t=>button(key+':'+t,null,t,chosen===t?'active':'')).join('')+'</div>'}
function cover(b){
 let colors=b.id==='alice'?['#397263','#0d3733']:b.id==='holmes'?['#b24524','#521912']:['#3f628b','#101f39']
 return b.img?'<img alt="'+e(b.title)+'" src="'+e(b.img)+'">':'<div class="generated" style="background:linear-gradient(157deg,'+colors+')">'+e(b.title.slice(0,55))+icon(b.id==='alice'?Spade:b.id==='holmes'?KeyRound:Leaf)+'<span>'+e(b.author.slice(0,32))+'</span></div>'
}
function grid(list){list=bundle(list);return '<div class="grid">'+list.map(b=>'<div class="book">'+button('read:'+b.id,null,cover(b),'cover',b.title)+'<footer>'+(b.series?'Ch. '+e(b.label)+' · ':'')+b.progress+'%'+button((b.series?'shelf:':'more:')+b.id,Ellipsis,'','','Options for '+b.title)+'</footer></div>').join('')+'</div>'+(list.length?'':'<p class="mut">No books here yet.</p>'+button('add',Plus,'Add a book','primary'))}
function draw(){
 theme();nav.innerHTML=['Home','Library','Activity','Search'].map((t,i)=>button('tab:'+t,[BookOpen,Library,ChartNoAxesColumn,Search][i],t,tab===t?'selected':'')).join('')
 let list=books.slice().sort((a,b)=>opt.sort==='Title'?a.title.localeCompare(b.title):opt.sort==='Progress'?b.progress-a.progress:(b.last||b.added)-(a.last||a.added))
 let html='<header><h1>'+tab+'</h1><div class="row">'+(tab==='Library'?circle('sort',ArrowDownWideNarrow,'Sort and filter'):'')+(tab==='Activity'?'':circle('add',Plus,'Add book'))+circle('settings',Ellipsis,'Settings')+'</div></header>'
 if(tab==='Home')html+='<div class="quick">'+button('rooms',Sun,'Reading Rooms')+button('wrapped',ChartNoAxesColumn,'Wrapped')+'</div>'
 if(tab==='Library'&&book(read('resumeBook','')))html+='<div class="row">'+item('recover',BookOpen,'Resume '+e(book(read('resumeBook','')).title))+circle('ignoreRecovery',X,'Dismiss')+'</div>'
 html+=tamus.render({tab,books,opt,seconds:total(date())})
 if(tab==='Library'&&!read('guideSeen',false))html+=button('intro',Glasses,'Explore Hippo','guide')
 if(tab==='Library')html+=(filter?button('clear',X,e(filter)):'')+grid(list.filter(b=>!filter||(filter==='Reading'?b.progress<100&&b.last:filter==='Finished'?b.progress===100:b.folder===filter)))
 if(tab==='Home'){
 const current=bundle(books.filter(b=>b.last&&b.progress<100).sort((a,b)=>b.last-a.last)).slice(0,2)
 const recent=bundle(books.slice().sort((a,b)=>b.added-a.added)).filter(b=>!current.some(x=>x.id===b.id||(b.series&&x.series===b.series))).slice(0,4)
 html+='<div class="panel"><div class="row"><div><small>Today’s reading</small><h2>'+time(total(date()))+' / '+opt.goal+'m</h2></div>'+circle('tab:Activity',ArrowRight,'Activity')+'</div><progress style="width:100%;accent-color:var(--accent)" max="'+opt.goal*60+'" value="'+total(date())+'"></progress></div>'
 if(current.length)html+='<h2>Continue reading</h2>'+grid(current)
 if(recent.length||!current.length)html+='<h2>Recently added</h2>'+grid(recent)
 }
 if(tab==='Activity')html+=activity()+stats.panel(books,log)+focus.stats()
 if(tab==='Search')html+=tabs(['Library','PDFs','Classics','Manga'],searchMode,'source')+'<form id="search" class="row"><input aria-label="Search titles" placeholder="Title or author" value="'+e(query)+'">'+circle('submit',Search,'Search')+'</form><div id="results">'+(searchMode==='Library'?grid(list.filter(b=>(b.title+' '+b.author).toLowerCase().includes(query.toLowerCase()))):(searchMode==='Manga'?item('gallery',Download,'Hokusai Manga · historic prints'):'')+'<p class="mut">'+(searchMode==='PDFs'?'Search public domain PDF scans on Wikimedia Commons.':searchMode==='Manga'?'Search MangaDex to read online. Pages stream from MangaDex@Home.':'Search Project Gutenberg via Gutendex for downloadable classics.')+'</p>')+'</div>'
 main.innerHTML=html
 if($('#search'))$('#search').onsubmit=ev=>{ev.preventDefault();search().catch(fail)}
 if($('.scroll'))$('.scroll').scrollLeft=9999
}
function activity(){
 let colors=['var(--line)','#b7ddc0','#74bf8d','#329262','#11573a'],days=Array.from({length:365+((new Date().getDay()+6)%7)},(_,i)=>ago(364+(new Date().getDay()+6)%7-i))
 let sum=Object.keys(log).reduce((a,d)=>a+total(d),0),streak=0
 while(total(ago(streak)))streak++
 let week=days.slice(-7),max=Math.max(1,...week.map(total))
 const cells=days.map(d=>'<button data-a="day:'+d+'" aria-label="'+d+' '+time(total(d))+'" style="background:'+colors[total(d)===0?0:total(d)<600?1:total(d)<1800?2:total(d)<3600?3:4]+'"></button>').join('')
 return '<div class="summary"><small>Today</small><strong>'+time(total(date()))+'</strong><progress max="'+opt.goal*60+'" value="'+total(date())+'"></progress><small>'+opt.goal+' min goal</small></div><div class="row"><h3>Last 7 days</h3><b>'+time(week.reduce((s,d)=>s+total(d),0))+'</b></div><div class="bars">'+week.map(d=>'<button data-a="day:'+d+'" aria-label="'+d+' '+time(total(d))+'" style="height:'+Math.max(4,total(d)/max*100)+'%"><small>'+new Date(d+'T12:00').toLocaleDateString("en",{weekday:"short"})+'</small></button>').join('')+'</div><div class="row"><h3>Reading days</h3><small>'+streak+' day streak</small></div><div class="scroll"><div class="heat">'+cells+'</div></div><small class="legend">Less '+colors.map(c=>'<i class="sq" style="background:'+c+'"></i>').join('')+' More</small><details><summary>All time · '+time(sum)+'</summary>'+books.filter(b=>b.time).map(b=>item('more:'+b.id,Book,e(b.title)+' · '+time(b.time))).join('')+'</details>'
}
function formatName(b){return b.kind==='pdf'&&b.converted&&!b.original?'EPUB · reflowable':b.kind.toUpperCase()}
function details(b){
 picked=b;sheet(b.title,'<small>'+e(b.author)+' · '+formatName(b)+'</small><div class="panel"><strong>'+b.progress+'% complete</strong><p>'+time(b.time)+' read'+(b.progress>2&&b.progress<100?' · ~'+time(b.time*(100-b.progress)/b.progress)+' left':'')+(b.progress>2&&b.progress<100&&b.time>120?' · est. '+new Date(Date.now()+Math.ceil((b.time*(100-b.progress)/b.progress)/Math.max(60,Array.from({length:7},(_,i)=>total(ago(i))).reduce((a,v)=>a+v,0)/7))*86400000).toLocaleDateString():'')+'</p></div>'+item('read:'+b.id,BookOpen,'Read')+(b.chapter?item('browseChapters',Book,'MangaDex · '+e(b.groups))+(b.offline?item('removeChapter',Trash2,'Remove offline pages'):item('offline',Download,'Save offline')):'')+item('covers',Image,'Find a cover online')+item('picture',Image,'Choose cover from device')+item('edit',PenLine,'Edit details & collection')+(b.kind==='pdf'?item('convert',ScanText,'Convert to EPUB')+(b.converted?item('switch',Book,b.original?'Read converted text':'Read original PDF'):''):'')+((b.converted||b.kind==='txt')?item('export',Download,'Save EPUB'):'')+item('remove',Trash2,'Remove from library'))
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
 await catalog(query,el)
 }}
let matches=[],series,chapters=[],language='en',offset=0,fetchId=0
async function catalog(q,el){
 matches=await dex.lookup(q)
 el.innerHTML='<p class="mut">MangaDex · '+matches.length+' results</p>'+matches.map((m,i)=>button('series:'+i,null,(m.img?'<img loading="lazy" alt="" src="'+e(m.img)+'">':'')+'<span>'+e(m.title)+'<br><small>'+e(m.author)+'</small></span>','item')).join('')+item('file',FilePlus,'Import CBZ or PDF')
}
async function listChapters(m,start=0){
 series=m;offset=start;let token=++fetchId
 sheet(m.title,'<p>Loading MangaDex chapters…</p>')
 const data=await dex.feed(m.series,language,start)
 if(token!==fetchId||!dialog.open)return
 chapters=data.items
 sheet(m.title,'<label>MangaDex<select id="lang">'+Object.entries({en:'English',tl:'Filipino',es:'Spanish','es-la':'Latin American Spanish',fr:'French','pt-br':'Brazilian Portuguese',ja:'Japanese',id:'Indonesian'}).map(([v,t])=>'<option value="'+v+'" '+(v===language?'selected':'')+'>'+t+'</option>').join('')+'</select></label><p class="mut">'+(data.total?data.total+' releases · Choose a translation':'No readable chapters in this language.')+'</p>'+chapters.map((c,i)=>item('chapter:'+i,BookOpen,'<span>Ch. '+e(c.label)+'<br><small>'+e(c.groups)+'</small></span>')).join('')+'<div class="row">'+(start?button('batch:'+(start-60),null,'Previous'):'')+(start+60<data.total?button('batch:'+(start+60),null,'More chapters'):'')+'</div>')
 $('#lang').onchange=ev=>{language=ev.target.value;listChapters(m).catch(fail)}
}
async function readChapter(c,m=series){
 let b=book('md-'+c.chapter)
 if(!b){
 b={id:'md-'+c.chapter,kind:'manga',series:m.series,seriesTitle:m.title,title:m.title+' · Ch. '+c.label,author:m.author,remoteCover:m.img,img:m.img,...c,lang:language,offset,rtl:true,time:0,marks:[],pos:0,progress:0,added:Date.now()}
 }
 await openBook(b)
 if(active===b&&!books.includes(b)){books.unshift(b);save()}
}
const parentSeries=b=>({series:b.series,title:b.seriesTitle,author:b.author,img:b.remoteCover})
async function nextChapter(b){
 if(b.label){const saved=genres().find(x=>x.series===b.series&&x.lang===b.lang&&x.offline&&Number(x.label)===Number(b.label)+1);if(saved)return openBook(saved)}
 language=b.lang;series=parentSeries(b);offset=b.offset
 let list=(await dex.feed(b.series,language,offset)).items
 let i=list.findIndex(c=>c.chapter===b.chapter)
 if(i<0)return listChapters(series,offset)
 let next=list.slice(i+1).find(c=>c.label!==b.label)
 if(!next){offset+=60;next=(await dex.feed(b.series,language,offset)).items.find(c=>c.label!==b.label)}
 if(next)return readChapter(next)
 toast('No further chapters in this language.')
}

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
 sheet(readerMode?'Reading preferences':'Hippo settings',tabs(['Liquid Glass','E Ink'],opt.mode==='ink'?'E Ink':'Liquid Glass','mode')+item('rooms',Sun,'Reading Rooms')+item('tools',Settings,'Tools & library')+choose('tamus','Tamus visits',['Sometimes','Rarely','Off'])+check('autoDark','Follow system theme')+check('dark','Dark appearance')+check('volume','Volume keys turn pages')+check('crop','Crop PDF margins')+choose('double','Double tap',['Zoom','Bookmark','Next page','Controls','Off'])+choose('paper','Paper',['Ivory','Cotton','Vintage','Newsprint','Sepia','Midnight','OLED'])+range('grain','Paper grain',0,45)+choose('font','Typeface',['Lora','Inter','Georgia','monospace',...(opt.fonts||[])])+range('size','Text size',14,36)+range('margin','Margins',12,55)+range('spacing','Line spacing',1.2,2.2,.05)+choose('align','Alignment',['left','justify'])+choose('turn','Page turn',['Curl','Slide','Fade','Instant','Scroll'])+check('haptic','Page haptics')+check('rustle','Page-turn sound')+choose('goal','Daily goal (min)',[5,10,15,20,30,45,60,90])+'<p class="mut">E Ink uses grayscale and instant turns. Reading time pauses after 3 idle minutes. Books and stats stay on this device.</p>'+item('close',Check,'Done'))
}
function saveFile(bytes){
 let blob=new Blob([bytes],{type:'application/epub+zip'})
 if(window.HippoNative)data(blob).then(url=>HippoNative.exportBook(url.split(',')[1]))
 else{let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=picked.title+'.epub';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)}
}

let scrolling=false,drag,flip,turning=false,audio
function tick(){
 let now=Date.now()
 if(active&&!document.hidden&&!dialog.open&&!focus.onBreak()&&(focus.working()||now-last<180000)&&stamp){
 let s=Math.min((now-stamp)/1000,3);if(s>0){session+=s;active.time+=s;stats.tick(active,s,session);let d=log[date()]??={};d[active.id]=(d[active.id]||0)+s}
 }stamp=now
}
setInterval(()=>{if(active){tick();save()}},3000)
document.addEventListener('visibilitychange',()=>{stamp=last=Date.now();if(active)save()})
document.addEventListener('pointerdown',()=>{if(active){tick();last=Date.now()}})
async function openBook(b){
 tamus.dismiss()
 let rect=Array.from(document.querySelectorAll('.cover')).find(n=>n.dataset.a==='read:'+b.id)?.getBoundingClientRect();tools.roomSound(opt,true)
 dialog.close();toast('Opening…')
 let text=await get(b.id+'text'),file=await get(b.id)
 content=b.original?'':text
 if(!content){
 if(b.chapter){localPages=b.offline?await get(b.id+'pages'):null;try{if(!localPages)await dex.connect(b)}finally{toast('')}}else if(b.kind==='pdf')doc=await pdf(file)
 else{z=await archive(file);keys=images(z)}
 }
 active=b;b.last=last=stamp=Date.now();session=0;toast('');reader.hidden=false;main.hidden=nav.hidden=controls.hidden=true
 try{await document.fonts.load('19px Lora');await layout();if(opt.mode!=='ink'&&rect?.width)tools.openTransition(rect,reader);focus.update();write('resumeBook',b.id);window.HippoNative?.volume(!!opt.volume);widget();if(b.chapter)toast('MangaDex · '+b.groups+' · Swipe right to advance',2400)}catch(err){exit();throw err}
}
function position(){
 if(!active)return
 active.pos=num===1?0:index/(num-1);active.progress=num===1?100:active.pos>=1?100:Math.min(99,Math.max(index?1:0,Math.round(active.pos*100)))
}
function stylePage(){
 let [paper,text]=opt.mode==='ink'?['#efefe9','#161616']:{Ivory:['#fbf6e9','#2a261e'],Cotton:['#fff','#212121'],Vintage:['#e2c699','#442919'],Newsprint:['#d7d8d4','#171816'],Sepia:['#eedabd','#5f3f2b'],Midnight:['#23242b','#dfdce2'],OLED:['#000','#ddd']}[opt.autoDark&&systemDark.matches?'Midnight':opt.paper]
 let grain=document.createElement('canvas');grain.width=grain.height=120;let ctx=grain.getContext('2d'),pixels=ctx.createImageData(120,120)
 for(let i=0;i<pixels.data.length;i+=4){let c=Math.random()>.5?255:0;pixels.data.set([c,c,c,Math.random()*opt.grain],i)}
 ctx.putImageData(pixels,0,0)
 for(let [k,v] of Object.entries({paper,text,grain:'url('+grain.toDataURL()+')',size:opt.size+'px',font:opt.font,margin:opt.margin+'px',spacing:opt.spacing,align:opt.align}))reader.style.setProperty('--'+k,v)
}
async function layout(){
 if(!active)return
 clearPreview();cancelAll();stylePage();scrolling=!!content&&opt.turn==='Scroll'&&opt.mode!=='ink'
 touch.hidden=scrolling;reader.style.touchAction=scrolling?'pan-y':'none';page.innerHTML=''
 if(content){
 let words=document.createElement('div');words.className='words';words.textContent=content;page.append(words);paintHighlights()
 if(scrolling){words.style.cssText='column-width:auto;overflow:auto;touch-action:pan-y';num=1+Math.ceil((words.scrollHeight-words.clientHeight)/words.clientHeight)
 words.onscroll=()=>{if(!active)return;last=Date.now();active.pos=words.scrollTop/Math.max(1,words.scrollHeight-words.clientHeight);active.progress=active.pos>=1?100:Math.min(99,Math.max(index?1:0,Math.round(active.pos*100)));index=Math.round(active.pos*(num-1))};words.onclick=()=>{if(getSelection().isCollapsed)toggle()};words.onpointerup=()=>setTimeout(()=>{let sel=getSelection();if(sel.rangeCount&&!sel.isCollapsed&&sel.anchorNode===words.firstChild){selection={q:sel.toString().slice(0,2000),off:sel.getRangeAt(0).startOffset,pos:active.pos};showChoice(innerWidth/2,innerHeight/2)}},100)}
 else num=Math.max(1,Math.round((words.scrollWidth+2*opt.margin)/innerWidth))
 }else num=active.count
 index=Math.round(active.pos*(num-1));await show(index);if(!controls.hidden)menu()
}
// Retain a single paginated text layout across turns. Visibility keeps the
// columns laid out without exposing a duplicate book to assistive technology.
let textPreview,preparedInk,nextPdf,warmFrame=0,warmIdle=0
function clearPreview(){
 cancelAnimationFrame(warmFrame)
 if(warmIdle)window.cancelIdleCallback?.(warmIdle)
 textPreview?.parentNode?.remove()
 nextPdf=textPreview=preparedInk=null
}
function textLayer(){
 if(textPreview)return textPreview
 const stage=document.createElement('div'),under=document.createElement('div')
 stage.className='foldStage';stage.style.visibility='hidden';stage.setAttribute('aria-hidden','true')
 under.className='under'
 const copy=page.querySelector('.words').cloneNode(true)
 copy.className='turnText'
 under.append(copy);stage.append(under);page.before(stage)
 return textPreview=under
}
async function show(i,preview){
 nextPdf=preparedInk=null
 const expected=version+1
 await displayPage(i,preview)
 if(version!==expected||!active||effect()!=='Curl'||scrolling)return
 // Wait until the current page has painted and the previous fold is gone.
 function warm(){
  if(version!==expected||!active||flip||closingFold||zoom!==1||selection||drag||reader.hidden)return
  if(content)textLayer().firstChild.scrollLeft=Math.min(num-1,i+1)*innerWidth
  preparedInk=prepareFold(page)
  // Only pre-render a local PDF neighbor. Never fetch online chapters speculatively.
  if(doc&&!content&&i+1<num)nextPdf={index:i+1,image:paintPdf(i+1).catch(()=>null)}
 }
 warmFrame=requestAnimationFrame(function afterReveal(){
  if(version!==expected)return
  // Hit testing text during the cover reveal misses lines outside its clip.
  if(reader.getAnimations().some(a=>a.playState==='running')){
   warmFrame=requestAnimationFrame(afterReveal);return
  }
  if(window.requestIdleCallback)warmIdle=requestIdleCallback(warm,{timeout:350})
  else warmFrame=requestAnimationFrame(warm)
 })
}
async function displayPage(i,preview){
 let v=++version
 if(content){
 let w=$('#page .words')
 if(scrolling)w.scrollTop=active.pos*(w.scrollHeight-w.clientHeight)
 else w.scrollLeft=i*innerWidth
 }else if(doc){
 let canvas=preview||await paintPdf(i);if(v===version){page.replaceChildren(canvas);restoreAreas(i);pdfWords(canvas,doc,i).catch(()=>{})}
 }else{
 if(preview){page.replaceChildren(preview);restoreAreas(i);return}
 let img=new window.Image(),url=URL.createObjectURL(active.chapter?await chapterPage(active,i):pic(z,keys[i]));img.src=url
 try{await img.decode();if(v===version){page.replaceChildren(img);restoreAreas(i)}}finally{URL.revokeObjectURL(url)}
 }}
function menu(){
 controls.hidden=false
 controls.innerHTML='<div class="bar">'+button('exit',ChevronLeft,'','','Library')+button(active.chapter?'browseChapters':'contents',AlignLeft,'','','Contents')+button('bookmark',Bookmark,active.marks.some(m=>Math.abs(m-active.pos)<.0001)?'✓':'','','Bookmark')+button('prefs',null,'Aa')+button('notes',PenLine,'','','Highlights and notes')+button('stats',Ellipsis,'','','Reading details')+'</div><div class="bar bottom"><small>'+(active.chapter?'MangaDex · Ch. '+e(active.label):formatName(active))+'</small><span>'+(index+1)+' / '+num+'</span><span>'+active.progress+'%</span><input aria-label="Reading progress" type="range" min="0" max="'+(num-1)+'" value="'+index+'" id="seek"></div>'
}
function toggle(){if(!controls.hidden)controls.hidden=true;else menu()}
function exit(){
 if(!active)return;clearPreview();touch.onpointercancel();tick();focus.leave();localStorage.removeItem('resumeBook');localPages=null;tools.roomSound(opt,false);window.HippoNative?.volume(false);active.closedAt=active.pos;if(active.progress===100&&active.pos>=1&&!active.finished)active.finished=date();widget();tamus.finish(active,session);save();active=null;version++;drag=null;flip?.remove();flip=null;reader.hidden=true;main.hidden=nav.hidden=false;dex.disconnect();doc?.destroy();doc=z=keys=content=null;page.innerHTML='';draw()
}
function prepareSound(){
 if(!opt.rustle)return
 try{audio??=new AudioContext();audio.resume().catch(()=>{})}catch{}
}
function feedback(velocity){
 if(opt.haptic){if(window.HippoNative)HippoNative.pulse();else navigator.vibrate?.(9)}
 if(opt.rustle&&audio)paperSound(audio,velocity?clamp(.88+Math.abs(velocity)*.36,.88,1.65):1)
}
function jump(p){
 active.pos=Math.max(0,Math.min(1,p));index=Math.round(active.pos*(num-1));active.progress=Math.round(active.pos*100);show(index).catch(fail);save();if(!controls.hidden)menu()
}
function effect(){return opt.mode==='ink'||matchMedia('(prefers-reduced-motion:reduce)').matches?'Instant':opt.turn}
const target=d=>index+d*(active.rtl?-1:1)
function lift(d,y,x){
 let dest=target(d)
 if(dest<0||dest>=num||effect()!=='Curl')return
 const under=content?textLayer():document.createElement('div');under.className='under'
 settlePinch();flip=beginFold(page,under,d,y,x,preparedInk)
 if(content){
 under.firstChild.scrollLeft=dest*innerWidth
 }else{
  // Share one render between the moving preview and the final page.
  flip.preview=(async()=>{
   if(doc)return nextPdf?.index===dest?nextPdf.image:paintPdf(dest)
   const blob=active.chapter?await chapterPage(active,dest):pic(z,keys[dest])
   const img=new window.Image(),url=URL.createObjectURL(blob)
   try{img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}
  })().then(node=>{if(node&&under.isConnected)under.append(node);return node}).catch(()=>null)
 }
}
async function turn(d,y=innerHeight/2,velocity=0){
 if(!active||turning||zoom>1||selection)return
 const epoch=turnSession
 let dest=target(d)
 if(active.chapter&&dest>=num){let following=genres().filter(x=>x.series===active.series&&x.lang===active.lang&&Number(x.label)>Number(active.label)&&x.offline).sort((a,b)=>Number(a.label)-Number(b.label))[0];if(following&&Number(following.label)===Number(active.label)+1){exit();return openBook(following)}sheet('Chapter complete',item('nextChapter',ArrowRight,'Next chapter')+item('browseChapters',Book,'All chapters'));return}
 if(dest<0||dest>=num){toast(dest<0?'Beginning of book':'End of book');return}
 turning=true;controls.hidden=true
 try{
 let mode=effect()
 if(flip&&flip.d!==d){flip.remove();flip=null}
 feedback(velocity)
 if(mode==='Curl'){
 if(!flip)lift(d,y)
 await flip.finish(true,velocity)
 }else if(mode==='Slide'||mode==='Fade')await page.animate([{opacity:1},{opacity:0,transform:mode==='Slide'?'translateX('+(-d*32)+'%)':'none'}],{duration:135}).finished
 if(!active||epoch!==turnSession)return
 const preview=await flip?.preview
 if(!active||epoch!==turnSession)return
 await show(dest,preview);if(!active||epoch!==turnSession)return;if(dest>index)focus.forward();let prev=active.pos;index=dest;position();stats.progress(active,content,prev,num);save();widget()
 if(mode!=='Instant'&&mode!=='Curl')page.animate([{opacity:.62},{opacity:1}],{duration:140})
 }catch(err){if(active)fail(err)}finally{if(epoch===turnSession){flip?.remove();flip=null;turning=false}}
}
let hold,selection
function offsetAt(x,y){
 touch.style.pointerEvents='none'
 const r=document.caretRangeFromPoint(x,y)
 touch.style.pointerEvents=''
 return r?.startContainer===$('#page .words')?.firstChild?r.startOffset:null
}
function mediaRect(){
 let m=page.querySelector('canvas,img');if(!m)return
 let w=m.naturalWidth||m.width,h=m.naturalHeight||m.height,fit=Math.min(innerWidth/w,innerHeight/h)
 let [cx,cy,cw,ch]=m.crop||[0,0,1,1]
 return {x:(innerWidth-w*fit)/2-cx*w*fit/cw,y:(innerHeight-h*fit)/2-cy*h*fit/ch,w:w*fit/cw,h:h*fit/ch}
}
function markArea(n,temp=false){
 let box=mediaRect();if(!box)return
 let [x,y,w,h]=n.area,el=document.createElement('div')
 el.className=temp?'mark preview':'mark'
 el.style.cssText='left:'+(box.x+box.w*x)+'px;top:'+(box.y+box.h*y)+'px;width:'+box.w*w+'px;height:'+box.h*h+'px'
 if(!temp)el.classList.add('c'+(n.color||0));page.append(el)
}
function restoreAreas(i){
 if(content)return
 page.querySelectorAll('.mark').forEach(el=>el.remove())
 for(let n of active.notes||[])if(n.page===i){if(n.area)markArea(n);if(n.boxes)for(let area of n.boxes)markArea({area,color:n.color})}
}
function selectTo(x,y){
 if(selection.pdfStart!=null){
  let end=pdfHit(x,y,true),a=selection.pdfStart
  let words=page.querySelector('canvas').wordMap.slice(Math.min(a,end),Math.max(a,end)+1).slice(0,250)
  selection.q=words.map(w=>w.q).join(' ');tools.magnify(x,y,selection.q);selection.boxes=words.map(w=>w.area)
  page.querySelectorAll('.preview').forEach(m=>m.remove())
  for(let area of selection.boxes)markArea({area},true)
  return
 }
 if(content){
 let end=offsetAt(x,y)??selection.start
 let a=Math.min(end,selection.start),b=Math.max(selection.end,end)
 if(b-a>2000)return
 selection.off=a;selection.q=content.slice(a,b)
 let r=new Range(),node=$('#page .words').firstChild;r.setStart(node,a);r.setEnd(node,b)
 let s=getSelection();s.removeAllRanges();s.addRange(r);tools.magnify(x,y,selection.q)
 }else{
 const box=mediaRect();if(!box)return
 let a=Math.max(0,Math.min(drag[0],x)-box.x),b=Math.max(0,Math.min(drag[1],y)-box.y)
 selection.area=[a/box.w,b/box.h,Math.min(box.w-a,Math.max(30,Math.abs(x-drag[0])))/box.w,Math.min(box.h-b,Math.max(17,Math.abs(y-drag[1])))/box.h]
 $('.preview')?.remove();markArea(selection,true)
 }}
function startSelection(){
 if(!active||!drag||flip)return
 if(zoom===1&&(drag[0]<20||drag[0]>innerWidth-20)&&effect()==='Curl'){lift(drag[0]<32?-1:1,drag[1],drag[0]);flip?.move(24,drag[1]);return}
 let [x,y]=drag
 if(content){
 let o=offsetAt(x,y);if(o==null)return
 let a=o,b=o;while(a>0&&!/\s/.test(content[a-1]))a--;while(b<content.length&&!/\s/.test(content[b]))b++
 selection={start:a,end:b,pos:active.pos}
 }else{
 let box=mediaRect();if(!box||y<box.y||y>box.y+box.h||x<box.x||x>box.x+box.w)return
 selection={page:index,pos:active.pos};let hit=pdfHit(x,y);if(hit>=0)selection.pdfStart=hit
 }
 controls.hidden=true;selectTo(x,y)
}
function annotate(){
 if(!selection)return
 sheet('Highlight', (selection.q?'<p>'+e(selection.q.slice(0,240))+'</p>':'')+'<input id="annotation" placeholder="Add a note (optional)" maxlength="500">'+item('annotate',PenLine,'Save highlight'))
 dialog.addEventListener('close',clearSelection,{once:true})
}
const fingers=new Map()
let zoom=1,tx=0,ty=0,pinch,pan,swallow=false,axis,lastTap,choice,turnSession=0
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function transform(scale,x,y){
 zoom=clamp(scale,1,5)
 tx=clamp(x,innerWidth*(1-zoom),0);ty=clamp(y,innerHeight*(1-zoom),0)
 page.style.transformOrigin='0 0'
 page.style.transform=zoom===1?'':'translate3d('+tx+'px,'+ty+'px,0) scale('+zoom+')'
 let reset=$('#resetZoom')
 if(zoom>1){
 controls.hidden=true
 if(!reset){reset=document.createElement('button');reset.id='resetZoom';reset.className='primary';reset.dataset.a='resetZoom';reset.onpointerup=ev=>{ev.preventDefault();cancelAll()};reader.append(reset)}
 reset.textContent=Math.round(zoom*100)+'% ×'
 }else reset?.remove()
}
function pair(){
 let [[a,b],[c,d]]=fingers.values()
 return {x:(a+c)/2,y:(b+d)/2,len:Math.max(1,Math.hypot(c-a,d-b))}
}
function clearSelection(){
 $('#lens')?.remove()
 choice?.remove();choice=null;selection=null
 getSelection().removeAllRanges();page.querySelectorAll('.preview').forEach(n=>n.remove())
}
function showChoice(x,y){
 $('#lens')?.remove()
 if(!selection)return
 let rect=getSelection().rangeCount?getSelection().getRangeAt(0).getBoundingClientRect():null
 let top=rect?.top||y
 choice=document.createElement('div');choice.id='choices'
 choice.innerHTML=(selection.q?button('copyText',null,'Copy')+button('define',null,'Define'):'')+button('quickMark',null,'Highlight')+button('addNote',null,'Note')+'<div class="swatches">'+tools.colors.map((name,i)=>button('color:'+i,null,'','swatch c'+i,name+' highlight')).join('')+'</div>'
 choice.onpointerdown=event=>event.preventDefault()
 reader.append(choice)
 let w=choice.offsetWidth
 choice.style.left=clamp(x-w/2,8,innerWidth-w-8)+'px'
 choice.style.top=clamp(top>105?top-98:(rect?.bottom||y)+14,8,innerHeight-99)+'px'
}
async function copyText(){
 let q=selection?.q
 if(!q)return
 try{await navigator.clipboard.writeText(q)}
 catch{
  let area=document.createElement('textarea');area.value=q;document.body.append(area);area.select()
  let ok=document.execCommand('copy');area.remove()
  if(!ok){toast('Clipboard unavailable');return}
 }
 clearSelection();toast('Copied')
}
function saveMark(note=''){
 if(!selection)return
 ;(active.notes??=[]).push({...selection,note,color:opt.color});save();clearSelection();paintHighlights();restoreAreas(index);toast('Highlight saved')
}
function cancelDrag(){
 clearTimeout(hold);drag=pan=axis=null;flip?.remove();flip=null
}
let closingFold,trail=[]
function settlePinch(){closingFold?.remove();closingFold=null}
function sample(x,now){
 trail.push({x,now})
 while(trail.length>1&&now-trail[0].now>95)trail.shift()
 const a=trail[0]
 return (a.x-x)/Math.max(16,now-a.now)
}
function cancelAll(){
 settlePinch()
 turnSession++;turning=false;cancelDrag();clearSelection();fingers.clear();pinch=null;swallow=false;lastTap=null;transform(1,0,0)
}
touch.oncontextmenu=e=>e.preventDefault()
touch.onpointerdown=ev=>{
 if(turning)return
 touch.setPointerCapture(ev.pointerId)
 const x=ev.clientX,y=ev.clientY
 fingers.set(ev.pointerId,[x,y])
 if(fingers.size>1){
  if(flip){
   const f=closingFold=flip;flip=null
   f.finish(false,0,true).then(()=>{if(closingFold===f)settlePinch()})
  }
  cancelDrag();clearSelection();controls.hidden=true;swallow=true;lastTap=null
  pinch={...pair(),zoom,tx,ty};return
 }
 if(choice){clearSelection();swallow=true;return}
 if(zoom>1){pan={x,y,tx,ty};if(content){drag=[x,y];hold=setTimeout(()=>{pan=null;startSelection()},430)}return}
 if((x<18||x>innerWidth-18)&&(y<65||y>innerHeight-65)&&effect()==='Curl')tools.previewCorner(page,x>innerWidth/2);trail=[];sample(x,performance.now());prepareSound();drag=[x,y];axis=null
 hold=setTimeout(startSelection,430)
}
touch.onpointermove=ev=>{
 if(!fingers.has(ev.pointerId))return
 const x=ev.clientX,y=ev.clientY
 fingers.set(ev.pointerId,[x,y])
 if(pinch&&fingers.size>=2){
  const p=pair(),s=clamp(pinch.zoom*p.len/pinch.len,1,5)
  transform(s,p.x-(pinch.x-pinch.tx)*s/pinch.zoom,p.y-(pinch.y-pinch.ty)*s/pinch.zoom);return
 }
 if(swallow)return
 if(pan){if(Math.hypot(x-pan.x,y-pan.y)>6)clearTimeout(hold);transform(zoom,pan.tx+x-pan.x,pan.ty+y-pan.y);return}
 if(!drag)return
 const dx=drag[0]-x,dy=drag[1]-y
 if(selection)return selectTo(x,y)
 if(!axis&&Math.hypot(dx,dy)>9){
  clearTimeout(hold)
  axis=Math.abs(dx)>.85*Math.abs(dy)||flip||((drag[0]<32||drag[0]>innerWidth-32)&&(drag[1]<85||drag[1]>innerHeight-85)&&Math.abs(dx)>4)?'x':'y'
 }
 sample(x,performance.now());if(axis!=='x')return
 if(!flip&&Math.abs(dx)>10)lift(Math.sign(dx),drag[1],drag[0])
 if(flip)flip.move(Math.max(0,flip.d*dx),y)
}
touch.onpointercancel=cancelAll
touch.onpointerup=async ev=>{
 if(!fingers.delete(ev.pointerId))return
 clearTimeout(hold)
 if(swallow||pinch){
  if(fingers.size<2)pinch=null
  if(!fingers.size){swallow=false;if(zoom<1.04)transform(1,0,0)}
  return
 }
 const px=ev.clientX,py=ev.clientY
 if(pan){
  if(Math.hypot(px-pan.x,py-pan.y)<8){
   if(lastTap&&Date.now()-lastTap.t<340){transform(1,0,0);lastTap=null}
   else lastTap={t:Date.now(),x:px,y:py}
  }
  pan=null;drag=null;return
 }
 if(!drag)return
 let dx=drag[0]-px,x=drag[0]/innerWidth,y=drag[1];drag=null
 if(selection){if(selection.q||selection.area||selection.boxes)showChoice(px,py);else clearSelection();return}
 if(axis==='y'){
 let delta=py-y
 if(Math.abs(delta)>innerHeight*.28&&(active.chapter||active.chapters?.length))await chapterSkip(delta<0?1:-1)
 return
 }
 const speed=sample(px,performance.now()),velocity=speed*Math.sign(dx)
 if((effect()==='Curl'?shouldTurn(dx,speed,innerWidth):Math.abs(dx)>innerWidth*.21)&&(!flip||flip.d===Math.sign(dx))){
  return turn(Math.sign(dx),y,velocity)
 }
 if(flip){let f=flip;turning=true;await f.finish(false,speed*f.d);if(f===flip){cancelDrag();turning=false}return}
 if(axis)return
 if(x>.24&&x<.76&&opt.double!=='Off'){
  if(lastTap&&Date.now()-lastTap.t<340&&Math.hypot(px-lastTap.x,py-lastTap.y)<45){lastTap=null;controls.hidden=true;if(opt.double==='Bookmark')return action('bookmark');if(opt.double==='Next page')return turn(active.rtl?-1:1);if(opt.double==='Controls')return menu();transform(2.4,-1.4*px,-1.4*py);return}
  lastTap={t:Date.now(),x:px,y:py}
 }
 if(x<.24||x>.76)turn(x<.24?-1:1,y);else toggle()
}
async function pdfWords(canvas,pdfDoc,i){
 const p=await pdfDoc.getPage(i+1),v=p.getViewport({scale:1})
 const items=(await p.getTextContent()).items,ctx=canvas.getContext('2d')
 let list=[]
 for(let t of items){
  if(!t.str?.trim()||!t.width)continue
  let [x,y]=v.convertToViewportPoint(t.transform[4],t.transform[5])
  const width=ctx.measureText(t.str).width||1
  for(let m of t.str.matchAll(/\S+/gu)){
   const l=x+t.width*ctx.measureText(t.str.slice(0,m.index)).width/width
   list.push({q:m[0],area:[l/v.width,(y-t.height*.86)/v.height,t.width*ctx.measureText(m[0]).width/width/v.width,t.height*1.1/v.height]})
  }
 }
 canvas.wordMap=list
}
function pdfHit(x,y,closest=false){
 const list=page.querySelector('canvas')?.wordMap
 if(!list?.length)return -1
 const r=mediaRect()
 let best=closest?Infinity:9,hit=-1
 list.forEach(({area:[a,b,w,h]},i)=>{
  let dx=x-r.x-a*r.w,dy=y-r.y-b*r.h
  const dist=Math.hypot(dx-clamp(dx,0,w*r.w),dy-clamp(dy,0,h*r.h))
  if(dist<best){best=dist;hit=i}
 })
 return hit
}

async function paintPdf(i){
 let c=await render(doc,i,Math.min(2000,innerWidth*devicePixelRatio*1.4))
 return tint(opt.crop?tools.trim(c):c,reader.style.getPropertyValue('--paper'),reader.style.getPropertyValue('--text'))
}

window.onresize=()=>{if(active&&!dialog.open)layout().catch(fail)}
window.hippoBack=()=>{if(dialog.open)dialog.close();else if(choice)clearSelection();else if(zoom>1)cancelAll();else if(active)exit();else if(tab!=='Library'){tab='Library';draw()}else return false;return true}
window.onkeydown=ev=>{if(dialog.open||!active)return;if(ev.key==='Escape')exit();if(ev.key==='ArrowRight')turn(1);if(ev.key==='ArrowLeft')turn(-1)}
async function action(a){
 let [k,id]=a.split(':'),b=picked
 switch(k){
 case 'series':language='en';await listChapters(matches[id]);break
 case 'batch':await listChapters(series,+id);break
 case 'chapter':await readChapter(chapters[id]);break
 case 'nextChapter':{let prev=active;exit();await nextChapter(prev);break}
 case 'browseChapters':{let prev=active||picked;language=prev.lang;if(active)exit();await listChapters(parentSeries(prev),prev.offset);break}
 case 'tab':tab=id;query='';draw();window.scrollTo(0,0);break
 case 'mode':opt.mode=id==='E Ink'?'ink':'glass';save();draw();if(active)await layout();dialog.close();break
 case 'source':searchMode=id;query='';draw();break
 case 'submit':$('#search')?.requestSubmit();break
 case 'scan':await download(network[id].url);break
 case 'gallery':sheet('Hokusai Manga','<p>Downloading public domain plates from Wikimedia Commons…</p>');await add(await gallery(request),'Hokusai Manga — Selected prints.cbz');break
 case 'fetch':await download(network[id].formats['application/epub+zip']);break
 case 'tamus':tamus.manual(id,books,tab);draw();break
 case 'settings':options();break
 case 'shelf':seriesShelf(book(id));break
case 'intro':intro();break
 case 'tools':configure();break
 case 'preferences':options(!!active);break
 case 'rooms':roomMenu();break
 case 'room':applyRoom(+id);break
 case 'silence':opt.ambience='Off';tools.roomSound(opt,false);save();dialog.close();break
 case 'editRooms':sheet('Remove a room',(opt.rooms||[]).map(([name],i)=>item('delRoom:'+i,Trash2,e(name))).join(''));break
 case 'delRoom':opt.rooms.splice(+id,1);save();roomMenu();break
 case 'customRoom':sheet('Custom room','<p>Save your current paper, typography and margins with a soundscape.</p><input id="roomTitle" maxlength="32" placeholder="Room name"><select id="roomSound">'+['Off','Rain','Fireplace','Forest','Café'].map(s=>'<option>'+s+'</option>').join('')+'</select>'+item('saveRoom',Check,'Save and use'));break
 case 'saveRoom':{
  let name=$('#roomTitle').value.trim()
  if(!name||allRooms().some(r=>r[0]===name))throw Error('Choose a unique room name.')
  const {font,paper,grain,mode,size,margin,spacing,align,dark}=opt
  ;(opt.rooms??=[]).push([name,paper,font,$('#roomSound').value,grain,{size,margin,spacing,align,mode,dark}]);applyRoom(allRooms().length-1);break}
 case 'fontImport':filePicker('font');break
 case 'wardrobe':wardrobe();break
 case 'wear':opt.outfit=id;save();wardrobe();if(!active)draw();break
 case 'offline':sheet('Save chapter offline?','<p>Only save a chapter when its publisher or creator allows offline copies. Saved pages stay on this device.</p>'+item('saveChapter',Download,'I have permission · Save')+item('close',X,'Cancel'));break
 case 'saveChapter':await saveOffline(b);break
 case 'removeChapter':await del(b.id+'pages');b.offline=false;save();details(b);break
 case 'month':$('#month').innerHTML=stats.move(+id);break
 case 'wrapped':wrapped(+id||new Date().getFullYear());break
 case 'shareRecap':{
  const text=stats.recap(books,log,+id)
  if(window.HippoNative)HippoNative.share(text)
  else if(navigator.share)await navigator.share({text})
  else{await navigator.clipboard.writeText(text);dialog.close();toast('Recap copied')}
  break}
 case 'define':{
  let q=selection.q;clearSelection()
  sheet('Dictionary','<p>Looking up the first word…</p>')
  let loading=dialog.lastElementChild,info
  try{info=await tools.define(q)}catch(err){if(dialog.open&&loading.isConnected)throw err;return}
  if(!loading.isConnected)return
  if(dialog.open)sheet(info.word,'<small>'+e(info.phonetic)+'</small>'+info.items.map(([pos,def])=>'<h3>'+e(pos)+'</h3><p>'+e(def)+'</p>').join('')+'<small>Free Dictionary API · dictionaryapi.dev</small>')
  break}
 case 'color':opt.color=+id;saveMark();break
 case 'backups':backups();break
 case 'vault':vaultPrompt(id);break
 case 'restore':filePicker('backup');break
 case 'crypt':await crypt(id);break
 case 'applyRestore':if(pendingRestore)await pendingRestore.apply();break
 case 'link':HippoNative.link();break
 case 'unlink':HippoNative.unlink();backups();break
 case 'shared':await add(await (await request('/incoming')).blob(),sharedFile);break
 case 'recover':{let resume=book(read('resumeBook',''));if(resume)await openBook(resume);break}
 case 'ignoreRecovery':localStorage.removeItem('resumeBook');draw();break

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
 case 'edit':sheet('Book details',['title','author','folder','genre'].map(t=>'<label>'+t+'<input id="'+t+'" maxlength="160" value="'+e(b[t])+'"></label>').join('')+item('update',Check,'Save changes'));break
 case 'update':for(let t of ['title','author','folder','genre'])b[t]=$('#'+t).value.trim();b.title||='Untitled';save();draw();dialog.close();break
 case 'covers':await covers();break
 case 'picture':dialog.close();$('#picture').click();break
 case 'cover':await changeCover(await (await request('https://covers.openlibrary.org/b/id/'+id+'-L.jpg')).blob());break
 case 'remove':sheet('Remove book?','<p>This removes the local copy of '+e(b.title)+' and its bookmarks.</p>'+item('delete',Trash2,'Remove this book')+item('close',X,'Cancel'));break
 case 'delete':books=books.filter(x=>x!==b);save();for(let s of ['','text','cover','epub','pages'])await del(b.id+s);dialog.close();draw();break
 case 'readerFormat':picked=active;exit();return action(picked.converted?'switch':'convert')
 case 'convert':sheet('Convert to EPUB','<p>Keep the PDF and create adjustable text. English OCR reads scanned pages. Images and tables may change.</p>'+item('run:ocr',ScanText,'Convert · automatic OCR')+item('run:text',Book,'Text only · faster'));break
 case 'run':{
 let d=await pdf(await get(b.id)),cancelled=false
 const stop=()=>{cancelled=true}
 dialog.addEventListener('close',stop)
 try{let txt=await convert(d,(i,n)=>{
 if(cancelled)throw Error('Conversion cancelled. Your original is unchanged.')
 sheet('Creating EPUB',(opt.tamus==='Off'?'':'<div class="wardrobe processing">'+mascot('papers',4,opt.outfit)+'</div>')+'<progress max="'+n+'" value="'+(i-1)+'"></progress><p>Page '+i+' of '+n+'</p>'+item('close',X,'Cancel'))
 },id==='ocr')
 if(cancelled)break
 let bytes=epub(b,txt)
 await set(b.id+'epub',bytes);await set(b.id+'text',txt);b.converted=true;b.original=false;save();draw()
 sheet('EPUB ready','<p>'+e(txt.slice(0,260))+'…</p>'+item('read:'+b.id,BookOpen,'Read EPUB')+item('export',Download,'Save EPUB to device')+item('switch',Book,'Read original PDF'))
 }catch(err){if(!cancelled)sheet('Could not convert','<p>'+e(err.message)+'</p>'+item('run:ocr',ScanText,'Retry with English OCR')+item('read:'+b.id,BookOpen,'Read original'))}
 finally{dialog.removeEventListener('close',stop);await d.destroy()}break}
 case 'switch':b.original=!b.original;save();await openBook(b);break
 case 'export':saveFile((await get(b.id+'epub'))||epub(b,await get(b.id+'text')));break
 case 'exit':exit();break
 case 'bookmark':{let m=active.marks.findIndex(p=>Math.abs(p-active.pos)<.0001);if(m===-1)active.marks.push(active.pos);else active.marks.splice(m,1);save();menu();toast(m===-1?'Bookmark added':'Bookmark removed');break}
 case 'prefs':options(true);break
 case 'focus':focus.act(id);break
 case 'stats':tick();sheet(active.title,'<h3>'+active.progress+'% complete</h3><p>Session · '+time(session)+'<br>Total · '+time(active.time)+'</p>'+item('focus:open',Clock,'<span class="focusLabel">'+focus.label()+'</span>')+(active.kind==='pdf'?item('readerFormat',Book,active.converted?(active.original?'Read EPUB':'Read original PDF'):'Convert to EPUB'):'')+(active.chapter?item('browseChapters',Book,'MangaDex · '+e(active.groups))+item('nextChapter',ArrowRight,'Next chapter'):'')+item('contents',Bookmark,'Bookmarks & chapters')+item('notes',PenLine,'Highlights & notes')+item('prefs',Settings,'Reading preferences')+(!content?item('direction',ArrowRight,active.rtl?'Switch to left-to-right':'Switch to right-to-left'):'')+(content?item('find',Search,'Search in book'):''));break
 case 'resetZoom':cancelAll();break
 case 'copyText':await copyText();break
 case 'quickMark':saveMark();break
 case 'addNote':choice?.remove();choice=null;annotate();break
 case 'annotate':saveMark($('#annotation').value.trim());dialog.close();break
 case 'noteJump':{
 const n=active.notes[+id]
 if(active.kind==='pdf'&&active.converted&&((n.area||n.boxes)&&content||n.q&&!n.boxes&&!content)){
 const current=active;dialog.close();exit();current.original=!!(n.area||n.boxes);await openBook(current)
 }
 dialog.close();jump(n.q&&!n.boxes&&content?locate(n.off):n.pos);controls.hidden=true;break}
 case 'notes':showNotes();break
 case 'saveNote':{
 let q=$('#quote')?.value.trim()||'',note=$('#note').value.trim()
 if(!note&&!q)break
 let off=q?content.indexOf(q,Math.max(0,Math.floor(active.pos*content.length)-4000)):-1
 if(q&&off<0)off=content.indexOf(q)
 if(q&&off<0){$('#noteError').textContent='Enter an exact phrase from the book.';break}
 let pos=q?locate(off):active.pos
 ;(active.notes??=[]).push({note,q,off,pos,color:opt.color});save();paintHighlights();showNotes();break}
 case 'deleteNote':active.notes.splice(+id,1);save();paintHighlights();restoreAreas(index);showNotes();break
 case 'direction':active.rtl=!active.rtl;save();dialog.close();break
 case 'contents':sheet('Bookmarks & chapters',(Number.isFinite(active.closedAt)?item('jump:'+active.closedAt,BookOpen,'Last closed · '+Math.round(active.closedAt*100)+'%'):'')+active.marks.map(p=>item('jump:'+p,Bookmark,Math.round(p*100)+'%')).join('')+(active.chapters||[]).map(([t,o])=>item('jump:'+locate(o),Book,e(t))).join('')+'<p class="mut">Tap the bookmark icon to save a page.</p>');break
 case 'find':sheet('Find text','<input id="phrase" placeholder="Word or phrase">'+item('matches',Search,'Find')+'<div id="matches"></div>');break
 case 'matches':{let q=$('#phrase').value.toLowerCase().trim(),txt=content.toLowerCase(),i=-1,s='';if(q)for(let n=0;n<25;n++){i=txt.indexOf(q,i+1);if(i<0)break;s+=item('jump:'+locate(i),Search,e(content.slice(Math.max(i-18,0),i+50)))}$('#matches').innerHTML=s||'No matches';break}
 case 'jump':dialog.close();jump(+id);controls.hidden=true;break
 }}
function locate(i){let w=$('#page .words'),r=new Range();r.setStart(w.firstChild,Math.min(i,content.length));r.collapse(true);let box=r.getBoundingClientRect();return scrolling?(box.y-w.getBoundingClientRect().y+w.scrollTop)/Math.max(1,w.scrollHeight-w.clientHeight):Math.floor((box.x+w.scrollLeft)/innerWidth)/Math.max(1,num-1)}
async function changeCover(file){
 let bitmap=await createImageBitmap(file),c=document.createElement('canvas');c.width=420;c.height=Math.min(900,420*bitmap.height/bitmap.width);c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();picked.img=c.toDataURL('image/jpeg',.89);await set(picked.id+'cover',picked.img);draw();dialog.close()
}
document.onclick=ev=>{let target=ev.target.closest('[data-a]');if(target){ev.preventDefault();if(target===heldCover){heldCover=null;return}action(target.dataset.a).catch(fail)}}
document.onchange=ev=>{
 let t=ev.target,k=t.dataset.key
 if(k){if(k==='volume'&&active)window.HippoNative?.volume(t.checked);if(k==='dark')opt.autoDark=false;if(k==='tamus')tamus.dismiss();if(k==='rustle'&&t.checked){opt.rustle=true;prepareSound();if(audio)paperSound(audio)}opt[k]=t.type==='checkbox'?t.checked:t.type==='range'||k==='goal'?+t.value:t.value;save();theme();if(active)layout().catch(fail);else draw()}
 if(t.id==='seek')jump(+t.value/Math.max(1,num-1))
 if(t.id==='file'){let files=Array.from(t.files);t.value='';(async()=>{for(let f of files)await add(f)})().catch(fail)}
 if(t.id==='picture'&&t.files[0]){changeCover(t.files[0]).catch(fail);t.value=''}
}
function showNotes(){
 sheet('Highlights & notes',(content?'<input id="quote" maxlength="280" placeholder="Exact phrase to highlight (optional)">':'')+'<input id="note" maxlength="500" placeholder="Add a note here"><small id="noteError"></small>'+item('saveNote',PenLine,'Save')+(active.notes||[]).map((n,i)=>'<div class="row">'+item('noteJump:'+i,Bookmark,e([n.area?'Page '+(n.page+1):n.q,n.note].filter(Boolean).join(' — ')))+circle('deleteNote:'+i,Trash2,'Delete note')+'</div>').join(''))
}
function paintHighlights(){
 if(!CSS.highlights)return
 let ranges=tools.colors.map(()=>[])
 if(content)for(let n of active.notes||[]){if(n.boxes||!n.q||content.slice(n.off,n.off+n.q.length)!==n.q)continue
 let r=new Range(),node=$('.words').firstChild;r.setStart(node,n.off);r.setEnd(node,n.off+n.q.length);ranges[n.color||0]?.push(r)}
 ranges.forEach((rows,i)=>CSS.highlights.set('mark'+i,new Highlight(...rows)))
}
const systemDark=matchMedia('(prefers-color-scheme: dark)')
const night=()=>opt.autoDark?systemDark.matches:opt.dark
systemDark.onchange=()=>{theme();if(active)layout().catch(fail)}
const stats=insights({read,write,time,total,button})
let pendingRestore,sharedFile,shelfHold,heldCover
const allRooms=()=>[...tools.rooms,...(opt.rooms||[])]
const genres=()=>books.filter(b=>b.chapter)
function bundle(list){
 const seen=new Set(),out=[]
 for(const b of list){
  if(!b.series){out.push(b);continue}
  if(seen.has(b.series))continue
  seen.add(b.series)
  let group=list.filter(x=>x.series===b.series).sort((a,b)=>b.last-a.last)
  out.push(group[0])
 }
 return out
}
function seriesShelf(b){
 picked=b
 let parts=genres().filter(x=>x.series===b.series).sort((x,y)=>String(x.label).localeCompare(String(y.label),undefined,{numeric:true}))
 sheet(b.seriesTitle,item('read:'+b.id,BookOpen,'Continue · Ch. '+e(b.label))+item('browseChapters',Library,'Browse MangaDex chapters')+'<h3>On your shelf</h3>'+parts.map(x=>'<div class="row">'+item('read:'+x.id,x.offline?Download:Book,'<span>Ch. '+e(x.label)+' · '+x.progress+'%<br><small>'+e(x.groups)+'</small></span>')+circle('more:'+x.id,Ellipsis,'Chapter options')+'</div>').join(''))
}
async function saveOffline(b){
 let stop=false,abort=()=>{stop=true}
 dialog.addEventListener('close',abort)
 try{
  await dex.connect(b)
  let pages=[],size=0
  for(let i=0;i<b.count;i++){
   if(stop)return
   sheet('Saving chapter','<p>'+e(b.title)+'</p><progress value="'+i+'" max="'+b.count+'"></progress><p>Page '+(i+1)+' of '+b.count+'</p>'+item('close',X,'Cancel'))
   let blob=await dex.pageImage(b,i);size+=blob.size
   if(size>150000000)throw Error('Chapter exceeds 150 MB.')
   pages.push(blob)
   await new Promise(resolve=>setTimeout(resolve,400))
  }
  if(stop)return
  await set(b.id+'pages',pages);b.offline=true;save();draw();details(b)
 }finally{dialog.removeEventListener('close',abort);dex.disconnect()}
}
let localPages
const chapterPage=(b,i)=>localPages?Promise.resolve(localPages[i]):dex.pageImage(b,i)
function roomMenu(){
 const palette=['#dddeda','#ebcca2','#eee7ce','#303444','#edcfad','#eee']
 sheet('Reading Rooms','<div class="rooms">'+allRooms().map(([name,paper,font,sound],i)=>button('room:'+i,null,'<div style="background:'+ (palette[i]||'#e8dcd0')+';color:'+(i===3?'#fff':'#382a20')+';font-family:'+e(font)+'">Aa</div><b>'+e(name)+'</b><small>'+e(paper)+' · '+e(sound)+'</small>',opt.room===name?'chosen':'')).join('')+'</div>'+item('customRoom',Plus,'Save a custom room')+item('silence',Moon,'Turn off ambience')+(opt.rooms?.length?item('editRooms',PenLine,'Manage custom rooms'):''))
}
function applyRoom(i){
 let [room,paper,font,ambience,grain,extra]=allRooms()[i]
 Object.assign(opt,{room,paper,font,ambience,grain,mode:i===5?'ink':'glass',autoDark:false,dark:i===3},extra)
 save();dialog.close();theme()
 if(active){tools.roomSound(opt,true);layout().catch(fail)}else{draw();toast(room+' · Open a book to begin')}
}
function rewards(){
 const done=books.filter(b=>!b.chapter&&b.progress===100).length
 const hours=Object.keys(log).reduce((t,d)=>t+total(d),0)/3600
 return [['None','Default',true],['Glasses','1 book',done>=1],['Scarf','5 hours',hours>=5],['Cap','10 books',done>=10],['Bookmark','50 hours',hours>=50],['Scholar','25 books',done>=25]]
}
function wardrobe(){
 sheet('Tamus’s wardrobe','<div class="wardrobe">'+mascot('wave',3,opt.outfit)+'</div>'+rewards().map(([name,goal,ok])=>ok?item('wear:'+name,(opt.outfit||'None')===name?Check:PenLine,name):'<p class="row">'+name+'<small>'+goal+'</small></p>').join(''))
}
function wrapped(year){
 const text=stats.recap(books,log,year)
 sheet('Year in books','<div class="wrapped">'+mascot('cheer',4,opt.outfit)+'<h2>'+e(text.split('\n')[0])+'</h2><p>'+e(text.slice(text.indexOf('\n')+1)).replaceAll('\n','<br>')+'</p></div><div class="row">'+button('wrapped:'+(year-1),ChevronLeft,'Previous')+button('shareRecap:'+year,null,'Share','primary')+(year<new Date().getFullYear()?button('wrapped:'+(year+1),ArrowRight,'Next'):'')+'</div>')
}
function backups(){
 const linked=window.HippoNative?.linked()
 sheet('Backup & sync','<p>Protect your library, notes, settings and progress with a passphrase. Offline MangaDex pages stay on this device. Keep your passphrase safe.</p>'+item('vault:export',Download,'Save encrypted backup')+item('restore',FilePlus,'Restore a backup')+(window.HippoNative?'<h3>Cloud document</h3><small>Manual sync through a provider in Android Files. Sync one device at a time. Copies replace rather than merge.</small>'+(linked?item('vault:pull',CloudDownload,'Pull linked copy')+item('vault:push',ArrowRight,'Replace linked copy')+item('unlink',X,'Unlink this device'):item('vault:create',Plus,'Create linked backup')+item('link',Link,'Link existing backup')):''))
}
function vaultPrompt(mode){
 const loading=['pull','restore'].includes(mode)
 sheet(loading?'Unlock backup':'Encrypt library','<p>'+(mode==='push'?'Replace the linked backup with this device’s library. Any changes on the other device will be lost.':loading?'Only open your own trusted Hippo backup.':'Choose a passphrase with at least 10 characters.')+'</p><input type="password" id="pass" autocomplete="off" placeholder="Passphrase">'+(!loading?'<input type="password" id="confirmPass" placeholder="Confirm passphrase">':'')+item('crypt:'+mode,Check,loading?'Review backup':mode==='push'?'Replace linked backup':'Save encrypted copy'))
}
async function crypt(mode){
 let pass=$('#pass').value
 if($('#confirmPass')&&$('#confirmPass').value!==pass)throw Error('Passphrases differ. Try again.')
 if(mode==='pull'||mode==='restore'){
  const file=mode==='pull'?await (await request('/cloud')).blob():sharedFile
  pendingRestore=await unpack(pass,file)
  sheet('Restore library?','<p>'+pendingRestore.count+' books · '+e(pendingRestore.date)+'</p><p>This replaces your local shelf, progress, settings and notes. Save a backup of your current library first.</p>'+item('applyRestore',Check,'Replace local library')+item('close',X,'Cancel'))
 }else{
  save();const snapshot=await pack(pass)
  if(!dialog.open||!$('#pass'))return
  await deliver(snapshot,mode);dialog.close()
 }
}
function filePicker(kind){
 const f=document.createElement('input');f.type='file'
 f.accept=kind==='font'?'.otf,.ttf':'.hippo,application/octet-stream'
 f.onchange=async()=>{try{
  if(!f.files.length)return
  if(kind==='font'){await tools.importFont(f.files[0],opt);save();if(active)await layout();options(!!active)}
  else{sharedFile=f.files[0];vaultPrompt('restore')}
 }catch(err){fail(err)}}
 f.click()
}
function widget(){
 if(active&&window.HippoNative)HippoNative.widget(active.title.slice(0,75)+' · '+active.progress+'%')
}
window.hippoEvent=async(kind,value)=>{
 try{
 if(kind==='status'){dialog.close();toast(value);return}
 if(kind==='turn'){if(active&&opt.volume&&!dialog.open)turn(Number(value)*(active.rtl?-1:1));return}
 if(kind==='resume'){let b=books.filter(x=>x.last).sort((a,b)=>b.last-a.last)[0];if(!active&&b)await openBook(b);return}
 if(active)exit()
 if(kind==='file'){sharedFile=value;sheet('Shared book','<p>'+e(value)+'</p>'+item('shared',FilePlus,'Import into Hippo'))}
 if(kind==='link'){let url=value.match(/https:\/\/\S+/)?.[0]||'';sheet('Shared link','<p>Check the direct book link before importing.</p><input id="url" value="'+e(url)+'">'+item('download',Download,'Import'))}
 }catch(err){fail(err)}
}
document.addEventListener('visibilitychange',()=>{tools.roomSound(opt,!!active&&!document.hidden&&!focus.working());if(active){save();widget()}})
main.addEventListener('pointerdown',ev=>{
 let el=ev.target.closest('.cover');if(!el)return
 let start=[ev.clientX,ev.clientY]
 heldCover=null;clearTimeout(shelfHold)
 shelfHold=setTimeout(()=>{heldCover=el;let b=book(el.dataset.a.split(':')[1]);if(b.series)seriesShelf(b);else details(b)},470)
 el.onpointermove=p=>{if(Math.hypot(p.clientX-start[0],p.clientY-start[1])>8)clearTimeout(shelfHold)}
})
for(let t of ['pointerup','pointercancel'])document.addEventListener(t,()=>clearTimeout(shelfHold))
main.oncontextmenu=ev=>{if(ev.target.closest('.cover'))ev.preventDefault()}
function intro(){write('guideSeen',true);draw()
 sheet('Welcome to Hippo','<div class="wardrobe">'+mascot('wave')+'</div><p>Tap a cover to start. Hold it for book details. Inside a book, tap the center for controls, swipe to turn and hold a word to highlight.</p>'+item('rooms',Sun,'Choose a Reading Room')+item('add',Plus,'Import my first book')+item('close',Check,'Explore the shelf'))
}
function configure(){
 sheet('Reader tools',item('rooms',Sun,'Reading Rooms')+item('fontImport',FilePlus,'Import TTF or OTF font')+item('wardrobe',PenLine,'Tamus’s wardrobe')+(!active?item('backups',CloudDownload,'Backup & sync')+item('intro',Book,'Getting started'):'')+item('preferences',Settings,'All preferences'))
}
function chapterSkip(d){
 if(active.chapter){
  if(d===1)return action('nextChapter')
  let b=active;let previous=genres().filter(x=>x.series===b.series&&x.lang===b.lang&&Number(x.label)<Number(b.label)).sort((a,b)=>Number(b.label)-Number(a.label))[0]
  if(previous){exit();return openBook(previous)}
  return action('browseChapters')
 }
 let positions=(active.chapters||[]).map(([,o])=>locate(o))
 let p=d>0?positions.find(v=>v>active.pos+.0001):positions.reverse().find(v=>v<active.pos-.0001)
 if(p!=null)jump(p);else toast('No further chapter markers')
}

window.addEventListener('roomPause',()=>tools.roomSound(opt,false))
window.addEventListener('roomResume',()=>tools.roomSound(opt,!!active&&!document.hidden))
start().then(()=>window.HippoNative?.ready()).catch(fail)
