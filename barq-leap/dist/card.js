'use strict'
function drawCard(canvas,art,qrFactory,url,g,tr,lang='ar') {
  const word=tr || (key=>require('./words')[key][0])
  canvas.width=900
  canvas.height=1600
  const c=canvas.getContext('2d')
  const dark='#252654'
  const record=g?.score>0
  const full=g?.daily && g.score===370
  c.drawImage(art,0,0,900,1600)
  c.direction=lang==='ar'?'rtl':'ltr'
  c.lineJoin='round'
  c.textAlign='center'
  function label(str,x,y,size,color='#fff',width=680,family='Title') {
    c.font=(family==='Arial'?'900 ':'')+size+'px '+family+', Arial'
    c.lineWidth=size*.114
    c.strokeStyle=dark
    c.strokeText(str,x,y+size*.041,width)
    c.strokeText(str,x,y,width)
    c.fillStyle=color
    c.fillText(str,x,y,width)
  }
  c.save()
  c.translate(450,747)
  c.rotate(-.061)
  const [first,last]=word('title').split(' ')
  const rtl=lang==='ar'
  label(first,rtl?139:-166,0,rtl?194:155,'#fffde8',308)
  label(last,rtl?-169:166,0,rtl?217:155,'#ffdf38',299)
  c.restore()
  if(record) {
    label(String(g.score),450,963,154,'#ffdf39',660,'Arial')
    label(word(full?'canMatch':'canBeat'),450,1061,68)
  } else {
    label(word('canCross'),450,949,88,'#ffe963',755)
    label(word('tryDaily'),450,1050,63)
  }
  const qr=qrFactory(0,'M')
  qr.addData(url)
  qr.make()
  const count=qr.getModuleCount()
  const cell=Math.floor(420/(count+8))
  const size=(count+8)*cell
  const left=450-size/2,top=1300-size/2
  c.fillStyle='#fff'
  c.fillRect(left,top,size,size)
  c.fillStyle=dark
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    if(qr.isDark(j,i))c.fillRect(left+(i+4)*cell,top+(j+4)*cell,cell,cell)
  }
  label(word('scan'),450,1560,51)
}
if(typeof module!=='undefined')module.exports=drawCard
