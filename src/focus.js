import {mascot} from './mascot.js'
import {soundscape} from './focus-audio.js'
const presets=[['Quick read',10,2],['Pomodoro',25,5],['Deep reading',45,10],['Long session',60,15]]
const mmss=ms=>{let s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const mins=ms=>Math.floor(ms/60000)+' min'
const limit=(v,max)=>Math.max(1,Math.min(max,Math.round(Number(v)||1)))
export function createFocus({read,write,date,ago,sheet,dialog,reader,controls,button,opt,getBook,resetIdle}){
 const options={preset:1,work:25,rest:5,display:'Hidden',sound:'Off',chime:true,haptic:true,awake:false,...read('focus.settings',{})}
 const history=read('focus.history',{})
 const audio=soundscape()
 let state=read('focus.timer',null),running=false,anchor=0,interval=null,lastSave=0,wake
 const $=s=>document.querySelector(s)
 const hud=document.createElement('div');hud.id='focusHud';reader.append(hud)
 const btn=(name,text,cls='')=>button('focus:'+name,null,text,cls)
 const historyDay=()=>history[date()]??={ms:0,completed:0,finishedMs:0,pages:0,entries:[]}
 const save=()=>{write('focus.timer',state);write('focus.history',history);write('focus.settings',options);lastSave=performance.now()}
 const onBreak=()=>state?.phase==='rest'&&running
 const complete=()=>state?.phase==='done'||state?.phase==='ready'
 function wakeScreen(on){
  window.HippoNative?.keepAwake(on)
  if(!on){wake?.release().catch(()=>{});wake=null}
  else if(!window.HippoNative&&navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{if(running&&options.awake)wake=w;else w.release()}).catch(()=>{})
 }
 function silence(){
  clearInterval(interval);interval=null;running=false;audio.stop();wakeScreen(false)
 }
 function label(){
  if(!state)return 'Focus Mode'
  if(complete())return state.phase==='done'?'Focus complete':'Break finished'
  return (state.phase==='rest'?'Break':'Focus')+' · '+mmss(state.left)+(running?'':' · paused')
 }
 function portrait(pose,text){
  return (opt.tamus==='Off'?'<p>'+text+'</p>':'<div class="focusFriend">'+mascot(pose,7)+'<div class="speech"><p>'+text+'</p></div></div>')
 }
 function update(){
  const timer=$('#focusTime');if(timer&&state)timer.textContent=mmss(state.left)
  const menu=$('[data-a="focus:open"] .focusLabel');if(menu)menu.textContent=label()
  if(!state||!getBook()){hud.replaceChildren();return}
  if(complete()){
   if(!$('#focusFinished'))hud.innerHTML=btn('open',label()+'  ›','finishChip').replace('<button','<button id="focusFinished"')
  }else if(!running||state.phase==='rest'||options.display==='Countdown'){
   if(!$('#focusCount'))hud.innerHTML='<button id="focusCount" data-a="focus:open"></button>'
   $('#focusCount').textContent=(!running?'Paused · ':state.phase==='rest'?'Break · ':'')+mmss(state.left)
  }else if(options.display==='Progress line'){
   if(!$('#focusLine'))hud.innerHTML='<div id="focusLine"></div>'
   $('#focusLine').style.transform='scaleX('+(1-state.left/state.duration)+')'
  }else hud.replaceChildren()
 }
 function advance(){
  if(!running)return
  const now=performance.now(),elapsed=Math.min(state.left,Math.max(0,now-anchor))
  anchor=now;state.left-=elapsed
  if(state.phase==='work')historyDay().ms+=elapsed
  if(state.left<=0){
   const work=state.phase==='work'
   silence();window.dispatchEvent(new Event('roomResume'));state.phase=work?'done':'ready'
   if(work){
    const day=historyDay()
    day.completed++;day.finishedMs+=state.duration;day.pages+=state.pages
    day.entries.push([state.duration,state.pages])
    day.entries=day.entries.slice(-100)
   }
   resetIdle();save()
   if(options.chime)audio.bell()
   if(options.haptic){if(window.HippoNative)HippoNative.pulse();else navigator.vibrate?.(20)}
   if(dialog.open&&$('#focusTime'))open()
  }else if(now-lastSave>5000)save()
  update()
 }
 function pause(){
  if(!running)return
  advance();silence();window.dispatchEvent(new Event('roomResume'));save();update()
 }
 function leave(){
  pause();hud.replaceChildren()
 }
 function run(phase){
  if(!getBook())return
  if(phase){
   const duration=(phase==='work'?options.work:options.rest)*60000
   state={phase,left:duration,duration,pages:0}
  }
  if(!state||running||complete())return
  dialog.close();controls.hidden=true
  resetIdle();running=true;anchor=performance.now()
  window.dispatchEvent(new Event('roomPause'));if(options.chime)audio.ready()
  if(state.phase==='work')audio.play(options.sound)
  if(options.awake)wakeScreen(true)
  interval=setInterval(advance,250);save();update()
 }
 function stop(){
  pause();state=null;save();update();dialog.close();resetIdle()
 }
 function preferences(){
  const select=(k,title,list)=>'<label>'+title+'<select data-f="'+k+'">'+list.map(t=>'<option '+(options[k]===t?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
  const check=(k,title)=>'<label>'+title+'<input type="checkbox" data-f="'+k+'" '+(options[k]?'checked':'')+'></label>'
  return select('display','Timer',['Hidden','Progress line','Countdown'])+select('sound','Ambience',['Off','Rain','Fireplace','Café','Forest'])+'<details><summary>Sound & screen</summary>'+check('chime','Completion chime')+check('haptic','Completion haptics')+check('awake','Keep screen awake')+'</details>'
 }
 function setup(){
  const custom=options.preset===4
  const choices=presets.map(([name,w,r],i)=>btn('preset'+i,'<b>'+name+'</b><small>'+w+' min · '+r+' min break</small>',i===options.preset?'chosen':'')).join('')
  const duration=(key,title,max)=>'<label>'+title+'<input type="number" inputmode="numeric" min="1" max="'+max+'" data-f="'+key+'" value="'+options[key]+'"></label>'
  sheet('Focus Mode','<div class="focusBox">'+portrait('reading','How long would you like to read?')+'<div class="durations">'+choices+'</div>'+btn('preset4','Custom minutes',custom?'chosen':'')+(custom?duration('work','Reading · 1–180',180)+duration('rest','Break · 1–60',60):'')+preferences()+btn('start','Start reading','primary wide')+'<small>Pauses when you leave the reader. Breaks are optional.</small></div>')
 }
 function open(){
  if(!state){setup();return}
  if(complete()){
   const done=state.phase==='done',four=done&&historyDay().completed%4===0
   const message=done?(four?'Another set of four done! Time for a stretch?':'You read for '+mins(state.duration)+'. Ready for a stretch?'):'Break’s over. Back to your book?'
   const confetti=four&&opt.tamus!=='Off'?'<div class="confetti" aria-hidden="true">'+Array.from({length:16},(_,i)=>'<i style="left:'+i*6+'%;animation-delay:'+i%5*.09+'s"></i>').join('')+'</div>':''
   sheet(label(),'<div class="focusBox">'+confetti+portrait(done?'cheer':'wave',message)+(done?btn('break','Take a '+options.rest+'-minute break','primary wide'):btn('start','Read for '+options.work+' min','primary wide'))+btn('stop',done?'Keep reading':'Return without timer','wide')+'</div>')
  }else{
   let work=state.phase==='work'
   sheet(work?'Focus Mode':'Break','<div class="focusBox">'+portrait(work?'reading':'stretch',work?(running?'I’ll keep time. You’ve got the story.':'Your timer is paused.'):'Rest your eyes for a moment.')+'<div id="focusTime">'+mmss(state.left)+'</div>'+btn(running?'pause':'resume',running?'Pause':'Resume','primary wide')+preferences()+btn('stop',work?'End session':'Skip break','wide')+'</div>')
  }
 }
 dialog.addEventListener('change',ev=>{
  const t=ev.target,k=t.dataset.f;if(!k)return
  if(t.type==='number'){options[k]=limit(t.value,k==='work'?180:60);t.value=options[k]}
  else options[k]=t.type==='checkbox'?t.checked:t.value
  if(running&&k==='sound'&&!onBreak())audio.play(options.sound)
  if(running&&k==='awake')wakeScreen(options.awake)
  if(k==='chime'&&options.chime)audio.bell()
  save();update()
 })
 function act(id){
  if(id==='open')open()
  if(id.startsWith('preset')){
   options.preset=+id.slice(-1)
   if(options.preset<4)[,options.work,options.rest]=presets[options.preset]
   save();setup()
  }
  if(id==='start')run('work')
  if(id==='break'){run('rest');open()}
  if(id==='pause'){pause();open()}
  if(id==='resume')run()
  if(id==='stop')stop()
 }
 function stats(){
  const week=Array.from({length:7},(_,i)=>ago(6-i))
  const sum=k=>Object.values(history).reduce((a,d)=>a+d[k],0)
  if(!sum('ms'))return ''
  const count=sum('completed')
  const rows=week.reverse().filter(d=>history[d]?.ms).map(d=>'<div class="row"><small>'+d+'</small><b>'+mmss(history[d].ms)+'</b></div>').join('')
  const recent=Object.values(history).flatMap(h=>h.entries).slice(-5).reverse()
  return '<details class="focusHistory"><summary>Focus · '+mins(week.reduce((s,d)=>s+(history[d]?.ms||0),0))+' this week</summary>'+rows+'<h3>All time</h3><p>'+mins(sum('ms'))+' focused · '+count+' completed</p>'+(count?'<p>Average · '+mmss(sum('finishedMs')/count)+' per session</p><h3>Recent sessions</h3>'+recent.map(([ms,p])=>'<div class="row"><span>'+mins(ms)+'</span><span>'+p+' forward page turns</span></div>').join(''):'')+'</details>'
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('pagehide',pause)
 window.hippoPause=pause
 return {act,leave,update,stats,label,onBreak,working:()=>running&&!onBreak(),forward(){if(running&&!onBreak())state.pages++}}
}

