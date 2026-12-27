// Render/layout smoke tests with a real Canvas implementation and a minimal DOM shim.
// Run with CANVAS_MODULE pointing at @napi-rs/canvas, or npm install it locally.
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const canvas=require(process.env.CANVAS_MODULE||'@napi-rs/canvas');
const root=path.resolve(__dirname,'..'),out=process.env.TEST_OUTPUT||path.join(root,'..','husnixat-qa');
fs.mkdirSync(out,{recursive:true});
const fontDir=path.join(root,'public/assets/fonts');
for(const file of fs.readdirSync(fontDir)){if(file.endsWith('.ttf'))canvas.GlobalFonts.registerFromPath(path.join(fontDir,file));}
const map=new Map();
function elem(){return {value:'',style:{setProperty(){}},dataset:{},classList:{add(){},remove(){}},append(){},addEventListener(){},setAttribute(){},toggleAttribute(){},removeAttribute(){}}}
const document={getElementById(id){if(!map.has(id))map.set(id,elem());return map.get(id)},createElement(tag){return tag==='canvas'?canvas.createCanvas(1,1):elem()},querySelectorAll(){return[]}};
const sandbox={document,localStorage:{getItem(){return null},setItem(){}},window:{addEventListener(){}},setTimeout(){return 0},clearTimeout(){},console};
const source=fs.readFileSync(path.join(root,'public/app.js'),'utf8').replace(/\}\)\(\);\s*$/, 'globalThis.engine={layout,renderPage,mathLayout,inline,plainMath,defaults,fonts,sample,dimensions,drawPaper,insertedImages};})();');
vm.runInNewContext(source,sandbox);const e=sandbox.engine,s={...e.defaults};
const basic=e.layout(e.sample,s);assert(basic.length>=1);
const frac=e.mathLayout('\\frac{a}{b}',s);assert.equal(frac.tokens[0].type,'frac');
const matrix=e.mathLayout('\\matrix{1,2;3,4}',s);assert.equal(matrix.tokens[0].type,'matrix');assert.equal(matrix.tokens[0].data.length,2);
assert.equal(e.plainMath('x^2'), 'x²');assert.equal(e.plainMath('R_1'), 'R₁');
assert.equal(e.inline('**muhim**',s)[0].color,s.accent);
assert.equal(e.inline('[c=#ff0000]test[/c]',s)[0].color,'#ff0000');
assert.equal(e.inline('__tag__',s)[0].under,true);
const sampleMath=e.sample+'\n\n# Matematika\n$A = \\matrix{4,4,-2;8,8,-4;4,5,-3}$\n$\\frac{a}{b} + x^2 = 42$\n';
for(let i=0;i<7;i++){const ss={...s,font:i},pages=e.layout(sampleMath,ss);const c=e.renderPage(0,ss,false,pages);assert(c.width>1000);const png=c.toBuffer('image/png');assert(png.length>3000);fs.writeFileSync(path.join(out,'font-'+i+'.png'),png);}
const demo=e.layout(sampleMath,s);const first=e.renderPage(0,s,false,demo),second=e.renderPage(1,s,false,demo);const spread=canvas.createCanvas(first.width+second.width,first.height),sc=spread.getContext('2d');sc.drawImage(first,0,0);sc.drawImage(second,first.width,0);const g=sc.createLinearGradient(first.width-25,0,first.width+25,0);g.addColorStop(0,'transparent');g.addColorStop(.5,'#5a402d55');g.addColorStop(1,'transparent');sc.fillStyle=g;sc.fillRect(first.width-25,0,50,spread.height);fs.writeFileSync(path.join(out,'notebook.png'),spread.toBuffer('image/png'));
const text='Uzun matn qismlarga bo‘linadi. '.repeat(600);const long=e.layout(text,s);assert(long.length>5);let reconstructed=long.flat().filter(x=>x.kind==='line').flatMap(x=>x.tokens).map(t=>t.text).join('');assert.equal(reconstructed.replace(/\s/g,''),text.replace(/\s/g,''));
const wide=e.layout('W'.repeat(1000),s);assert.equal(wide.flat().flatMap(x=>x.tokens).map(t=>t.text).join(''),'W'.repeat(1000));
for(const mode of ['grid','lined','blank']){let ss={...s,paper:mode};let c=e.renderPage(0,ss,true,e.layout('Salom',ss));assert(c.toBuffer('image/png').length>1000)}
const jszip=require(path.join(root,'public/vendor/jszip.min.js')),pdfLib=require(path.join(root,'public/vendor/pdf-lib.min.js'));
(async()=>{const c=e.renderPage(0,s,true,basic);const pdf=await pdfLib.PDFDocument.create();const im=await pdf.embedJpg(c.toBuffer('image/jpeg'));const pg=pdf.addPage([595,842]);pg.drawImage(im,{x:0,y:0,width:595,height:842});const result=await pdf.save();assert(Buffer.from(result).subarray(0,4).toString()==='%PDF');const z=new jszip();z.file('sahifa-001.png',c.toBuffer('image/png'));const zb=await z.generateAsync({type:'nodebuffer'});assert((await jszip.loadAsync(zb)).file('sahifa-001.png'));fs.writeFileSync(path.join(out,'test.pdf'),result);console.log('PASS: 7 fonts, wrapping, pagination, inline markup, fractions/matrices, 3 paper styles, canvas, PDF and ZIP. Pages:',long.length)})().catch(err=>{console.error(err);process.exitCode=1});
