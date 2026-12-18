import fs from 'node:fs'
import assert from 'node:assert/strict'
function readBundle(){return fs.readFileSync('src/mascot.js','utf8')+'\n'+fs.readFileSync('src/tamus.js','utf8').split('\n').slice(1).join('\n')}
const {companion}=await import('data:text/javascript;base64,'+Buffer.from(readBundle()).toString('base64'))
const real=Date.now
let clock=real(),today=1,state
Date.now=()=>clock
const make=()=>companion({read:(_,fallback)=>state??fallback,write:(_,val)=>state=structuredClone(val),day:()=>today,esc:String,button:()=>''})
let t=make()
let book={id:'a',title:'Treasure Island',progress:0}
let data={tab:'Library',books:[book],opt:{tamus:'Sometimes',goal:20},seconds:0}
assert.match(t.render(data),/Hey, I’m Tamus/)
t.dismiss()
t=make()
assert.equal(t.render(data),'')
clock+=11*60000
t.dismiss()
book.progress=100
t.finish(book,220)
assert.match(t.render(data),/You finished/)
t=make()
clock+=5*3600000
assert.equal(t.render(data),'')
today++
data.seconds=1200
t=make()
assert.match(t.render(data),/minute goal/)
data.opt.tamus='Rarely'
clock+=5*3600000
assert.equal(make().render(data),'')
today++
data.opt.tamus='Off'
assert.equal(make().render(data),'')
Date.now=real
console.log('Tamus timing and milestone checks passed')
