'use strict'
const fs=require('fs'),path=require('path'),vm=require('vm'),os=require('os'),assert=require('node:assert/strict')
const {spawnSync}=require('child_process')
const root=path.resolve(__dirname,'..')
const dist=path.join(root,'barq-leap','dist')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'barq-basic-'))
const dest=path.join(root,'release13','Barq-Leap-Basic-1.3.2.zip')
const omit=['get','media','downloads','sw.js','manifest.webmanifest','cover.jpg','qr.min.js','qr-license.txt','invite.js','card.js','commerce.js']
for(const f of fs.readdirSync(dist)){
  if(omit.includes(f))continue
  fs.cpSync(path.join(dist,f),path.join(dir,f),{recursive:true})
}
const file=n=>path.join(dir,n)
const read=n=>fs.readFileSync(file(n),'utf8')
function edit(n,before,after){
  const src=read(n)
  assert(before instanceof RegExp?before.test(src):src.includes(before),n+' pattern '+before)
  fs.writeFileSync(file(n),src.replace(before,after))
}
edit('index.html',/<meta property="og:image".+>/,'')
edit('index.html',/<link rel="manifest".+>/,'')
edit('index.html',/<a id="support"[^>]+>[\s\S]*?<\/a>/,'<div id="support" hidden><span></span></div>')
edit('index.html','<button id="invite">','<button hidden id="invite">')
for(const script of ['qr.min','card','invite','commerce'])edit('index.html','<script src="'+script+'.js"></script>','')
edit('main.js',/  if\(!Portal.enabled && window.self===window.top[\s\S]*?  \}\s*\n  panel\(t\('guide'\)/,"  panel(t('guide')")
edit('main.js',/  if\(!Portal.enabled\)actions.push.+/,'')
edit('main.js',/  \$\('support'\).hidden=Portal.enabled.+/,'')
edit('main.js',/\$\('invite'\).onclick=.+/,'')
edit('main.js',/  const invitation=Portal.enabled\?null:Duel.parse.+\s+if\(invitation\)incoming\(invitation\)/,'')
edit('duel.js',/  const base = '.+'/,"  const base = location.href")
fs.writeFileSync(file('offline.js'),"const Offline={available:false,ready:false}\n")
fs.writeFileSync(file('portal.js'),"const Portal={enabled:false,signed:false,busy:false,worn:false,play(){},shop(){},wear(){},finish(){},reward(){},save:Progress.save,outfit:p=>Progress.looks[p.look]}\n")
const html=read('index.html')
assert(!/https:|manifest.webmanifest|sdk\.js|donate/.test(html))
let program=''
for(const [,src] of html.matchAll(/<script src="([^"]+)">/g)){
  const code=read(src)
  assert(!/https:\/\/|YaGames|showRewardedVideo|getPayments/.test(code),src)
  program+=code+'\n'
}
new vm.Script(program)
const archiver=spawnSync('tar.exe',['-a','-cf',dest,'-C',dir,...fs.readdirSync(dir)],{windowsHide:true,encoding:'utf8'})
assert.equal(archiver.status,0,archiver.stderr)
const restored=fs.mkdtempSync(path.join(os.tmpdir(),'barq-basic-restore-'))
assert.equal(spawnSync('tar.exe',['-xf',dest,'-C',restored],{windowsHide:true}).status,0)
for(const n of fs.readdirSync(dir,{recursive:true}))if(fs.statSync(file(n)).isFile())assert.deepEqual(fs.readFileSync(file(n)),fs.readFileSync(path.join(restored,n)))
console.log('Verified basic ZIP',fs.statSync(dest).size,'bytes',fs.readdirSync(dir,{recursive:true}).length,'entries')
