from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import io, time, zipfile
url='http://127.0.0.1:8873'
out=Path('../husnixat-qa');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'],headless=True)
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,accept_downloads=True)
 page=ctx.new_page();errors=[];http=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:http.append((r.status,r.url)) if r.status>=400 else None)
 page.goto(url);page.wait_for_load_state('networkidle')
 page.locator('#sampleBtn').click();page.screenshot(path=str(out/'mobile-editor.png'),full_page=True)
 page.locator('#toSettings').click();page.wait_for_timeout(500);assert page.locator('[data-font]').count()==7
 for i in range(7):
  page.locator(f'[data-font="{i}"]').click()
  assert page.locator(f'[data-font="{i}"]').get_attribute('aria-pressed')=='true'
 page.locator('[data-font="0"]').click()
 page.screenshot(path=str(out/'mobile-settings.png'),full_page=True)
 page.locator('#generate').click();page.wait_for_selector('#step3:not([hidden])');assert page.locator('#resultPaper img').count()==2
 page.screenshot(path=str(out/'mobile-result.png'),full_page=True)
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 page.locator('[data-view="single"]').click();assert page.locator('#resultPaper img').count()==1
 for ext in ['png','jpg','svg','pdf','zip']:
  with page.expect_download(timeout=45000) as d:page.locator(f'[data-export="{ext}"]').click()
  name=out/d.value.suggested_filename;d.value.save_as(str(name));assert name.stat().st_size>100
  print('download',name.name,name.stat().st_size,flush=True)
  if ext=='pdf':assert name.read_bytes().startswith(b'%PDF')
  if ext=='zip':
   with zipfile.ZipFile(name) as z:assert 'sahifa-001.png' in z.namelist() and 'matn.txt' in z.namelist()
 page.locator('[data-go="1"]').last.click();page.locator('#noteText').fill('');page.locator('#imageMode').click()
 img=Image.new('RGB',(1000,220),'white');d=ImageDraw.Draw(img);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',50);d.text((30,30),'Hello world. Physics notes.',fill='black',font=font);buf=io.BytesIO();img.save(buf,format='PNG')
 page.locator('#imageFile').set_input_files({'name':'ocr-test.png','mimeType':'image/png','buffer':buf.getvalue()});page.locator('#ocrLang').select_option('eng');page.locator('#ocrBtn').click()
 try:page.wait_for_function('document.querySelector("#ocrStatus").textContent.includes("Matn qo‘shildi") || document.querySelector("#ocrStatus").textContent.includes("Matn tanilmadi")',timeout=90000)
 except:pass
 print('OCR status',page.locator('#ocrStatus').inner_text(),flush=True);print('OCR text',page.locator('#noteText').input_value(),flush=True)
 assert 'Hello world' in page.locator('#noteText').input_value()
 page.locator('#textMode').click();page.locator('#noteText').fill('Test\n'+'Uzun matn. ' * 400);page.locator('#toSettings').click();page.locator('#generate').click();page.wait_for_selector('#step3:not([hidden])');assert page.locator('#nextPage').is_enabled();page.locator('#nextPage').click();assert page.locator('#prevPage').is_enabled()
 page.set_viewport_size({'width':1280,'height':900});page.locator('[data-go="1"]').last.click();page.locator('#noteText').fill('');page.locator('#sampleBtn').click();page.wait_for_timeout(700);page.screenshot(path=str(out/'desktop.png'),full_page=True)
 print('HTTP errors',http,'JS errors',errors,flush=True);assert not errors and not http
 b.close()
print('ALL SMOKE TESTS OK',flush=True)
