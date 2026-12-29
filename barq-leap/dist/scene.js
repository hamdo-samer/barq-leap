'use strict'
const LangText=key=>typeof t==='function'?t(key):key==='nice'?'جميل!':'متقن'
function createScene(canvas) {
  const ctx = canvas.getContext('2d')
  const rock = new Image()
  rock.src = 'art/island.webp'
  let w,h,z,particles=[],label=null
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  function size() {
    const d = Math.min(2,devicePixelRatio||1)
    canvas.width = Math.round(canvas.clientWidth*d)
    canvas.height = Math.round(canvas.clientHeight*d)
    z = Math.min(canvas.width/520,canvas.height/475)
    w = canvas.width/z
    h = canvas.height/z
  }
  function oval(x,y,rx,ry,color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)
    ctx.fill()
  }
  function polygon(coords,color,edge) {
    ctx.beginPath()
    for(let i=0;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1])
    ctx.closePath()
    if(edge) {
      ctx.lineWidth=3
      ctx.strokeStyle=edge
      ctx.stroke()
    }
    ctx.fillStyle=color
    ctx.fill()
  }
  function star(x,y,r,color) {
    polygon([x,y-r,x+r*.26,y-r*.25,x+r*.82,y,x+r*.23,y+r*.23,x,y+r,x-r*.24,y+r*.24,x-r*.82,y,x-r*.26,y-r*.26],color)
  }
  function gem(x,y,gold,t) {
    const [main,dark,light] = gold ? ['#ffde2d','#ff8508','#ffff9a'] : ['#25eaff','#2488ff','#a1ffff']
    ctx.save()
    ctx.translate(x,y+(reduced?0:3*Math.sin(t*3)))
    ctx.scale(gold?1.32:1.13,gold?1.32:1.13)
    ctx.shadowColor = 'white'
    ctx.shadowBlur = 12
    ctx.scale(.84+.16*Math.cos(t*3),1)
    polygon([-13,-3,-7,-10,7,-10,13,-3,0,11],dark,gold?'#995422':'#193d9d')
    ctx.shadowBlur=0
    polygon([-13,-3,-7,-10,7,-10,13,-3],light)
    polygon([-6,-3,0,-10,6,-3,0,11],main)
    polygon([-6,-3,-7,-10,0,-10],'white')
    polygon([-13,-3,-6,-3,0,11],light)
    star(-10,-9,4+2*Math.sin(t*5),'white')
    ctx.restore()
  }
  function platform(g,p) {
    const x=Barq.targetX(p,g.time), y=p.y, width=p.w
    ctx.save()
    ctx.translate(x,y)
    if(rock.naturalWidth) ctx.drawImage(rock,-width/2,-width*.163,width,width*.741)
    else oval(0,6,width/2,9,'#70b820')
    if(p.n > g.count) {
      if (p.n===g.count+1) {
        oval(0,0,width*.165,5,'#aa591d')
        oval(0,-1,width*.16,4.5,'#fffecb')
        oval(0,-1,width*.13,3,'#ff8a14')
        if(p.amp) {
          for(const f of [1,-1]) polygon([f*21,-30,f*27,-25,f*21,-20],'white','#43427d')
        }
      }
      gem(0,-28,p.bonus,g.time+p.n)
    } else if (p.n===g.count) oval(0,0,23,4,'#31294260')
    ctx.restore()
  }
  function burst(g,event) {
    const good=event.perfect
    if(!reduced) for(let i=0;i<(good?24:10);i++) {
      const color=['#ffcb18','#fff9c8','#07efef','#fff'][i%4]
      particles.push({x:event.x,y:event.y,vx:Math.random()*226-113,vy:-40-Math.random()*167,t:g.time,color})
    }
    label={x:g.stage[0].x,y:event.y-86,t:g.time,
      text:(good?(g.chain>1?LangText('perfect')+' ×'+g.chain:LangText('perfect')+'!'):LangText('nice'))+'  +'+event.points}
  }
  function effects(g) {
    particles = particles.filter(a=>g.time-a.t<.65)
    for(const a of particles) {
      const t=g.time-a.t
      star(a.x+a.vx*t,a.y+t*a.vy+170*t*t,6*(1-t/.66),a.color)
    }
    if(label && g.time-label.t<.87) {
      const t=g.time-label.t
      ctx.save()
      ctx.globalAlpha=Math.min(1,(.87-t)*3)
      ctx.font='25px Title, sans-serif'
      ctx.textAlign='center'
      ctx.fillStyle='#ffed75'
      ctx.strokeStyle='#252553'
      ctx.lineWidth=5
      ctx.strokeText(label.text,label.x,label.y-45*t)
      ctx.fillText(label.text,label.x,label.y-45*t)
      ctx.restore()
    }
  }
  function aim(g) {
    const j=Barq.plan(g),p=g.stage[1]
    const center=Barq.inCenter(p,j.delta)
    const valid=Barq.onTarget(p,j.delta)
    const color=center?'#ffe034':valid?'#6effbc':'#fff'
    for(let k=3;k<17;k++) {
      const pos=Barq.position(j,k/17)
      oval(pos.x,pos.y-4,3.4,3.4,'#304579a0')
      oval(pos.x,pos.y-5,2.45,2.45,color)
    }
    oval(j.end,j.dest,10,5,'#272955')
    oval(j.end,j.dest-1,8,4,color)
    oval(j.end,j.dest-1,4,2,'#222252')
    if(center) star(j.end,j.dest-11,7,'#fffe85')
  }
  function character(g,look) {
    const shape=g.stage[0]
    let x=shape.x,y=shape.y,air=0,tilt=0,press=0
    if(g.state==='aim')press=Barq.plan(g).power*.87
    if(g.state==='slide') {
      x+=g.offset*(1-g.progress)**3
      press=Math.sin(g.progress*Math.PI*2)*Math.pow(1-g.progress,2)
    }
    if(g.state==='flight'||g.state==='fall') {
      const t=g.progress
      ;({x,y}=Barq.position(g.jump,t))
      tilt=(t-.5)*.98
      air=Math.min(1,t*5)
      if(!reduced) for(let i=1;i<11;i++) {
        if(t<i*.02) break
        const pt=Barq.position(g.jump,t-i*.02)
        oval(pt.x-9,pt.y-17+Math.sin(i+t*17)*3,10-i*.9,8-i*.7,i%2?'#ffffffbb':look.scarf+'bb')
      }
    }
    ctx.save()
    ctx.translate(x,y)
    drawFox(ctx,look,g.time,air,press,tilt)
    ctx.restore()
  }
  function paint(g,look) {
    if(!w) size()
    ctx.setTransform(z,0,0,z,0,0)
    ctx.clearRect(0,0,w,h)
    ctx.lineJoin='round'
    const sky=Math.floor(g.count/8)%3
    if(sky) {
      ctx.fillStyle=sky===1?'#ff743e32':'#30208655'
      ctx.fillRect(0,0,w,h)
    }
    if(!reduced) for(let i=0;i<24;i++) {
      const x=w-((i*193+g.camera*.35+g.time*(12+i%4*4))%w)
      star(x,(i*127+Math.cos(g.time+i)*6)%h,1+i%4,'#fffde1c4')
    }
    ctx.translate(Math.min(w-408,Math.max(110,w*.255))-g.camera,h*(h>w?.535:.625))
    if(g.previous) platform(g,g.previous)
    for(const p of g.stage) {
      if(g.daily && p.n>Barq.goal)break
      if(p.x-g.camera>w)break
      platform(g,p)
    }
    if(g.state==='aim')aim(g)
    character(g,look)
    effects(g)
  }
  return {paint,burst,size,clear(){particles=[];label=null}}
}
