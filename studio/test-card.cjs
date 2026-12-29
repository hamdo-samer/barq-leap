const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts} = require('@napi-rs/canvas')
const decode=require('jsqr')
const drawCard=require('../barq-leap/dist/card')
const qr=require('../barq-leap/dist/qr.min')
const duel=require('../barq-leap/dist/duel')
const engine=require('../barq-leap/dist/engine')
const asset=name=>path.join(__dirname,'../barq-leap/dist/art',name)
const save=name=>path.join(__dirname,'../launch',name)
GlobalFonts.registerFromPath(asset('title.woff2'),'Title')
async function testCards(){
  const art=await loadImage(asset('phone.webp'))
  for(const g of [null,{score:370,daily:true,day:engine.dateKey()},{score:395,daily:false,seed:'123456789'}]) {
    const canvas=createCanvas(900,1600)
    const link=duel.link(g)
    drawCard(canvas,art,qr,link,g)
    const jpg=canvas.toBuffer('image/jpeg',95)
    if(!g)fs.writeFileSync(save('scan-to-play.jpg'),jpg)
    for(const width of [900,450,360]) {
      const height=width*16/9
      const copy=createCanvas(width,height)
      const ctx=copy.getContext('2d')
      ctx.drawImage(await loadImage(jpg),0,0,width,height)
      const data=ctx.getImageData(0,0,width,height)
      const scanned=decode(data.data,width,height)
      assert.equal(scanned?.data,link)
      console.log(width,'px decoded',link)
    }
  }
}
testCards().catch(err=>{console.error(err);process.exitCode=1})
