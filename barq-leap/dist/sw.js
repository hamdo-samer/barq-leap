'use strict'
const group='barq-shell-'
const cacheName=group+'1.3.3'
const files=['index.html','manifest.webmanifest','style.css','locale.css','dialogs.css',
  'art/bolt.svg','art/app-192.png','art/app-512.png','art/hero.webp','art/phone.webp',
  'art/island.webp','art/sky.webp','art/title.woff2','art/text.woff2','art/latin.woff2','art/latin-ext.woff2',
  'engine.js','progress.js','audio.js','main.js','card.js','duel.js','invite.js','fox.js','scene.js',
  'words.js','language.js','offline.js','commerce.js','portal.js','qr.min.js']
const absolute=path=>new URL(path,self.registration.scope).href
const urls=new Set(files.map(absolute))
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(group)&&name!==cacheName)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const {request}=event
  if(request.method!=='GET')return
  const url=new URL(request.url)
  url.hash=url.search=''
  const key=url.href===self.registration.scope?absolute('index.html'):url.href
  if(!urls.has(key))return
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(key)).then(hit=>hit||fetch(request)))
})
