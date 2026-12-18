const fs=require('fs'),out='assets/';
fs.mkdirSync(out,{recursive:true});
for(let name of ['index.html','style.css']) fs.copyFileSync('src/'+name,out+name);
for(let [src,dst] of Object.entries({
'pdfjs-dist/build/pdf.worker.min.mjs':'pdf.worker.mjs',
'tesseract.js/dist/worker.min.js':'worker.js',
'tesseract.js-core/tesseract-core-lstm.wasm.js':'core.wasm.js',
'@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz':'eng.traineddata.gz',
'@fontsource/lora/files/lora-latin-500-normal.woff2':'lora.woff2',
'@fontsource/inter/files/inter-latin-400-normal.woff2':'inter.woff2',
'@fontsource/inter/files/inter-latin-700-normal.woff2':'bold.woff2'
}))fs.copyFileSync('node_modules/'+src,out+dst);
require('esbuild').buildSync({entryPoints:['src/main.js'],bundle:true,format:'esm',target:'chrome110',minify:true,outfile:out+'app.js',legalComments:'linked'})
fs.cpSync('samples','assets/samples',{recursive:true})
const dirs=['@fontsource/inter','@fontsource/lora','lucide','fflate','idb-keyval','pdfjs-dist','tesseract.js','tesseract.js-core','@tesseract.js-data/eng','bmp-js','is-url','regenerator-runtime','wasm-feature-detect','zlibjs']
fs.writeFileSync('assets/NOTICES.txt',dirs.map(d=>{let dir='node_modules/'+d,license=fs.readdirSync(dir).find(f=>/^licen[cs]e/i.test(f));return d+'\n'+(license?fs.readFileSync(dir+'/'+license,'utf8'):require('./'+dir+'/package.json').license)}).join('\n\n'))

fs.appendFileSync('assets/style.css','\n'+fs.readFileSync('src/mascot.css','utf8'))
fs.appendFileSync('assets/style.css','\n'+fs.readFileSync('src/focus.css','utf8'))

fs.appendFileSync('assets/style.css','\n'+fs.readFileSync('src/extra.css','utf8'))
