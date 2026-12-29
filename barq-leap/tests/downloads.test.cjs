'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto')
const read=name=>fs.readFileSync(path.resolve(__dirname,'../dist',name))
test('Published archives match SHA-256 and contain no signing material',()=>{
  const entries=read('downloads/SHA256.txt').toString().trim().split(/\r?\n/)
  assert.equal(entries.length,2)
  for(const name of ['Barq-Leap-Desktop.zip','Barq-Leap-Android.apk']){
    const file=read('downloads/'+name)
    assert.equal(file.slice(0,2).toString(),'PK')
    assert.doesNotMatch(file.toString('latin1'),/\.p12\b|\.dpapi\b|\.jks\b|\.keystore\b/i)
    assert.ok(entries.includes(crypto.createHash('sha256').update(file).digest('hex')+'  '+name))
  }
})
test('Each download language points to a playable challenge and the correct local media',()=>{
  const nodes=[...read('get/index.html').toString().matchAll(/data-t="(\w+)"/g)].map(m=>({dataset:{t:m[1]}}))
  const elements={movie:{pause(){}},brand:{},play:{},card:{},clip:{}}
  const document={documentElement:{},getElementById:k=>elements[k],querySelectorAll:q=>q==='[data-t]'?nodes:[]}
  for(const lang of ['ar','en','tr']){
    vm.runInNewContext(read('get/get.js').toString(),{document,location:{search:'?lang='+lang},navigator:{language:'en-US'},URLSearchParams})
    assert.equal(document.documentElement.lang,lang)
    assert.equal(document.documentElement.dir,lang==='ar'?'rtl':'ltr')
    assert.ok(nodes.every(node=>node.textContent.trim()))
    assert.equal(elements.play.href,'../?daily=1&lang='+lang)
    assert.equal(elements.movie.src,'../media/'+lang+'.mp4')
    assert.equal(elements.card.href,'../media/'+lang+'-card.jpg')
    for(const link of [elements.card.href,elements.movie.poster,elements.clip.href])assert.ok(read('get/'+link).length>10000)
  }
})
