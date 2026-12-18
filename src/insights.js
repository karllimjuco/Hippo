import {esc} from './formats'
const sum=a=>a.reduce((s,v)=>s+v,0)
const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export function insights({read,write,time,total,button}){
 let record=read('insights',{hours:{},longest:0,words:0,seconds:0}),month=0
 function tick(b,seconds,elapsed){
  const today=key(new Date()),hour=new Date().getHours()
  const h=record.hours[today]??=Array(24).fill(0)
  h[hour]+=seconds
  record.longest=Math.max(record.longest,elapsed)
  write('insights',record)
 }
 function progress(b,text,previous,pages){
  if(b.progress===100&&!b.finished&&pages>1)b.finished=key(new Date())
  if(text&&pages>1&&previous<b.pos&&b.time>0){
   let words=text.slice(Math.floor(previous*text.length),Math.floor(b.pos*text.length)).trim().split(/\s+/).length
   let seconds=b.time-(b.speedAt||0)
   if(seconds>=4&&seconds<600&&words*60/seconds<1000){record.words+=words;record.seconds+=seconds}
   b.speedAt=b.time;write('insights',record)
  }
 }
 function stats(books,log,year){
  let days=Object.keys(log).filter(d=>d.startsWith(year+'-')&&total(d)>0)
  let hist=Array(24).fill(0),genres=new Map()
  let lookup=new Map(books.map(b=>[b.id,b]))
  for(let d of days){
   record.hours[d]?.forEach((n,i)=>hist[i]+=n)
   for(let [id,t] of Object.entries(log[d])){
    let b=lookup.get(id),genre=b?.genre||(b?.chapter||b?.kind==='cbz'?'Manga & comics':'')
    if(genre)genres.set(genre,(genres.get(genre)||0)+t)
   }
  }
  let peak=hist.indexOf(Math.max(...hist))
  return {days:days.length,hours:time(sum(days.map(total))),finished:books.filter(b=>b.finished?.startsWith(year+'-')&&!b.chapter).length,top:[...genres].sort((a,b)=>b[1]-a[1])[0]?.[0],peak:sum(hist)?peak+':00':'—',hist}
 }
 function calendar(){
  let d=new Date();d.setDate(1);d.setMonth(d.getMonth()+month)
  let cells='<i></i>'.repeat((d.getDay()+6)%7),m=d.getMonth()
  while(d.getMonth()===m){
   let date=key(d),n=total(date)
   cells+='<button aria-label="'+date+' '+time(n)+'" data-a="day:'+date+'" class="'+(n?'readDay':'')+'">'+d.getDate()+'</button>'
   d.setDate(d.getDate()+1)
  }
  d.setDate(0)
  return '<div class="row">'+button('month:-1',null,'‹','','Previous month')+'<b>'+d.toLocaleDateString('en',{month:'long',year:'numeric'})+'</b>'+button('month:1',null,'›','','Next month')+'</div><div class="monthGrid">'+Array.from('MTWTFSS',s=>'<small>'+s+'</small>').join('')+cells+'</div>'
 }
 function panel(books,log){
  const year=new Date().getFullYear(),s=stats(books,log,year)
  const pairs=[['Books finished',s.finished],['Longest session',time(record.longest)],['Estimated speed',record.seconds?Math.round(record.words*60/record.seconds)+' wpm':'—'],['Top genre',s.top||'—'],['Most active hour',s.peak]]
  return '<details><summary>Monthly calendar</summary><div id="month">'+calendar()+'</div></details><details><summary>Reading insights</summary>'+pairs.map(([k,v])=>'<p class="row"><span>'+k+'</span><b>'+esc(v)+'</b></p>').join('')+'<div class="hourly">'+s.hist.map((v,i)=>'<i title="'+i+':00 · '+time(v)+'" style="height:'+Math.max(3,v/Math.max(...s.hist,1)*100)+'%"></i>').join('')+'</div><div class="row"><small>Midnight</small><small>Noon</small><small>Midnight</small></div><p class="mut">Hours, sessions, finishes and speed start tracking with this update. Add genres in book details.</p></details>'+button('wrapped',null,'Hippo Wrapped · '+year,'primary wide')
 }
 function recap(books,log,year){
  const s=stats(books,log,year)
  return 'Hippo Wrapped · '+year+'\n'+s.hours+' reading across '+s.days+(s.days===1?' day':' days')+'\n'+s.finished+(s.finished===1?' book':' books')+' finished'+(s.top?'\nFavorite genre · '+s.top:'')+(s.peak!=='—'?'\nFavorite reading hour · '+s.peak:'')
 }
 return {tick,progress,panel,recap,move(n){month=Math.min(0,month+n);return calendar()}}
}
