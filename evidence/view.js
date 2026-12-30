(()=>{
const root=document.querySelector('.workbench'),find=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)],d=window.ARTIFACTS;
const body=find('.body'),o=find('.options'),source=find('.source'),titles=['手动改过的设置，Agent 能保留吗？','三轮回归 · 30 道公开题','修改对手策略 · 四款工具的操作路径','同一批模拟引文 · 正常与异常分流'];
let esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function fields(pairs){return '<dl>'+pairs.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'}
function menu(names,initial,fn){
 o.innerHTML=names.map((x,i)=>'<button type="button" aria-pressed="'+(i===initial)+'">'+x+'</button>').join('')
 all('.options button').forEach((b,i)=>b.onclick=()=>{all('.options button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));fn(i)});fn(initial)
}
function render(i){
 const file=all('.pick button')[i].dataset.set,rows=d[file];find('.head h3').textContent=titles[i];const link=find('.raw');if(link.href.startsWith('blob:'))URL.revokeObjectURL(link.href);link.download=file+'.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,1)],{type:'application/json'}));all('.pick button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
 if(i===0){
 o.innerHTML='<select aria-label="选择验收用例">'+rows.map(([id,label])=>'<option>'+id+'　'+label+'</option>').join('')+'</select><span>12 个固定用例 · 点击截图放大</span>'
 let sel=find('select')
 sel.onchange=()=>{
 let [id,label,result,,,trace]=rows[sel.selectedIndex]
 find('.head h3').textContent=id==='G05'?titles[0]:id+' · '+label
 const change=id==='G05'?'<div class="state-diff"><span>起点 <b>'+trace.执行前.from+'%　不变</b></span><span>终点 <b class="ok">'+trace.执行前.to+'% → '+trace.执行后.to+'%</b></span><span>手动步长 <b>'+trace.执行后.step+'　保留</b></span></div>':''
 body.innerHTML='<div class="request">指令　“'+esc(trace.指令)+'”</div>'+change+'<div class="compare">'+['before','after'].map((stage,k)=>'<button type="button"><span>'+['执行前 · 模型响应','执行后 · 画布状态'][k]+'</span><img alt="'+id+' '+label+'" src="evidence/'+id+'-'+stage+'.jpg"><i>放大 ↗</i></button>').join('')+'</div>'+fields([['验收记录',esc(result)]])+'<details class="assertions"><summary>查看 '+trace.检查项.length+' 条检查记录</summary>'+trace.检查项.map(x=>'<div>✓　'+esc(x)+'</div>').join('')+'</details>'
 all('.compare button').forEach(b=>b.onclick=()=>{find('dialog img').src=b.querySelector('img').src;find('dialog').showModal()})
 }
 sel.selectedIndex=4;sel.onchange();source.textContent='2026.12.27　RiverCanvas 第 12 版 · claude-sonnet-5-6 · 每项首次运行记录，未独立复测。'
 }else if(i===1){
 let id='A2'
 menu(['第 1 轮','第 2 轮','第 3 轮'],0,n=>{
 const list=rows[n]
 function update(){
 let q=list.find(z=>z.id===id),pass=z=>z['结果']==='过'
 body.innerHTML='<div class="resulthead"><span class="ok">'+list.filter(pass).length+' 通过</span><span class="fail">'+list.filter(z=>!pass(z)).length+' 未通过</span><span>选择题号查看原始输出</span></div><div class="matrix">'+list.map(z=>'<button type="button" aria-label="'+z.id+z['结果']+'" class="'+(pass(z)?'ok':'fail')+(id===z.id?' chosen':'')+'">'+z.id+'</button>').join('')+'</div>'+fields([['题目 '+id,esc(q['题'])],['预期',esc(q['该看到'])],['实际输出',esc(q['看到'])],['判定依据',esc(q['为什么'])]])
 all('.matrix button').forEach((b,j)=>b.onclick=()=>{id=list[j].id;update();all('.matrix button')[j].focus({preventScroll:true})})
 }
 update()
 })
 source.textContent='2026.12.26　公开题三轮运行记录。另有 10 道留出题，三轮各通过 9 道，题面不公开。'
 }else if(i===2){
 o.innerHTML='<span class="ok">实线　文档或视频</span>　<span>虚线　依据资料推断</span>　<span>点击步骤查看依据</span>'
 body.innerHTML='<div class="map">'+Object.entries(rows).map(([k,steps])=>'<b>'+esc(k.split('（')[0])+'</b><div>'+steps.map(([label,basis])=>'<button type="button" class="'+(basis==='推断'?'guess':'')+'">'+esc(label)+'</button>').join('')+'</div>').join('')+'</div><div class="inspect"></div>'
 let list=Object.values(rows).flat()
 all('.map button').forEach((b,k)=>b.onclick=()=>{all('.map button').forEach(t=>t.classList.toggle('selected',t===b));let [name,basis,desc,link]=list[k],url=link.match(/https?:\/\/[^\s；]+/);find('.inspect').innerHTML=fields([[basis,esc(desc)],['参考材料',url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url[0])+'">'+esc(new URL(url[0]).hostname)+' ↗</a>':esc(link)]])})
 all('.map button')[1].click()
 source.textContent='2026.12.24　摘自 11 款产品的操作路径底表，选取任务 C。步骤含推断，不用于比较操作耗时。'
 }else{
 menu(['正常运行','虚构引文','空响应','请求失败','超时'],0,n=>{
 let a=Object.values(rows)[n]
 body.innerHTML='<div class="pipe"><b>Dify · 提取引文</b><span>→</span><b>本机核对 · 移除正文</b><span>→</span><b>n8n · 分发任务</b></div><table><thead><tr><th>批次</th><th>编号</th><th>标签</th><th>队列</th><th>签字</th></tr></thead><tbody>'+a.map(z=>'<tr><td>'+esc(z.batch)+'</td><td>'+z.id+'</td><td>'+esc(z.tag)+'</td><td class="'+(z.queue==='manual'?'fail':'ok')+'">'+(z.queue==='manual'?'人工复核':'待确认')+'</td><td>'+(z.signed?'已签字':'未签字')+'</td></tr>').join('')+'</tbody></table>'
 });source.textContent='CheckDesk 独立实验 · 4 条虚构样例 · 展示 n8n 各批次原始输出，未接入桌面原型。'
 }
}
all('.pick button').forEach((b,i)=>b.onclick=()=>render(i));render(0)
})()
