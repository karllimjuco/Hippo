// Small looping soundscapes synthesized locally, without audio downloads.
export function soundscape(){
 let ctx,loop,fade
 function ready(){
  try{ctx??=new AudioContext();ctx.resume().catch(()=>{});return true}catch{return false}
 }
 function stop(){
  if(!loop)return
  fade.gain.setTargetAtTime(0,ctx.currentTime,.035)
  loop.stop(ctx.currentTime+.18);loop=null
 }
 function play(name){
  stop()
  if(name==='Off'||!ready())return
  const rate=24000,buf=ctx.createBuffer(1,rate*10,rate),out=buf.getChannelData(0)
  let low=0,mid=0
  const rand=()=>Math.random()*2-1
  for(let i=0;i<out.length;i++){
   const n=rand(),t=i/rate
   low+=.028*(n-low);mid+=.21*(n-mid)
   const wind=.64+.18*Math.sin(Math.PI*t)+.14*Math.sin(1.2*Math.PI*t)
   out[i]=name==='Rain'?mid*.38+n*.07:name==='Fireplace'?low*.69:
    name==='Forest'?low*wind+.04*mid:(mid-low)*(.16+.05*Math.sin(4*Math.PI*t))+low*.45
  }
  function burst(start,duration,hz,end,amp,noise=false){
   let phase=0
   for(let j=0;j<duration*rate;j++){
    let u=j/(duration*rate);phase+=2*Math.PI*(hz+(end-hz)*u)/rate
    out[(start+j)%out.length]+=amp*Math.sin(Math.PI*u)**2*(noise?rand():Math.sin(phase))
   }
  }
  for(let i=0;i<90;i++){
   let start=Math.floor(Math.random()*out.length)
   if(name==='Fireplace')burst(start,.003+Math.random()*.024,0,0,.13+Math.random()*.32,true)
   if(name==='Rain')burst(start,.028,750+rand()*200,1350,.025)
   if(name==='Forest'&&i<5){burst(start,.16,2100,3000,.035);burst(start+5100,.11,2600,2000,.025)}
   if(name==='Café'){
    let hz=155+Math.random()*180
    burst(start,.16+Math.random()*.46,hz,hz+rand()*40,.027)
    if(i<5)burst(start,.08,1420,1420,.028)
   }
  }
  loop=ctx.createBufferSource();loop.buffer=buf;loop.loop=true
  fade=ctx.createGain();fade.gain.value=0;fade.gain.setTargetAtTime(.24,ctx.currentTime,.25)
  loop.connect(fade).connect(ctx.destination);loop.start()
 }
 function bell(){
  if(!ready())return
  for(let i=0;i<2;i++){
   const t=ctx.currentTime+i*.2,o=ctx.createOscillator(),g=ctx.createGain()
   o.frequency.value=[587,880][i];g.gain.setValueAtTime(0,t)
   g.gain.linearRampToValueAtTime(.07,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+1.1)
   o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+1.2)
  }
 }
 return {ready,play,stop,bell}
}
