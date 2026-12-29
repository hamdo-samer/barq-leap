'use strict'
const Offline=(()=>{
  const available=window.top===window.self && 'serviceWorker' in navigator &&
    (location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname)) &&
    !window.YaGames && !window.barqPortal && location.hostname!=='appassets.androidplatform.net'
  let prompt,ready=false
  if(available){
    window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e})
    window.addEventListener('appinstalled',()=>{prompt=null})
    window.addEventListener('load',async()=>{
      try{
        await navigator.serviceWorker.register('./sw.js')
        await navigator.serviceWorker.ready
        ready=true
      }catch{/* Some browsers prevent caching. Online play stays available. */}
    })
  }
  async function install(){
    if(prompt){
      const offer=prompt
      prompt=null
      try{await offer.prompt();await offer.userChoice;return}catch{}
    }
    panel(t('install'),'<p>'+t('installInfo')+'</p>',[[t('back'),guide]])
  }
  return {get ready(){return ready},get available(){return available&&!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone},install}
})()
