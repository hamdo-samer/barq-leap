'use strict'
function drawFox(c,skin,time,air=0,press=0,tilt=0) {
  const {fur,shade,scarf} = skin
  const dark = '#492133', brown = '#5a2f2b', snow = '#fff4da'
  const ink = (path,color,width=2.1,line=dark) => {
    let shape = new Path2D(path)
    if (color) { c.fillStyle = color; c.fill(shape) }
    if (width) { c.lineWidth = width; c.strokeStyle = line; c.stroke(shape) }
  }
  const oval = (x,y,w,h,color) => {
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
  const grad = (top,bottom) => {
    const g = c.createLinearGradient(0,top,0,bottom)
    g.addColorStop(0,fur)
    g.addColorStop(.45,fur)
    g.addColorStop(1,shade)
    return g
  }
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  c.translate(0,-26)
  c.rotate(tilt)
  c.translate(0,26)
  c.scale(1+press*.1,1-press*.24+.018*Math.sin(time*4))
  // Tail pivots from the hip.
  c.save()
  c.translate(-12,-18)
  c.rotate(.15*Math.sin(time*5)+air*.42)
  ink('M4 -1 Q-17 18 -37 6 Q-56 -5 -40 -31 Q-40 -17 -18 -16 Q-4 -15 4 -1',grad(-23,11))
  ink('M-39 -28 Q-40 -18 -23 -15 L-31 -11 L-26 -6 L-35 -7 L-33 -1 Q-48 -5 -39 -28',snow,0)
  ink('M-29 4 Q-15 10 -8 0',null,1.5,'#ffe5a277')
  c.restore()
  function leg(x,y,angle,far) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    ink('M-6 0 Q-7 10 -5 15 Q-4 18 5 17 Q11 14 5 10 L6 0',far?shade:fur)
    ink('M-5 9 L-1 11 L2 8 L5 10 Q11 16 4 17 L-4 16Z',far?dark:brown,0)
    c.restore()
  }
  leg(-8,-18,air*.72,true)
  leg(11,-18,-air*1.45,true)
  ink('M-21 -12 Q-26 -34 2 -35 Q23 -35 16 -15 Q10 -4 -9 -6 Q-16 -7 -21 -12',grad(-34,-5))
  ink('M-12 -9 Q1 -9 4 -27 L15 -26 Q19 -3 -12 -9',snow,0)
  leg(-15,-18,air*1.28,false)
  leg(5,-18,-air*1.1,false)
  // Scarf trails behind the neck.
  c.save()
  c.translate(-6,-32)
  c.rotate(.15*Math.cos(time*9)+air*.26)
  ink('M1 4 Q-12 -3 -22 3 Q-20 -3 -16 -4 Q-25 -4 -30 -13 Q-23 -10 -14 -12 Q-5 -12 2 -2Z',scarf,1.7)
  ink('M-22 -9 Q-10 -13 -6 -7',null,1.8,'#ffffff88')
  c.restore()
  ink('M-8 -34 Q2 -22 19 -31 L17 -24 Q-3 -16 -9 -29Z',scarf)
  c.translate(10,-44+press*3)
  c.rotate(-.04+.05*Math.sin(time*3))
  // Ears, cheek tufts and muzzle.
  ink('M0 -13 Q8 -25 14 -29 Q20 -13 15 -5',grad(-22,0))
  ink('M10 -23 L14 -28 L16 -19Z',brown,0)
  ink('M-17 -5 Q-26 -16 -24 -32 Q-17 -31 -6 -18 Q0 -21 5 -18 L3 -22 Q12 -21 15 -15 L20 -14 L17 -12 Q23 -8 22 0 L26 2 Q22 17 5 17 Q-12 18 -22 9 L-18 7 L-26 0 L-20 1Z',grad(-20,15))
  ink('M-23 -30 L-17 -27 L-23 -22Z',brown,0)
  ink('M-17 -9 Q-21 -18 -20 -24 L-10 -15Z','#ffbd9f',1.2,brown)
  ink('M-19 3 Q-6 0 4 6 Q11 1 24 2 Q21 16 5 16 Q-9 16 -19 9 L-14 8Z',snow,0)
  ink('M8 8 Q14 13 21 6',null,1.55)
  ink('M21 2 Q26 -1 27 2 Q26 6 23 6 Q20 4 21 2',dark,1)
  oval(24,2,1,.7,'#fff')
  oval(-6,5,3.6,1.6,'#ff9774')
  if(skin.aurora) {
    ink('M-15 -17 L-9 -14 L-6 -22 L-1 -15 L6 -19 L4 -11 L-12 -10Z','#ffdc5d',1.3)
    ink('M-6 -17 L-3 -14 L-6 -11 L-9 -14Z','#62f6ff',.7)
    for(const [x,y] of [[-33,-14],[-46,2],[-25,-28]]){
      const r=2.7+1.1*Math.cos(time*4+x)
      oval(x,y,r*.3,r,'#fff8ad')
      oval(x,y,r,r*.3,'#fff8ad')
    }
  }
  const blink = time%3.7>3.55 || press>.73
  for (const [x,y,w] of [[17,-3,3],[3,-3,5]]) {
    if (blink) {ink('M'+(x-w)+' '+y+' q'+w+' -4 '+w*2+' 0',null,2); continue}
    oval(x,y,w,6,dark)
    oval(x+.3,y+2,w*.7,3,'#9b4219')
    oval(x+.4,y-.6,w*.76,4,'#261622')
    oval(x+1,y-2.7,w*.38,1.7,'white')
    oval(x-1,y+2.3,.7,.76,'#ffcc70')
  }
  c.restore()
}
