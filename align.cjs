const fs=require('fs'),{unzipSync,zipSync}=require('fflate')
let path='build/unsigned.apk',files=unzipSync(fs.readFileSync(path)),r=files['resources.arsc']
for(const k of Object.keys(files))if(k.includes('\\')){files[k.replace(/\\+/g,'/')]=files[k];delete files[k]}
delete files['resources.arsc']
let zip=zipSync({'resources.arsc':[r,{level:0}],...files,'classes.dex':fs.readFileSync('build/classes.dex')})
if((30+zip[26]+zip[28])%4!==0||zip[8])throw Error('Unaligned resources')
fs.writeFileSync(path,zip)

