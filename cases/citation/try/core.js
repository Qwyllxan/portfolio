// Word-by-word comparison: checks whether the wording is the same. It does not judge meaning or look up sources.
// Ignores spacing. Punctuation, numbers, case and character width all count. English is compared by word, Chinese by character, numbers as a whole.
// The Chinese characters in the patterns below are matching rules for pasted Chinese text. They are never displayed.
const HAN='\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}'
const LETTER='(?:(?!['+HAN+'])[\\p{L}\\p{N}\\p{M}])'
const TOKEN=new RegExp('\\d+(?:[.,]\\d+)+(?!'+LETTER+')|'+LETTER+'+(?:[\'’]'+LETTER+'+)*|[〇零一二三四五六七八九十百千万亿两]+|[^\\s\\u200b\\u2060\\ufeff]','gu')
const isWord=t=>/^[\p{L}\p{N}]/u.test(t)
const HAN_RE=new RegExp('^['+HAN+']','u')
const NEG=/^(?:不|未|非|无|没|勿|莫|not|no|never|nor|without|cannot|\p{L}+n['’]t)$/iu
// If these words appear in the unquoted part of the sentence, quoting it alone may change the meaning
const LIMIT=/不(?!仅|只|但|断)|未(?!来)|无(?!论)|非(?!常|但)|没|勿|莫|禁止|否则|是否|(?<!不)(?:仅|只|但(?!凡))|限于|拒|免除|免于|豁免|停止|暂停|取消|排除|例外|除外|以外|之外|(?<![扣解清删消拆去免])除(?!外)|前提|如(?=果|有|未|遇|经|需)|若(?!干)|的情况下|须|方可|才能|满.{1,8}(?:的|后)|经.{1,14}?(?:同意|批准|审核|确认)|\b(?:not|no|never|nor|neither|without|unless|except|excluding|only|cannot|but|however|if|provided)\b|n['’]t\b/giu
const EXCEPT=/除外|例外|不适用|不在此限|不受此限|不包括|不含/
const HEAD=/不|未|无|非|禁止|除外|拒|免除|例外/gu
const ITEM=/^[ \t　]*(?:[（(]?(?:[一二三四五六七八九十]{1,3}|\d{1,3})[）)、.．]|[①-⑳•·\-—])/u
const NUM=/^[\d〇零一二三四五六七八九十百千万亿两]/u,UNIT=/^[十百千万亿%％‰]/u
const STOP=/^[。！？；.!?;]$/
const MAX_CELLS=3e7

function tokens(text){return Array.from(text.matchAll(TOKEN),m=>({t:m[0].normalize('NFC'),s:m.index,e:m.index+m[0].length}))}

function cuts(text,from,to){ // Word boundaries, used only to show differences as whole words
  const lo=Math.max(0,from-40),hi=Math.min(text.length,to+40),set=new Set([hi])
  if(typeof Intl==='undefined'||!Intl.Segmenter)return null
  for(const x of new Intl.Segmenter('zh',{granularity:'word'}).segment(text.slice(lo,hi)))set.add(lo+x.index)
  return set
}

function findAll(a,b){
  const out=[]
  for(let j=0;j+a.length<=b.length;j++){let i=0;while(i<a.length&&a[i].t===b[j+i].t)i++;if(i===a.length){out.push(j);j+=a.length-1}}
  return out
}

function align(a,b){ // Align the whole quote with the closest passage; the source may have extra text at either end
  const n=a.length,m=b.length,w=m+1,dir=new Uint8Array((n+1)*w)
  const kind=x=>HAN_RE.test(x.t)?1:isWord(x.t)?2:3
  const ka=a.map(kind),kb=b.map(kind)
  let prev=new Int32Array(w),cur=new Int32Array(w)
  for(let i=1;i<=n;i++){
    cur[0]=-i;dir[i*w]=2
    for(let j=1;j<=m;j++){
      const same=a[i-1].t===b[j-1].t,d=prev[j-1]+(same?(ka[i-1]===3?1:2):(ka[i-1]===3)===(kb[j-1]===3)?-1:-3),u=prev[j]-1,l=cur[j-1]-1
      if(d>=u&&d>=l){cur[j]=d;dir[i*w+j]=1}else if(u>=l){cur[j]=u;dir[i*w+j]=2}else{cur[j]=l;dir[i*w+j]=3}
    }
    const x=prev;prev=cur;cur=x
  }
  let j=0;for(let k=1;k<=m;k++)if(prev[k]>prev[j])j=k
  for(let k=Math.min(m,j+n);k>j;k--)if(prev[k]===prev[j]){j=k;break} // On a tie, prefer a full replacement over an addition
  const again=[];for(let k=1;k<=m;k++)if(prev[k]===prev[j]&&Math.abs(k-j)>n&&(!again.length||k-again.at(-1)>n))again.push(k)
  const ops=[];let i=n
  while(i>0){const d=dir[i*w+j];if(d===1){i--;j--;ops.push({i,j,eq:a[i].t===b[j].t})}else if(d===2){i--;ops.push({i,j:-1,eq:false})}else{j--;ops.push({i:-1,j,eq:false})}}
  return {ops:ops.reverse(),again}
}

function hunks(ops,a,b,claim,source){
  let list=[]
  for(let p=0;p<ops.length;p++)if(!ops[p].eq){let q=p;while(q<ops.length&&!ops[q].eq)q++;list.push([p,q]);p=q}
  const side=([p,q],k)=>ops.slice(p,q).filter(o=>o[k]>=0)
  const oneSided=h=>{const x=side(h,'i'),y=side(h,'j');if(x.length&&y.length)return false;return !(x.length?x.map(o=>a[o.i].t):y.map(o=>b[o.j].t)).some(t=>NEG.test(t))}
  const merge=ok=>{const out=[];for(const h of list){const l=out.at(-1);if(l&&ok(l,h))l[1]=Math.max(l[1],h[1]);else out.push([...h])}list=out}
  merge((l,h)=>h[0]-l[1]<=2&&ops.slice(l[1],h[0]).every(o=>HAN_RE.test(a[o.i].t))&&(oneSided(l)||oneSided(h)))
  const bs=ops.filter(o=>o.j>=0),ca=cuts(claim,0,claim.length),cb=bs.length?cuts(source,b[bs[0].j].s,b[bs.at(-1).j].e):null
  if(ca&&cb)for(const h of list){
    const can=o=>o&&o.eq&&HAN_RE.test(a[o.i].t)
    const startOk=p=>{const x=ops.slice(p).find(o=>o.i>=0),y=ops.slice(p).find(o=>o.j>=0);return(!x||ca.has(a[x.i].s))&&(!y||cb.has(b[y.j].s))}
    const endOk=q=>{const x=ops.slice(0,q).findLast(o=>o.i>=0),y=ops.slice(0,q).findLast(o=>o.j>=0);return(!x||ca.has(a[x.i].e))&&(!y||cb.has(b[y.j].e))}
    for(let k=0;k<3&&!startOk(h[0])&&can(ops[h[0]-1]);k++)h[0]--
    for(let k=0;k<3&&!endOk(h[1])&&can(ops[h[1]]);k++)h[1]++
  }
  merge((l,h)=>h[0]<=l[1])
  return list.map(h=>{
    const x=side(h,'i').map(o=>a[o.i]),y=side(h,'j').map(o=>b[o.j])
    const at=(k,tk)=>{const o=ops.slice(0,h[0]).findLast(o=>o[k]>=0);return o?tk[o[k]].e:k==='i'?0:b[bs[0].j].s}
    const cs=x.length?x[0].s:at('i',a),ce=x.length?x.at(-1).e:cs,ss=y.length?y[0].s:at('j',b),se=y.length?y.at(-1).e:ss
    return {claim:claim.slice(cs,ce),source:source.slice(ss,se),cs,ce,ss,se}
  })
}

const scan=(source,from,to,re)=>from<to?Array.from(source.slice(from,to).matchAll(re),m=>[from+m.index,from+m.index+m[0].length]):[]

function heading(source,pos){ // For a quote inside a list, look back at the line that introduces it, such as "We do not cover:"
  const cut=Math.max(source.lastIndexOf('。',pos-1),source.lastIndexOf('\n',pos-1))+1,colon=source.slice(cut,pos).search(/[：:]/)
  if(colon>=0)return scan(source,cut,cut+colon,HEAD)
  let start=source.lastIndexOf('\n',pos-1)+1
  if(!ITEM.test(source.slice(start,start+12)))return []
  while(start>0){
    const end=start-1;start=source.lastIndexOf('\n',end-1)+1;const line=source.slice(start,end)
    if(!line.trim()||ITEM.test(line))continue
    return /[：:]\s*$/.test(line)?scan(source,start,end,HEAD):[]
  }
  return []
}
function around(b,j0,j1,source){ // The unquoted part of the same sentence
  const gap=j=>/\n\s*\n/.test(source.slice(b[j-1].e,b[j].s))
  let l=j0,r=j1
  while(l>0&&!STOP.test(b[l-1].t)&&!gap(l))l--
  const end=k=>{while(k<b.length&&!STOP.test(b[k].t)&&!gap(k))k++;return k}
  if(!STOP.test(b[j1-1].t))r=end(r)
  const limits=[...heading(source,b[j0].s),...scan(source,b[l].s,b[j0].s,LIMIT),...scan(source,b[j1-1].e,r>j1?b[r-1].e:0,LIMIT)]
  const k=r<b.length&&STOP.test(b[r].t)?r+1:r
  if(k<b.length&&!gap(k)){ // The next sentence is a proviso or exception
    const e=end(k),text=source.slice(b[k].s,e>k?b[e-1].e:b[k].e)
    if(/^(?:但|不过|除|然而|However|But|Except|Unless)/i.test(text)||EXCEPT.test(text))limits.push(...scan(source,b[k].s,b[k].s+text.length,LIMIT))
  }
  return {l,r,clipped:[...b.slice(l,j0),...b.slice(j1,r)].some(x=>isWord(x.t)),limits}
}

function windowOf(a,b){ // For long sources, locate four matching words first, then compare nearby
  const key=(t,i)=>t[i].t+'\u0001'+t[i+1].t+'\u0001'+t[i+2].t+'\u0001'+t[i+3].t,n=a.length,seen=new Map(),votes=new Map()
  for(let i=0;i+3<n;i++)if(!seen.has(key(a,i)))seen.set(key(a,i),i)
  for(let j=0;j+3<b.length;j++){const i=seen.get(key(b,j));if(i!==undefined){const k=Math.floor((j-i)/n);votes.set(k,(votes.get(k)||0)+1)}}
  if(!votes.size)return null
  const best=[...votes].sort((x,y)=>y[1]-x[1]||x[0]-y[0])[0][0]
  return [Math.max(0,(best-1)*n),Math.min(b.length,(best+3)*n)]
}

function compare(claim,source){
  const base={changes:[],hits:[],again:[],limits:[],flips:0,span:null,clipped:false}
  if(!source||!source.trim()||!claim||!claim.trim())return {...base,state:'missing'}
  const a=tokens(claim),b=tokens(source)
  if(!a.length||!b.length)return {...base,state:'missing'}
  const found=findAll(a,b)
  if(found.length){
    const n=a.length,info=found.map(j=>({j,...around(b,j,j+n,source)}))
    // Leaving out an adjacent negative or unit already changes the meaning
    for(const x of info){
      const p=b[x.j-1],q=b[x.j+n]
      if(p&&x.j>x.l&&(NEG.test(p.t)||(/^[-−负]$/.test(p.t)&&NUM.test(a[0].t)&&!(b[x.j-2]&&NUM.test(b[x.j-2].t)))))x.cut=[x.j-1,-1]
      else if(q&&NUM.test(a[n-1].t)&&UNIT.test(q.t))x.cut=[x.j+n,1]
    }
    const cut=info.filter(x=>x.cut),pick=cut[0]||info.find(x=>x.limits.length)||info[0]
    const order=[pick,...info.filter(x=>x!==pick)],hits=order.map(x=>[b[x.j].s,b[x.j+n-1].e])
    if(cut.length===info.length){
      const [k,side]=pick.cut,ops=a.map((_,i)=>({i,j:pick.j+i,eq:true})),o={i:-1,j:k,eq:false}
      if(side<0)ops.unshift(o);else ops.push(o)
      return {...base,state:'review',hits,span:side<0?[b[k].s,hits[0][1]]:[hits[0][0],b[k].e],changes:hunks(ops,a,b,claim,source),limits:pick.limits}
    }
    const limits=pick.cut?[[b[pick.cut[0]].s,b[pick.cut[0]].e],...pick.limits]:pick.limits
    return {...base,state:limits.length?'context':'same',hits,span:hits[0],flips:cut.length,limits,clipped:pick.clipped}
  }
  let lo=0,part=b
  if(a.length*b.length>MAX_CELLS){
    const w=windowOf(a,b);if(!w)return {...base,state:'absent'}
    lo=w[0];part=b.slice(w[0],w[1]);if(a.length*part.length>MAX_CELLS)return {...base,state:'long'}
  }
  const found2=align(a,part),ops=found2.ops.map(o=>o.j<0?o:{...o,j:o.j+lo}),used=ops.filter(o=>o.j>=0),content=a.filter(x=>isWord(x.t)).length||a.length
  const matched=ops.filter(o=>o.eq&&(content===a.length||isWord(a[o.i].t))).length
  let run=0,most=0;for(const o of ops){run=o.eq?run+1:0;most=Math.max(most,run)}
  if(!used.length||matched/content<.3||(matched/content<.45&&most<3))return {...base,state:'absent'}
  const j0=used[0].j,j1=used.at(-1).j+1,near=around(b,j0,j1,source)
  const changes=hunks(ops,a,b,claim,source)
  if(near.l<j0&&NEG.test(b[j0-1].t)&&!changes.some(c=>c.ss<=b[j0-1].s&&c.se>=b[j0-1].e)){const p=a[0].s;changes.unshift({claim:'',source:b[j0-1].t,cs:p,ce:p,ss:b[j0-1].s,se:b[j0-1].e})}
  return {...base,state:'review',span:[b[j0].s,b[j1-1].e],changes,limits:near.limits,clipped:near.clipped,again:found2.again.map(k=>[b[lo+Math.max(0,k-a.length)].s,b[lo+k-1].e])}
}

function confirmReview(record,reviewer,reason){
  if(!reviewer.trim()||!reason.trim())throw Error('Enter a reviewer and a reason before signing off.')
  return {...record,reviewer:reviewer.trim(),reason:reason.trim()}
}
if(typeof module!=='undefined')module.exports={compare,confirmReview,tokens}
