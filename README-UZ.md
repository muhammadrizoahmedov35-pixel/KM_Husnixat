# KM Husnixat

Matn va rasmlardan husnixat uslubidagi raqamli konspekt tayyorlovchi statik veb-ilova.

## Vercel'ga joylash
1. ZIP faylini oching. GitHub'da KM-Husnixat nomli yangi repository yarating.
2. ZIP ichidagi public/, tests/, package.json, vercel.json, README-UZ.md va .gitignore fayl/papkalarini repository asosiy (root) qismiga joylang. Papka tuzilishini o'zgartirmang. public/vendor/ocr/, public/vendor/ocr/lang/ hamda public/assets/fonts/ ichidagi barcha fayllar kerak.
3. Vercel'da yangi project ochib GitHub repository'ni import qiling. Framework Preset: Other. Root Directory: repository root. vercel.json outputDirectory sifatida public ni belgilagan. Agar qo'lda sozlasangiz Output Directory = public.
4. Deploy qiling va Vercel bergan .vercel.app manzilini oching.
5. Avval Namuna → Davom etish → yozuv uslubi → Qo'lyozma yaratish. PDF va PNG yuklang. Rasm bo'limida aniq bosma matn suratini tanlab OCR'ni ham sinab ko'ring.

Environment Variables, API key, TiDB, Supabase va server kerak emas. OCR (Tesseract.js), shriftlar, PDF/ZIP kutubxonalari va 4 ta OCR tili loyiha ichida. Shuning uchun brauzerga yuklanganidan keyin xizmat pullik API ishlatmaydi; hosting tarif/limitlari hosting provayderiga tegishli.

## Mahalliy ishga tushirish
Python o'rnatilgan kompyuterda project root'dan:

    python -m http.server 8873 --directory public

So'ng http://127.0.0.1:8873 ni oching. index.html faylini file:// orqali bevosita ochish OCR worker uchun mos emas.

## Funksiyalar
- Matn kiritish, tanlangan so'zni qalin/ajratilgan rangda ko'rsatish, chizish, mustaqil rang.
- JPG, PNG, WebP, BMP rasmlardan OCR: uzb, eng, rus, tur. Rasmlarni chizma sifatida ham joylash.
- 7 xil mahalliy shrift: Marck Script, Caveat, Patrick Hand, Dancing Script, Neucha, Bad Script, Kalam Bold.
- Katak, yo'llik, oq sahifa. Maktab daftari, A4, A5. Qizil hoshiya, ixtiyoriy ism.
- Siyoh, qiyalik, yozuv o'lchami, satr/harf oraliqlari, ikki sahifali daftar va bitta sahifa ko'rinishi.
- Ko'p sahifali PDF, barcha PNG va matnli ZIP, joriy ko'rinish PNG/JPG/SVG, chop etish.
- Matn va sozlamalar localStorage'da saqlanadi. Kiritilgan chizma rasmlari joriy seansda saqlanadi; sahifani yangilashdan oldin eksport qiling.
- Matn kompyuter yoki telefon brauzerida qayta ishlanadi; serverga yuborilmaydi. Umumiy qurilmada ishlatsangiz yangi konspekt tugmasi orqali mahalliy matnni o'chiring.
- 70 000 belgigacha, maksimal 120 sahifa. Juda katta fayllarni bo'lib ishlatish mumkin.

## Formatlash
Matnni belgilab toolbar tugmalarini bosing. Yoki:
- # Sarlavha — markazda
- **Muhim** — ajratilgan rang
- __matn__ — tagiga chizish
- [c=#ff0000]Matn[/c] — alohida rang
- $v=\frac{s}{t}$ — kasr
- $x^2 + R_1$ — daraja/indeks
- $\sqrt{x}$ — ildiz
- $A=\matrix{1,2;3,4}$ — matritsa
- Bir nechta | A | B | shaklidagi ketma-ket satrlar — jadval.

## Cheklovlar
Husnixat — shrift va Canvas orqali chizilgan raqamli sahifa, haqiqiy inson yozuvi fotosi emas. Animatsiya sahifa yozuvining bosqichma-bosqich namoyishi, individual qalam zarbalarini simulyatsiya qilmaydi. OCR qo'lyozma, murakkab formulalar va chizmalarni xatosiz tanishga kafolat bermaydi. Formulalar oddiy kasr, ildiz, matritsa, indeks va matematik belgilarni qo'llaydi; murakkab LaTeX'ni to'liq render qilmaydi. Diagrammalarni rasm ko'rinishida joylash mumkin. Ayrim shriftlarda kirill yoki maxsus belgilar uchun boshqa husnixat shriftidan zaxira glif ishlatiladi. SVG fayl ichida yuqori aniqlikdagi raster sahifa mavjud, u tahrirlanadigan vektor chizmalari emas.

## Tekshiruv
- npm test — JS sintaksisi.
- tests/render-test.cjs — Canvas bilan shriftlar, pagination, ranglar, matematika, PDF/ZIP.
- tests/ocr-test.cjs — ingliz, o‘zbek, rus, turk bosma matni uchun OCR.
- tests/smoke.py — Chromium/Playwright mavjud joyda brauzer smoke test. Python Playwright va Pillow talab etiladi; testdan oldin mahalliy HTTP serverni ishga tushiring.
- Node test uchun @napi-rs/canvas, tesseract.js test qo'shimchalari kerak yoki tegishli *_MODULE muhit o'zgaruvchisi orqali lokal yo'llarni berish mumkin. Veb-ilovaning deploy'i uchun npm install shart emas.
- Tayyorlangan muhitda Canvas va OCR testlari muvaffaqiyatli. Chromium brauzer binari mavjud emasligi sabab real mobil brauzer testi yakunlanmagan. Vercel production'da deploy va mobil tekshiruvni bajaring.

Muallif: KomilovaM ✦ — https://komilovam-unicv.vercel.app/
Ochiq manbali shrift va kutubxonalar litsenziyalari: public/vendor/licenses/.
