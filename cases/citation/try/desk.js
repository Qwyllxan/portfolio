(()=>{
const $=id=>document.getElementById(id),body=document.body
const el=(tag,cls,...kids)=>{const x=document.createElement(tag);if(cls)x.className=cls;x.append(...kids);return x}
const BADGE={review:'Differs',same:'Match',context:'Check context',missing:'No source',absent:'Not found',long:'Not checked'}
const RESULT={review:'Wording differs',same:'Exact match',context:'Needs context',missing:'Source needed',absent:'Source needed',long:'Source needed'}
const NEXT={'Exact match':'Ready to use','Wording differs':'Correct the quote to match the source','Needs context':'Add the missing conditions before quoting','Source needed':'Get the source text and check again'}

// The case comes from case.js. Each quote is compared with its clause; the missing document only counts once added
const DOC=id=>CASE.docs.find(d=>d.id===id)
const DEMO=CASE.quotes.map(q=>{const d=DOC(q.doc),text=d.blocks.find(b=>b.id===q.clause).p;return {...q,source:d.late?'':text,extra:d.late?text:''}})

const make=(id,o)=>({id,ref:'',quote:'',source:'',res:null,confirm:null,draft:null,...o})
const WS={
  demo:{name:'UK sample case',title:'Check quotes before you reply',note:'',rows:DEMO.map((d,i)=>make('Quote '+(i+1),d))},
  own:{name:'My text',title:'Check my text',note:'A quote can be just part of the source.',rows:[make('N1')]}
}
for(const k in WS){const w=WS[k];w.hist=[];w.active=w.rows[0];if(k==='demo')for(const r of w.rows){r.res=compare(r.quote,r.source);r.base=r.res.state}}
let key='demo',ws=WS.demo,row=ws.active,seq=1,spot=-1

const filled=w=>w.rows.filter(r=>r.quote.trim()||r.source.trim())
const open=()=>filled(ws).filter(r=>!r.confirm)
const q=s=>'“'+s+'”'
const change=c=>!c.claim?'Quote omits '+q(c.source):!c.source?'Quote adds '+q(c.claim):c.claim+' → '+c.source
const lines=()=>$('quote').value.split(/\n+/).map(x=>x.trim()).filter(Boolean)
const words=r=>[...new Set(r.res.limits.map(x=>r.source.slice(...x)))]

// The review list, copied text and CSV all read from here so they always agree
function record(r){
  const c=r.confirm,x=r.res,signed=!!c&&c.kind==='signed'
  return {id:r.id,ref:r.ref,quote:r.quote.trim(),source:r.source,cmp:x?BADGE[x.state]:'Not checked',state:x?x.state:'long',
    diff:!x?'':x.changes.map(change).join('; ')||(x.state==='context'?'See also: '+words(r).map(q).join(', '):''),brief:brief(r)?brief(r).say:'',
    result:c?c.result:'',signed,who:signed?c.who:'',reason:signed?c.reason:'',
    status:!c?(x?'Not confirmed':'Not checked'):key==='demo'?'Demo confirmation, not signed off':signed?'Signed off':'Confirmed, not signed off',
    next:!x?'Check the wording':!c?'Confirm the result':brief(r)?brief(r).next:r.next&&x.state===r.base&&c.result===RESULT[x.state]?r.next:NEXT[c.result]}
}

// These notes explain the wording only, not whether the claim should be paid; they change once the missing document is added
const brief=r=>key!=='demo'?null:r.extra&&r.source?r.later:r
function headline(r){
  const z=brief(r);if(z)return z.say
  const x=r.res,c=x.changes[0],who=key==='demo'?'The letter':'The quote'
  if(x.state==='review'){
    if(x.changes.length>1)return x.changes.length+' differences in wording'
    if(Math.max(c.claim.length,c.source.length)>40)return '1 difference in wording'
    if(!c.claim)return who+' omits '+q(c.source);if(!c.source)return who+' adds '+q(c.claim)
    return who+' says '+q(c.claim)+'; the source says '+q(c.source)
  }
  if(x.state==='same')return who+' matches the source'
  if(x.state==='context')return x.flips?'Found '+x.hits.length+' times, '+x.flips+' of them next to '+q(words(r)[0]):'The words match, but nearby text says '+words(r).slice(0,3).map(q).join(', ')
  if(x.state==='missing')return key==='demo'?r.ref+' not received':'No source text to compare'
  if(x.state==='absent')return 'No similar wording found in the source'
  return 'This quote is too long. Split it and check again'
}
function tip(r){
  const x=r.res,z=brief(r);if(z)return z.tip
  if(r.tip&&x.state===r.base)return r.tip
  const many=x.hits.length>1?'The same words appear '+x.hits.length+' times. Use “Find in text” to see each one. ':''
  if(x.state==='same')return many+(x.clipped?'This is only part of the original sentence, so read the rest too.':'Check that it is used in the right context.')
  if(x.state==='context')return many+'The quote leaves out a limit, condition or negative, which could change its meaning.'
  if(x.state==='review')return (x.again.length?'Similar wording also appears elsewhere ('+x.again.length+'). Use “Find in text” to see each one. ':many)+(x.limits.length?'Nearby text also says '+words(r).slice(0,3).map(q).join(', ')+'. ':'')+'Different wording may not change the meaning. Read it in context.'
  if(x.state==='missing')return 'Add the source text and check again, or mark it as missing for now.'
  if(x.state==='absent')return 'Check that you pasted the right source. Not found does not mean it matches.'
  return ''
}

// Mark ranges using text nodes only, so pasted content is never treated as HTML
function paint(text,ranges){
  const pts=[...new Set([0,text.length,...ranges.flatMap(r=>[r.s,r.e])])].sort((x,y)=>x-y),out=document.createDocumentFragment()
  const mark=(rs,t)=>{const m=el('mark',rs.map(r=>r.c).join(' '),t);for(const k of ['n','t']){const r=rs.find(r=>r[k]!=null);if(r)m.dataset[k]=r[k]}out.append(m);return m}
  pts.forEach((p,i)=>{
    for(const r of ranges)if(r.s===p&&r.e===p)mark([r],'').classList.add('gap')
    const e=pts[i+1];if(e===undefined)return
    const on=ranges.filter(r=>r.s<=p&&r.e>=e&&r.e>r.s)
    if(on.length)mark(on,text.slice(p,e));else out.append(text.slice(p,e))
  })
  return out
}
const claimMarks=x=>x.changes.map((c,n)=>({s:c.cs,e:c.ce,c:'a',n}))
function sourceMarks(x){ // t is the order used by "Find in text"
  const m=x.changes.map((c,n)=>({s:c.ss,e:c.se,c:'b',n}))
  if(x.state==='review'){
    m.push({s:x.span[0],e:x.span[1],c:'span',t:0});x.again.forEach(([s,e],i)=>m.push({s,e,c:'near',t:i+1}))
    x.hits.slice(1).forEach(([s,e],i)=>m.push({s,e,c:'hit',t:i+1}))
  }else x.hits.forEach(([s,e],t)=>m.push({s,e,c:'hit',t}))
  for(const [s,e] of x.limits)m.push({s,e,c:'ctx'})
  return m
}
const center=(box,m)=>{if(m){const a=box.getBoundingClientRect(),b=m.getBoundingClientRect();box.scrollTop+=b.top-a.top-(a.height-b.height)/2}}
function focusMark(sel,n){
  document.querySelectorAll('mark.focus').forEach(m=>m.classList.remove('focus'))
  const src=$('sourceText'),main=sel?src.querySelector(sel):src.querySelector('mark.b,mark.hit')
  if(sel)document.querySelectorAll(n!=null?'mark'+sel:'#sourceText '+sel).forEach(m=>m.classList.add('focus'))
  document.querySelectorAll('#diff button').forEach((b,i)=>{b.classList.toggle('on',i===n);b.setAttribute('aria-pressed',String(i===n))})
  center(src,main);center($('claimText'),$('claimText').querySelector('mark.focus'))
  if(sel)src.scrollIntoView({block:'nearest'})
}
const spots=()=>new Set([...$('sourceText').querySelectorAll('[data-t]')].map(m=>m.dataset.t)).size

// Letters on the left, quoted sources on the right. While browsing another file only "Back" is shown, so nothing is confirmed by mistake
let reading=null,leftId=null
const got=d=>!d.late||WS.demo.rows.some(r=>r.doc===d.id&&r.source)
const at=()=>'quote '+(WS.demo.rows.indexOf(row)+1)
function aside(){
  const off=[leftId!==row.from&&leftId,reading!==row.doc&&reading].filter(Boolean)
  body.dataset.aside=off.length?'on':'off';$('asideText').textContent='Viewing: '+off.map(id=>DOC(id).short).join(' and ')+'. Go back to confirm '+at()+'.';$('return').textContent='Back to '+at()
  files()
}
function reader(id){
  const r=row,d=DOC(id||r.doc),here=d.id===r.doc,has=got(d),box=$('sourceText');reading=d.id
  $('srcName').textContent=here?r.ref:d.short
  $('pdf').hidden=!has;$('pdf').href='documents/'+d.file
  box.className='txt'+(has?'':' none')
  box.replaceChildren(has?docNode(d,here?{cur:r.clause,paint:()=>paint(r.source,sourceMarks(r.res))}:{}):el('div','empty',el('b','','This email has not been received'),el('p','','The complaint letter quotes it, but it is not among the '+CASE.docs.filter(got).length+' documents received. A missing source never counts as a match.')))
  box.scrollTop=0;$('locate').hidden=!here||!has
  aside()
}
function files(){
  const item=d=>{const on=d.id===reading||d.id===leftId,b=el('button',on?'on':'',d.short);b.type='button';b.title=d.name+', '+d.date;b.dataset.doc=d.id;b.setAttribute('aria-pressed',String(on))
    b.onclick=()=>{if(CASE.left.includes(d.id)){left(d.id);$('paper').scrollTop=0;aside();$('paper').focus()}else{reader(d.id);if(d.id===row.doc)focusMark(null);$('files').querySelector('[data-doc='+d.id+']').focus()}};return b}
  const have=CASE.docs.filter(got),late=have.filter(d=>d.late)
  $('fileCount').textContent='Received ('+(have.length-late.length)+')'
  $('fileList').replaceChildren(...have.filter(d=>!d.late).map(item));$('lateList').replaceChildren(...late.map(item));$('late').hidden=!late.length
}
$('return').onclick=()=>{left();reader();focusMark(null);center($('paper'),$('paper').querySelector('.q.on'));$('confirm').focus()}

function left(id){
  const d=DOC(id||row.from);if(leftId!==d.id)$('paper').scrollTop=0;leftId=d.id
  $('leftName').textContent=d.short;$('leftPdf').href='documents/'+d.file
  $('paper').replaceChildren(docNode(d,{quote:x=>{
    const r=WS.demo.rows[x],on=r===row,s=el('span','q'+(on?' on':'')+(r.confirm?' ok':''),el('i','',r.confirm?'✓':String(x+1)),paint(r.quote,on?claimMarks(r.res):[]))
    s.tabIndex=0;s.setAttribute('role','button');s.setAttribute('aria-pressed',String(on));s.setAttribute('aria-label','Quote '+(x+1)+': '+r.quote+(r.confirm?' (confirmed)':''))
    s.onclick=()=>load(r);s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();load(r);$('paper').querySelector('.on').focus()}}
    return s
  }}))
  const m=$('paper').querySelector('.q.on');if(m){const box=$('paper').getBoundingClientRect(),p=m.getBoundingClientRect();if(p.top<box.top||p.bottom>box.bottom)center($('paper'),m)}
}
function letter(){
  $('note').textContent=row.ask
  left()
  $('steps').replaceChildren(...ws.rows.map((r,i)=>{const b=el('button',r===row?'on':'',(r.confirm?'✓ ':(i+1)+' ')+BADGE[r.res.state]);b.type='button';b.setAttribute('aria-pressed',String(r===row));b.onclick=()=>load(r);return b}))
}
function queue(){
  const list=filled(ws);body.dataset.rail=key!=='demo'&&(list.length>1||(list.length===1&&!list.includes(row)))?'on':'off'
  $('count').textContent=list.length?list.filter(r=>r.confirm).length+'/'+list.length:''
  $('toSheet').disabled=!list.length;$('add').disabled=!list.includes(row)
  const f=$('filter').value,show=ws.rows.filter(r=>r===row||f==='all'||(f==='open'?!r.confirm:r.res&&r.res.state!=='same'))
  $('queue').replaceChildren(...show.map(r=>{const v=record(r),b=el('button',r===row?'on':'',(r.confirm?'✓ ':'')+(v.signed?'Signed off':v.cmp)+(r.ref?': '+r.ref:''),el('span','',r.quote||'New quote'));b.type='button';b.onclick=()=>load(r);return b}))
}
function result(){
  const r=row,x=r.res,n=lines().length;$('result').hidden=!x;$('check').disabled=!!x;$('editor').classList.toggle('checked',!!x)
  $('split').hidden=!!x||n<2;$('split').textContent='Check '+n+' lines separately';$('check').textContent=!x&&n>1?'Check as one quote':'Check'
  spot=-1;if(!x)return
  const list=filled(ws),others=list.filter(o=>!o.confirm&&o!==r).length
  $('badge').textContent=BADGE[x.state];$('badge').className=x.state
  $('pos').textContent=list.length>1?'Quote '+(list.indexOf(r)+1)+' of '+list.length:''
  $('done').textContent=r.confirm?'✓ '+record(r).status:''
  $('verdict').textContent=headline(r);$('tip').textContent=tip(r)
  $('diff').replaceChildren(...(x.changes.length>1?x.changes.map((c,n)=>{const b=el('button','',change(c));b.type='button';b.onclick=()=>focusMark('[data-n="'+n+'"]',n);return b}):[]))
  $('claimBox').querySelector('.lab').textContent='Quote'
  $('claimText').replaceChildren(paint(r.quote,claimMarks(x)))
  $('srcName').textContent='Source text'+(r.ref?': '+r.ref:'')
  const has=!!r.source.trim();$('sourceText').className='txt'+(has?'':' none')
  $('sourceText').replaceChildren(has?paint(r.source,sourceMarks(x)):'No source text. A missing source never counts as a match.')
  $('locate').hidden=!spots();$('locate').textContent=spots()>1?'Find in text ('+spots()+')':'Find in text'
  $('fill').hidden=!r.extra;$('fill').textContent=has?'Remove email':'Add email and recheck'
  if(key==='demo')reader();else $('pdf').hidden=true
  const act={same:'Confirm match',review:'Confirm difference',context:'Confirm context needed'}[x.state]||'Mark as missing'
  $('confirm').textContent=r.confirm?(others?'Next quote':key==='own'?'Check another':'View review list'):act
  $('undo').disabled=!ws.hist.length;$('undo').textContent=!ws.hist.length?'Undo':r.confirm?(record(r).signed?'Undo sign-off':'Undo confirmation'):'Undo last'
  form();focusMark(null)
}
function form(){ // Sign-off details belong to this quote only and never carry over
  const r=row,c=r.confirm&&r.confirm.kind==='signed'?r.confirm:r.draft
  $('result2').value=c?c.result:RESULT[r.res.state];$('who').value=c?c.who:'';$('reason').value=c?c.reason:''
  $('sign').open=!!c;$('signMsg').textContent='';const signed=!!r.confirm&&r.confirm.kind==='signed';$('doSign').disabled=signed;$('doSign').textContent=signed?'Signed off':'Sign off'
}
function load(r,msg){
  row=ws.active=r
  $('quote').value=r.quote;$('source').value=r.source;$('ref').value=r.ref;$('editMsg').textContent='';$('msg').textContent=msg||''
  if(key==='demo')letter()
  result();queue()
}
function go(k,view){
  key=k;ws=WS[k];body.dataset.ws=k;body.dataset.view=view||'desk'
  document.querySelectorAll('.tabs button').forEach(b=>b.dataset.go===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
  $('title').textContent=ws.title;$('note').textContent=ws.note;$('filter').value='all'
  load(ws.active);if(view==='sheet')sheet()
  scrollTo(0,0)
}
function drop(r){r.confirm=null;ws.hist=ws.hist.filter(x=>x!==r)}
function settle(r,confirm){r.confirm=confirm;r.draft=null;ws.hist=ws.hist.filter(x=>x!==r);ws.hist.push(r)}
function advance(msg){
  const rest=open().filter(r=>r.res),i=ws.rows.indexOf(row),next=rest.find(r=>ws.rows.indexOf(r)>i)||rest[0]
  if(next)load(next,msg);else if(key==='own')load(row,msg);else{load(row);go(key,'sheet')}
}
function undo(){
  const r=row.confirm&&body.dataset.view==='desk'?row:ws.hist.at(-1);if(!r)return
  const c=r.confirm;drop(r);if(c.kind==='signed')r.draft={result:c.result,who:c.who,reason:c.reason} // Keep the details after undoing, so they can be edited and signed again
  if(body.dataset.view==='sheet')go(key,'desk');load(r,c.kind==='signed'?'Sign-off undone':'Confirmation undone')
}
function blank(){
  let r=ws.rows.find(x=>!x.quote.trim()&&!x.source.trim());if(!r){r=make('N'+(++seq));ws.rows.push(r)}
  load(r);scrollTo(0,0);$('quote').focus()
}
function show(){result();queue();$('result').focus({preventScroll:true});$('result').scrollIntoView({block:'nearest'})}

document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go))
$('toSheet').onclick=()=>go(key,'sheet');$('back').onclick=()=>go(key,'desk')
$('undo').onclick=$('undo2').onclick=undo
$('add').onclick=blank
$('locate').onclick=()=>{const n=spots();spot=(spot+1)%n;focusMark('[data-t="'+spot+'"]');if(n>1)$('locate').textContent='Next match ('+(spot+1)+' of '+n+')'}
$('fill').onclick=()=>{const had=row.confirm;drop(row);row.source=row.source?'':row.extra;row.res=compare(row.quote,row.source);load(row,(row.source?'Email added and rechecked.':'Email removed.')+(had?' Previous confirmation cleared.':''))}
$('filter').onchange=queue
$('confirm').onclick=()=>{
  if(row.confirm){const n=open()[0];if(n)load(n);else if(key==='own')blank();else go(key,'sheet');return}
  if(row.draft&&row.draft.result!==RESULT[row.res.state]){$('sign').open=true;$('signMsg').textContent='You changed the conclusion. Add a reviewer and reason, then sign off.';$('who').focus();return}
  const list=filled(ws),i=list.indexOf(row)+1;settle(row,{kind:'quick',result:RESULT[row.res.state]})
  advance('Quote '+i+' confirmed'+(key==='own'?', not signed off':''))
}
for(const f of ['quote','source','ref'])$(f).oninput=()=>{
  const had=row.confirm,was=row.res;row[f]=$(f).value
  if(f==='ref'&&!had){queue();if(was)$('srcName').textContent='Source text'+(row.ref?': '+row.ref:'');return}
  drop(row);row.res=null;row.draft=null;result();queue()
  $('editMsg').textContent=had?'Text changed and confirmation cleared. Check again.':was?'Text changed. Check again.':''
}
const ready=()=>{if(row.res)return false;if(row.quote.trim())return true;$('editMsg').textContent='Paste a quote first.';$('quote').focus();return false}
$('editor').onsubmit=e=>{
  e.preventDefault();if(!ready())return
  row.res=compare(row.quote,row.source);$('editMsg').textContent='';$('msg').textContent='';show()
}
$('split').onclick=()=>{
  if(!ready())return
  const [first,...more]=lines(),at=ws.rows.indexOf(row);row.quote=first
  ws.rows.splice(at+1,0,...more.map(quote=>make('N'+(++seq),{quote,source:row.source,ref:row.ref})))
  for(const r of ws.rows.slice(at,at+1+more.length))r.res=compare(r.quote,r.source)
  load(row);show()
}
for(const f of ['quote','source'])$(f).onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('editor').requestSubmit()}}
$('clear').onclick=()=>{drop(row);Object.assign(row,{quote:'',source:'',ref:'',res:null,draft:null});load(row);$('quote').focus()}
for(const f of ['result2','who','reason'])$(f).oninput=()=>{
  const signed=row.confirm&&row.confirm.kind==='signed',at=document.activeElement
  row.draft={result:$('result2').value,who:$('who').value,reason:$('reason').value}
  if(signed){drop(row);result();queue();at.focus();$('signMsg').textContent='Details changed, so the sign-off was cleared. Sign off again.'}
}
$('signForm').onsubmit=e=>{
  e.preventDefault();let ok;const res=$('result2').value
  try{ok=confirmReview({},$('who').value,$('reason').value)}catch(err){$('signMsg').textContent=err.message;return}
  const i=filled(ws).indexOf(row)+1;settle(row,{kind:'signed',result:res,who:ok.reviewer,reason:ok.reason});advance('Quote '+i+' signed off')
}

