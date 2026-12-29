const {test}=require('node:test')
const assert=require('node:assert/strict')
const B=require('../dist/engine')
const D=require('../dist/duel')
const day='2026-12-26'
const later='2026-12-27'
function invite(g,now=day) {
  return D.parse(new URL(D.link(g)).search,now)
}
test('a shared free run reproduces the same route but no progress',()=>{
  const a=D.create(B,false,{daily:false,seed:'9223345',target:10},day)
  a.score=355
  const b=D.create(B,false,invite(a,later),later)
  assert.deepEqual(a.stage,b.stage)
  assert.equal(b.score,0)
  assert.equal(b.gems,0)
  assert.equal(b.target,355)
  assert.equal(D.objective(b),360)
  const replay=D.create(B,false,b,later)
  assert.deepEqual(replay.stage,a.stage)
  for(let i=0;i<100;i++)assert.equal(a.random(),b.random())
})
test('old daily targets give way to current islands and cannot earn historic rewards',()=>{
  const a=D.create(B,true,null,day)
  a.score=45
  const i=invite(a,later)
  assert.equal(i.expired,true)
  assert.equal(i.target,undefined)
  const next=D.create(B,true,invite(a),later)
  assert.equal(next.target,0)
  assert.equal(next.day,later)
  assert.deepEqual(next.stage,B.begin(true,later).stage)
})
test('perfect daily run requires matching the maximum, not exceeding it',()=>{
  const a=D.create(B,true,null,day)
  for(let i=0;i<B.goal;i++){
    B.charge(a)
    while(B.plan(a).delta< -1)B.step(a,1/120)
    B.launch(a)
    for(let k=0;k<200&&!['ready','won'].includes(a.state);k++)B.step(a,1/60)
  }
  assert.equal(a.score,D.maxDaily)
  const b=D.create(B,true,invite(a),day)
  assert.equal(D.objective(b),a.score)
  b.score=a.score
  assert.match(D.outcome(b),/عادلت/)
  b.target=300
  assert.match(D.outcome(b),/تفوّقت/)
})
test('invalid and missing links cannot inject a score or change the course',()=>{
  for(const raw of ['1','0','NaN','-50','15x','1000000000','1e5','14','%3Csvg%3E']) {
    assert.equal(D.parse('?beat='+raw+'&course=850'),null)
  }
  assert.equal(D.parse('?beat=20&course=abc'),null)
  assert.deepEqual(D.parse('?daily=1&beat=380&day='+day,day),{daily:true})
  assert.deepEqual(invite(null),{daily:true})
  assert.ok(D.link(null).startsWith('https://barq-leap.authenticcalf32.chatgpt.site/'))
})
