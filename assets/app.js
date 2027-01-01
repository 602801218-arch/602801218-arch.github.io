(function portfolio(){
 'use strict'
 const select=(s,parent=document)=>parent.querySelector(s)
 const all=(s,parent=document)=>Array.from(parent.querySelectorAll(s))
 const root=document.documentElement
 const lang=root.dataset.language
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const position=n=>String(n+1).padStart(2,'0')
 const wrap=(n,length)=>((n%length)+length)%length
 const language=select('[data-lang]')
 const syncLanguageTarget=()=>{
   const url=new URL(language.getAttribute('href'),location.href)
   url.hash=location.hash
   language.href=url.href
 }
 syncLanguageTarget()
 window.addEventListener('hashchange',syncLanguageTarget)
 language.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button>0)return
   const target=new URL(language.href)
   const here=sectionAtViewport()
   target.hash=here?'#'+here:''
   language.href=target.href
   try{localStorage.setItem('jason-portfolio-language',language.dataset.lang)}catch{}
 })
 // Language-specific links take priority. Only the unqualified root restores the local preference.
 if(lang==='en'&&!location.hash&&!location.search&&/\/(index\.html)?$/.test(location.pathname)){
   try{
     const chosen=localStorage.getItem('jason-portfolio-language')
     if(chosen==='zh'&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
       location.replace(language.href)
       return
     }
   }catch{}
 }
 const header=select('.topbar'),menu=select('.menu-toggle')
 function toggleMenu(open){
   header.classList.toggle('open',open)
   menu.setAttribute('aria-expanded',String(open))
   menu.setAttribute('aria-label',open?menu.dataset.collapse:menu.dataset.expand)
   if(open)select('.primary a').focus({preventScroll:true})
 }
 menu.addEventListener('click',()=>toggleMenu(!header.classList.contains('open')))
 all('.topbar a').forEach(a=>a.addEventListener('click',()=>toggleMenu(false)))
 const desktop=matchMedia('(min-width:761px)')
 desktop.addEventListener('change',()=>toggleMenu(false))
 const nav=all('.primary a[href^="#"]')
 const blocks=all('main>section[id]')
 function sectionAtViewport(){
   if(scrollY+innerHeight>=root.scrollHeight-5)return 'contact'
   const limit=Math.max(header.offsetHeight+3,innerHeight*.36)
   return blocks.filter(el=>el.getBoundingClientRect().top<=limit).at(-1)?.id||''
 }
 let active='',tick
 function updateHeader(){
   header.classList.toggle('scrolled',scrollY>35)
   const here=sectionAtViewport()
   if(here!==active){
     active=here
     nav.forEach(a=>{
       const on=a.hash==='#'+(active==='photographs'?'films':active)
       a.classList.toggle('active',on)
       if(on)a.setAttribute('aria-current','location')
       else a.removeAttribute('aria-current')
     })
   }
   tick=0
 }
 function scheduleUpdate(){if(!tick)tick=requestAnimationFrame(updateHeader)}
 updateHeader()
 addEventListener('scroll',scheduleUpdate,{passive:true})
 addEventListener('resize',scheduleUpdate,{passive:true})
 addEventListener('pageshow',()=>{updateHeader();toggleMenu(false);syncLanguageTarget()})
 if('IntersectionObserver'in window){
   if(!reduce.matches&&typeof Element.prototype.animate==='function'){
     const anim=new IntersectionObserver(entries=>{
       for(const e of entries) if(e.isIntersecting){
         if(!reduce.matches&&e.boundingClientRect.top>innerHeight*.38)e.target.animate([{opacity:.6,transform:'translateY(13px)'},{opacity:1,transform:'none'}],{duration:540,easing:'cubic-bezier(.22,.67,.26,1)'})
         anim.unobserve(e.target)
       }
     },{threshold:.02})
     all('[data-reveal]').forEach(el=>anim.observe(el))
   }
 }
 function activate(parent){
   all('img[data-src]',parent).forEach(el=>{
     if(el.dataset.srcset)el.srcset=el.dataset.srcset
     el.src=el.dataset.src
     el.removeAttribute('data-src');el.removeAttribute('data-srcset')
   })
 }
 function arrows(parent,act){
   all('button[data-move]',parent).forEach(b=>b.addEventListener('click',()=>act(Number(b.dataset.move))))
   parent.addEventListener('keydown',e=>{
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
       e.preventDefault();e.stopPropagation();act(e.key==='ArrowLeft'?-1:1)
     }
   })
   let point=null
   parent.addEventListener('touchstart',e=>{
     point=e.touches.length===1?e.touches[0]:null
   },{passive:true})
   parent.addEventListener('touchcancel',()=>{point=null},{passive:true})
   parent.addEventListener('touchend',e=>{
     if(!point||!e.changedTouches.length||e.touches.length)return
     const x=e.changedTouches[0].clientX-point.clientX,y=e.changedTouches[0].clientY-point.clientY
     point=null
     if(Math.abs(x)>54&&Math.abs(x)>Math.abs(y)*1.8)act(x<0?1:-1)
   },{passive:true})
 }
 const hero=select('.hero'),slides=all('.hero-still',hero)
 let current=0,seq=0
 async function switchSlide(by){
   current=wrap(current+by,slides.length)
   const n=current,token=++seq,active=slides[n]
   activate(active);const img=select('img',active)
   if(img){try{await img.decode()}catch{if(!img.naturalWidth){
     if(token===seq)current=slides.findIndex(el=>el.classList.contains('live'))
     return
   }}}
   if(token!==seq)return
   slides.forEach((el,i)=>{el.classList.toggle('live',n===i);el.setAttribute('aria-hidden',String(n!==i))})
   select('.shot-title').textContent=active.dataset.caption
   select('#shot-number').textContent=position(n)
   select('.progress span').style.transform=`translateX(${n*100}%)`
 }
 arrows(hero,switchSlide)
 const lab=select('.lab'),frames=all('[data-frame]',lab),notes=all('[data-notes]',lab),steps=all('[data-step]',lab)
 let step=steps.findIndex(b=>b.getAttribute('aria-pressed')==='true')
 function switchFrame(n){
   step=wrap(n,frames.length)
   activate(frames[step])
   frames.forEach((el,i)=>{
     el.hidden=step!==i
     el.classList.toggle('live',step===i)
     notes[i].hidden=step!==i
     steps[i].setAttribute('aria-pressed',String(step===i))
   })
   select('.lab-num').textContent=position(step)+' / '+position(frames.length-1)
 }
 steps.forEach((b,i)=>b.addEventListener('click',()=>switchFrame(i)))
 arrows(lab,by=>switchFrame(step+by))
 let trigger
 function openDialog(d,from){
   if(!d?.showModal)return false
   trigger=from
   activate(d)
   d.showModal()
   d.scrollTop=0
   return true
 }
 all('dialog').forEach(d=>{
   select('[data-close]',d).addEventListener('click',()=>d.close())
   d.addEventListener('click',e=>{if(e.target===d)d.close()})
   d.addEventListener('close',()=>{
     if(trigger?.isConnected)trigger.focus({preventScroll:true})
   })
 })
 all('[data-open]').forEach(a=>a.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0)return
   if(openDialog(document.getElementById(a.dataset.open),a))e.preventDefault()
 }))
 all('[data-inside]').forEach(a=>a.addEventListener('click',()=>{
   trigger=null
   a.closest('dialog').close()
 }))
 const gallery=select('#gallery')
 const collections=[all('[data-photo]'),all('[data-product]')]
 let slide=0,section=0
 function showDetail(idx){
   const list=collections[section]
   slide=wrap(idx,list.length)
   const el=list[slide],clone=select('.image',el).cloneNode(true)
   if(clone.tagName==='IMG'){clone.loading='eager';clone.sizes='94vw'}
   select('#gallery-image').replaceChildren(clone)
   let caption=el.closest('figure').querySelector('figcaption').textContent
   if(section===1)caption=el.getAttribute('aria-label').split('·').at(-1).trim()+' · '+caption
   select('.gallery-foot p',gallery).textContent=position(slide)+' / '+position(list.length-1)+'　'+caption
   select('.arrows',gallery).hidden=list.length<2
 }
 collections.forEach((list,mode)=>list.forEach((b,i)=>b.addEventListener('click',()=>{
   section=mode;showDetail(i);openDialog(gallery,b)
 })))
 arrows(gallery,by=>showDetail(slide+by))
 document.addEventListener('keydown',e=>{
   if(header.classList.contains('open')){
     if(e.key==='Escape'){toggleMenu(false);menu.focus()}
     if(e.key==='Tab'){
       const first=select('.brand'),last=menu
       if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
       else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
     }
   }
 })
 const copy=select('#copy-brief'),feedback=select('.copy-feedback')
 select('#brief').addEventListener('close',()=>{feedback.textContent=''})
 copy.addEventListener('click',async()=>{
   const area=select('#brief textarea')
   try{
     await navigator.clipboard.writeText(area.value)
     feedback.textContent=copy.dataset.done
   }catch{
     area.focus();area.select();area.setSelectionRange(0,area.value.length);feedback.textContent=copy.dataset.manual
   }
 })
})()
