const $=id=>document.getElementById(id),statusLine=document.querySelector('[role=status]'),docs=new Map(SET.docs.map(d=>[d.id,d.text]))
const rows=SET.tasks.map(t=>({id:t.id,ref:t.ref,quote:t.quote,source:docs.get(t.ref)||''}))
let active=rows.find(r=>compare(r.quote,r.source).state==='review')
const labels={review:'引文有改动',same:'逐字一致',missing:'待补充证据'}
const label=r=>labels[compare(r.quote,r.source).state]
const view=()=>rows.filter(r=>$('filter').value==='all'||($('filter').value==='open'?!r.signed:label(r)!==labels.same))
function queue(){
 const n=rows.filter(r=>r.signed).length;$('count').textContent=n+' / '+rows.length+' 已签字';document.querySelector('progress').value=n/rows.length
 const nav=document.querySelector('nav');nav.replaceChildren()
 for(const r of view()){
  const b=document.createElement('button'),s=document.createElement('span')
  b.className=r===active?'on':'';b.textContent=r.ref+'　'+(r.signed?'✓ '+r.result:label(r));s.textContent=r.quote||'新建条目';b.append(s);b.onclick=()=>load(r);nav.append(b)
 }
 if(!nav.children.length)nav.textContent='该筛选下暂无条目'
}
function analyze(){
 let x=compare(active.quote,active.source)
 $('verdict').textContent=labels[x.state];const d=$('diff');d.replaceChildren()
 if(x.changes.length){const a=document.createElement('del'),b=document.createElement('ins')
 a.textContent=x.changes[0].claim||'∅';b.textContent=x.changes[0].source||'∅';d.append('引文 ',a,'　→　原文 ',b)}
 else d.textContent=x.state==='same'?'忽略空白后文本一致。请再核实引用语境。':'请补充引文与原文，或记录缺少的证据。'
 $('result').value=active.result||label(active);$('undo').disabled=!active.signed;queue()
}
function load(r){
 active=r;$('pos').textContent=r.id+'　/　'+r.ref
 for(const f of ['quote','source','reason'])$(f).value=r[f]||''
 $('who').value=r.who||'';statusLine.textContent=r.signed?'已签字':''
 analyze()
}
for(const f of ['quote','source','result','reason','who'])$(f).oninput=()=>{
 let signed=active.signed;active.signed=false;active[f]=$(f).value
 if(['quote','source'].includes(f)){delete active.result;active.reason=$('reason').value=''}
 statusLine.textContent=signed?'内容已修改，请重新签字。':'';analyze()
}
$('filter').onchange=()=>{const a=view();if(a.length)load(a[0]);else queue()}
$('add').onclick=()=>{const r={id:'N'+(rows.length+1),ref:'自建条款',quote:'',source:''};rows.push(r);$('filter').value='all';load(r);$('quote').focus()}
$('undo').onclick=()=>{active.signed=false;load(active);statusLine.textContent='已撤回签字'}
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 if(!active.quote.trim()||!$('who').value.trim()||!$('reason').value.trim()){statusLine.textContent='请填写引文、复核人和理由。';return}
 Object.assign(active,{signed:true,result:$('result').value,who:$('who').value.trim(),reason:$('reason').value.trim()})
 const id=active.id,next=view().find(r=>!r.signed)
 load(next||active);statusLine.textContent=id+' 已签字'
}
$('export').onclick=()=>{
 const data=[['编号','来源','引文','原文','逐词比对','复核结论','签字状态','复核人','理由'],...rows.map(r=>[r.id,r.ref,r.quote,r.source,label(r),r.signed?r.result:'',r.signed?'已签字':'未签字',r.signed?r.who:'',r.signed?r.reason:''])]
 const cell=s=>'"'+(/^\s*[=+@-]/.test(s)?"'":'')+String(s).replaceAll('"','""')+'"'
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='CheckDesk.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
load(active)
