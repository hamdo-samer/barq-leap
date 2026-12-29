'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const E=require('../dist/engine'),D=require('../dist/duel'),P=require('../dist/progress')
const C=require('../dist/commerce'),L=require('../dist/language'),words=require('../dist/words')
const root=path.resolve(__dirname,'../dist')
test('All visible strings have three translations and matching placeholders',()=>{
  for(const [key,row] of Object.entries(words)){
    assert.equal(row.length,3,key)
    for(const str of row){
      assert.ok(str.trim(),key)
      assert.equal(str.split('|').length,row[0].split('|').length)
      assert.deepEqual(str.match(/\{\d+\}/g),row[0].match(/\{\d+\}/g))
    }
  }
  for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.js'))){
    const src=fs.readFileSync(path.join(root,file),'utf8')
    new vm.Script(src,{filename:file})
    for(const [,id] of src.matchAll(/\bt\('([a-zA-Z]+)'/g))assert.ok(words[id],file+':'+id)
  }
  assert.equal(L.decide('?lang=ar','tr','en'),'ar')
  assert.equal(L.decide('?lang=evil','tr','ar'),'tr')
  assert.equal(L.decide('',null,'tr-TR'),'tr')
  assert.equal(L.decide('',null,'ar-EG'),'ar')
  assert.equal(L.decide('',null,'de-DE'),'en')
})
test('Old local progress and shared milestones stay intact',()=>{
  const saved={balance:38,best:380,owned:[true,true],look:1,muted:true,day:'2026-12-28',lastWin:'2026-12-28'}
  let raw=JSON.stringify(saved)
  const store={getItem:()=>raw,setItem:(key,val)=>{assert.equal(key,'barq.progress.1');raw=val}}
  const p=P.read(store);P.save(store,p)
  for(const k of ['balance','best','look','muted','lastWin'])assert.equal(P.read(store)[k],saved[k])
  for(const lang of ['ar','en','tr'])assert.deepEqual(D.parse('?lang='+lang+'&course=12&beat=55'),{daily:false,target:55,seed:'12'})
})
test('Rewards are credited once and only upon provider confirmation',async()=>{
  let calls,earned=0
  const rewards=C.rewards({showRewardedVideo({callbacks}){calls=callbacks}})
  const credit=n=>earned+=n,round={score:20}
  const first=rewards.run(round,credit)
  assert.equal(await rewards.run(round,credit),false)
  calls.onRewarded();calls.onRewarded();calls.onClose();calls.onError()
  assert.equal(await first,true)
  assert.equal(await rewards.run(round,credit),false)
  const next=rewards.run({score:20},credit)
  calls.onClose();calls.onRewarded()
  assert.equal(await next,false)
  const error=rewards.run({score:20},credit)
  calls.onError()
  assert.equal(await error,false)
  assert.equal(earned,10)
})
test('Permanent outfit requires a provider receipt and can be restored or revoked',async()=>{
  let items=[],buys=0
  const purchase={productID:'aurora'}
  const provider={getCatalog:async()=>[{id:'aurora',price:'test'}],getPurchases:async()=>items,
    purchase:async()=>{buys++;items=[purchase];return purchase}}
  const bag=C.inventory(provider)
  await bag.refresh()
  assert.equal(bag.owns,false)
  assert.equal(await bag.buy(),true)
  assert.equal(await bag.buy(),false)
  assert.equal(buys,1)
  const restored=C.inventory(provider)
  assert.equal(await restored.refresh(),true)
  items=[]
  assert.equal(await restored.refresh(),false)
  provider.purchase=async()=>({productID:'other'})
  assert.equal(await restored.buy(),false)
  provider.purchase=async()=>{throw Error('cancelled')}
  await assert.rejects(restored.buy())
  assert.equal(restored.owns,false)
})
test('Leaderboard checks actual jump inputs, not a stored best',()=>{
  const g=D.create(E,false,{daily:false,seed:'9182',target:0})
  g.moves=[]
  for(let i=0;i<=30;i++){
    E.charge(g)
    if(i<30)while(E.plan(g).delta<-1)E.step(g,1/120)
    E.launch(g)
    for(let j=0;j<180&&!['ready','over'].includes(g.state);j++)E.step(g,1/60)
  }
  assert.equal(g.count,30)
  assert.ok(C.verify(E,g))
  assert.ok(!C.verify(E,{...g,score:g.score+5}))
  assert.ok(!C.verify(E,{...g,moves:[[0,1]]}))
})
test('Offline manifest covers every runtime asset without caching other sites',async()=>{
  const handlers={},requested=[]
  const scope='https://example.org/barq/'
  vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{
    URL,Request,self:{registration:{scope},addEventListener:(k,f)=>handlers[k]=f},
    caches:{open:async()=>({addAll:list=>requested.push(...list.map(r=>r.url))})}
  })
  let pending
  handlers.install({waitUntil:p=>pending=p});await pending
  for(const url of requested){assert.ok(url.startsWith(scope));assert.ok(fs.existsSync(path.join(root,url.slice(scope.length))),url)}
  for(const file of fs.readdirSync(root).filter(f=>/\.(html|js|css|webmanifest)$/.test(f)&&f!=='sw.js'))assert.ok(requested.includes(scope+file))
  handlers.fetch({request:new Request('https://example.net/test'),respondWith:()=>assert.fail()})
})
