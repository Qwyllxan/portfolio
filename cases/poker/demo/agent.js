/* AI 改节点：用一句中文说想怎么比较，模型返回一份结构化的意图，这里检查、写成预览，点“应用”才动图。
   分工：模型只说“锁哪个节点、单档还是多档、几个百分数”；能不能做、图怎么改、数怎么算，全是程序的事。模型返回的东西一律当数据，不执行。
   只在“河牌前面、对手空气 / A高、正在看的那个下注”这一处锁定上动手。应用以后是普通节点，手动照样改；整份变更只占一步撤销。
   没有接上模型时：三条示例可以放，自由输入关掉，不装作成功。 */
(function () {
'use strict';
const A = window.__app, G = window.GRAPH, K = window.CALC; if (!A || !G) return;
const S = A.S, box = document.getElementById('agent'), btn = document.getElementById('btnAgent'), body = box.parentNode, AIR = G.AIR, WHO = '空气 / A高', MAXT = 200, WAIT = 60000;
const node = id => G.node(S.g, id), pct = v => Math.round(v * 100);

/* ---------- 读图 ---------- */
/* 图的版本：只看节点、设置、连线、多档；挪位置、折叠不算改动 */
const version = g => JSON.stringify([g.nodes.map(n => [n.id, n.type, n.p, !!n.off]).sort(), g.links.map(l => [l.from, l.to, l.t, l.out || '']).sort(), g.sweep || null]);
/* 当前河牌：报告正在看的那张；没有报告就看图上是不是只有一张 */
function river(g) {
  const rs = g.nodes.filter(n => n.type === 'river'), v = A.viewId(), a = rs.find(n => n.id === v) || (rs.length === 1 ? rs[0] : null);
  if (!rs.length) return { why: '图上没有河牌节点' }; if (!a) return { why: '图上有几张河牌，先打开要改的那张的报告' };
  if (a.p.seen) return { why: '这手牌不在能计算的范围里' }; if (!G.settingsOf(g, a.id)) return { why: '河牌前面的线没有接完整' };
  if (a.p.lead != null) return { why: '河牌现在是 Hero 先下注，没有“面对下注”这一步' }; if (a.p.opp === 'x') return { why: '河牌上对手现在是过牌，先选一个下注尺度' };
  return { id: a.id, n: a };
}
/* 河牌前面的锁定。ok：只锁空气 / A高、锁的就是正在看的这个下注，这种才能改 */
function locks(g, r) {
  return g.nodes.filter(n => n.type === 'lock' && (G.lockStreet(g, n.id) || {}).id === r.id).map(n => {
    const it = G.lockItems(n.p), same = n.p.act == null || G.sameBet(n.p.act, r.n.p.opp), air = it.some(x => x.cls[0] === AIR), only = it.length === 1 && air, w = g.sweep && g.sweep.id === n.id ? g.sweep : null;
    return { id: n.id, n, same, air, ok: same && only, w, f: only ? (it[0].to != null ? pct(it[0].to) : pct(it[0].factor) === 100 ? null : undefined) : undefined };      // f：null 是原频率，undefined 是写成倍数的
  });
}
function context() {
  const g = S.g, r = river(g), rep = A.repId(); if (r.why) return { why: r.why };
  return { v: version(g), river: r.id, data: {
    current_river: { id: r.id, opponent_bet: G.show(G.betOf(r.n)) }, report: rep ? { id: rep, viewing: A.viewId() } : null,
    nodes: g.nodes.map(n => ({ id: n.id, type: n.type })), links: g.links.map(l => ({ from: l.from, to: l.to, kind: l.t })),
    locks_before_river: locks(g, r).map(k => ({ id: k.id, target: k.ok ? '空气/A高' : '其他', editable: k.ok, enabled: !k.n.off, mode: k.w ? 'multi' : 'single', frequency_percent: k.f === undefined ? null : k.f, frequency_note: k.f === null ? '原频率，没有指定' : k.f === undefined ? '按倍数或锁了多类牌' : '', sweep: k.w ? { from: k.w.from, to: k.w.to, step: k.w.step } : null })),
    sweep_in_use: g.sweep ? { node_id: g.sweep.id, on: { how: '锁定频率', card: '公共牌', opp: '下注尺度' }[g.sweep.row] } : null,
  } };
}

/* ---------- 检查意图，变成一份方案 ----------
   返回 { ok, plan } 或 { ask 要追问的 } 或 { no 做不到的原因 }。这里不改图 */
const LIMIT = '能做的只有一件事：在当前河牌前，锁定对手空气 / A高的下注频率，填一个数，或者换多档比较。';
const isP = v => typeof v === 'number' && isFinite(v);
function check(x, replay) {
  if (!x || typeof x !== 'object' || Array.isArray(x) || !['plan', 'clarify', 'unsupported'].includes(x.status)) return { no: '模型返回的内容看不懂，图没有动' };
  if (x.status === 'unsupported') return { no: `这个做不了，图没有动。${LIMIT}` }; if (x.status === 'clarify') return { ask: typeof x.message === 'string' && x.message.trim() ? x.message.trim().slice(0, 120) : '要改哪个频率、改成多少？' };
  if (!['single', 'multi'].includes(x.mode)) return { ask: '是固定成一个频率，还是换多档比较？' };
  for (const k of ['frequency', 'from', 'to', 'step']) { const v = x[k]; if (v == null) continue; if (!isP(v)) return { no: '模型返回的数看不懂，图没有动' }; if (v < 0 || v > 100) return { no: '频率要在 0% 到 100% 之间' }; if (!Number.isInteger(v)) return { no: '频率只能填整数的百分数' }; }
  const g = S.g, r = river(g); if (r.why) return { no: r.why }; const ks = locks(g, r), can = ks.filter(k => k.ok); let k = null, note = '';
  if (x.lock_id && x.lock_id !== 'new') { k = ks.find(q => q.id === x.lock_id) || null; if (!k && replay && can.length === 1) k = can[0]; if (!k) return replay ? { no: '图上还没有可以改的节点锁定，先放第一条或第二条示例' } : { no: '模型指的那个节点不在图上，图没有动' }; if (!k.ok) return { no: '那个节点锁定锁的不是空气 / A高，或者锁的是别的下注，请手动改' }; }
  else if (can.length > 1) return { ask: `河牌前有 ${can.length} 个空气 / A高的锁定，要改哪一个？` };
  else if (can.length) { k = can[0]; note = '河牌前已经有一个空气 / A高的锁定，改它，不再加一个'; }
  else if (ks.some(q => q.same && q.air)) return { no: '河牌前的锁定里，空气 / A高和别的牌型锁在一起，请手动改' };
  const p = { v: version(g), river: r.id, lock: k ? k.id : null, mode: x.mode, note, act: r.n.p.opp, on: !!(k && k.n.off) };
  if (x.mode === 'multi') {
    const w = k && k.w, o = {}, miss = [['from', '起点'], ['to', '终点'], ['step', '步长']].filter(([q]) => { o[q] = x[q] != null ? x[q] : w ? w[q] : null; return o[q] == null; }); if (miss.length) return { ask: `还差${miss.map(m => m[1]).join('、')}，各是多少？` };
    const bad = G.sweepBad(o); if (bad) return { no: `${bad}。图没有动，换一个范围或步长再试` };
    if (g.sweep && !w) { const on = node(g.sweep.id); return { no: `换多档已经开在“${on ? G.TYPES[on.type].name : '别的节点'}”上，一张图只能开一处。先到那个节点把它关掉` }; }
    p.w = o; p.old = w ? { from: w.from, to: w.to, step: w.step } : null; p.f0 = k ? k.f : null;
  } else { if (x.frequency == null && !(k && k.w)) return { ask: '要固定成百分之几？' }; p.f = x.frequency == null ? (k.f === undefined ? null : k.f) : x.frequency; p.f0 = k ? k.f : null; p.old = k && k.w ? { from: k.w.from, to: k.w.to, step: k.w.step } : null; }
  p.rep = !G.repOf(g, r.id, 'res'); const d = draft(p); if (!d) return { no: '这份改动没有通过图的检查，图没有动' };
  if (version(d.g) === p.v) return { no: '现在就是这样设置的，不用改' }; return { ok: true, plan: p };
}
/* 在副本上改好，再按“打开别人的文件”那套规则从头查一遍；不合格返回 null */
function draft(p) {
  const g = G.clone(S.g); let id = p.lock, nu = null, n;
  if (!id) { const l = G.inLink(g, p.river, 'opp'); if (!l || !G.lockable(g, l)) return null; n = G.addNode(g, 'lock', 0, 0, { rows: [{ cls: [AIR], hands: [], factor: 1 }], spill: 'prop', act: p.act }); if (!G.insertOn(g, n.id, l)) return null; id = nu = n.id; } else n = G.node(g, id);
  if (!n) return null; delete n.off; n.p.rows = G.lockItems(n.p); n.p.spill = n.p.spill || 'prop'; delete n.p.classes; delete n.p.factor;
  if (p.mode === 'multi') g.sweep = { id, row: 'how', from: p.w.from, to: p.w.to, step: p.w.step };
  else { if (g.sweep && g.sweep.id === id) delete g.sweep; n.p.rows = [Object.assign({ cls: [AIR], hands: [] }, p.f == null ? { factor: 1 } : { to: p.f / 100 })]; }
  if (p.rep) { const r = G.node(g, p.river), q = G.addNode(g, 'report', r.x + 220, r.y, {}); G.connect(g, p.river, q.id, 'res'); G.linkHand(g, q.id); }
  G.norm(n); if ((G.lockStreet(g, id) || {}).id !== p.river || !G.settingsOf(g, p.river)) return null; const ok = window.KEEP.read(window.KEEP.text(g)); return ok.ok ? { g, nu, id } : null;
}
const freq = f => (f == null ? '原频率' : f + '%'), span = w => `${w.from}%–${w.to}%，步长 ${w.step}`;
/* 预览：[哪一类, 内容] */
function lines(p) {
  const o = []; if (!p.lock) o.push(['新增', `1 个节点锁定，接在转牌和河牌之间。锁：对手${WHO}，${G.show(G.betName(p.act))}`]); if (p.rep) o.push(['新增', '河牌的报告，接上现有的 Hero 手牌']);
  if (p.on) o.push(['修改', '节点锁定：停用 → 启用']);
  if (p.mode === 'multi') { if (!p.old) o.push([p.lock ? '修改' : '新增', `换多档：${p.lock ? '关 → ' : ''}${span(p.w)}，共 ${G.sweepVals(p.w).length} 档`]); else [['from', '起点'], ['to', '终点'], ['step', '步长']].forEach(([k, t]) => { if (p.old[k] !== p.w[k]) o.push(['修改', `${t}：${p.old[k]}${k === 'step' ? '' : '%'} → ${p.w[k]}${k === 'step' ? '' : '%'}`]); }); if (p.old) { const same = [['from', '起点'], ['to', '终点'], ['step', '步长']].filter(([k]) => p.old[k] === p.w[k]).map(([k, t]) => `${t} ${p.w[k]}${k === 'step' ? '' : '%'}`); if (same.length) o.push(['不变', same.join('，')]); } }
  else { if (p.old) o.push(['修改', `换多档：${span(p.old)} → 关`]); if (!p.lock || p.f0 !== p.f) o.push([p.lock ? '修改' : '新增', `下注频率：${p.lock ? (p.f0 === undefined ? '按倍数' : freq(p.f0)) : '原频率'} → ${freq(p.f)}`]); }
  o.push(['不变', 'Hero 手牌、公共牌、双方范围、下注尺度，其他节点']); return o;
}

/* ---------- 问模型 ----------
   只在本机服务打开的页面里才有（地址是 127.0.0.1 或 localhost）。双击打开的文件、放到网上的页面都不联网 */
const local = /^https?:$/.test(location.protocol) && /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname); let live = null;      // live：{ model } 接上了；null 没有
async function hello() { if (!local) return; try { const r = await fetch('/api/status', { cache: 'no-store' }), j = await r.json(); live = r.ok && j && j.ok === true ? { model: String(j.model || '').slice(0, 60) } : null; if (!live && j && j.why) U.off = String(j.why).slice(0, 120); } catch (e) { live = null; } draw(); }
const U = { st: 'idle', text: '', plan: null, msg: '', bad: false, src: '', ctl: null, at: -1, off: '' };      // st：idle ask preview done；at：应用那一步在撤销记录里的编号
/* 撤销记录现在正停在 AI 应用的那一步上。比编号不比位置：全局撤销后再手动改，位置会和原来一样，编号不会，旧的“撤销这次改动”就不会删掉新节点 */
const mine = () => U.st === 'done' && U.at != null && U.at !== -1 && A.hist.at() === U.at;
const log = [];      // 每次请求留一条，测试和排错用；只在内存里
async function ask(text) {
  const c = context(); if (c.why) return tell(c.why, true); const rec = { at: new Date().toISOString(), text, before: c.v, sent: c.data }; log.push(rec);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort('timeout'), WAIT); Object.assign(U, { st: 'ask', ctl, plan: null, msg: '', bad: false, src: '' }); draw();
  let j = null, why = ''; try { const r = await fetch('/api/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, graph: c.data }), signal: ctl.signal }); let raw = ''; raw = await r.text(); try { j = JSON.parse(raw); } catch (e) { why = '返回的内容不是约定的格式'; } if (j && (!r.ok || j.error)) { why = String(j.error || '服务出错').slice(0, 160); j = null; } } catch (e) { why = ctl.signal.aborted ? (ctl.signal.reason === 'timeout' ? '等太久了，已停止' : 'cancel') : '连不上本机服务'; }
  clearTimeout(t); if (U.ctl !== ctl) return; U.ctl = null; if (why) { rec.error = why; return why === 'cancel' ? tell('已取消，图没有动') : tell(`${why}。图没有动`, true); }
  rec.model = j.model; rec.intent = j.intent; if (version(S.g) !== c.v) { rec.result = 'stale'; return tell('等回复的时候图改过了，这次的结果不用。请再发一次', true); }
  take(j.intent, `真实模型 ${String(j.model || '').slice(0, 60)}`, false, rec);
}
function take(x, src, replay, rec) {
  const c = check(x, replay); if (rec) rec.result = c.ok ? 'preview' : c.ask ? 'ask' : 'no'; U.src = src;
  if (c.ok) { Object.assign(U, { st: 'preview', plan: c.plan, msg: c.plan.note, bad: false }); if (rec) rec.lines = lines(c.plan); draw(); const b = box.querySelector('[data-a="ok"]'); if (b) b.focus({ preventScroll: true }); return; } if (rec) rec.say = c.ask || c.no; tell(c.ask || c.no, !c.ask, src);
}
function play(i) { const p = window.AGENT_PLANS[i]; if (!p || U.st === 'ask') return; if (live) { U.text = p.text; draw(); ask(p.text); return; } U.text = ''; const rec = { at: new Date().toISOString(), text: p.text, kind: p.kind, before: version(S.g), intent: p.intent }; log.push(rec); take(p.intent, p.kind === 'recorded' ? `录制回放（${p.model}，${p.date}）` : '示例计划，人工写好的', true, rec); }
function tell(t, bad, src) { Object.assign(U, { st: 'idle', plan: null, msg: t, bad: !!bad }); if (src !== undefined) U.src = src; draw(); }
function stop() { if (U.ctl) { const c = U.ctl; U.ctl = null; c.abort('cancel'); const r = log.at(-1); if (r) r.result = 'cancel'; } tell('已取消，图没有动'); }
const stale = () => U.st === 'preview' && U.plan && version(S.g) !== U.plan.v;
function apply() {
  const p = U.plan; if (U.st !== 'preview' || !p) return; if (stale()) return expire(); const d = draft(p); if (!d) return tell('这份改动没有通过图的检查，图没有动', true);
  U.at = A.applyDraft(d.g, d.nu, d.id); const r = log.at(-1); if (r) { r.applied = true; r.after = version(S.g); } Object.assign(U, { st: 'done', plan: null, msg: '', bad: false, lock: d.id, river: p.river, many: p.mode === 'multi' }); draw();
}
function expire() { const r = log.at(-1); if (r) r.result = 'stale'; tell('预览之后图改过了，这份方案作废，你手动改的都留着。请重新发送', true); }
/* 应用以后算到哪了。数只在报告里看，这里不抄 */
function calc() {
  if (!node(U.river)) return ''; if (S.g.sweep && S.g.sweep.id === U.lock) { const q = K.swept(); if (!q) return '计算中'; if (q.stopped && !q.done) return `已停在 ${q.n}/${q.total} 档`; const no = q.pts.filter(p => p.st === 'no' || p.st === 'err').length; return q.done ? `算完了，${q.total} 档${no ? `，其中 ${no} 档没有算稳，报告里有标记` : ''}` : `计算中 ${q.n}/${q.total} 档`; }
  const e = S.ev[U.river] || {}; if (e.st !== 'ok') return '这张河牌现在算不了'; if (K.running(U.river) || K.busy(U.river)) return '计算中'; if (K.rough(U.river)) return '计算中，先出的数还会变'; const j = K.job(U.river), a = j && j.at(node(U.river).p.card); return a && a.err ? '这一次没有算出来' : a ? '算完了' : '计算中';
}

function look() { const r = G.repOf(S.g, U.river, 'res'), e = r && A.els[r.id]; if (e) A.look(r.id, e.querySelector(S.g.sweep && S.g.sweep.id === U.lock ? '.sweep' : '[data-b="hand"]')); }

/* ---------- 画 ---------- */
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; }, B = (a, t, c) => { const b = el('button', 'tool' + (c ? ' ' + c : ''), t); b.dataset.a = a; return b; };
function draw() {
  if (box.hidden) return; const f = document.activeElement, keep = f && box.contains(f) && f.tagName === 'TEXTAREA' ? [f.selectionStart, f.selectionEnd] : null, was = f && box.contains(f) && f.dataset && f.dataset.a;
  const hd = el('div', 'ag-h'); hd.append(el('b', '', 'AI 改节点'), B('x', '×', 'sq')); hd.lastChild.setAttribute('aria-label', '收起');
  const mode = el('p', 'ag-m' + (live ? ' on' : '')); mode.append(el('i'), el('span', '', live ? `真实模型 · ${live.model}` : '未接模型 · 只能放示例')); mode.dataset.mode = live ? 'live' : 'offline';
  const ex = el('div', 'ag-ex'); ex.append(el('span', 'ag-l', live ? '试试' : '示例')); window.AGENT_PLANS.forEach((p, i) => { const b = el('button', 'ag-e', p.text); b.dataset.i = i; b.disabled = U.st === 'ask'; ex.append(b); });
  const t = el('textarea'); t.rows = 3; t.maxLength = MAXT; t.value = U.text; t.placeholder = live ? '例：把河牌前空气 / A高的下注频率固定为 6%' : '没有接上模型，自由输入不可用。可以放上面的示例，或直接在画布上改'; t.disabled = !live || U.st === 'ask'; t.setAttribute('aria-label', '想怎么改'); t.spellcheck = false;
  const row = el('div', 'ag-r'); if (U.st === 'ask') row.append(el('span', 'ag-w', '等模型回复'), B('stop', '取消')); else { const b = B('send', '发送', 'pri'); b.disabled = !live; row.append(b); }
  const out = el('div', 'ag-o'); out.setAttribute('aria-live', 'polite');
  if (U.src && U.st !== 'ask') out.append(el('p', 'ag-s', `来源：${U.src}`)); if (U.msg) out.append(el('p', 'ag-t' + (U.bad ? ' bad' : ''), U.msg));
  if (U.st === 'preview') { const c = el('div', 'ag-p'); c.append(el('b', '', '预览，还没有改图')); const d = el('dl'); lines(U.plan).forEach(([k, v]) => { const w = el('div', { 新增: 'add', 修改: 'mod', 不变: 'same' }[k]); w.append(el('dt', '', k), el('dd', '', v)); d.append(w); }); const r = el('div', 'ag-r'); r.append(B('ok', '应用', 'pri'), B('no', '取消')); c.append(d, r); out.append(c); }
  if (U.st === 'done') { const c = el('div', 'ag-p'), r = el('div', 'ag-r'), u = B('undo', '撤销这次改动'), k = B('look', '看结果', 'pri'); c.append(el('b', '', '已应用'), el('p', 'ag-c', calc()), el('p', 'ag-n', '结果在报告里。节点可以接着手动改。')); u.hidden = !mine(); r.append(k, u); c.append(r); out.append(c); }
  const foot = el('p', 'ag-f', live ? '发给模型的只有这句话和节点结构，不含手牌和公共牌。' : U.off || '离线页面不联网。真实模型要用“本地运行”里的服务打开。'); box.replaceChildren(hd, mode, ex, t, row, out, foot);
  if (keep) { t.focus(); t.setSelectionRange(...keep); } else if (was) { const b = box.querySelector(`[data-a="${was}"]`); if (b) b.focus({ preventScroll: true }); }
}
function toggle(on) { const open = on == null ? box.hidden : on; if (open === !box.hidden) return; box.hidden = !open; body.classList.toggle('with-agent', open); btn.setAttribute('aria-expanded', open); btn.classList.toggle('on', open); draw(); dispatchEvent(new Event('resize')); if (open) { const f = box.querySelector(live ? 'textarea' : '.ag-e'); if (f) f.focus({ preventScroll: true }); } else btn.focus({ preventScroll: true }); }
const send = () => { const v = U.text.trim(); if (!live || U.st === 'ask') return; if (!v) return tell('先写一句想怎么改', true); ask(v); };
btn.addEventListener('click', () => toggle());
box.addEventListener('click', e => { const x = e.target.closest('[data-i]'); if (x) return play(+x.dataset.i); const b = e.target.closest('[data-a]'); if (!b) return; ({ x: () => toggle(false), send, stop, ok: apply, no: () => { const r = log.at(-1); if (r) r.result = 'cancel'; tell('已取消，图没有动'); }, look, undo: () => { if (mine()) { A.undo(); tell('已撤销，回到应用之前'); } else draw(); } })[b.dataset.a](); });
box.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA') U.text = e.target.value; });
box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.tagName === 'TEXTAREA') { e.preventDefault(); send(); } else if (e.key === 'Escape') { if (U.st === 'ask') stop(); else toggle(false); } });
setInterval(() => { if (box.hidden && U.st !== 'preview') return; if (stale()) return expire(); if (U.st !== 'done' || box.hidden) return; const c = box.querySelector('.ag-c'), t = calc(), u = box.querySelector('[data-a="undo"]'); if (c && c.textContent !== t) c.textContent = t; if (u) u.hidden = !mine(); }, 200);
hello();
/* run：引导和案例页的一键演示用，走同一套检查和应用 */
window.AGENT = { open: () => toggle(true), close: () => toggle(false), log, version, state: () => ({ st: U.st, msg: U.msg, src: U.src, live: live && live.model, lines: U.plan ? lines(U.plan) : null }), run: x => { const c = check(x, true); if (!c.ok) return c.ask || c.no; const d = draft(c.plan); A.applyDraft(d.g, d.nu, d.id); return ''; } };
})();
