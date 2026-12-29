'use strict'
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas')
const dist=path.resolve(__dirname,'../barq-leap/dist')
const root=path.resolve(__dirname,'../release13/catalog')
const file=name=>path.join(dist,name)
const E=require(file('engine')),P=require(file('progress')),W=require(file('words'))
const Commerce=require(file('commerce'))
const source=name=>fs.readFileSync(file(name),'utf8')
const js=source('fox.js')+'\n'+source('scene.js').replace('const rock = new Image()','const rock = island').replace("rock.src = 'art/island.webp'",'')
const scene=Function('Barq','Path2D','matchMedia','island','devicePixelRatio','t',js+'\nreturn {createScene,drawFox}')
const symbols=source('index.html')
async function symbol(name){
  const def=symbols.split('<symbol id="'+name+'" ')[1].split('</symbol>')[0]
  return loadImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" color="white" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" '+def+'</svg>'))
}
function cover(c,img,w,h){
  const scale=Math.max(w/img.width,h/img.height)
  c.drawImage(img,(w-img.width*scale)/2,(h-img.height*scale)/2,img.width*scale,img.height*scale)
}
function pill(c,x,y,w,h,fill,edge=false){
  c.beginPath();c.roundRect(x,y,w,h,h/2);c.fillStyle=fill;c.fill()
  if(edge){c.lineWidth=3;c.strokeStyle='#fff';c.stroke()}
}
function label(c,txt,x,y,size,stroke=false){
  c.font='bold '+size+'px Arial, Barq'
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  if(stroke){c.strokeStyle='#242652';c.lineWidth=.145*size;c.strokeText(txt,x,y)}
  c.fillStyle='white';c.fillText(txt,x,y)
}
function hud(c,w,h,g,t,icons){
  const mobile=w<h, top=mobile?42:20, factor=mobile?1.42:1
  c.save();c.translate(w/2,top);c.scale(factor,factor)
  label(c,String(g.score),0,33,56,true)
  pill(c,-108,70,216,34,'#28316acc')
  label(c,t('daily')+' '+g.count+t('of'),0,87,18)
  c.restore()
  c.save();c.translate(22,top);c.scale(factor,factor)
  pill(c,0,0,92,45,'#292557dd',true)
  c.drawImage(icons[0],9,5,34,34);label(c,String(g.gems),62,24,20)
  c.restore()
  c.save();c.translate(w-23,top);c.scale(factor,factor)
  for(let i=1;i<=2;i++){
    pill(c,-i*60,0,49,49,'#292557dd',true)
    c.drawImage(icons[i],-i*60+12,12,25,25)
  }
  c.restore()
  if(g.state==='aim'){
    c.save();c.translate(w/2,h*.94);c.scale(factor,factor)
    pill(c,-174,-84,348,81,'#242652ee',true)
    label(c,t('center'),0,-55,24)
    pill(c,-134,-33,268,15,'#111636')
    pill(c,-134,-33,268*E.plan(g).power,15,'#68f4aa')
    c.restore()
  }
}
async function run(){
  for(const name of ['title','latin','latin-ext'])GlobalFonts.registerFromPath(file('art/'+name+'.woff2'),'Barq')
  const [sky,rock,hero]=await Promise.all(['sky','island','hero'].map(n=>loadImage(file('art/'+n+'.webp'))))
  const icons=await Promise.all(['crystal','vol','pause'].map(symbol))
  fs.mkdirSync(root,{recursive:true})
  if(process.argv.includes('--landscape')){
    const out=path.resolve(root,'../basic')
    fs.mkdirSync(out,{recursive:true})
    const phone=await loadImage(file('art/phone.webp'))
    for(const [w,h,art] of [[1920,1080,hero],[800,1200,phone],[800,800,phone]]){
      const poster=createCanvas(w,h),pen=poster.getContext('2d')
      if(h===w)pen.drawImage(art,0,art.height*.01,art.width,art.width,0,0,w,h)
      else cover(pen,art,w,h)
      fs.writeFileSync(path.join(out,w+'x'+h+'.jpg'),poster.toBuffer('image/jpeg',96))
    }
    const {spawn}=require('node:child_process'),{once}=require('node:events')
    const w=1920,h=1080,t=k=>W[k][1]
    const surface=createCanvas(w,h),c=surface.getContext('2d')
    const layer=createCanvas(w,h)
    layer.clientWidth=w;layer.clientHeight=h
    const renderer=scene(E,Path2D,()=>({matches:false}),rock,1,t).createScene(layer)
    renderer.size()
    const g=E.begin(true,'2026-12-26')
    const ffmpeg=require('@ffmpeg-installer/ffmpeg').path
    const proc=spawn(ffmpeg,['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080','-r','30','-i','-','-an','-vcodec','libx264','-preset','veryfast','-threads','3','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'gameplay.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
    const ended=once(proc,'exit')
    for(let i=0;i<450;i++){
      for(let k=0;k<2;k++){
        if(g.state==='ready')E.charge(g)
        if(g.state==='aim'&&E.plan(g).delta>=-2)E.launch(g)
        const event=E.step(g,1/60)
        if(event?.type==='land')renderer.burst(g,event)
      }
      cover(c,sky,w,h)
      renderer.paint(g,P.looks[0]);c.drawImage(layer,0,0)
      if(g.state==='aim') {
        const j=E.plan(g),p=g.stage[1]
        const key=E.inCenter(p,j.delta)?'center':E.onTarget(p,j.delta)?'release':'aim'
        hud(c,w,h,g,k=>t(k==='center'?key:k),icons)
      }else hud(c,w,h,g,t,icons)
      if(!proc.stdin.write(surface.data()))await once(proc.stdin,'drain')
    }
    proc.stdin.end()
    assert.equal((await ended)[0],0)
    console.log('Verified recording',g.count,g.score,g.state)
    return
  }
  fs.copyFileSync(file('art/app-512.png'),path.join(root,'icon.png'))
  const promo=createCanvas(800,470)
  cover(promo.getContext('2d'),hero,800,470)
  fs.writeFileSync(path.join(root,'cover.png'),promo.toBuffer('image/png'))
  const outfit=createCanvas(512,512),ctx=outfit.getContext('2d')
  const grad=ctx.createLinearGradient(0,0,250,512)
  grad.addColorStop(0,'#5532ae');grad.addColorStop(1,'#151a4f')
  ctx.fillStyle=grad;ctx.fillRect(0,0,512,512)
  ctx.translate(296,428);ctx.scale(4.6,4.6)
  scene(E,Path2D,()=>({matches:false}),rock,1,()=>{}).drawFox(ctx,Commerce.aurora,1.5)
  fs.writeFileSync(path.join(root,'aurora.png'),outfit.toBuffer('image/png'))
  for(const [n,lang] of ['ar','en','tr'].entries()){
    const t=k=>W[k][n]
    const out=path.join(root,lang)
    fs.mkdirSync(out,{recursive:true})
    const titled=createCanvas(800,470),pen=titled.getContext('2d')
    pen.drawImage(promo,0,0)
    pen.translate(557,232);pen.rotate(-.07)
    pen.lineJoin='round';pen.textAlign='center';pen.textBaseline='middle'
    pen.direction=n?'ltr':'rtl'
    const names=t('title').split(' ')
    for(const [i,name] of names.entries()){
      pen.font=(n?'116':'126')+'px Barq,Arial'
      pen.lineWidth=15;pen.strokeStyle='#242652'
      const y=i?51:-52
      pen.strokeText(name,0,y+6,328);pen.strokeText(name,0,y,328)
      pen.fillStyle=i?'#ffda22':'#fffdf2';pen.fillText(name,0,y,328)
    }
    fs.writeFileSync(path.join(out,'cover.png'),titled.toBuffer('image/png'))
    for(const [w,h,mode] of [[1280,720,'desktop'],[720,1280,'mobile']]){
      const surface=createCanvas(w,h),c=surface.getContext('2d')
      const layer=createCanvas(w,h)
      layer.clientWidth=w;layer.clientHeight=h
      const renderer=scene(E,Path2D,()=>({matches:false}),rock,1,t).createScene(layer)
      renderer.size()
      const game=E.begin(true,'2026-12-26')
      const stills=new Set()
      function capture(name){
        if(stills.has(name))return
        cover(c,sky,w,h)
        renderer.paint(game,P.looks[0]);c.drawImage(layer,0,0)
        hud(c,w,h,game,t,icons)
        fs.writeFileSync(path.join(out,mode+'-'+name+'.jpg'),surface.toBuffer('image/jpeg',94))
        stills.add(name)
      }
      for(let i=0;i<2600&&stills.size<3;i++){
        if(game.state==='ready')E.charge(game)
        if(game.state==='aim'&&E.plan(game).delta>=-2){
          if(game.count===3)capture('aim')
          E.launch(game)
        }
        const evt=E.step(game,1/60)
        if(evt?.type==='land')renderer.burst(game,evt)
        if(game.state==='flight'&&game.progress>.44&&game.count===1)capture('jump')
        if(game.state==='slide'&&game.progress>.37&&game.count===8)capture('perfect')
      }
      assert.equal(stills.size,3)
      console.log(lang,mode,[...stills])
    }
  }
  const sharp=require('sharp')
  const preview=await sharp({create:{width:980,height:702,channels:3,background:'#172050'}}).composite(await Promise.all([
    ['ar/cover.png',0,0,400],['aurora.png',400,0,235],['icon.png',635,0,235],
    ['en/desktop-aim.jpg',0,235,410],['ar/desktop-perfect.jpg',0,466,410],
    ['ar/mobile-jump.jpg',410,235,190],['en/mobile-aim.jpg',600,235,190],['tr/mobile-perfect.jpg',790,235,190],
    ['en/cover.png',605,575,216]
  ].map(async ([name,left,top,width])=>({input:await sharp(path.join(root,name)).resize(width).toBuffer(),top,left})))).jpeg().toBuffer()
  fs.writeFileSync(path.join(root,'preview.jpg'),preview)
}
run().catch(e=>{console.error(e);process.exitCode=1})
