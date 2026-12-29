'use strict'
function incoming(invitation) {
  if(!invitation?.target)return daily(invitation?.expired===true)
  const n=Duel.objective(invitation)
  const type=t(invitation.daily?'daily':'free')
  panel(t('friends'),
    '<p>'+t('same',type)+'</p><strong>'+invitation.target+'</strong>'+
    '<p>'+t('friendScore')+'</p><p>'+(n===invitation.target?t('match'):t('beat',n))+'</p>',
    [[t('accept'),()=>start(invitation.daily,invitation)],[t('home'),home]])
}
function share() {
  const source=game?.score ? game : null
  const url=Language.link(source)
  const text=source?t('myScore',source.score)+' '+t(source.daily&&source.score===Duel.maxDaily?'canMatch':'canBeat'):t('canCross')+' '+t('tryDaily')
  const buttons=[[t(navigator.share?'share':'copy'),async()=>{
    if(navigator.share) {
      try {await navigator.share({text,url});return}
      catch(e){if(e.name==='AbortError')return}
    }
    try {await navigator.clipboard.writeText(text+' '+url);notice(t('copied'))}
    catch {
      const area=$('manual')
      if(!area)return
      area.hidden=false
      area.value=text+' '+url
      area.focus()
      area.select()
    }
  }],[t('save'),save],[t('back'),game?summary:closePanel]]
  panel(t(source?'shareScore':'inviteFriends'),
    '<img id="card" alt="'+t('alt')+'"  hidden>'+
    '<p id="waiting">'+t('waiting')+'</p><textarea rows="3" id="manual" hidden readonly></textarea>',buttons,!!game)
  const preview=$('card'),message=$('waiting')
  const canvas=document.createElement('canvas')
  const saveButton=$('choices').children[1]
  saveButton.disabled=true
  const art=new Image()
  art.src='art/phone.webp'
  let data
  Promise.all([art.decode(),document.fonts.ready]).then(()=>{
    if(!preview.isConnected)return
    drawCard(canvas,art,qrcode,url,source,t,Language.id)
    data=canvas.toDataURL('image/jpeg',.95)
    preview.src=data
    preview.hidden=false
    message.textContent=t('holdSave')
    saveButton.disabled=false
  }).catch(()=>{
    message.textContent=t('noCard')
    saveButton.hidden=true
  })
  function save() {
    if(!data)return
    const a=document.createElement('a')
    a.href=data
    a.download='barq-'+(source?.score||'challenge')+'.jpg'
    saveButton.parentNode.appendChild(a)
    a.click()
    a.remove()
  }
}
