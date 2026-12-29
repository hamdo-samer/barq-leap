'use strict'
const texts={
 brand:['قفزة برق','Barq Leap','Barq Leap'],
 tiny:['تحدّي اليوم · لعبة مجانية','Daily challenge · Free to play','Günlük görev · Ücretsiz oyun'],
 headline:['هل تعبر الجزر الـ12؟','Can you cross all 12 islands?','12 adayı geçebilir misin?'],
 pitch:['اضغط مطوّلًا، وراقب مسار القفزة. عندما يصبح ذهبيًا، أفلت ليهبط برق في المنتصف. احذر الجزيرة الخامسة، فهي تتحرّك!','Hold to aim. When the arc turns gold, release to land in the center. Watch out for the fifth island. It moves!','Nişan almak için basılı tut. Çizgi altın rengine döndüğünde bırak ve adanın ortasına in. Beşinci adaya dikkat, hareket ediyor!'],
 play:['العب مجانًا الآن','Play for free','Ücretsiz oyna'],
 install:['على الهاتف، افتح اللعبة ثم اختر «طريقة اللعب» لتجد خيار التثبيت في المتصفحات المتوافقة.','On mobile, open the game and choose How to play for installation on supported browsers.','Telefonda oyunu aç. Desteklenen tarayıcılarda yükleme seçeneği için Nasıl oynanır bölümüne git.'],
 pc:['نسخة الحاسوب','Desktop','Bilgisayar'],
 mobile:['أندرويد تجريبي','Android beta','Android beta'],
 desktop:['على الحاسوب، فكّ ضغط الملف وافتح index.html في متصفح حديث. يمكنك اللعب دون إنترنت.','On desktop, extract the ZIP and open index.html in a modern browser to play offline.','Bilgisayarda ZIP dosyasını çıkart ve çevrimdışı oynamak için index.html dosyasını modern bir tarayıcıda aç.'],
 android:['نسخة أندرويد التجريبية مخصّصة لأندرويد 8 فأحدث مع WebView محدّث. لم تُختبر على هاتف فعلي بعد.','The Android beta targets Android 8 and above with an up-to-date WebView. It has not yet been tested on a physical phone.','Android beta, güncel WebView ile Android 8 ve üstü için hazırlandı. Henüz gerçek bir telefonda test edilmedi.'],
 checks:['الحفظ والتحقق من التنزيل','Saves and file verification','Kayıtlar ve dosya doğrulama'],
 storage:['يُحفظ تقدمك على جهازك بشكل مستقل في كل نسخة. يحتاج فتح رابط التحدّي أول مرة والدعم الاختياري إلى الإنترنت.','Each edition saves progress separately on your device. First visits to shared links and optional tips require internet.','Her sürüm ilerlemeni cihazında ayrı kaydeder. Paylaşılan bağlantıları ilk kez açmak ve destek vermek için internet gerekir.'],
 friends:['تحدَّ صديقًا','Challenge a friend','Arkadaşına meydan oku'],
 share:['أرسل بطاقة التحدّي أو شارك مقطع اللعب القصير.','Send a challenge card or share the 15-second gameplay clip.','Görev kartını gönder veya 15 saniyelik oyun videosunu paylaş.'],
 card:['حفظ البطاقة','Save card','Kartı kaydet'],clip:['تنزيل الفيديو','Save video','Videoyu indir'],
 tip:['دعم التطوير اختياري','Leave an optional tip','İsteğe bağlı destek']
}
const ids=['ar','en','tr']
const get=id=>document.getElementById(id)
function render(lang){
  const n=ids.indexOf(lang)
  document.documentElement.lang=lang
  document.documentElement.dir=n?'ltr':'rtl'
  document.title=texts.brand[n]+' · '+texts.headline[n]
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=texts[el.dataset.t][n])
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',lang===b.lang))
  get('brand').href='../?lang='+lang
  get('play').href='../?daily=1&lang='+lang
  get('card').href='../media/'+lang+'-card.jpg'
  get('clip').href='../media/'+lang+'.mp4'
  const movie=get('movie')
  movie.pause()
  movie.poster='../media/'+lang+'.jpg'
  movie.src=get('clip').href
}
let saved
try{saved=localStorage.getItem('barq.lang')}catch{}
render([new URLSearchParams(location.search).get('lang'),saved,navigator.language.split('-')[0]].find(v=>ids.includes(v))||'en')
for(const b of document.querySelectorAll('nav button')){
  b.onclick=()=>{
    render(b.lang)
    history.replaceState(null,'','?lang='+b.lang)
    try{localStorage.setItem('barq.lang',b.lang)}catch{}
  }
}
