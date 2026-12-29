'use strict'
const Progress = (() => {
  const key = 'barq.progress.1'
  const looks = [
    {name:'برق', price:0, fur:'#ff801b', shade:'#d94110', scarf:'#19ded2'},
    {name:'ثلج', price:25, fur:'#edfaff', shade:'#82a6db', scarf:'#b750eb'},
    {name:'ورد', price:60, fur:'#ff93b0', shade:'#dc3960', scarf:'#ffe332'},
    {name:'ليل', price:120, fur:'#7266bb', shade:'#3f3a84', scarf:'#85ffdf'},
    {name:'زمرد', price:220, fur:'#3ed4b4', shade:'#118789', scarf:'#ff606c'},
    {name:'شمس', price:360, fur:'#ffda43', shade:'#e47c11', scarf:'#ff3866'}
  ]
  const number = n => Number.isSafeInteger(n) && n >= 0 && n < 1e10 ? n : 0
  function read(storage) {
    let raw
    try { raw = JSON.parse(storage.getItem(key)) } catch {}
    const p = {}
    for(const id of ['best','balance','total','perfects','streak','longest','daily','wins']) {
      p[id] = number(raw?.[id])
    }
    p.owned = looks.map((v,i)=> !i || raw?.owned?.[i] === true)
    p.look = p.owned[number(raw?.look)] ? number(raw?.look) : 0
    p.muted = raw?.muted === true
    p.day = typeof raw?.day === 'string' ? raw.day : ''
    p.lastWin = typeof raw?.lastWin === 'string' ? raw.lastWin : ''
    return p
  }
  function save(storage,p) {
    try { storage.setItem(key,JSON.stringify(p)); return true } catch { return false }
  }
  function select(p,index) {
    const cost = looks[index]?.price
    if (!Number.isInteger(index) || cost === undefined) return false
    if (!p.owned[index]) {
      if (p.balance < cost) return false
      p.balance -= cost
      p.owned[index] = true
    }
    p.look = index
    return true
  }
  function record(p,g,event) {
    if (event.type==='land') {
      p.total++
      p.balance += event.gems
      p.perfects += Number(event.perfect)
      p.streak = Math.max(p.streak,g.streak)
      p.longest = Math.max(p.longest,g.count)
      if (g.daily) {
        p.daily = Math.max(p.day === g.day ? p.daily : 0,g.score)
        p.day = g.day
      } else p.best = Math.max(p.best,g.score)
    }
    if (event.type==='end' && g.daily && g.state==='won' && p.lastWin !== g.day) {
      p.wins++
      p.lastWin = g.day
      p.balance += 25
      return 25
    }
    return 0
  }
  const awards = [
    ['أول وثبة','total',1,'قفزة ناجحة'],
    ['عين الصقر','streak',3,'هبوطات متتالية في المنتصف'],
    ['فوق السحاب','longest',15,'جزيرة في جولة'],
    ['نجم اليوم','wins',1,'تحدٍّ يومي مكتمل'],
    ['سفير الجزر','total',100,'قفزة ناجحة']
  ]
  return {read,save,looks,select,record,awards}
})()
if (typeof module !== 'undefined') module.exports = Progress
