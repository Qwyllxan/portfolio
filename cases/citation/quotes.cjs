const {strictEqual:eq}=require('node:assert');
// 合成数据：原文|查找|替换；缺失类为 文本|缺失值
const G={
original:[
'The tenant shall pay rent on the first day of each month.',
'Either party may end this agreement by written notice.',
'Refunds are issued to the original payment method.'],
whitespace:[
'The supplier shall deliver the goods to the named warehouse.| |  ',
'The licensee may install the software on one device.| i|\n  i',
'All notices must be sent by registered mail.|e s|e\xa0\ts'],
andOr:[
'The buyer must provide a receipt and a completed claim form to the seller.|and|or',
'The company may suspend or terminate an account after a serious breach.|or|and',
'Pets and bicycles are prohibited.|and|or'],
negation:[
'The contractor shall not assign this agreement without prior written consent.|not |',
'The deposit is refundable if the event is cancelled by the organiser.|is r|is not r',
'Subletting is not permitted.|not |'],
number:[
'The customer must pay each invoice within 30 days of the invoice date.|30|60',
'Late amounts bear interest at 1.5% per month until paid in full.|1.5|15',
'Coverage ends after 12 months.|12|24'],
qualifier:[
'The provider shall use reasonable efforts to restore the service after an outage.|reasonable|best',
'The insurer covers only accidental damage to items kept inside the home.|only |',
'The seller is liable for direct losses.|direct|all'],
noSource:[
'The warranty lasts for one year from delivery.',
'Members may cancel at any time.|',
'The fee is payable in advance.| \n'],
noQuote:[
'The borrower shall return the equipment in good condition.',
'Visitors must sign in at reception.|',
'Orders ship from the central depot.|\t ']};
const TH={exact:1,strict:1,fuzzy:0.85};
const norm=x=>x.trim().replace(/\s+/g,' ');
const blank=x=>!x||!norm(x);
const data=Object.entries(G).flatMap(([type,rows])=>rows.map(r=>r.split('|')).map(([s,a=null,b],i)=>({
id:type+'-'+(i+1),
source:type==='noSource'?a:s,
quote:type==='noQuote'?a:b===undefined?s:s.split(a).join(b),
gold:/^no/.test(type)?'defer':/^[ow]/.test(type)?'pass':'flag',
type})));
// 词级 LCS 相似度
const fuzzy=(s,q)=>{
const [a,b]=[s,q].map(x=>norm(x.toLowerCase()).split(' '));
let p=Array(b.length+1).fill(0);
for(const w of a){
const r=[0];
b.forEach((v,j)=>r.push(w===v?p[j]+1:Math.max(p[j+1],r[j])));
p=r;}
return 2*p[b.length]/(a.length+b.length);};
const S={exact:(s,q)=>+(s===q),strict:(s,q)=>+(norm(s)===norm(q)),fuzzy};
// 只接收原文与引文，不接触金标
const decide=(n,s,q)=>{
if(blank(s)||blank(q))return{decision:'defer',score:null};
const v=S[n](s,q);
return{decision:v>=TH[n]?'pass':'flag',score:+v.toFixed(4)};};
eq(data.length,24);
// 边界：数字后缀、否定前缀、空字符串
for(const n of ['exact','strict'])for(const [s,q,d] of [
['pay 300','pay 30','flag'],
['not permitted','permitted','flag'],
['','a','defer'],['a','','defer']
])eq(decide(n,s,q).decision,d);
eq(decide('strict','a b','a\n b').decision,'pass');
const map=f=>Object.fromEntries(Object.keys(S).map(n=>[n,f(n)]));
const cases=data.map(c=>({...c,results:map(n=>decide(n,c.source,c.quote))}));
const summary=map(n=>{
const k=f=>cases.filter(c=>f(c.gold,c.results[n].decision)).length;
return{correct:k((g,d)=>g===d),
falsePass:k((g,d)=>d==='pass'&&g!==d),
missedPass:k((g,d)=>g==='pass'&&g!==d),
pending:k((g,d)=>d==='defer')};});
console.log(JSON.stringify({
note:'合成对照集；仅检验英文逐字引文能否放行，不判断法律含义，非产品实测或真实用户任务。',
thresholds:TH,total:24,summary,cases},null,2));
