'use strict';
(() => {
const $ = id => document.getElementById(id);
const fonts = [
  ['Klassik','Marck Script',400],['Mayda','Caveat',400],['Tik','Patrick Hand',400],
  ['Qiya','Dancing Script',400],['Yumaloq','Neucha',400],['Nafis','Bad Script',400],['Qalin','Kalam',700]
];
const colors = ['#233a9b','#242325','#a52c37','#67328c','#1b6e58','#125e98'];
const defaults = {paper:'grid',font:0,ink:colors[0],accent:'#a52c37',size:21,line:32,slant:0,spacing:0,pageSize:'notebook',margin:true,natural:true,animate:true,author:'',view:'spread'};
const sample = "# Fizika\nFizika — tabiat hodisalarini, jismlarning harakati va o‘zaro ta’sirini o‘rganadigan fan.\n\n__Asosiy tushunchalar:__\n• Jism — moddaning aniq shaklga ega bo‘lgan qismi.\n• Modda — jismni tashkil etuvchi material.\n• Harakat — jismning fazodagi o‘rnining vaqt bo‘yicha o‘zgarishi.\n\n**Tezlik formulasi:** $v = \\frac{s}{t}$\n\n| Belgisi | Birlik |\n| v | m/s |\n| s | m |\n| t | s |";
const storageKey = 'km-husnixat-v1';
let saved={};try{saved=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{}
let settings={...defaults,...(saved.settings||{})};
if(!fonts[settings.font])settings.font=0;
let step=1,pageIndex=0,pages=[],insertedImages=new Map(),ocrFile=null,ocrURL=null,ocrBusy=false,renderTicket=0,previewTimer=0,exportBusy=false;
const editor=$('noteText');
editor.value=typeof saved.text==='string'?saved.text:'';
const safeSave=()=>{try{localStorage.setItem(storageKey,JSON.stringify({settings,text:editor.value}))}catch{}};
const status=(id,msg)=>{$(id).textContent=msg};
const fontStack=(s=settings)=>'"'+fonts[s.font][1]+'", "Marck Script", "Caveat", "Bad Script", cursive';
const fontWeight=(s,em=false)=>em?Math.max(600,fonts[s.font][2]):fonts[s.font][2];
const fontCss=(s,em=false)=>fontWeight(s,em)+' '+s.size+'px '+fontStack(s);
const loadFont=async(s=settings)=>{if(document.fonts){try{await document.fonts.load(fontCss(s),'O‘quv qo‘lyozma Ж Қ İ 0123456789');await document.fonts.load(fontCss(s,true),'O‘quv qo‘lyozma Ж Қ İ 0123456789');}catch{}}};
const localPath=p=>new URL(p,location.href).href;
function loadScript(src,globalName){if(window[globalName])return Promise.resolve(window[globalName]);return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=localPath(src);el.onload=()=>window[globalName]?resolve(window[globalName]):reject(Error('Kutubxona yuklanmadi'));el.onerror=()=>{el.remove();reject(Error('Kutubxona yuklanmadi'))};document.head.append(el)})}
function setStep(n){
 if(n>1&&!editor.value.trim()){status('editStatus','Avval matn kiriting yoki namuna qo‘shing.');return}
 if(n===3){generate();return}
 step=n;renderTicket++;for(let k=1;k<=3;k++)$('step'+k).hidden=k!==step;
 document.querySelectorAll('[data-step]').forEach(b=>b.toggleAttribute('aria-current',Number(b.dataset.step)===step));document.querySelector('[data-step="'+step+'"]').setAttribute('aria-current','step');
 document.querySelector('.workbench').classList.remove('is-result');$('deskPreview').hidden=false;window.scrollTo({top:0,behavior:'auto'});queuePreview();
}
function updateText(){ $('charCount').textContent=editor.value.length.toLocaleString('uz')+' belgi';safeSave();queuePreview(); }
editor.addEventListener('input',updateText);
$('sampleBtn').onclick=()=>{if(editor.value.trim()&&!confirm('Mavjud matn namuna bilan almashtirilsinmi?'))return;editor.value=sample;updateText()};
let savedSelection=[0,0];
function remember(){savedSelection=[editor.selectionStart,editor.selectionEnd]}
for(const ev of ['select','keyup','pointerup','blur','input'])editor.addEventListener(ev,remember);
function wrap(before,after,fallback='Matn'){
 const [a,b]=savedSelection;const text=editor.value.slice(a,b)||fallback;
 editor.setRangeText(before+text+after,a,b,'end');editor.focus();remember();updateText();
}
function insert(value){const [a,b]=savedSelection;editor.setRangeText(value,a,b,'end');editor.focus();remember();updateText()}
$('boldBtn').onclick=()=>wrap('**','**','Muhim matn');
$('underlineBtn').onclick=()=>wrap('__','__');
$('headingBtn').onclick=()=>{const a=editor.value.lastIndexOf('\n',Math.max(0,savedSelection[0]-1))+1;editor.setRangeText('# ',a,a,'end');editor.focus();remember();updateText()};
$('formulaBtn').onclick=()=>wrap('$','$','\\frac{a}{b}');
$('tableBtn').onclick=()=>insert('\n| Ustun 1 | Ustun 2 |\n| Qiymat | Qiymat |\n');
$('colorBtn').onclick=()=>wrap('[c='+$('selectionColor').value+']','[/c]');
$('newNote').onclick=()=>{if(editor.value.trim()&&!confirm('Joriy matnni tozalaysizmi?'))return;editor.value='';insertedImages.clear();savedSelection=[0,0];pages=[];updateText();setStep(1)};
$('toSettings').onclick=()=>setStep(2);
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>setStep(Number(b.dataset.step)));
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>setStep(Number(b.dataset.go)));
function setMode(img){$('textMode').setAttribute('aria-pressed',!img);$('imageMode').setAttribute('aria-pressed',img);$('imagePanel').hidden=!img}
$('textMode').onclick=()=>setMode(false);$('imageMode').onclick=()=>setMode(true);
$('imageFile').onchange=()=>{const f=$('imageFile').files[0];if(!f)return;if(f.size>15*1024*1024||!/^image\//.test(f.type)){status('ocrStatus','15 MB gacha rasmni tanlang.');return}ocrFile=f;if(ocrURL)URL.revokeObjectURL(ocrURL);ocrURL=URL.createObjectURL(f);$('imagePreview').src=ocrURL;$('imagePreview').hidden=false;$('ocrBtn').disabled=false;$('insertImage').disabled=false;status('ocrStatus','Rasm tanlandi. Matn tilini belgilang.')};
$('ocrBtn').onclick=async()=>{
 if(!ocrFile||ocrBusy)return;ocrBusy=true;const btn=$('ocrBtn');btn.disabled=true;$('imageFile').disabled=true;$('ocrLang').disabled=true;$('insertImage').disabled=true;$('ocrProgress').hidden=false;$('ocrProgress').value=0;let worker, deadline;
 try{status('ocrStatus','Matn tanish moduli yuklanmoqda…');const t=await loadScript('vendor/ocr/tesseract.min.js','Tesseract');
 const creation=t.createWorker($('ocrLang').value,1,{workerPath:localPath('vendor/ocr/worker.min.js'),corePath:localPath('vendor/ocr/'),langPath:localPath('vendor/ocr/lang/'),workerBlobURL:false,cacheMethod:'none',errorHandler:e=>status('ocrStatus','OCR: '+String(e)),logger:m=>{if(m.status==='recognizing text'){ $('ocrProgress').value=m.progress||0;status('ocrStatus','Matn ajratilmoqda: '+Math.round((m.progress||0)*100)+'%') }}});
 worker=await Promise.race([creation,new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('OCR modulini yuklash juda uzoq davom etdi.')),90000)})]);clearTimeout(deadline);
 const {data}=await worker.recognize(ocrFile);if(!data.text.trim())throw Error('Matn topilmadi. Aniqroq rasm tanlang.');
 editor.value+=(editor.value?'\n\n':'')+data.text.trim();remember();updateText();status('ocrStatus','Matn qo‘shildi. Xatolar, formulalar va belgilarni tekshirib chiqing.');
 }catch(e){status('ocrStatus','Matn tanilmadi: '+(e.message||'Qayta urinib ko‘ring.'))}
 finally{clearTimeout(deadline);if(worker)await worker.terminate().catch(()=>{});ocrBusy=false;btn.disabled=false;$('imageFile').disabled=false;$('ocrLang').disabled=false;$('insertImage').disabled=false;$('ocrProgress').hidden=true}
};
$('insertImage').onclick=async()=>{if(!ocrFile)return;try{const im=await createImageBitmap(ocrFile);const c=document.createElement('canvas');const scale=Math.min(1,1000/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();const id='img'+Date.now();insertedImages.set(id,c);insert('\n[image:'+id+']\n');status('ocrStatus','Chizma qo‘shildi. Rasm joriy seansda saqlanadi.')}catch{status('ocrStatus','Rasmni joylab bo‘lmadi.')}};
fonts.forEach(([name,f,w],i)=>{const b=document.createElement('button');b.className='choice';b.dataset.font=i;const s=document.createElement('span');s.className='font-demo';s.textContent='Aa Bb';s.style.fontFamily='"'+f+'",cursive';s.style.fontWeight=w;const t=document.createElement('span');t.textContent=name;b.append(s,t);b.onclick=()=>{settings.font=i;changed()};$('fontChoices').append(b)});
colors.forEach(c=>{const b=document.createElement('button');b.className='swatch';b.dataset.ink=c;b.style.setProperty('--sw',c);b.setAttribute('aria-label','Siyoh '+c);b.onclick=()=>{settings.ink=c;changed()};$('inkChoices').append(b)});
const custom=document.createElement('label');custom.className='color-custom';custom.innerHTML='<input id="customInk" type="color" aria-label="Maxsus siyoh rangi"> Boshqa';$('inkChoices').append(custom);$('customInk').oninput=e=>{settings.ink=e.target.value;changed()};
document.querySelectorAll('[data-paper]').forEach(b=>b.onclick=()=>{settings.paper=b.dataset.paper;changed()});
function updateControls(){
 document.querySelectorAll('[data-paper]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.paper===settings.paper));
 document.querySelectorAll('[data-font]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.font)===settings.font));
 document.querySelectorAll('[data-ink]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ink===settings.ink));
 for(const id of ['size','line','slant','spacing']){$(id).value=settings[id];$(id+'Out').value=settings[id]+(id==='slant'?'°':'')}
 $('customInk').value=settings.ink;$('accentColor').value=settings.accent;$('pageSize').value=settings.pageSize;for(const id of ['margin','natural','animate'])$(id).checked=settings[id];$('authorName').value=settings.author;
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===settings.view));
}
function changed(){updateControls();safeSave();queuePreview()}
for(const id of ['size','line','slant','spacing'])$(id).oninput=e=>{settings[id]=Number(e.target.value);changed()};
for(const id of ['margin','natural','animate'])$(id).onchange=e=>{settings[id]=e.target.checked;changed()};
$('accentColor').oninput=e=>{settings.accent=e.target.value;changed()};$('authorName').oninput=e=>{settings.author=e.target.value;safeSave();queuePreview()};$('pageSize').onchange=e=>{settings.pageSize=e.target.value;changed()};

const measure=document.createElement('canvas').getContext('2d');
function dimensions(s){return s.pageSize==='a4'?{w:620,h:877,mm:[210,297]}:s.pageSize==='a5'?{w:520,h:735,mm:[148,210]}:{w:550,h:745,mm:[165,224]}}
function textWidth(t,s,em=false,sz=s.size){measure.font=fontWeight(s,em)+' '+sz+'px '+fontStack(s);if('letterSpacing'in measure)measure.letterSpacing=s.spacing+'px';return measure.measureText(t).width}
const sym = {times:'×',cdot:'·',div:'÷',pm:'±',le:'≤',leq:'≤',ge:'≥',geq:'≥',neq:'≠',infty:'∞',to:'→',rightarrow:'→',leftarrow:'←',alpha:'α',beta:'β',gamma:'γ',theta:'θ',pi:'π',Omega:'Ω',omega:'ω',sum:'∑',int:'∫',forall:'∀',exists:'∃',in:'∈',land:'∧',lor:'∨',neg:'¬',approx:'≈'};
const superMap={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','n':'ⁿ','i':'ⁱ'};
const subMap={'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋','n':'ₙ','i':'ᵢ'};
function plainMath(t){return t.replace(/\\([a-zA-Z]+)/g,(m,k)=>sym[k]||m).replace(/\^(\{[^}]+\}|[0-9ni+-])/g,(m,v)=>{let a=v.replace(/[{}]/g,'');return Array.from(a).every(x=>superMap[x])?Array.from(a,x=>superMap[x]).join(''):m}).replace(/_(\{[^}]+\}|[0-9ni+-])/g,(m,v)=>{let a=v.replace(/[{}]/g,'');return Array.from(a).every(x=>subMap[x])?Array.from(a,x=>subMap[x]).join(''):m})}
function mathLayout(raw,s){
 const tokens=[];const re=/\\frac\{([^{}]*)\}\{([^{}]*)\}|\\sqrt\{([^{}]*)\}|\\matrix\{([^{}]*)\}|\\begin\{(?:bmatrix|pmatrix|matrix)\}([\s\S]*?)\\end\{(?:bmatrix|pmatrix|matrix)\}/g;let end=0,m;
 const text=t=>{if(t){t=plainMath(t);tokens.push({type:'text',text:t,w:textWidth(t,s)})}};
 while((m=re.exec(raw))){text(raw.slice(end,m.index));if(m[1]!==undefined){const a=plainMath(m[1]),b=plainMath(m[2]),sz=s.size*.75;tokens.push({type:'frac',a,b,w:Math.max(textWidth(a,s,false,sz),textWidth(b,s,false,sz))+8})}
 else if(m[3]!==undefined){const t=plainMath(m[3]);tokens.push({type:'root',t,w:textWidth(t,s)+s.size*.8+8})}
 else{const data=(m[4]!==undefined?m[4].split(';').map(r=>r.split(',')):m[5].split(/\\\\/).map(r=>r.split('&'))).map(r=>r.map(v=>plainMath(v.trim())));if(data.length>14||Math.max(...data.map(r=>r.length))>12){text(m[0])}else{const cols=Math.max(...data.map(r=>r.length)),sz=s.size*.8,widths=Array.from({length:cols},(_,i)=>Math.max(sz,...data.map(r=>textWidth(r[i]||'',s,false,sz)))+12);tokens.push({type:'matrix',data,widths,w:widths.reduce((a,b)=>a+b,0)+16})}}
 end=re.lastIndex}
 text(raw.slice(end));const high=Math.max(s.line,...tokens.map(t=>t.type==='matrix'?t.data.length*s.size*.95+12:t.type==='frac'?s.size*1.9+6:s.line));return {tokens,w:tokens.reduce((a,t)=>a+t.w,0),h:high};
}
function inline(line,s){
 let output=[];let pos=0;const pattern=/\*\*([^*]+)\*\*|__([^_]+)__|\[c=(#[0-9a-fA-F]{6})\]([\s\S]*?)\[\/c\]|\$([^$]+)\$/g;
 function add(t,style={}){for(const a of t.match(/\s+|[^\s]+/gu)||[])output.push({type:'text',text:a,w:textWidth(a,s,style.bold),...style})}
 let m;
 while((m=pattern.exec(line))){add(line.slice(pos,m.index));if(m[1]!==undefined)add(m[1],{bold:true,color:s.accent});else if(m[2]!==undefined)add(m[2],{under:true});else if(m[3]!==undefined)add(m[4],{color:m[3]});else{const math=mathLayout(m[5],s);output.push({type:'math',math,w:math.w,h:math.h})}pos=pattern.lastIndex}
 add(line.slice(pos));return output;
}
function layout(text,s){
 const {w,h}=dimensions(s),left=s.margin?65:31,right=30,top=38,bottom=35,area=w-left-right;const result=[[]];let y=top, count=0;
 function page(){if(result.length>=120)throw Error('120 sahifadan oshdi. Matnni qismlarga bo‘lib yarating.');result.push([]);y=top}
 function reserve(height){if(y+height>h-bottom&&result.at(-1).length)page()}
 function line(tokens,center=false){const height=Math.max(s.line,s.size*1.35,...tokens.map(t=>t.h||0));reserve(height);const tw=tokens.reduce((a,t)=>a+t.w,0);result.at(-1).push({kind:'line',tokens,x:center?left+(area-tw)/2:left,y:y+height*.53,h:height});y+=height;count++}
 function wrapTokens(tokens,center){let row=[],width=0;const flush=()=>{while(row.length&&/^\s+$/.test(row.at(-1).text||''))row.pop();line(row,center);row=[];width=0};
 for(let t of tokens){if(t.type==='text'&&t.w>area){for(const c of Array.from(t.text)){const item={...t,text:c,w:textWidth(c,s,t.bold)};if(width+item.w>area&&row.length)flush();row.push(item);width+=item.w}continue}
 if(t.w>area&&t.type==='math'){t={...t,scale:area/t.w,w:area,h:t.h*area/t.w}}
 if(width+t.w>area&&row.length)flush();if(!row.length&&t.type==='text'&&/^\s+$/.test(t.text))continue;row.push(t);width+=t.w}
 if(row.length||!tokens.length)flush();
 }
 const lines=text.replace(/\r\n?/g,'\n').split('\n');
 for(let i=0;i<lines.length;i++){
 let l=lines[i];
 const im=l.match(/^\[image:(img\d+)\]$/);
 if(im){const img=insertedImages.get(im[1]);if(!img){wrapTokens(inline('[Rasm joriy seansda mavjud emas]',s),false);continue}const iw=Math.min(area,img.width),ih=Math.min(h-top-bottom-10,iw*img.height/img.width),rw=ih*img.width/img.height;reserve(ih+12);result.at(-1).push({kind:'image',img,x:left+(area-rw)/2,y,w:rw,h:ih});y+=ih+12;continue}
 if(/^\s*\|.*\|\s*$/.test(l)){
 let rows=[];while(i<lines.length&&/^\s*\|.*\|\s*$/.test(lines[i])){const cells=lines[i].trim().slice(1,-1).split('|').map(v=>v.trim());if(!cells.every(v=>/^:?-{3,}:?$/.test(v)))rows.push(cells);i++}i--;
 if(!rows.length)continue;const cols=Math.max(...rows.map(r=>r.length));if(cols>15){for(const r of rows)wrapTokens(inline(r.join(' | '),s),false);continue}
 const cw=area/cols;
 for(const cells of rows){const wrapped=cells.map(c=>{const tok=inline(c,s);let a=[[]],sum=0;for(const t of tok){if(t.w>cw-12){if(t.type==='text'){for(const ch of Array.from(t.text)){const q={...t,text:ch,w:textWidth(ch,s,t.bold)};if(sum+q.w>cw-12&&a.at(-1).length){a.push([]);sum=0}a.at(-1).push(q);sum+=q.w}}else{const k=(cw-12)/t.w;if(sum&&a.at(-1).length)a.push([]);a.at(-1).push({...t,w:t.w*k,h:t.h*k,scale:k});sum=t.w*k}continue}if(sum+t.w>cw-12&&a.at(-1).length){a.push([]);sum=0}a.at(-1).push(t);sum+=t.w}return a});
 const rh=Math.max(s.line,...wrapped.flat().map(ll=>Math.max(s.line,...ll.map(t=>t.h||0))))*Math.max(1,...wrapped.map(a=>a.length))+10;
 if(rh>h-top-bottom){wrapTokens(inline(cells.join(' | '),s),false);continue}
 reserve(rh);result.at(-1).push({kind:'table',cells:wrapped,cols,cw,x:left,y,h:rh,lineH:(rh-10)/Math.max(1,...wrapped.map(a=>a.length))});y+=rh}
 continue
 }
 const center=/^#\s+/.test(l);if(center){l=l.replace(/^#\s+/,'');reserve(Math.max(s.line,s.size*1.35)*3)}if(!l.trim()){line([],false);continue}wrapTokens(inline(l,s),center)
 }
 return result;
}
function random(n){const x=Math.sin(n*91.733+23.17)*43758.5453;return x-Math.floor(x)}
function drawPaper(ctx,w,h,s,index,clean=false){
 ctx.fillStyle=clean?'#fff':s.natural?'#faf6eb':'#fffdf8';ctx.fillRect(0,0,w,h);
 if(s.natural&&!clean){const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#a0835020');g.addColorStop(.12,'#fffdf700');g.addColorStop(.85,'#fffdf700');g.addColorStop(1,'#90733d10');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);for(let i=0;i<2400;i++){ctx.fillStyle=i%3?'#a9916c0a':'#ffffff30';ctx.fillRect(random(i+index*271)*w,random(i+7000)*h,1,1)}}
 const start=16;ctx.strokeStyle='#8199c16b';ctx.lineWidth=.55;
 if(s.paper!=='blank'){ctx.beginPath();const spacing=s.paper==='grid'?16:Math.max(16,s.line);for(let y=start;y<h;y+=spacing){ctx.moveTo(0,y+.5);ctx.lineTo(w,y+.5)}if(s.paper==='grid')for(let x=0;x<w;x+=16){ctx.moveTo(x+.5,0);ctx.lineTo(x+.5,h)}ctx.stroke()}
 if(s.margin){ctx.strokeStyle='#ca5d628d';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(51,0);ctx.lineTo(51,h);ctx.stroke()}
 if(s.author&&s.margin){ctx.save();ctx.translate(25,h/2);ctx.rotate(-Math.PI/2);ctx.fillStyle=s.ink;ctx.textAlign='center';ctx.font=(s.size*.83)+'px '+fontStack(s);ctx.fillText(s.author,0,0,h-70);ctx.restore()}
 ctx.font='11px Georgia';ctx.textAlign='center';ctx.fillStyle='#8b7b67';ctx.fillText(String(index+1),w/2,h-11);ctx.textAlign='left';
}
function penText(ctx,t,x,y,s,style={},size=s.size,align='left'){ctx.save();ctx.translate(x,y);if(s.slant)ctx.transform(1,0,-Math.tan(s.slant*Math.PI/180),1,0,0);ctx.font=fontWeight(s,style.bold)+' '+size+'px '+fontStack(s);if('letterSpacing'in ctx)ctx.letterSpacing=s.spacing+'px';ctx.fillStyle=style.color||s.ink;ctx.strokeStyle=style.color||s.ink;ctx.textAlign=align;ctx.textBaseline='middle';ctx.globalAlpha=s.natural?.88+random(Math.round(x+y*129))*.12:1;ctx.fillText(t,0,0);if(style.under){ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,size*.57);ctx.lineTo(textWidth(t,s,style.bold,size),size*.57);ctx.stroke()}ctx.restore()}
function drawMath(ctx,math,x,y,s,scale=1){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);let p=0;ctx.strokeStyle=s.ink;ctx.lineWidth=.9;
 for(const t of math.tokens){if(t.type==='text')penText(ctx,t.text,p,0,s);else if(t.type==='frac'){const sz=s.size*.75;penText(ctx,t.a,p+t.w/2,-sz*.7,s,{},sz,'center');penText(ctx,t.b,p+t.w/2,sz*.7,s,{},sz,'center');ctx.beginPath();ctx.moveTo(p+2,0);ctx.lineTo(p+t.w-2,0);ctx.stroke()}
 else if(t.type==='root'){penText(ctx,'√',p,0,s);penText(ctx,t.t,p+s.size*.8,0,s);ctx.beginPath();ctx.moveTo(p+s.size*.65,-s.size*.55);ctx.lineTo(p+t.w-2,-s.size*.55);ctx.stroke()}
 else if(t.type==='matrix'){const rh=s.size*.95,ht=t.data.length*rh;ctx.beginPath();ctx.moveTo(p+5,-ht/2);ctx.lineTo(p+1,-ht/2);ctx.lineTo(p+1,ht/2);ctx.lineTo(p+5,ht/2);ctx.moveTo(p+t.w-5,-ht/2);ctx.lineTo(p+t.w-1,-ht/2);ctx.lineTo(p+t.w-1,ht/2);ctx.lineTo(p+t.w-5,ht/2);ctx.stroke();t.data.forEach((r,i)=>{let a=p+8;t.widths.forEach((width,j)=>{penText(ctx,r[j]||'',a+width/2,-ht/2+(i+.5)*rh,s,{},s.size*.8,'center');a+=width})})}p+=t.w}
 ctx.restore();
}
function drawTokens(ctx,tokens,x,y,s){for(const token of tokens){if(token.type==='math')drawMath(ctx,token.math,x,y,s,token.scale||1);else{const shift=s.natural?(random(Math.round(x*62+y*37))-.5)*.65:0;penText(ctx,token.text,x,y+shift,s,token)}x+=token.w}}
function renderPage(index,s=settings,clean=false,pList=pages,scale=2){const {w,h}=dimensions(s);const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);const ctx=c.getContext('2d');ctx.scale(scale,scale);drawPaper(ctx,w,h,s,index,clean);if(!pList[index]){ctx.fillStyle=clean?'#fff':s.natural?'#faf6eb':'#fffdf8';ctx.fillRect(w/2-18,h-22,36,18)}for(const block of pList[index]||[]){if(block.kind==='line')drawTokens(ctx,block.tokens,block.x,block.y,s);else if(block.kind==='image')ctx.drawImage(block.img,block.x,block.y,block.w,block.h);else if(block.kind==='table'){ctx.strokeStyle=s.ink;ctx.lineWidth=.85;ctx.strokeRect(block.x,block.y,block.cw*block.cols,block.h);for(let j=1;j<block.cols;j++){ctx.beginPath();ctx.moveTo(block.x+j*block.cw,block.y);ctx.lineTo(block.x+j*block.cw,block.y+block.h);ctx.stroke()}for(let j=0;j<block.cols;j++){const lines=block.cells[j]||[];lines.forEach((ts,k)=>drawTokens(ctx,ts,block.x+j*block.cw+5,block.y+5+(k+.5)*block.lineH,s))}}}return c}
async function refreshPreview(){const ticket=++renderTicket;await loadFont();if(ticket!==renderTicket||step===3)return;try{const p=layout(editor.value.trim().slice(0,3500)||sample,settings);const c=renderPage(0,settings,false,p,1.4),target=$('liveCanvas');target.width=c.width;target.height=c.height;target.getContext('2d').drawImage(c,0,0)}catch{}}
function queuePreview(){clearTimeout(previewTimer);if(step!==3)previewTimer=setTimeout(refreshPreview,220)}
async function generate(){
 if(!editor.value.trim()){setStep(1);status('editStatus','Avval matn kiriting.');return}
 if(editor.value.length>70000){status('settingsStatus','Matn 70 000 belgidan oshdi. Uni qismlarga ajrating.');setStep(2);return}
 const btn=$('generate');btn.disabled=true;btn.textContent='Tayyorlanmoqda…';try{await loadFont();pages=layout(editor.value,settings);pageIndex=0;step=3;renderTicket++;document.querySelectorAll('.step').forEach((el,i)=>el.hidden=i!==2);document.querySelectorAll('[data-step]').forEach(b=>{if(b.dataset.step==='3')b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});document.querySelector('.workbench').classList.add('is-result');$('deskPreview').hidden=true;displayResult(true);safeSave();window.scrollTo({top:0,behavior:'auto'})}catch(e){setStep(2);status('settingsStatus',e.message||'Qo‘lyozma yaratilmadi.')}finally{btn.disabled=false;btn.textContent='Qo‘lyozma yaratish'}}
$('generate').onclick=generate;
function visibleIndices(){return settings.view==='spread'?[pageIndex,pageIndex+1]:[pageIndex]}
function displayResult(animate=false){
 const holder=$('resultPaper');holder.replaceChildren();const book=document.createElement('div');book.className=settings.view==='spread'?'spread-book':'single-book';
 for(const idx of visibleIndices()){const im=document.createElement('img');im.className='page-image'+(animate&&settings.animate?' writing':'');im.alt=idx<pages.length?'Qo‘lyozma '+(idx+1)+'-sahifa':'Daftarning bo‘sh sahifasi';const c=renderPage(idx,settings,settings.view==='single',idx<pages.length?pages:[],1.7);im.src=c.toDataURL('image/png');book.append(im)}
 holder.append(book);$('resultCount').textContent=pages.length+' ta sahifa';$('pageIndicator').textContent=settings.view==='spread'&&pageIndex+1<pages.length?(pageIndex+1)+'–'+(pageIndex+2)+' / '+pages.length:(pageIndex+1)+' / '+pages.length;
 $('prevPage').disabled=pageIndex===0;$('nextPage').disabled=pageIndex+(settings.view==='spread'?2:1)>=pages.length;updateControls();
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{settings.view=b.dataset.view;if(settings.view==='spread')pageIndex=pageIndex-pageIndex%2;safeSave();displayResult()});
$('prevPage').onclick=()=>{pageIndex=Math.max(0,pageIndex-(settings.view==='spread'?2:1));displayResult()};
$('nextPage').onclick=()=>{pageIndex=Math.min(pages.length-1,pageIndex+(settings.view==='spread'?2:1));displayResult()};
function exportCanvas(){
 const ids=visibleIndices();if(ids.length===1)return renderPage(ids[0],settings,true);const a=renderPage(ids[0]),b=renderPage(ids[1],settings,false,ids[1]<pages.length?pages:[]);const c=document.createElement('canvas');c.width=a.width+b.width;c.height=a.height;const ctx=c.getContext('2d');ctx.drawImage(a,0,0);ctx.drawImage(b,a.width,0);const g=ctx.createLinearGradient(a.width-24,0,a.width+24,0);g.addColorStop(0,'transparent');g.addColorStop(.48,'#3c2c2440');g.addColorStop(.52,'#e8dfcc44');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(a.width-24,0,48,c.height);return c
}
function blobCanvas(c,type='image/png'){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Fayl yaratilmadi')),type,.94))}
function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function exportFile(kind){
 if(exportBusy||!pages.length)return;exportBusy=true;document.querySelectorAll('[data-export]').forEach(b=>b.disabled=true);$('printBtn').disabled=true;status('exportStatus','Fayl tayyorlanmoqda…');
 try{
 const base='KM-Husnixat';
 if(kind==='pdf'){const lib=await loadScript('vendor/pdf-lib.min.js','PDFLib');const doc=await lib.PDFDocument.create();const {mm}=dimensions(settings);for(let i=0;i<pages.length;i++){status('exportStatus','PDF: '+(i+1)+' / '+pages.length);const c=renderPage(i,settings,true);const image=await doc.embedJpg(await (await blobCanvas(c,'image/jpeg')).arrayBuffer());const p=doc.addPage(mm.map(n=>n*72/25.4));p.drawImage(image,{x:0,y:0,width:p.getWidth(),height:p.getHeight()});c.width=c.height=1}download(new Blob([await doc.save()],{type:'application/pdf'}),base+'.pdf')}
 else if(kind==='zip'){const Zip=await loadScript('vendor/jszip.min.js','JSZip');const z=new Zip();for(let i=0;i<pages.length;i++){status('exportStatus','ZIP: '+(i+1)+' / '+pages.length);const c=renderPage(i,settings,true);z.file('sahifa-'+String(i+1).padStart(3,'0')+'.png',await blobCanvas(c));c.width=c.height=1}z.file('matn.txt',editor.value);download(await z.generateAsync({type:'blob'}),base+'.zip')}
 else{const c=exportCanvas();if(kind==='svg'){const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+c.width+'" height="'+c.height+'" viewBox="0 0 '+c.width+' '+c.height+'"><image width="'+c.width+'" height="'+c.height+'" href="'+c.toDataURL()+'"/></svg>';download(new Blob([svg],{type:'image/svg+xml'}),base+'-'+(pageIndex+1)+'.svg')}else download(await blobCanvas(c,kind==='jpg'?'image/jpeg':'image/png'),base+'-'+(pageIndex+1)+'.'+kind)}
 status('exportStatus','Fayl yuklab olishga tayyorlandi.');
 }catch(e){status('exportStatus','Fayl yaratilmadi: '+(e.message||'Qayta urinib ko‘ring.'))}finally{exportBusy=false;document.querySelectorAll('[data-export]').forEach(b=>b.disabled=false);$('printBtn').disabled=false}
}
document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>exportFile(b.dataset.export));
$('printBtn').onclick=async()=>{const root=$('printRoot');root.replaceChildren();for(let i=0;i<pages.length;i++){const im=document.createElement('img');im.src=renderPage(i,settings,true).toDataURL();root.append(im)}await Promise.all(Array.from(root.querySelectorAll('img'),im=>im.decode().catch(()=>{})));window.print()};window.addEventListener('afterprint',()=>$('printRoot').replaceChildren());
updateControls();updateText();
})();
