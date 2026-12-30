(()=>{
const menu=document.querySelector('nav[aria-label="本页目录"]')
const links=[...menu.querySelectorAll('a[href^="#"]')]
const items=links.map(a=>document.getElementById(a.hash.slice(1)))
let pending=false
function update(){
 pending=false
 const box=menu.getBoundingClientRect()
 menu.classList.toggle('stuck',box.top<=79)
 let current=-1
 items.forEach((item,i)=>{
   if(!item||!item.getClientRects().length)return
   if(item.matches('details:not([open])')&&links[i].hash!==location.hash)return
   if(item.getBoundingClientRect().top<=box.bottom+28)current=i
 })
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-2&&location.hash===links.at(-1).hash)current=items.length-1
 links.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
function request(){if(!pending){pending=true;requestAnimationFrame(update)}}
for(let ev of ['load','scroll','resize','hashchange','pageshow'])addEventListener(ev,request,{passive:true})
document.addEventListener('toggle',request,true)
new ResizeObserver(request).observe(document.body)
update()
const root=document.querySelector('.productviews'),one=s=>root.querySelector(s),tabs=[...root.querySelectorAll('[data-view]')],zoom=one('.zoom'),detail=one('.detailshot'),big=one('.big'),title=one('.toolbar span'),name=title.textContent
let selected=0
function select(i){
 selected=(i+tabs.length)%tabs.length
 const tab=tabs[selected]
 tabs.forEach(x=>x.setAttribute('aria-pressed',String(x===tab)))
 one('.appshot').hidden=selected!==0;detail.hidden=selected===0
 detail.src=big.src=tab.dataset.view
 detail.alt=big.alt=name+' · '+(selected===0?tabs[1]:tab).textContent
 title.textContent=big.alt
}
tabs.forEach((tab,i)=>tab.onclick=()=>select(i))
function move(d){
 if(zoom.open)select(1+((selected||1)-1+d+tabs.length-1)%(tabs.length-1))
 else{select(selected+d);tabs[selected].focus({preventScroll:true})}
}
for(let d of [-1,1]){
 const b=document.createElement('button')
 b.type='button';b.textContent=d<0?'← 上一张':'下一张 →';b.onclick=()=>move(d)
 one('.dismiss').before(b)
}
root.addEventListener('keydown',e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
})
one('.expandview').onclick=one('.bigger').onclick=()=>zoom.showModal()
one('.dismiss').onclick=()=>zoom.close()
zoom.onclick=e=>{if(e.target===zoom)zoom.close()}
select(0)
})()
