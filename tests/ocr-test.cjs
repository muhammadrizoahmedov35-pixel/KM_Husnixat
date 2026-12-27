// Test bundled four-language data and real Tesseract OCR in Node.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {createWorker}=require(process.env.TESSERACT_MODULE||'tesseract.js');
const {createCanvas}=require(process.env.CANVAS_MODULE||'@napi-rs/canvas');
(async()=>{for(const [lang,phrase,needle] of [['eng','Hello world. Physics notes.','Hello'],['uzb','Salom dunyo. Fizika darsi.','Salom'],['rus','Привет мир. Физика.','Привет'],['tur','Merhaba dünya. Fizik dersi.','Merhaba']]){
 const c=createCanvas(1100,200),ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1100,200);ctx.fillStyle='black';ctx.font='55px sans-serif';ctx.fillText(phrase,25,90);
 const worker=await createWorker(lang,1,{langPath:path.resolve(__dirname,'../public/vendor/ocr/lang'),cacheMethod:'none'});try{const {data}=await worker.recognize(c.toBuffer('image/png'));console.log(lang,JSON.stringify(data.text.trim()));assert(data.text.toLowerCase().includes(needle.toLowerCase()));}finally{await worker.terminate()}
}})().catch(e=>{console.error(e);process.exitCode=1});
