'use strict'
const Duel = (() => {
  const base = 'https://barq-leap.authenticcalf32.chatgpt.site/'
  const maxDaily = 370
  const today = () => new Date().toISOString().slice(0,10)
  // A shared target is a friendly invitation, never a source of progress or rewards.
  function parse(search, day=today()) {
    const params=new URLSearchParams(search)
    const daily=params.get('daily')==='1'
    const standard=daily?{daily:true}:null
    const raw=params.get('beat')||''
    if(!/^[1-9]\d{1,8}$/.test(raw))return standard
    const target=Number(raw)
    if(target%5 || target>(daily?maxDaily:99999995))return standard
    if(daily) {
      if(params.get('day')!==day)return {daily:true,expired:true}
      return {daily:true,day,target}
    }
    const seed=params.get('course')||''
    return /^[1-9]\d{0,8}$/.test(seed)?{daily:false,seed,target}:null
  }
  function create(engine,daily,invite,day=today()) {
    const shared = invite?.daily===daily && (!daily || invite.day===day)
    const seed=(!daily && shared && invite.seed) || String(1+Math.floor(Math.random()*999999999))
    const g=engine.begin(daily,day,engine.seeded(seed))
    g.seed=seed
    g.target=shared ? invite.target||0 : 0
    return g
  }
  function link(g) {
    const url=new URL(base)
    if(!g||g.daily)url.searchParams.set('daily','1')
    if(g && !g.daily)url.searchParams.set('course',g.seed)
    if(g?.daily)url.searchParams.set('day',g.day)
    if(g?.score)url.searchParams.set('beat',String(g.score))
    return url.href
  }
  function objective(g) {
    return g.daily&&g.target===maxDaily?g.target:g.target+5
  }
  function outcome(g) {
    if(!g.target)return ''
    if(g.score>=objective(g))return g.score===g.target?'عادلت النتيجة الكاملة!':'تفوّقت على صديقك!'
    return 'بقي لك '+(objective(g)-g.score)+' من النقاط'
  }
  function message(g) {
    if(!g?.score)return 'هل تستطيع عبور 12 جزيرة في تحدّي اليوم؟ جرّب قفزة برق مجاناً!'
    const question=g.daily&&g.score===maxDaily?'هل تعادل نتيجتي؟':'هل تتفوّق عليّ؟'
    return 'نتيجتي في قفزة برق '+g.score+' نقطة. '+question
  }
  return { parse, create, link, objective, outcome, message, maxDaily }
})()
if(typeof module!=='undefined')module.exports=Duel
