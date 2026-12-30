(()=>{
const mode=new URLSearchParams(location.search).get('goal')||'learn', coach=mode==='coach', quick=mode==='result', G=window.RiverGoal, plan={"action": "sweep", "from": 0, "to": 30, "step": 5, "reason": "用户问的是跟注EV对对手空气/A高下注频率的敏感度,单点计算无法回答,需要扫描。在0%至30%内以5个百分点等距采样,得到0、5、10、15、20、25、30共7档,含两端。基准12.9%不在采样点上,需另行单独计算后与扫描结果对照。敏感程度及EV是否转正,待计算结果得出后再判断。"};
const el=document.createElement('aside');el.id='goalLab';document.body.append(el);
let pred='', applied=false;
el.innerHTML='<style>#goalLab{position:fixed;z-index:90;bottom:48px;left:18px;width:337px;max-height:75vh;overflow:auto;padding:16px;background:#172128;color:#f1f5f7;border:1px solid #50616d;box-shadow:0 10px 40px #0003;border-radius:12px;font:14px/1.55 -apple-system,sans-serif}#goalLab *{box-sizing:border-box}#goalLab button,#goalLab input{cursor:pointer;border:none;border-radius:5px;padding:7px;color:#eef6ff;background:#344552;font:13px sans-serif;margin:3px 3px 3px 0}#goalLab button:hover{background:#45607a}#goalLab button.go{background:#acedd8;color:#17382e}#goalLab input{width:51px}#goalLab p{margin:8px 0;white-space:pre-line}#goalLab small{color:#adbfcc}#goalLab summary{cursor:pointer}#goalLab [hidden]{display:none!important}#goalLab .line{display:grid;grid-template-columns:46px 1fr 76px;align-items:center;text-align:right;gap:7px;font:12px/1.6 monospace}#goalLab i{display:block;height:5px;border-left:1px solid #78838d}body.predict .k-report,body.predict #rpane{visibility:hidden!important}</style><details open><summary><b>'+({coach:'教学练习',result:'局部复核',learn:'敏感度分析'}[mode]||'敏感度分析')+'</b>　<small>收起 / 展开</small></summary><p>对手的弱牌下注更频繁时，跟注会从亏损转为盈利吗？</p><small>河牌 · 空气 / A 高 · 下注 150% 底池</small><div id="guess"><p>先预测这段范围内的结果</p><button>会变号</button><button>不变号</button></div><div id="actions"><p><small>'+(quick?'基准附近 · 自定义范围':coach?'课堂任务 · 预测后验算':'Claude 规划回放 · 画布本地重算')+'</small></p>从 <input aria-label="起点" type="number">到 <input aria-label="终点" type="number">%　步长 <input aria-label="步长" type="number"><p><button id="pre" class="go">预览节点改动</button><button id="yes" class="go" hidden>确认计算</button><button id="no" hidden>取消</button><button id="back" hidden>撤销本次改动</button></p></div><p role="status"></p><div id="chart"></div><small id="note"></small></details>';
const $=s=>el.querySelector(s),inputs=[...el.querySelectorAll('input')],msg=t=>$('p[role]').textContent=t;
const vals=quick?[11,16,1]:[plan.from,plan.to,plan.step];inputs.forEach((i,j)=>i.value=vals[j]);
$('#guess').hidden=!coach;$('#actions').hidden=coach;if(coach)document.body.classList.add('predict');
$('#guess').onclick=e=>{if(e.target.tagName==='BUTTON'){pred=e.target.textContent;$('#guess').textContent='你的预测 · '+pred;$('#actions').hidden=false;inputs.forEach(i=>i.disabled=true)}};
const toggle=x=>{$('#yes').hidden=$('#no').hidden=!x;$('#pre').hidden=x;inputs.forEach(i=>i.disabled=x||coach)};
$('#pre').onclick=()=>{let [from,to,step]=inputs.map(i=>i.valueAsNumber),r=G.preview('这个结论对对手下注频率有多敏感',{from,to,step});msg(r.message);toggle(r.ok);$('#chart').replaceChildren();$('#note').textContent=''};
$('#no').onclick=()=>{msg(G.cancel().message);toggle(false)};
$('#yes').onclick=()=>{let r=G.apply();msg(r.message);toggle(false);if(r.ok){applied=true;$('#back').hidden=false;$('#pre').hidden=true;inputs.forEach(i=>i.disabled=true)}};
$('#back').onclick=()=>{const r=G.undo();msg(r.message);if(r.ok||G.status().state==='done'&&!G.status().canUndo){applied=false;$('#chart').replaceChildren();$('#note').textContent='';$('#back').hidden=true;toggle(false)}};
let last='';
setInterval(()=>{if(!applied)return;const s=G.status(), rows=s.rows||[],key=s.state+s.message+rows.length;if(last===key)return;last=key;msg(s.message);
if(s.state!=='running'){document.body.classList.remove('predict');if(s.state!=='done'){applied=false;toggle(false);$('#back').hidden=true}}
const valid=rows.filter(r=>Number.isFinite(r.ev)),max=Math.max(1,...valid.map(r=>Math.abs(r.ev)));
$('#chart').innerHTML=valid.map(r=>'<div class="line">'+(r.added?'＋':'')+r.v+'%<div style="background:linear-gradient(90deg,transparent 49.6%,#82909a 50%,transparent 50.4%)"><i style="background:'+(r.ev<0?'#f1a782':'#86dec3')+';margin-left:'+(50+Math.min(0,r.ev)*49/max)+'%;width:'+Math.abs(r.ev)*49/max+'%"></i></div>'+r.ev.toFixed(2)+' bb</div>').join('');
$('#note').textContent=valid.length?'横轴为跟注 EV，中心为零。＋ 为自动补算。'+(pred&&s.state==='done'&&s.sensitive!=null?' 预测'+((pred==='会变号')===!!s.critical.length?'一致':'不一致')+'。':''):'';
},350);
el.addEventListener('keydown',e=>e.stopPropagation());el.addEventListener('wheel',e=>e.stopPropagation());
})();
