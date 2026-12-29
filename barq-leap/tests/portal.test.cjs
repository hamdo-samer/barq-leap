'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm')
const dir=process.env.BARQ_STAGE||path.resolve(__dirname,'../dist')
const Commerce=require(path.join(dir,'commerce.js'))
const Progress=require(path.join(dir,'progress.js'))
const read=name=>fs.readFileSync(path.join(dir,name),'utf8')
const item={id:'aurora',price:'7 TST',priceCurrencyCode:'TST',getPriceCurrencyImage:size=>'https://test.invalid/'+size}
const purchased={productID:'aurora'}
test('Catalog uses SDK currency and prevents checkout after a price change',async()=>{
  let sale=item,orders=0
  const inv=Commerce.inventory({getCatalog:async()=>[sale],getPurchases:async()=>[],purchase:async()=>{orders++}})
  await inv.refresh()
  assert.equal(inv.price,item.price)
  assert.equal(inv.currency,'TST')
  assert.equal(inv.currencyImage(),'https://test.invalid/small')
  sale={...item,price:'12 TST',getPriceCurrencyImage:()=>null}
  assert.equal(await inv.buy(),false)
  assert.equal(inv.price,sale.price)
  assert.equal(inv.currencyImage(),null)
  assert.equal(orders,0)
})
test('Lost purchase response blocks a second charge until restoration, including a fresh session',async()=>{
  let orders=0,receipts=[]
  const api={getPurchases:async()=>receipts,getCatalog:async()=>[item],
    purchase:async()=>{orders++;receipts=[purchased];throw Error('network')}}
  const inv=Commerce.inventory(api)
  await inv.refresh()
  const start=inv.buy()
  assert.equal(await inv.buy(),false)
  await assert.rejects(start)
  assert.equal(inv.needsCheck,true)
  assert.equal(await inv.buy(),false)
  assert.equal(await inv.refresh(),true)
  assert.equal(inv.needsCheck,false)
  assert.equal(await Commerce.inventory(api).refresh(),true)
  assert.equal(orders,1)
})
test('A purchase on a second device is restored before checkout',async()=>{
  let receipts=[]
  const inv=Commerce.inventory({getPurchases:async()=>receipts,getCatalog:async()=>[item],purchase:async()=>assert.fail()})
  await inv.refresh()
  receipts=[purchased]
  assert.equal(await inv.buy(),true)
  assert.equal(inv.owns,true)
})
function environment(sdk){
  let buttonList=[],lastNotice,liveRound,summaries=0
  const controls={modal:{},details:{append(){}},screen:{},invite:{append(){}}}
  const ctx={
    window:{barqPortal:'yandex',YaGames:{init:async()=>sdk},addEventListener(){}},
    document:{addEventListener(){},createTextNode:s=>s,createElement:name=>name==='canvas'?
      {getContext:()=>({translate(){},scale(){}})}:{remove(){}}},
    navigator:{language:'ar'},player:Progress.read({}),Progress,Commerce,storage:{},
    sync(){},icon:()=>'',requestAnimationFrame:f=>f(),drawFox(){},
    $:id=>controls[id],t:(k,...args)=>[k,...args].join(' '),
    action:(label,fn)=>{const b={label,fn,append(el){this.image=el}};buttonList.push(b);return b},
    notice:msg=>lastNotice=msg,summary(){summaries++;ctx.P.reward(liveRound)},
    Effects:{resume(){},suspend(){}},setTimeout:(fn,n)=>{const h=setTimeout(fn,n);h.unref();return h},clearTimeout
  }
  vm.runInNewContext(read('portal.js')+'\nthis.P=Portal',ctx)
  return {ctx,P:ctx.P,buttonList,controls,setRound:g=>liveRound=g,report:()=>[summaries,lastNotice]}
}
test('Portal session restores cloud data, uses the SDK icon, and credits one confirmed reward',async()=>{
  let ready=0,saved,callback
  const client={getData:async()=>({journey:{balance:14}}),setData:async val=>saved=val,isAuthorized:()=>true}
  const h=environment({getPlayer:async()=>client,environment:{i18n:{lang:'tr'}},
    getPayments:async()=>({getPurchases:async()=>[],getCatalog:async()=>[item]}),
    features:{LoadingAPI:{ready(){ready++}}},adv:{showRewardedVideo({callbacks}){callback=callbacks}}})
  assert.equal(await h.P.init(),'tr')
  h.P.decorate();h.P.decorate()
  assert.equal(ready,1)
  assert.equal(h.P.signed,true)
  h.P.shop()
  assert.equal(h.buttonList[0].label,'purchase 7 TST')
  assert.equal(h.buttonList[0].image.src,'https://test.invalid/small')
  const round={score:20}
  h.setRound(round)
  h.P.reward(round)
  const button=h.buttonList.at(-1)
  assert.equal(button.label,'rewards')
  h.ctx.sync=()=>h.P.save(null,h.ctx.player)
  const result=button.fn()
  assert.equal(h.P.busy,true)
  callback.onRewarded();callback.onRewarded();callback.onClose()
  await result
  assert.equal(saved.journey.balance,24)
  assert.equal(h.P.busy,false)
  assert.equal(h.controls.modal.inert,false)
  assert.deepEqual(h.report(),[1,'earned'])
  assert.equal(h.buttonList.filter(b=>b.label==='rewards').length,1)
})
test('Guest play needs no sign-in and never offers a live purchase without a provider',async()=>{
  const h=environment({getPlayer:async()=>({isAuthorized:()=>false})})
  await h.P.init()
  h.P.shop()
  assert.deepEqual(h.buttonList.map(b=>b.label),['login'])
  const offline=environment(undefined)
  assert.equal(await offline.P.init(),'ar')
  offline.P.shop()
  offline.P.reward({score:10})
  assert.equal(offline.buttonList.length,0)
})
