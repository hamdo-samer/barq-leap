'use strict'
const $ = id => document.getElementById(id)
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
let storage
try { storage=window.localStorage } catch {}
let player = Progress.read(storage)
const effect = name => Effects.play(name, player.muted || Portal.busy)
const scene = createScene($('scene'))
const modal = $('modal')
let game, paused, timer, input, previous, short, high, bonus, frame
let warned=false
function notice(msg) {
  $('toast').textContent=msg
  $('toast').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').hidden=true,2800)
}
function sync(save=true) {
  $('best').textContent=player.best
  $('balance').textContent=player.balance
  $('sound').innerHTML=icon(player.muted?'mute':'vol')
  $('sound').setAttribute('aria-label',t(player.muted?'unmute':'mute'))
  if(save && !Portal.save(storage,player) && !warned) {
    warned=true
    notice(t('storage'))
  }
}
function closePanel() {
  modal.close()
  $('app').append($('toast'))
}
function action(text,fn,type) {
  const b=document.createElement('button')
  b.className=type
  b.textContent=text
  b.onclick=fn
  $('choices').append(b)
  return b
}
function panel(title,html,buttons,locked=false) {
  modal.classList.remove('results')
  $('support').hidden=true
  $('heading').textContent=title
  $('details').innerHTML=html
  $('choices').replaceChildren()
  for(const [i,[text,fn]] of buttons.entries()) action(text,fn,i?'soft':'primary')
  $('dismiss').hidden=locked
  modal.append($('toast'))
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function guide() {
  const actions=[[t('ok'),closePanel]]
  if(Offline.available)actions.push([t('install'),Offline.install])
  if(!Portal.enabled && window.self===window.top && navigator.onLine!==false &&
    ['barq-leap.authenticcalf32.chatgpt.site','localhost','127.0.0.1'].includes(location.hostname)){
    actions.push([t('downloads'),()=>location.assign('./get/index.html?lang='+Language.id)])
  }
  panel(t('guide'),'<p>'+t('instructions')+'</p><p>'+t('colors')+'</p><p>'+
    t('collect',icon('crystal'))+'</p><small>'+t(Portal.signed?'signed':'stored')+'</small>'+
    (Offline.ready?'<p class="cloud">'+t('offline')+'</p>':''),actions)
}
function stats() {
  const list=Progress.awards.map(([,id,n],i)=>
    '<div class="achievement '+(player[id]<n?'locked':'')+'">'+icon('medal')+
    '<div>'+t('awards').split('|')[i]+'<small>'+n+' '+t('units').split('|')[i]+
    '</small></div><b>'+Math.min(n,player[id])+' / '+n+'</b></div>').join('')
  const actions=[[t('ok'),closePanel]]
  if(Portal.enabled)actions.push([t('rank'),Portal.rank])
  panel(t('stats'),'<p>'+icon('trophy')+' '+t('best')+' '+player.best+'</p>'+list,actions)
}
function closet() {
  panel(t('wardrobe'),'<p>'+icon('crystal')+' '+t('gems')+' '+player.balance+'</p><div class="shop"></div>',[[t('done'),closePanel]])
  Progress.looks.forEach((look,i)=>{
    const button=document.createElement('button')
    const selected=!Portal.worn&&i===player.look
    button.setAttribute('aria-pressed',selected)
    const label=selected?t('selected'):player.owned[i]?t('choose'):look.price+icon('crystal')
    button.innerHTML='<canvas width="220" height="160"></canvas>'+t('outfits').split('|')[i]+'<span>'+label+'</span>'
    const ctx=button.firstChild.getContext('2d')
    ctx.translate(126,154)
    ctx.scale(1.95,1.95)
    drawFox(ctx,look,1.5)
    button.onclick=()=>{
      if(!Progress.select(player,i))return notice(t('lacks',look.price-player.balance))
      Portal.wear(false)
      effect('unlock')
      sync()
      closet()
      document.querySelectorAll('.shop button')[i].focus()
    }
    document.querySelector('.shop').append(button)
  })
  Portal.shop()
}
function daily(expired=false) {
  const day=Barq.dateKey()
  const done=player.lastWin===day
  panel(t('daily'),(expired===true?'<p>'+t('expired')+'</p>':'')+
    '<p>'+t('route')+'</p><p>'+icon('trophy')+' '+t('today')+' '+(player.day===day?player.daily:0)+
    '</p><p>'+icon('crystal')+' '+t(done?'claimed':'extra')+'</p>',
    [[t(done?'improve':'begin'),()=>start(true)],[t('back'),closePanel]])
}
function restart(){start(game.daily,game.target?game:null)}
function start(isDaily,invitation) {
  if(Portal.busy)return
  Portal.play(true)
  closePanel()
  game=Duel.create(Barq,isDaily,invitation)
  if(Portal.enabled&&!game.daily)game.moves=[]
  paused=false
  input=null
  bonus=0
  high=isDaily?(player.day===game.day?player.daily:0):player.best
  $('home').hidden=true
  $('pauseBtn').hidden=$('field').hidden=false
  $('gems').disabled=true
  $('app').classList.add('playing')
  scene.size()
  scene.clear()
  $('scene').focus()
  hud()
  loop()
}
function home() {
  Portal.play(false)
  closePanel()
  cancelAnimationFrame(frame)
  game=null
  $('home').hidden=false
  $('pauseBtn').hidden=$('field').hidden=true
  $('app').classList.remove('playing')
  $('gems').disabled=false
  if(location.search && location.protocol!=='file:')history.replaceState(null,'',location.pathname)
}
function summary() {
  const won=game.state==='won'
  const info=game.target?(game.score>=Duel.objective(game)?t(game.score===game.target?'equal':'victory'):
    t('more',Duel.objective(game)-game.score)):won?'':t(short?'longer':'shorter')
  const actions=[[t('replay'),restart]]
  if(!Portal.enabled)actions.push([t(game.score?'shareScore':'challenge'),share])
  actions.push([t('home'),home])
  panel(t(won?'won':game.score>high?'newBest':'over'),
    '<strong>'+game.score+'</strong>'+t('points')+'<p>'+t('islands')+' '+game.count+(game.daily?t('of'):'')+
    ' · '+t('perfects')+' '+game.perfects+'</p><p>'+icon('crystal')+' '+t('gems')+' +'+(game.gems+bonus)+
    (bonus?t('bonus'):'')+'</p>'+(info?'<p>'+info+'</p>':''),actions,true)
  modal.classList.add('results')
  $('support').hidden=Portal.enabled || window.self!==window.top || game.score<=0
  Portal.reward(game)
}
function pause() {
  if(!game || modal.open || ['won','over'].includes(game.state))return
  Portal.play(false)
  paused=true
  input=null
  Barq.cancel(game)
  cancelAnimationFrame(frame)
  panel(t('pause'),'<p>'+t('score')+' '+game.score+' · '+t('islands')+' '+game.count+'</p>',
    [[t('resume'),resume],[t('reset'),restart],[t('home'),home]],true)
}
function resume() {
  if(Portal.busy)return
  closePanel()
  Portal.play(true)
  paused=false
  $('scene').focus()
  loop()
}
function hud() {
  $('score').textContent=game.score
  $('islands').textContent=t(game.daily?'daily':'islands')+' '+game.count+(game.daily?t('of'):'')
  if(game.target)$('islands').textContent+=' · '+t('target')+' '+Duel.objective(game)
}
function hint() {
  const aiming=game.state==='aim'
  $('tip').hidden=!aiming && (game.state!=='ready' || (game.count>1 && !game.stage[1].amp))
  $('meter').hidden=!aiming
  let msg=t(game.stage[1].amp?'moving':'hold')
  if(aiming) {
    const j=Barq.plan(game),p=game.stage[1]
    const ok=Barq.onTarget(p,j.delta)
    const bar=$('meter').firstChild
    bar.style.transform='scaleX('+j.power+')'
    bar.classList.toggle('hit',ok)
    msg=t(Barq.inCenter(p,j.delta)?'center':ok?'release':'aim')
  }
  const node=$('tip').firstChild
  if(node.textContent!==msg)node.textContent=msg
}
function tick(t) {
  const dt=Math.max(0,Math.min(.055,(t-previous)/1000))
  previous=t
  const event=Barq.step(game,dt)
  if(event) {
    bonus=Progress.record(player,game,event)
    if(event.type==='land') {
      scene.burst(game,event)
      effect(event.perfect?'gem':'land')
      hud()
      sync()
    } else if(event.type==='miss') {
      short=event.short
      effect('miss')
    } else {
      sync()
      if(bonus)effect('unlock')
      Portal.finish(game)
      summary()
      return
    }
  }
  hint()
  scene.paint(game,Portal.outfit(player))
  frame=requestAnimationFrame(tick)
}
function loop(){previous=performance.now();tick(previous)}
function down(id) {
  if(!game || paused || modal.open || input!==null)return
  if(Barq.charge(game))input=id
}
function up(id) {
  if(input!==id || !game)return
  input=null
  if(Barq.launch(game))effect('jump')
}
const field=$('scene')
field.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return
  field.setPointerCapture(e.pointerId)
  down(e.pointerId)
}
field.onpointerup=e=>up(e.pointerId)
field.onpointercancel=e=>{if(game && input===e.pointerId){Barq.cancel(game);input=null}}
field.oncontextmenu=e=>e.preventDefault()
window.onkeydown=e=>{
  if(e.repeat || modal.open)return
  if(e.code==='Escape')pause()
  if(e.code==='Space' && e.target.tagName!=='BUTTON') {
    e.preventDefault()
    if(!game)start(false)
    else down('key')
  }
}
window.onkeyup=e=>{if(e.code==='Space')up('key')}
document.onvisibilitychange=()=>{if(document.hidden)pause()}
window.onblur=pause
window.onresize=()=>{if(game){scene.size();scene.paint(game,Portal.outfit(player))}}
modal.oncancel=e=>{
  e.preventDefault()
  if(Portal.busy)return
  if(!game)closePanel()
  else if(paused)resume()
  else home()
}
$('screen').hidden=!document.fullscreenEnabled
$('screen').onclick=async()=>{
  try {if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch {notice(t('unavailable'))}
}
$('sound').onclick=()=>{player.muted=!player.muted;sync();if(game)field.focus()}
$('dismiss').onclick=closePanel
$('guide').onclick=guide
$('start').onclick=()=>start(false)
$('daily').onclick=daily
$('pauseBtn').onclick=pause
$('gems').onclick=$('closet').onclick=closet
$('records').onclick=$('stats').onclick=stats
$('language').onclick=Language.menu
$('invite').onclick=Portal.enabled?Portal.rank:share
document.addEventListener('click',e=>{if(e.target.closest('button'))effect('tap')})
for(let i=0;i<21;i++) {
  const star=document.createElement('i')
  star.style.cssText='top:'+Math.random()*110+'%;left:'+Math.random()*96+'%;animation-delay:-'+Math.random()*7+'s'
  document.querySelector('.motes').append(star)
}
function boot(device) {
  Language.init(device)
  if(Portal.enabled)Portal.decorate()
  const invitation=Portal.enabled?null:Duel.parse(location.search)
  if(invitation)incoming(invitation)
  $('app').inert=false
}
if(Portal.enabled){
  $('app').inert=true
  Portal.init().then(boot,()=>boot())
}else boot()