function sheet(){
  const list=filled(ws).map(r=>[r,record(r)]),left=list.filter(x=>!x[0].confirm).length
  $('sheetTitle').textContent=left?'Review list: '+left+' to confirm':'Review list complete'
  $('sheetNote').textContent=Object.values(BADGE).map(b=>[b,list.filter(x=>x[1].cmp===b).length]).filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join(', ')+'. '+(key==='demo'?'Demo confirmations are not sign-offs.':'Signed off: '+list.filter(x=>x[1].signed).length+'.')
  $('tbody').replaceChildren(...list.map(([r,v])=>{
    const b=el('button','open',v.quote||'(No quote entered)');b.type='button';b.title='Go to this quote';b.onclick=()=>{ws.active=r;go(key,'desk')}
    const st=el('td','',v.status);if(v.result)st.append(el('small','',v.result));if(v.signed)st.append(el('small','',v.who+': '+v.reason))
    return el('tr','',el('td','',b,el('small','',v.ref||v.id)),el('td','',el('span','tag '+v.state,v.cmp),el('small','',v.brief||v.diff)),st,el('td','',v.next))
  }))
  $('undo2').disabled=!ws.hist.length;$('sheetMsg').textContent='';$('sheetTitle').focus({preventScroll:true})
}
function plain(){
  return ['CheckDesk review list: '+ws.name,'This tool compares wording only. It does not judge meaning.',...filled(ws).map((r,i)=>{const v=record(r);return ['',(i+1)+'. '+(v.ref||v.id),'Quote: '+v.quote,'Comparison: '+v.cmp+(v.diff?'. '+v.diff:''),...(v.brief?['Note: '+v.brief]:[]),'Status: '+v.status,...(v.result?['Conclusion: '+v.result]:[]),...(v.signed?['Reviewer: '+v.who,'Reason: '+v.reason]:[]),'Next step: '+v.next].join('\n')})].join('\n')
}
$('copy').onclick=async()=>{
  const text=plain();let ok=false
  try{await navigator.clipboard.writeText(text);ok=true}catch{const t=el('textarea','');t.value=text;body.append(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove()}
  $('sheetMsg').textContent=ok?'Copied':'Your browser blocked copying. Download the CSV instead.'
}
$('export').onclick=()=>{
  const data=[['Workspace','ID','Source','Quote','Source text','Comparison','Details','Note','Conclusion','Status','Signed off','Reviewer (self-declared)','Reason','Next step'],...filled(ws).map(r=>{const v=record(r);return [ws.name,v.id,v.ref,v.quote,v.source,v.cmp,v.diff,v.brief,v.result,v.status,v.signed?'Yes':'No',v.who,v.reason,v.next]})]
  const cell=s=>'"'+(/^\s*[=+@\-]/.test(s)?"'":'')+String(s).replaceAll('"','""')+'"'
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
  a.download='CheckDesk-'+ws.name.replaceAll(' ','-')+'-review-list.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);$('sheetMsg').textContent='CSV downloaded'
}
addEventListener('beforeunload',e=>{if(filled(WS.own).length)e.preventDefault()})
go(location.hash==='#own'?'own':'demo')
})()
