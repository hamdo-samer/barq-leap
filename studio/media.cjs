const fs=require('node:fs')
const path=require('node:path')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {createCanvas,GlobalFonts,loadImage,Path2D}=require('@napi-rs/canvas')
const ffmpeg=require('@ffmpeg-installer/ffmpeg').path
const B=require('../barq-leap/dist/engine')
const P=require('../barq-leap/dist/progress')
const dir=path.join(__dirname,'../barq-leap/dist')
const out=path.join(__dirname,'../launch')
fs.mkdirSync(out,{recursive:true})
const file=p=>path.join(dir,p)
const write=(p,b)=>fs.writeFileSync(path.join(out,p),b)
GlobalFonts.registerFromPath(file('art/title.woff2'),'Barq')
GlobalFonts.registerFromPath(file('art/text.woff2'),'Taj')
const ink='#242652'
function text(c,s,x,y,sz,color='#fff',line=sz*.093) {
  c.save()
  c.direction='rtl'
  c.font=sz+'px Barq, Arial'
  c.textAlign='center'
  c.lineJoin='round'
  c.lineWidth=line
  c.strokeStyle=ink
  if(line)c.strokeText(s,x,y+line*.38)
  if(line)c.strokeText(s,x,y)
  c.fillStyle=color
  c.fillText(s,x,y)
  c.restore()
}
function logo(c,x,y,sz) {
  c.save()
  c.translate(x,y)
  c.rotate(-.07)
  text(c,'قفزة',sz*.6,0,sz,'#fffdf2',sz*.135)
  text(c,'برق',-sz*.9,0,sz*1.08,'#ffda22',sz*.135)
  c.restore()
}
function cover(c,im,w,h) {
  const scale=Math.max(w/im.width,h/im.height)
  c.drawImage(im,(w-im.width*scale)/2,(h-im.height*scale)/2,im.width*scale,im.height*scale)
}
async function generate() {
  const [hero,phone,sky,island]=await Promise.all(['hero','phone','sky','island'].map(k=>loadImage(file('art/'+k+'.webp'))))
  for (const [w,h,name] of [[1200,630,'cover.jpg'],[1260,1000,'itch.jpg']]) {
    const poster=createCanvas(w,h), c=poster.getContext('2d')
    const width=h*hero.width/hero.height
    c.drawImage(hero,Math.min((w-width)*.31,0),0,Math.max(w,width),h)
    logo(c,w*(name==='itch.jpg'?.749:.697),h*.52,w*.134)
    text(c,'تحدّي الجزر الطائرة',w*(name==='itch.jpg'?.75:.7),h*.72,w*.045)
    write(name,poster.toBuffer('image/jpeg',94))
    if(name==='cover.jpg')fs.copyFileSync(path.join(out,name),file(name))
  }
  const w=720,h=1280
  const canvas=createCanvas(w,h),c=canvas.getContext('2d')
  const layer=createCanvas(w,h)
  layer.clientWidth=w
  layer.clientHeight=h
  const code=['fox','scene'].map(k=>fs.readFileSync(file(k+'.js'),'utf8')).join('\n')
  // Return the decoded WebP directly during rendering.
  const readyScene=Function('Barq','Path2D','matchMedia','island','devicePixelRatio',code.replace("const rock = new Image()","const rock = island").replace("rock.src = 'art/island.webp'","")+'\nreturn createScene')(B,Path2D,()=>({matches:false}),island,1)
  const renderer=readyScene(layer)
  renderer.size()
  const game=B.begin(true,'2026-12-26')
  let movie=process.argv.includes('--movie')
  let proc
  if(movie) {
    proc=spawn(ffmpeg,['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','720x1280','-r','30','-i','-','-an','-vcodec','libx264','-preset','veryfast','-threads','3','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'barq.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  }
  const still=new Map([[0,'poster.jpg'],[75,'jump.jpg'],[140,'leap.jpg'],[255,'aim.jpg'],[344,'play.jpg']])
  for(let frame=0;frame<450;frame++) {
    if(frame<45||frame>=384) {
      if(!movie&&frame!==0)continue
      c.drawImage(phone,0,0,w,h)
      logo(c,360,685,180)
      text(c,frame<45?'هل تعبر 12 جزيرة؟':'العب مجاناً',360,895,78,'#fff')
      text(c,frame<45?'بضغطة واحدة لكل قفزة':'وتحدَّ أصدقاءك',360,1000,52,'#ffeb68')
    } else {
      for(let k=0;k<2;k++) {
        if(game.state==='ready') B.charge(game)
        if(game.state==='aim'&&B.plan(game).delta>=-2)B.launch(game)
        const event=B.step(game,1/60)
        if(event?.type==='land')renderer.burst(game,event)
      }
      if(!movie&&!still.has(frame))continue
      cover(c,sky,w,h)
      renderer.paint(game,P.looks[0])
      c.drawImage(layer,0,0)
      text(c,'تحدّي اليوم',360,135,66,'#ffdf47')
      text(c,game.count+' من 12',360,208,53)
      const caption=frame<112?'اضغط مطوّلاً ثم أفلت':frame<205?'أصِب المنتصف':frame<288?'اجمع البلورات':'احذر الجزر المتحرّكة!'
      text(c,caption,360,983,66)
      text(c,game.score+' نقطة',360,1070,49,'#ffed67')
    }
    if(still.has(frame))write(still.get(frame),canvas.toBuffer('image/jpeg',93))
    if(movie&&!proc.stdin.write(canvas.data()))await once(proc.stdin,'drain')
  }
  if(movie) {
    proc.stdin.end()
    const [status]=await once(proc,'exit')
    if(status!==0)throw new Error('Encoding failed '+status)
  }
  console.log('landings',game.count,'score',game.score)
}
generate().catch(e=>{console.error(e);process.exitCode=1})
