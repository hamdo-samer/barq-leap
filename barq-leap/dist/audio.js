'use strict'
// Short synthesized effects, one per interaction.
const Effects = (() => {
  let ctx
  function play(name,muted) {
    if (muted) return
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)()
      if(ctx.state==='suspended') ctx.resume().catch(()=>{})
      const [start,end,length,level] = {
        tap:[490,300,.075,.09], jump:[210,870,.21,.085], land:[240,90,.13,.13],
        gem:[1450,2250,.19,.063], miss:[360,53,.46,.09], unlock:[570,1750,.3,.08]
      }[name]
      const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime
      osc.type = name === 'jump' ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(start,t)
      osc.frequency.exponentialRampToValueAtTime(end,t+length)
      gain.gain.setValueAtTime(.0001,t)
      gain.gain.linearRampToValueAtTime(level,t+.009)
      gain.gain.exponentialRampToValueAtTime(.0001,t+length)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t+length)
    } catch {}
  }
  return {play,suspend(){ctx?.suspend().catch(()=>{})},resume(){ctx?.resume().catch(()=>{})}}
})()
