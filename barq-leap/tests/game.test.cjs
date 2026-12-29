const {test} = require('node:test')
const assert = require('node:assert/strict')
const B = require('../dist/engine')
const P = require('../dist/progress')
const firstDay = '2026-12-26'
const nextDay = '2026-12-27'
function until(g,state,step=1/60,p) {
  let evt,award=0
  for(let i=0;i<250 && g.state!==state;i++) {
    let e=B.step(g,step)
    if(e) {
      evt=e
      if(p) award+=P.record(p,g,e)
    }
  }
  assert.equal(g.state,state)
  return {evt,award}
}
function hit(g,p,dt=1/60) {
  assert.ok(B.charge(g))
  for(let i=0;i<150 && B.plan(g).delta< -2;i++) B.step(g,dt)
  assert.ok(Math.abs(B.plan(g).delta)<g.stage[1].w*.155)
  assert.ok(B.launch(g))
  const {evt}=until(g,'slide',dt,p)
  assert.equal(evt.perfect,true)
  const win=g.daily&&g.count===12
  return until(g,win?'won':'ready',dt,p).award
}
test('duplicate input, cancellation and landing prediction',()=>{
  const g=B.begin()
  assert.equal(B.launch(g),false)
  assert.equal(B.charge(g),true)
  assert.equal(B.charge(g),false)
  B.step(g,.3)
  B.cancel(g)
  assert.equal(B.launch(g),false)
  B.charge(g)
  B.step(g,.52)
  const plan=B.plan(g)
  B.launch(g)
  assert.equal(B.launch(g),false)
  assert.equal(B.charge(g),false)
  assert.equal(B.position(plan,1).x,plan.end)
  assert.ok(until(g,'slide').evt.perfect)
})
test('short and long misses leave score unchanged',()=>{
  for (const hold of [.01,1.13]) {
    const g=B.begin()
    B.charge(g)
    B.step(g,hold)
    B.launch(g)
    assert.equal(until(g,'fall').evt.short,hold<1)
    assert.equal(until(g,'over').evt.type,'end')
    assert.equal(g.gems+g.score,0)
    assert.equal(B.charge(g),false)
  }
})
test('daily layouts are stable and change by UTC date',()=>{
  const a=B.begin(true,firstDay), b=B.begin(true,firstDay)
  assert.deepEqual(a.stage,b.stage)
  assert.notDeepEqual(a.stage,B.begin(true,nextDay).stage)
  for(let i=0;i<10;i++){
    hit(a);hit(b)
    assert.deepEqual(a.stage,b.stage)
  }
})
test('12 islands win, one award per day, separate highs',()=>{
  const p=P.read(null)
  for(const [day,bonus] of [[firstDay,25],[firstDay,0],[nextDay,25]]) {
    const g=B.begin(true,day)
    const before=p.balance
    let earned=0
    for(let i=0;i<12;i++)earned+=hit(g,p)
    assert.equal(g.state,'won')
    assert.equal(g.streak,12)
    assert.equal(p.daily,g.score)
    assert.equal(p.best,0)
    assert.equal(earned,bonus)
    assert.equal(p.balance,before+g.gems+bonus)
    assert.equal(B.charge(g),false)
  }
  assert.equal(p.wins,2)
})
test('100 daily courses are reachable at 60 and 30 fps',()=>{
  for(let d=0;d<100;d++)for(const dt of [1/60,1/30]) {
    const day=new Date(Date.UTC(2026,0,d+1)).toISOString().slice(0,10)
    const g=B.begin(true,day)
    for(let n=0;n<12;n++) hit(g,null,dt)
    assert.equal(g.state,'won')
  }
})
test('endless course stays bounded through 1000 landings',()=>{
  const g=B.begin(false,firstDay,()=>.81), p=P.read(null)
  for(let n=0;n<1000;n++)hit(g,p)
  assert.equal(g.stage.length,7)
  assert.equal(p.longest,1000)
  assert.equal(p.best,34950)
  assert.equal(p.total,1000)
})
test('wardrobe balance, ownership and local persistence',()=>{
  const p=P.read(null)
  assert.equal(P.select(p,1),false)
  p.balance=30
  assert.ok(P.select(p,1))
  assert.ok(P.select(p,0))
  assert.ok(P.select(p,1))
  assert.equal(p.balance,5)
  assert.equal(P.select(p,-1),false)
  const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
  assert.ok(P.save(storage,p))
  assert.deepEqual(P.read(storage),p)
  assert.equal(P.read(null).balance,0)
})
test('corrupt or blocked storage is safe',()=>{
  const p=P.read({getItem:()=>'{bad'})
  assert.equal(p.look,0)
  assert.ok(!P.save(undefined,p))
  const q=P.read({getItem:()=>JSON.stringify({balance:-300,look:5,best:'junk'})})
  assert.equal(q.balance+q.look+q.best,0)
})
