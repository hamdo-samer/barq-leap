'use strict'
const Barq = (() => {
  const goal = 12
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
  const dateKey = () => new Date().toISOString().slice(0, 10)
  function seeded(day) {
    let s = Number(day.replaceAll('-', ''))
    return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296)
  }
  function begin(daily = false, day = dateKey(), random = Math.random) {
    const g = {
      daily, day, random: daily ? seeded(day) : random,
      state: 'ready', count: 0, score: 0, gems: 0, perfects: 0, chain: 0, streak: 0,
      time: 0, camera: 0, held: 0, progress: 0, offset: 0,
      stage: [{ x:0, y:0, w:182, amp:0, n:0, phase:0 }]
    }
    while (g.stage.length < 7) extend(g)
    return g
  }
  function extend(g) {
    const prev = g.stage.at(-1)
    const n = prev.n + 1
    const r = g.random
    const heat = Math.min(1, (n - 1) / 20)
    const x = prev.x + (n === 1 && !g.daily ? 236 : 191 + r() * (95 + heat * 42))
    const y = n === 1 ? -18 : clamp(prev.y + r() * 122 - 61, -60, 50)
    const w = n < 3 ? 148 : 125 - heat * 49 + r()*17
    const amp = n >= 5 && (n % 4 === 1 || n % 7 === 0) ? 18 + heat*17 : 0
    g.stage.push({ n, x, y, w, amp, phase: r()*6.28, bonus:n%4===0 })
  }
  const targetX = (p,t) => p.x + p.amp*Math.sin(t*1.85+p.phase)
  function charge(g) {
    if (g.state !== 'ready') return false
    g.state = 'aim'
    g.held = 0
    return true
  }
  function cancel(g) {
    if (g.state === 'aim') g.state = 'ready'
    g.held = 0
  }
  function plan(g) {
    const cycle = g.held * (0.88 + Math.min(g.count,24)*0.015) % 2
    const power = 1 - Math.abs(1 - cycle)
    const from = g.stage[0], to = g.stage[1]
    const range = 75 + 348 * power
    const duration = .53 + .29 * power
    const end = from.x + range
    return { start:from.x, end, y:from.y, dest:to.y, duration, power,
      height: 76 + power*65, delta:end-targetX(to,g.time+duration) }
  }
  const position = (jump, t) => ({
    x: jump.start + (jump.end - jump.start)*t,
    y: jump.y + (jump.dest - jump.y)*t - 4*jump.height*t*(1-t)
  })
  function launch(g) {
    if (g.state !== 'aim') return false
    if(g.moves&&g.moves.length<2049)g.moves.push([g.time,g.held])
    g.jump = plan(g)
    g.state = 'flight'
    g.progress = 0
    return true
  }
  const onTarget = (p,d) => Math.abs(d) <= p.w*.455
  const inCenter = (p,d) => Math.abs(d) <= p.w*.155
  function land(g) {
    const next = g.stage[1]
    const center = targetX(next,g.time)
    const delta = g.jump.end - center
    if (!onTarget(next,delta)) {
      g.state = 'fall'
      return { type:'miss', short:delta < 0 }
    }
    next.x = center
    next.amp = 0
    g.offset = delta
    const perfect = inCenter(next,delta)
    g.chain = perfect ? g.chain + 1 : 0
    g.streak = Math.max(g.streak, g.chain)
    g.perfects += Number(perfect)
    const points = 10 + Math.min(5,g.chain)*5
    const gems = (next.bonus ? 4 : 1) + (perfect ? 2 : 0)
    g.gems += gems
    g.score += points
    g.count++
    g.previous = g.stage.shift()
    extend(g)
    g.state = 'slide'
    g.progress = 0
    return {type:'land', perfect, points, gems, x:g.jump.end, y:next.y}
  }
  function step(g,dt) {
    if (g.state === 'over' || g.state === 'won') return
    if (g.state === 'flight') dt = Math.min((1-g.progress)*g.jump.duration,dt)
    g.time += dt
    if (g.state === 'aim') g.held += dt
    if (g.state === 'slide') {
      g.progress = Math.min(1,g.progress+dt/.42)
      const k = 1 - (1 - g.progress)**3
      g.camera = g.previous.x + (g.stage[0].x-g.previous.x)*k
      if (g.progress >= 1) {
        g.state = g.daily && g.count === goal ? 'won' : 'ready'
        if (g.state === 'won') return {type:'end'}
      }
    } else if (g.state === 'flight') {
      g.progress += dt/g.jump.duration
      if (g.progress >= 1-1e-8) {
        g.progress = 1
        return land(g)
      }
    } else if (g.state === 'fall') {
      g.progress += dt/g.jump.duration
      if (g.progress > 1.95) {
        g.state = 'over'
        return {type:'end'}
      }
    }
  }
  return { begin, goal, dateKey, seeded, targetX, charge, cancel, plan, position, launch, step, onTarget, inCenter }
})()
if (typeof module !== 'undefined') module.exports = Barq
