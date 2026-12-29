'use strict'
const Commerce=(()=>{
  const sku='aurora'
  const aurora={fur:'#8bf9ff',shade:'#6734cd',scarf:'#ffe349',aurora:true}
  function inventory(api){
    let owns=false,item=null,pending=false,uncertain=false
    async function refresh(){
      const cart=await api.getPurchases()
      if(!Array.isArray(cart))throw Error('Missing purchase history')
      const found=cart.some(p=>p.productID===sku)
      if(!found){
        const list=await api.getCatalog()
        item=list.find(p=>p.id===sku&&typeof p.price==='string'&&p.price.trim())||null
      }else item=null
      owns=found
      uncertain=false
      return owns
    }
    async function buy(){
      if(owns||pending||uncertain||!item)return false
      pending=true
      try{
        const displayed=item.price
        if(await refresh())return true
        if(!item||item.price!==displayed)return false
        uncertain=true
        const receipt=await api.purchase({id:sku})
        if(receipt?.productID!==sku){uncertain=false;return false}
        // Non-consumable. Never spend the receipt. Query the platform for ownership.
        const confirmed=await refresh()
        uncertain=!confirmed
        return confirmed
      }finally{pending=false}
    }
    function currencyImage(){
      try{
        const url=item?.getPriceCurrencyImage?.('small')
        return typeof url==='string'&&/^https:\/\//i.test(url)?url:null
      }catch{return null}
    }
    return {refresh,buy,currencyImage,get owns(){return owns},get price(){return item?.price},
      get currency(){return item?.priceCurrencyCode||''},get needsCheck(){return uncertain}}
  }
  function rewards(adv){
    let pending=false
    const paid=new WeakSet()
    function run(round,credit){
      if(!round||!round.score||pending||paid.has(round))return Promise.resolve(false)
      pending=true
      return new Promise(resolve=>{
        let closed=false
        const finish=()=>{
          if(closed)return
          closed=true
          pending=false
          resolve(paid.has(round))
        }
        try{
          adv.showRewardedVideo({callbacks:{
            onRewarded(){
              if(closed||paid.has(round))return
              paid.add(round)
              credit(10)
            },
            onClose:finish,onError:finish
          }})
        }catch{finish()}
      })
    }
    return {run,paid:g=>paid.has(g)}
  }
  // Replay the released jumps. Never upload best scores read from local storage.
  function verify(engine,round){
    if(round.daily||round.state!=='over'||round.count<1||round.count>2048||
      !round.moves||round.moves.length!==round.count+1||!/^[1-9]\d{0,8}$/.test(round.seed))return false
    const g=engine.begin(false,round.day,engine.seeded(round.seed))
    for(const [start,hold] of round.moves){
      if(g.state!=='ready'||!Number.isFinite(start)||!Number.isFinite(hold)||hold<0||
        start-hold<g.time-.00001||start>86400)return false
      g.time=start
      engine.charge(g)
      g.held=hold
      engine.launch(g)
      const landed=engine.step(g,g.jump.duration)
      if(landed?.type==='miss')break
      engine.step(g,.42)
    }
    return g.state==='fall'&&g.count===round.count&&g.score===round.score
  }
  return {inventory,rewards,aurora,verify}
})()
if(typeof module!=='undefined')module.exports=Commerce
