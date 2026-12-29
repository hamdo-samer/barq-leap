const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
const art=path.resolve(__dirname,'../barq-leap/dist/art')
;(async()=>{
  const phone=await loadImage(path.join(art,'phone.webp'))
  const bolt=await loadImage(path.join(art,'bolt.svg'))
  for(const s of [512,192]){
    const c=createCanvas(s,s),g=c.getContext('2d')
    g.scale(s/512,s/512)
    g.drawImage(phone,0,phone.height*.018,phone.width,phone.width,0,0,512,512)
    g.drawImage(bolt,354,71,83,95)
    fs.writeFileSync(path.join(art,'app-'+s+'.png'),c.toBuffer('image/png'))
  }
})()
