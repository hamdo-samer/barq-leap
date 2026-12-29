'use strict'
const Language=(()=>{
  const ids=['ar','en','tr'], labels=['العربية','English','Türkçe']
  const normalize=code=>String(code||'').toLowerCase().split(/[-_]/)[0]
  function decide(search,saved,device) {
    const request=new URLSearchParams(search).get('lang')
    return [request,saved,normalize(device)].find(lang=>ids.includes(lang))||'en'
  }
  const translate=(id,key,...args)=>Words[key][ids.indexOf(id)].replace(/\{(\d+)\}/g,(_,n)=>args[n])
  let current='ar'
  function apply(id,persist=true) {
    current=ids.includes(id)?id:'en'
    if(persist)try{storage.setItem('barq.lang',current)}catch{}
    const doc=document.documentElement
    doc.lang=current
    doc.dir=current==='ar'?'rtl':'ltr'
    document.title=t('title')
    document.querySelector('h1').setAttribute('aria-label',t('title'))
    document.querySelectorAll('h1 span').forEach((s,i)=>s.dataset.word=s.textContent=t('title').split(' ')[i])
    for(const key of ['start','daily','stats','invite','closet']) $(key).lastChild.nodeValue=t(key==='invite'&&Portal.enabled?'rank':key)
    for(const key of ['scene','records','gems','pauseBtn','guide','screen','dismiss','language']) $(key).setAttribute('aria-label',t(key))
    $('language').title=t('language')
    $('support').setAttribute('aria-label',t('support'))
    $('support').querySelector('span').textContent=t('support')
    document.querySelector('nav').setAttribute('aria-label',t('menu'))
    sync(false)
  }
  function init(device=navigator.language){
    let saved
    try{saved=storage.getItem('barq.lang')}catch{}
    apply(decide(location.search,saved,device),false)
  }
  function menu(){
    panel(t('language'),'<div class="languages"></div>',[])
    labels.forEach((name,i)=>{
      const b=document.createElement('button')
      b.textContent=name
      b.lang=ids[i]
      b.setAttribute('aria-pressed',ids[i]===current)
      b.onclick=()=>{
        if(location.protocol.startsWith('http')&&!Portal.enabled){
          const u=new URL(location.href)
          u.searchParams.delete('lang')
          try{history.replaceState(null,'',u)}catch{}
        }
        apply(ids[i])
        closePanel()
      }
      document.querySelector('.languages').append(b)
    })
  }
  function link(source){
    const url=new URL(Duel.link(source))
    url.searchParams.set('lang',current)
    return url.href
  }
  return {get id(){return current},decide,translate,init,menu,link}
})()
function t(key,...args){return Language.translate(Language.id,key,...args)}
if(typeof module!=='undefined')module.exports=Language
