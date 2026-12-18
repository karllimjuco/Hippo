import {mascot} from './mascot.js'
// Tamus works locally. Only the date, cooldown and event counters persist.
export function companion({read,write,button,esc,closeIcon,day}){
 const state=read('tamus.v1',{last:0,turn:0})
 let visible=null,finished=null,skip=false
 const persist=()=>write('tamus.v1',state)
 function dismiss(){visible=null;skip=true}
 function finish(book,session){
  visible=null
  if(session>=2)skip=false
  if(session>=2&&book.progress===100&&book.id!==state.finished)finished=book
 }
 function pick(books,except){
  const unread=books.filter(b=>b.progress<100&&b.id!==except)
  const pool=unread.length?unread:books.filter(b=>b.id!==except)
  if(!pool.length)return null
  const b=pool[Math.floor(Math.random()*pool.length)]
  return {id:b.id,text:'My pick is “'+b.title+'”.',primary:['read:'+b.id,b.last?'Continue':'Open book'],secondary:books.length>1?['tamus:pick','Another pick']:null}
 }
 const tips=[
  'Found a line worth keeping? Hold a word, drag, then tap Highlight.',
  'In a comic, pinch to zoom. Tap the percentage to fit the page again.',
  'Each square on your calendar is a day. Tap one to see what you read.',
  'Reading a scan? Try Convert to EPUB in the book menu to make the text adjustable.',
  'You can change the paper and type size under Aa while you read.'
 ]
 function tip(){const text=tips[state.turn++%tips.length];persist();return {text,glasses:true,primary:['tamus:tips','Another tip']}}
 function manual(action,books,tab){
  const prev=visible?.id
  if(action==='hide'){dismiss();return}
  skip=false
  let msg=action==='tips'?tip():action==='pick'?pick(books,prev):null
  visible={tab,...(msg||{text:books.length?'What are you in the mood for?':'A fresh shelf! Want to add your first book?',primary:books.length?['tamus:pick','Pick a book']:['add','Add book'],secondary:['tamus:tips','Reading tip']})}
 }
 function render({tab,books,opt,seconds}){
  if(opt.tamus==='Off'){visible=finished=null;return ''}
  if(visible?.tab!==tab)visible=null
  if(tab==='Search')return ''
  const today=day(),now=Date.now()
  const count=state.day===today?state.count:0
  const met=seconds>=opt.goal*60&&state.goal!==today
  const cap=opt.tamus==='Rarely'?1:2
  if(!visible&&!skip&&count<cap&&(!state.last||now-state.last>=4*3600000||((met||finished)&&now-state.last>=600000))){
   let msg
   if(!state.last)msg={text:'Hey, I’m Tamus! Can I pick a book for you?',primary:books.length?['tamus:pick','Surprise me']:['add','Add a book'],secondary:['tamus:hide','Maybe later']}
   else if(finished&&books.includes(finished)){
    state.finished=finished.id
    msg={cheer:true,text:'You finished “'+finished.title+'”!',primary:['tab:Activity','See reading time']}
    finished=null
   }else if(met){
    state.goal=today
    msg={cheer:true,text:'That’s your '+opt.goal+'-minute goal! What’s one detail you want to remember?',primary:['tamus:hide','Got one']}
   }else if(tab==='Activity'&&seconds>=60)msg={text:'You’ve read for '+Math.floor(seconds/60)+' minutes today. Tap a square to revisit a day.',glasses:true}
   else if(!books.length)msg={text:'What should we put on this shelf?',primary:['add','Add a book']}
   else if(state.turn%3===0){
    const b=books.filter(x=>x.last&&x.progress<100).sort((a,b)=>b.last-a.last)[0]
    if(b){state.turn++;msg={text:'Your spot in “'+b.title+'” is saved at '+b.progress+'%.',primary:['read:'+b.id,'Jump back in']}}
   }
   visible={tab,...(msg||tip())}
   state.last=now;state.count=count+1;state.day=today;persist()
  }
  skip=false
  const actor=(pose,n)=>'<button class="actor" data-a="tamus:hello" aria-label="Talk to Tamus">'+mascot(pose,n,opt.outfit)+'</button>'
  const h=new Date().getHours(),scene=h<6||h>=22?'sleepy':h<12?'morning':h<17?'idle':'evening'
  if(!visible)return tab==='Home'?'<div class="tamus idle">'+actor(scene,0)+'</div>':''
  const action=(pair,cls)=>pair?button(pair[0],null,pair[1],cls):''
  const pose=!books.length?'curious':visible.cheer?'cheer':visible.glasses?'reading':visible.id?'pick':'wave'
  return '<section class="tamus" aria-label="Tamus">'+actor(pose,visible.text.split(/\s+/).length)+'<div class="dialogue"><div class="speech"><p aria-live="polite">'+esc(visible.text)+'</p>'+button('tamus:hide',closeIcon,'','dismiss','Dismiss Tamus')+'</div><div class="replies">'+action(visible.primary,'yes')+action(visible.secondary,'later')+'</div></div></section>'
 }
 return {render,dismiss,finish,manual}
}


