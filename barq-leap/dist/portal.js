'use strict'
// Only the portal build loads the official SDK. The other builds have no ad or billing requests.
const Portal=(()=>{
  const enabled=window.barqPortal==='yandex'
  let sdk,user,cloud,inventory,ads,worn=false,busy=false,ready=false,live=false
  let queue=Promise.resolve(), pendingSave=null, saveTimer, lastPublished=0
  const board='barqfree'
  const signed=()=>!!user?.isAuthorized()&&cloud
  const timeout=(p,ms=7500)=>Promise.race([p,new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),ms))])
  const readData=obj=>Progress.read({getItem:()=>JSON.stringify(obj)})
  async function connect(){
    const candidate=await timeout(sdk.getPlayer())
    if(!candidate.isAuthorized())return
    const data=await timeout(candidate.getData(['journey']))
    const next=data?.journey?readData(data.journey):readData(player)
    player=next
    user=candidate
    cloud=true
    lastPublished=0
    try{
      const pay=Commerce.inventory(await timeout(sdk.getPayments()))
      await timeout(pay.refresh())
      inventory=pay
      worn=pay.owns&&data?.journey?.aurora===true
    }catch{inventory=null;worn=false}
    sync(false)
  }
  function flush(){
    clearTimeout(saveTimer)
    if(!pendingSave||!signed())return
    const data=pendingSave,owner=user
    pendingSave=null
    queue=queue.then(()=>owner.setData({journey:data},true)).catch(()=>{
      if(owner!==user)return
      pendingSave??=data
      notice(t('later'))
    })
  }
  function save(store,p){
    if(!signed())return Progress.save(store,p)
    pendingSave=JSON.parse(JSON.stringify({...p,aurora:worn}))
    clearTimeout(saveTimer)
    saveTimer=setTimeout(flush,1800)
    return true
  }
  async function init(){
    try{
      sdk=await timeout(window.YaGames.init())
      if(sdk.adv?.showRewardedVideo)ads=Commerce.rewards(sdk.adv)
      sdk.on?.('game_api_pause',()=>{pause();Effects.suspend()})
      sdk.on?.('game_api_resume',()=>{if(!busy)Effects.resume()})
      document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
      window.addEventListener('pagehide',flush)
      await connect()
    }catch{/* Guest play remains available. */}
    return sdk?.environment?.i18n?.lang||navigator.language
  }
  function decorate(){
    if(!enabled)return
    $('invite').innerHTML=icon('trophy')
    $('invite').append(document.createTextNode(t('rank')))
    $('screen').hidden=true
    if(!ready){
      ready=true
      requestAnimationFrame(()=>sdk?.features?.LoadingAPI?.ready())
    }
  }
  function play(on){
    if(!sdk||live===on)return
    live=on
    if(on)sdk.features?.GameplayAPI?.start()
    else sdk.features?.GameplayAPI?.stop()
  }
  function finish(round){
    play(false)
    flush()
    if(!signed()||round.score<=lastPublished||!Commerce.verify(Barq,round))return
    const score=round.score
    sdk.leaderboards?.getPlayerEntry(board).then(e=>e.score).catch(e=>{
      if(e.code==='LEADERBOARD_PLAYER_NOT_PRESENT')return 0
      throw e
    }).then(async best=>{
      if(score>best)await sdk.leaderboards.setScore(board,score)
      lastPublished=Math.max(score,best)
    }).catch(()=>{})
  }
  function lock(value){
    busy=value
    $('modal').inert=value
    if(value)Effects.suspend()
    else Effects.resume()
  }
  async function login(){
    if(busy||!sdk)return
    lock(true)
    try{
      await sdk.auth.openAuthDialog()
      await connect()
      if(signed())sync()
      rank()
    }catch{notice(t('later'))}
    finally{lock(false)}
  }
  async function rank(){
    const options=[[t('back'),closePanel]]
    if(!signed()&&sdk)options.unshift([t('login'),login])
    panel(t('rank'),'<p>'+t(!sdk?'later':signed()?'signed':'signInfo')+'</p><div id="top"></div>',options)
    if(!sdk)return
    const rows=$('top')
    rows.textContent=t('loading')
    try{
      const res=await sdk.leaderboards.getEntries(board,{quantityTop:5,includeUser:!!signed(),quantityAround:1})
      rows.textContent=res.entries.length?'':t('none')
      for(const entry of res.entries){
        const r=document.createElement('div')
        r.className='ranking'
        r.innerHTML='<b></b><bdi></bdi><strong style="font-size:1.1em"></strong>'
        r.children[0].textContent='#'+entry.rank
        r.children[1].textContent=(entry.player.publicName||t('guest')).slice(0,30)
        r.children[2].textContent=String(entry.score)
        rows.append(r)
      }
    }catch{rows.textContent=t('later')}
  }
  function wear(value){
    worn=!!(value&&inventory?.owns)
  }
  async function checkPurchase(buy){
    if(busy||!inventory)return
    lock(true)
    let msg=t('shopFail')
    try{
      if(buy?await inventory.buy():await inventory.refresh()){
        wear(true)
        msg=t('restored')
      }else if(!buy){wear(false);msg=t('restored')}
    }catch{}
    finally{lock(false);sync();flush();closet();notice(msg)}
  }
  function shop(){
    if(enabled&&sdk&&!signed()){
      $('details').append(document.createTextNode(t('signInfo')))
      action(t('login'),login,'soft')
    }
    if(!inventory||(!inventory.owns&&!inventory.price))return
    const canvas=document.createElement('canvas')
    canvas.width=220;canvas.height=160;canvas.className='aurora'
    const ctx=canvas.getContext('2d')
    ctx.translate(126,154);ctx.scale(1.95,1.95)
    drawFox(ctx,Commerce.aurora,1.5)
    $('details').append(canvas)
    if(inventory.owns){
      action(t('premium')+' · '+t(worn?'selected':'choose'),()=>{wear(true);sync();closet()},'soft premium')
    }else if(inventory.needsCheck){
      $('details').append(document.createTextNode(t('shopFail')))
    }else{
      const buy=action(t('purchase',inventory.price),()=>checkPurchase(true),'soft premium')
      const url=inventory.currencyImage()
      if(url){
        const image=document.createElement('img')
        image.alt=''
        image.title=inventory.currency
        image.width=image.height=22
        image.onerror=()=>image.remove()
        image.src=url
        buy.append(image)
      }
    }
    action(t('restore'),()=>checkPurchase(false),'soft')
  }
  function reward(round){
    if(!ads||!round.score||ads.paid(round))return
    action(t('rewards'),async()=>{
      if(busy)return
      lock(true)
      try{
        const earned=await ads.run(round,n=>{player.balance+=n;sync();flush()})
        summary()
        notice(t(earned?'earned':'noAd'))
      }finally{lock(false)}
    },'soft ad')
  }
  return {init,enabled,decorate,play,finish,save,rank,reward,shop,wear,
    outfit:p=>worn&&inventory?.owns?Commerce.aurora:Progress.looks[p.look],
    get signed(){return !!signed()},get worn(){return worn},get busy(){return busy}}
})()
