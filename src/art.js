export function art(id){
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const flower=(x,y,r)=>'<g transform="translate('+x+' '+y+') scale('+r+')">'+repeat(8,i=>'<ellipse transform="rotate('+i*45+')" cy="-24" rx="11" ry="21" fill="#fff8df" stroke="#86633b" stroke-width="1.3"/>')+'<circle r="10" fill="#c78b34"/></g>'
 const scenes={
 alice:['#132c4a','#0b5d62','#ffe898',['Alice’s','Adventures in','Wonderland'],'LEWIS CARROLL',
 '<circle cx="200" cy="340" r="103" stroke="#eabd73" fill="#142743" stroke-width="4"/>'+repeat(60,i=>'<path transform="rotate('+6*i+' 200 340)" stroke="#ffd480" stroke-width="2" d="M200 240v'+(i%5?7:15)+'"/>')+'<path d="M200 280V340L245 365" stroke="#fac97d" stroke-width="7" fill="none"/><circle cx="200" cy="340" r="8" fill="#ffdc95"/>'+repeat(2,i=>'<g transform="translate('+(i*400)+' 0) scale('+(i?-1:1)+' 1)"><path d="M40 480 Q66 295 30 213" fill="none" stroke="#93cab4" stroke-width="4"/>'+repeat(7,j=>'<ellipse cx="65" cy="'+(452-31*j)+'" rx="32" ry="9" transform="rotate(-42 65 '+(452-31*j)+')" fill="#75ae97"/>')+flower(54,255,.62)+flower(81,455,.94)+'</g>')],
 holmes:['#ffad59','#9e331a','#341e19',['The Adventures','of Sherlock','Holmes'],'ARTHUR CONAN DOYLE',
 '<circle cx="257" cy="308" r="88" fill="#ffdb83"/>'+repeat(2,j=>'<g fill="'+(j?'#381e22':'#9c4124')+'">'+repeat(15,i=>{let x=i*30-10,h=300+(i*53%81)+j*67;return '<path d="M'+x+' '+h+'l17 -21 17 21v'+(510-h)+'h-34Z"/><rect x="'+x+'" y="'+(h-29)+'" width="7" height="36"/>'})+'</g>')+'<g fill="#241d22"><path d="M104 473L113 283H105V265H100L96 225H90L120 201L150 225H144L140 265H135V283H127L136 473Z"/><path fill="#ffdc88" d="M102 230h36l-4 30h-28Z"/><path d="M118 213v52h4v-52Z"/><circle cx="120" cy="201" r="6"/></g>'],
 pride:['#dce2bc','#90ad88','#19382e',['Pride','and','Prejudice'],'JANE AUSTEN',
 repeat(2,i=>'<g transform="translate('+(i*400)+' 0) scale('+(i?-1:1)+' 1)"><path d="M210 480Q-10 400 45 180" stroke="#33583f" stroke-width="4" fill="none"/>'+repeat(9,k=>'<ellipse transform="translate('+(43+k*k*1.7)+' '+(212+31*k)+') rotate('+(k*16-45)+')" rx="32" ry="11" fill="#517046"/>')+flower(55,279,.75)+flower(88,384,1.04)+flower(155,433,.63)+flower(52,69,.46)+'</g>')+flower(200,342,1.29)],
 whale:['#213f59','#071d32','#ffefc9',['Moby','Dick'],'HERMAN MELVILLE',
 '<circle cx="200" cy="311" r="103" fill="#e8a15f"/><path fill="#0c273c" d="M150 430Q225 336 160 289Q82 278 60 212Q140 239 200 273Q230 225 351 199Q330 270 253 291Q219 320 260 410Z"/>'+repeat(16,i=>'<path d="M-10 '+(385+i*8)+'q50 -36 101 0t101 0t101 0t120 0v150h-423Z" stroke="#91bed0" stroke-width="2" fill="#0b314b"/>')]
 }
 if(!scenes[id])return ''
 let [a,b,c,lines,author,scene]=scenes[id]
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="580"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><rect width="400" height="580" fill="url(#g)"/>'+scene+'<rect x="20" y="17" width="362" height="545" fill="none" stroke="'+c+'" opacity=".65" stroke-width="2"/><g fill="'+c+'" text-anchor="middle" font-family="serif">'+lines.map((s,i)=>'<text x="201" y="'+(id==='pride'?112+i*59:83+i*55)+'" font-size="'+(id==='whale'?74:id==='pride'?61:49)+'">'+s+'</text>').join('')+'<text x="200" y="540" font-size="21" font-family="sans-serif" letter-spacing="3" fill="'+(id==='holmes'?'#ffdfa5':c)+'">'+author+'</text></g></svg>'
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
