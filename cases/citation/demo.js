// Guided trial of the desk. Findings are replayed from one recorded run (demo-zh.js / demo-en.js).
// Nothing is sent or stored: confirmations live in this page's memory and are gone on reload.
(() => {
  const root = document.getElementById("desk"), D = window.DESK_DATA; if (!root || !D) return;
  const zh = document.documentElement.lang.startsWith("zh"), T = zh ? {
    app: "引用核对台 · 网页演示", demo: "回放本机模型录下的一次运行。不联网，不保存。", start: "开始，约 2 分钟", skip: "跳过引导，看全部 13 条", quit: "退出引导", next: "下一步", ai: "AI", pg: "程序", hu: "你",
    h: "你是投诉处理员。", p: "客户索赔 £23,900，信里引了 13 处规则和条款。引得对吗？",
    s1: "客户来信。先让 AI 找出引用。", b1: "找引用", s1b: (a, b) => a ? `AI 找到 ${a} 处，程序又找出 ${b} 处。` : `AI 第一遍没找准，${b} 处都由程序找出。`,
    s2: "哪个词被改了？在信里点出来。", s2no: "不是这个，再比比。", s2ok: "就是它。", s2n: { R1: "“或者”满足一个就算，“而且”要两个都满足。AI 判了属实，程序逐词比对拦了下来。", ok: "“或者”满足一个就算，“而且”要两个都满足。程序逐词比对标出来的。", no: "“或者”满足一个就算，“而且”要两个都满足。这一遍程序没认出引的是哪份原文，没有下结论，交给了你。" },
    letter: "信里写", policy: "保单原文", law: "法律原文",
    s3: "信里引了建筑险第 24 项“冻管”。去目录里找。", nohere: "没有这一项", build: "建筑险 Buildings insurance", cont: "家庭财物险 Contents insurance", s3no: "不是这一项，再找找。", s3k: "这是家庭财物险的 24，讲租客责任。建筑险里有吗？", s3ok: "对，建筑险只到 21。", s3n: { R2: "有没有这一条，程序直接查，不问 AI。", no: "AI 只看了几段就说没有。这不算数，程序交给了你。" },
    s4: "信里说第 (5) 款“至今完全有效”。真的吗？", yes4: "还有效", no4: "已失效", s4no: "再看看第 (5) 款。", s4ok: "对，2016 年删掉了（omitted）。", s4n: { ok: "AI 指出它已删除。程序在原文里找到那句话，才采用。", R4: "AI 说没有这一条，程序却找到了。两边对不上，交给了你。", misapplied: "AI 看出它已删除，却归成了“原文没这么说”。归错的类由你来改。", no: "这一遍 AI 拿不准，软件没有替它下结论，交给了你。" },
    s5: "信里说这条法律给它加 8% 罚息。你来定。", s5t: { R8: "AI 说原文没这么写，但拿不出原句。", R4: "AI 说没有这一条，程序却找到了。", ok: "AI 说原文没这么写。", no: "AI 拿不准。" }, yes5: "原文写了 8%", no5: "原文没这么说", s5no: "再看一遍：原文里有百分比吗？", s5ok: "对，原文里没有百分比。", s5n: "AI 拿不出原句，程序就不采用它的结论。代价是这一条要你自己读。",
    toSign: "去确认",
    c1: "还没有签名。先看清要签哪 4 条。", c1s: "点了“确认这 4 条并签名”才算数。", cth: ["#", "信里引的", "录制的判断", "你要签的判断", "理由"],
    why4: { 3: "信里写 and，保单原文是 or。", 4: "建筑险目录只到第 21 项，没有第 24 项。", 6: "第 (5) 款在原文里标着 omitted (12.8.2016)。", 9: "第 13A(5) 条没有写任何百分比。" },
    rest: (n, l) => `另外 ${n} 条这次不签：${l.join("、")}。它们保持录制的判断，标为“未确认”。`,
    name: "名字（可以用化名）", need: "先写名字，只有空格不算。", yes: "确认这 4 条并签名", back: "返回上一步", cancel: "取消，不签", keep: "只是演示：名字留在这一页，刷新就没了，不算正式签署。", gone: "已取消，没有签名。",
    s6: (n) => n ? `核对表。${n} 条已确认，${D.cits.length - n} 条未确认。` : "核对表。13 条都还没确认。", dl: "下载 CSV", free: "看全部 13 条", sheet: "看核对表", again: "重来", swipe: "左右滑动看全表",
    th: ["#", "信里引的", "录制的判断", "现在的判断", "确认", "签名（演示）", "理由"], ck: { open: "未确认", same: "已确认", changed: "已改判" },
    fr: "点一条，对照原文。", frs: "同意就确认；不同意就改判，写上理由。", nosrc: "没有导入原文，没法对照。", nopas: "没有可以对照的原文段落。", say: { 4: "信里依据的那一项，在导入的这一版保单里没找到。" }, noitem: "没有这个编号配这个标题的条目。同一个编号下是：", why: { ai: "AI", pg: "程序", no: "AI（未采用）" }, says: (s) => `判为“${s}”。`, second: "程序补上",
    rec: "录制的判断", cur: "现在的判断", con: "确认", reason: "理由", by: (w) => `签名 ${w}`,
    agree: "同意，确认这条", change: "改判", okT: (n, s) => `确认第 ${n} 条：${s}`, okB: "确认并签名", chT: (n) => `把第 ${n} 条改成`, chB: "确认改判并签名", no: "取消", reasonL: "理由（必填）", needR: "先写理由，只有空格不算。", needS: "先选一种判断。", old: (w) => `这条现在签的是 ${w}。改判以后旧签名作废，要重新署名。`,
    st: { supported: "引用属实", altered_quote: "引文被改", not_found: "这一版里没有", source_missing: "原文未导入", misapplied: "原文没这么说", out_of_scope: "适用范围不同", outdated_or_nonbinding: "已失效或仅为指引", needs_review: "待人工判断" }
  } : {
    app: "Citation Check Desk · web demo", demo: "Replays one recorded run of a local model. No network, nothing saved.", start: "Start, about 2 minutes", skip: "Skip the guide, see all 13", quit: "Leave the guide", next: "Next", ai: "AI", pg: "Program", hu: "You",
    h: "You handle complaints.", p: "A customer wants £23,900. The letter cites 13 rules and clauses. Are they right?",
    s1: "The customer’s letter. Let the AI find the citations.", b1: "Find citations", s1b: (a, b) => a ? `The AI found ${a}. The program found ${b} more.` : `The AI’s first reading found none it could place. The program found all ${b}.`,
    s2: "Which word was changed? Click it in the letter.", s2no: "Not that one. Compare again.", s2ok: "That’s the one.", s2n: { R1: "“Or” needs one of the two. “And” needs both. The AI called this accurate; the word-by-word check stopped it.", ok: "“Or” needs one of the two. “And” needs both. The word-by-word check marked it.", no: "“Or” needs one of the two. “And” needs both. In this run the program couldn’t tell which source was meant, so it left this one to you." },
    letter: "The letter", policy: "The policy", law: "The Act",
    s3: "The letter cites Buildings section 24, “Frozen pipes”. Find it in the list.", nohere: "It isn’t here", build: "Buildings insurance", cont: "Contents insurance", s3no: "Not this one. Look again.", s3k: "That 24 is under Contents, about tenants. Is there one under Buildings?", s3ok: "Right. Buildings stops at 21.", s3n: { R2: "Whether an item exists is looked up in code. The AI isn’t asked.", no: "The AI said it was missing after reading only a few passages. That doesn’t count, so it was left to you." },
    s4: "The letter says section 2(5) “remains in full force”. Does it?", yes4: "In force", no4: "No longer law", s4no: "Look at (5) again.", s4ok: "Right. Omitted in 2016.", s4n: { ok: "The AI spotted it. The program found that sentence in the source before accepting it.", R4: "The AI said there was no such section. The program found it. They disagree, so it was left to you.", misapplied: "The AI saw it was removed, but filed it under “Source doesn’t say this”. You correct the label.", no: "In this run the AI wasn’t sure. The tool didn’t guess, and left it to you." },
    s5: "The letter claims 8% penalty interest under this Act. You decide.", s5t: { R8: "The AI says the Act doesn’t say this, but can’t point to a sentence.", R4: "The AI says there is no such section. The program found it.", ok: "The AI says the Act doesn’t say this.", no: "The AI isn’t sure." }, yes5: "The Act says 8%", no5: "It doesn’t say this", s5no: "Read it again: is there any percentage?", s5ok: "Right. There is no percentage in the text.", s5n: "The AI had no sentence to show, so the program didn’t take its word. The cost: you had to read this one yourself.",
    toSign: "Go to confirm",
    c1: "Nothing is signed yet. Check these four first.", c1s: "They count only after you press “Confirm these 4 and sign”.", cth: ["#", "What the letter cites", "Recorded finding", "Finding you will sign", "Reason"],
    why4: { 3: "The letter says “and”; the policy says “or”.", 4: "The Buildings list stops at 21. There is no 24.", 6: "The source marks (5) as omitted (12.8.2016).", 9: "Section 13A(5) names no percentage." },
    rest: (n, l) => `The other ${n} are not being signed: ${l.join(", ")}. They keep the recorded finding and stay “Not confirmed”.`,
    name: "Name (a made-up one is fine)", need: "Add a name first. Spaces alone don’t count.", yes: "Confirm these 4 and sign", back: "Go back", cancel: "Cancel, don’t sign", keep: "Demo only: the name stays on this page and goes when you reload. It is not a formal signature.", gone: "Cancelled. Nothing was signed.",
    s6: (n) => n ? `The check sheet. ${n} confirmed, ${D.cits.length - n} not confirmed.` : "The check sheet. None of the 13 is confirmed yet.", dl: "Download CSV", free: "See all 13", sheet: "See the sheet", again: "Start again", swipe: "Swipe sideways for the full table",
    th: ["#", "What the letter cites", "Recorded finding", "Current finding", "Confirmation", "Signed (demo)", "Reason"], ck: { open: "Not confirmed", same: "Confirmed", changed: "Changed" },
    fr: "Pick one and compare it with the source.", frs: "Agree and confirm it, or change it and say why.", nosrc: "No source loaded, so there is nothing to compare.", nopas: "No source passage to compare.", say: { 4: "The section the letter relies on wasn’t found in the policy version that was loaded." }, noitem: "No item with that number and heading. Under the same number:", why: { ai: "AI", pg: "Program", no: "AI (not adopted)" }, says: (s) => `Finding: “${s}”. `, second: "added by the program",
    rec: "Recorded finding", cur: "Current finding", con: "Confirmation", reason: "Reason", by: (w) => `signed ${w}`,
    agree: "Agree and confirm", change: "Change it", okT: (n, s) => `Confirm no. ${n}: ${s}`, okB: "Confirm and sign", chT: (n) => `Change no. ${n} to`, chB: "Confirm the change and sign", no: "Cancel", reasonL: "Reason (required)", needR: "Add a reason first. Spaces alone don’t count.", needS: "Pick a finding first.", old: (w) => `This one is signed by ${w}. Changing it drops that signature; it needs a new one.`,
    st: { supported: "Accurate", altered_quote: "Quote altered", not_found: "Not in this version", source_missing: "Source not loaded", misapplied: "Source doesn’t say this", out_of_scope: "Different scope", outdated_or_nonbinding: "Repealed or guidance only", needs_review: "Needs review" }
  };
  // The letter and the sources are in English; the Chinese page adds what each line says.
  const G = zh ? { l3: "只在你家“没人住【而且】没家具”的时候", r3: "在你家“没人住【或者】没家具”的时候", l6: "信里说：2012 年《消费者保险（披露与陈述）法》第 2 条第 (5) 款改动了最大诚信义务，对消费者有利，至今完全有效。", r6: "第 2 条讲投保人告知信息时要尽合理注意。重点看最后一款 (5)。", l9: "信里说：2015 年《保险法》第 13A 条第 (5) 款让我有权对所有迟付的款项收取罚息，利率是英国央行基准利率加 8%。", r9: "原文说：违反“合理时间内赔付”的补救（比如损害赔偿），和下面两项各算各的：(a) 追讨应付款的权利；(b) 对这些款项收利息的权利（依据合同、其他法律、法院酌定等）。" } : {};
  const gl = (k) => G[k] ? `<small class="dk-gl">${G[k].replace(/【(.+?)】/g, "<em>$1</em>")}</small>` : "";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clean = (s) => { s = String(s ?? ""); return /[^\s\p{Cf}\p{M}\p{Default_Ignorable_Code_Point}\u2800]/u.test(s) ? s.replace(/^[\s\p{Cf}]+/u, "").trimEnd() : ""; }; // only invisible characters count as empty
  const tidy = (s) => String(s ?? "").split("\n").filter((l) => !/^(Page \d+ of \d+|Go to Contents page|Insurer A Home Insurance – .*)$/.test(l.trim())).join("\n");
  const name = (s) => (s.split('"').length % 2 ? s : s + '"');
  const cit = (n) => D.cits.find((c) => c.n === n), did = (m, n, right) => (cit(n).rule === "R1" && cit(n).ai !== "supported" ? m.ok : m[cit(n).rule]) || m[cit(n).st] || (cit(n).st === right ? m.ok || m.no : m.no);

  // What the visitor confirmed, one entry per citation: { st, who, why }. The recording in D is never changed.
  // sign() is the only place that writes to it, and only a submitted form with a name calls sign().
  const FOUR = { 3: "altered_quote", 4: "not_found", 6: "outdated_or_nonbinding", 9: "misapplied" };
  let done = {}, step = 0, turn = 0;
  const sign = (items, who) => items.forEach(({ n, st, why }) => { done[n] = { st, who, why }; });
  const now = (n) => done[n]?.st || cit(n).st;
  const state = (n) => !done[n] ? "open" : done[n].st === cit(n).st ? "same" : "changed";

  const cls = (s) => s === "supported" ? "ok" : s === "needs_review" || s === "source_missing" ? "hd" : "bad";
  const tag = (s) => `<span class="dk-tag ${cls(s)}">${esc(T.st[s])}</span>`;
  root.className = "dk";
  root.innerHTML = `<div class="dk-bar"><span>${T.app}</span><small>${T.demo}</small></div><div class="dk-coach"><div class="dk-who">${["ai", "pg", "hu"].map((k) => `<b data-w="${k}">${T[k]}</b>`).join("")}</div><div class="dk-pr" aria-hidden="true">${"<i></i>".repeat(6)}</div><div class="dk-say" aria-live="polite" tabindex="-1"></div><div class="dk-act"><button class="go" type="button"></button><span class="dk-lks"></span></div></div><div class="dk-main"></div>`;
  const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)], main = $(".dk-main"), go = $(".go");
  const links = (l) => { const s = $(".dk-lks"); s.replaceChildren(...l.map(([t, fn]) => { const b = document.createElement("button"); b.type = "button"; b.className = "lk"; b.textContent = t; b.onclick = (e) => { if (e.detail && performance.now() - at < 500) return; fn(); }; return b; })); }; // the second half of a double click must not land on a link that just moved under the pointer
  let at = 0; const coach = (w, big, small, label, fn) => { at = performance.now(); $$(".dk-who b").forEach((b) => b.classList.toggle("on", w.includes(b.dataset.w))); $$(".dk-pr i").forEach((b, i) => b.classList.toggle("on", i < step)); $(".dk-pr").hidden = !step; $(".dk-coach").classList.toggle("still", !step || step === 6); $(".dk-say").innerHTML = esc(big) + (small ? `<small>${esc(small)}</small>` : ""); go.hidden = !label; go.textContent = label || ""; go.onclick = fn || null; };
  const note = (c, h) => { main.querySelector(".dk-note")?.remove(); main.insertAdjacentHTML("beforeend", `<p class="dk-note ${c}"><b>${T[c]}</b>${esc(h)}</p>`); };
  const nextTo = (fn, label) => { go.hidden = false; go.textContent = label || T.next; go.onclick = () => move(fn); go.focus({ preventScroll: true }); };
  const letterHtml = () => { const h = D.parts.map((p) => typeof p === "number" ? `<mark data-n="${p}" class="${cit(p).second ? "p" : ""}"><b>${p}</b>${esc(cit(p).s)}</mark>` : esc(p)).join(""); return `<div class="dk-sheet">${h.trim().split(/\n\s*\n/).map((p) => /^\d\. [A-Z ]+$/.test(p.trim()) ? `<h5>${p.trim()}</h5>` : `<p>${p}</p>`).join("")}</div>`; };
  const top = () => { const y = root.getBoundingClientRect().top; if (y < 0 || y > innerHeight * .5) scrollTo({ top: scrollY + y - 12 }); };
  // Go to another screen: bring its top into view and put the keyboard there.
  const move = (fn) => { fn(); top(); if (!$(".dk-intro")) $(".dk-say").focus({ preventScroll: true }); };
  const guide = () => links([[T.quit, () => move(() => free(1))]]);

  const S = [
    () => { free(3); main.inert = true; $(".dk-coach").inert = true;
      root.insertAdjacentHTML("beforeend", `<div class="dk-intro"><div class="dk-card"><h4>${T.h}</h4><p>${T.p}</p><button class="go" type="button">${T.start}</button><button class="lk" type="button">${T.skip}</button></div></div>`);
      const box = $(".dk-intro"), open = (fn) => { box.remove(); main.inert = false; $(".dk-coach").inert = false; move(fn); }; box.querySelector(".go").onclick = () => open(S[1]); box.querySelector(".lk").onclick = () => open(() => free(1)); },
    () => { step = 1; const id = ++turn; main.innerHTML = letterHtml(); guide(); coach("ai", T.s1, "", T.b1, () => { go.hidden = true; at = performance.now(); const a = D.cits.filter((c) => !c.second), b = D.cits.filter((c) => c.second); let t = 0; for (const c of [...a, ...b]) { t += c.second ? 380 : 130; setTimeout(() => $(`mark[data-n="${c.n}"]`)?.classList.add("on"), t); } setTimeout(() => { if (step !== 1 || id !== turn) return; coach("ai pg", T.s1b(a.length, b.length), "", null); nextTo(S[2]); }, t + 500); }); },
    () => { step = 2; const c = cit(3), L = c.diff.filter((d) => d[0] <= 0), R = c.diff.filter((d) => d[0] >= 0);
      main.innerHTML = `<div class="dk-big"><div><h5>${T.letter}</h5><p>${L.map(([o, t]) => t.trim().split(/\s+/).map((w) => `<button type="button" class="dk-w" data-x="${o}">${esc(w)}</button>`).join(" ")).join(" ")}</p><span data-g></span></div><div class="src"><h5>${T.policy}</h5><p>${R.map(([o, t]) => o ? `<span data-y>${esc(t)}</span>` : esc(t)).join("")}</p><span data-g></span></div></div>`;
      guide(); coach("hu", T.s2, "", null);
      $$(".dk-w").forEach((b) => b.onclick = () => { if (b.dataset.x !== "-1") { b.classList.add("no"); coach("hu", T.s2no, "", null); return; } $$(".dk-w").forEach((x) => x.disabled = true); b.classList.add("bad"); $("[data-y]").className = "dk-okw"; $$("[data-g]").forEach((g, i) => g.innerHTML = gl(i ? "r3" : "l3")); coach("pg", T.s2ok, "", null); note("pg", did(T.s2n, 3, "altered_quote")); nextTo(S[3]); }); },
    () => { step = 3; const li = (a, k) => a.map(([n, t]) => `<li><button type="button" data-k="${k}" data-n="${n}"><span>${n}</span><span>${esc(t)}</span></button></li>`).join("");
      main.innerHTML = `<div class="dk-toc"><div><h5>${T.build}</h5><ul>${li(D.build, "b")}</ul></div><div><h5>${T.cont}</h5><ul>${li(D.cont, "c")}</ul></div></div><div class="dk-pick"><button type="button" class="nh">${T.nohere}</button></div>`;
      guide(); coach("hu", T.s3, "", null);
      $$(".dk-toc button").forEach((b) => b.onclick = () => { const k = b.dataset.k === "c" && b.dataset.n === "24"; if (k) b.parentNode.classList.add("hit"); coach("hu", k ? T.s3k : T.s3no, "", null); });
      $(".nh").onclick = (e) => { e.currentTarget.classList.add("on"); const k = $('[data-k="c"][data-n="24"]').parentNode; k.classList.add("hit"); k.parentNode.scrollTop = k.offsetTop; $('[data-k="b"][data-n="21"]').parentNode.parentNode.scrollTop = 9999; $$(".dk-main button").forEach((x) => x.disabled = true); coach("pg", T.s3ok, "", null); note("pg", did(T.s3n, 4, "not_found")); nextTo(S[4]); }; },
    () => { step = 4; const c = cit(6);
      main.innerHTML = `<div class="dk-two"><div class="dk-pane"><h5>${T.letter}</h5><p>${esc(c.s)}</p>${gl("l6")}</div><div class="dk-law"><h5>${T.law}</h5>${gl("r6")}${D.law.map((l) => `<p>${esc(l)}</p>`).join("")}</div></div><div class="dk-pick"><button type="button" data-a="y">${T.yes4}</button><button type="button" data-a="n">${T.no4}</button></div>`;
      guide(); coach("hu", T.s4, "", null); const hit = () => $$(".dk-law p").at(-1).classList.add("hit");
      $$(".dk-pick button").forEach((b) => b.onclick = () => { if (b.dataset.a === "y") { hit(); coach("hu", T.s4no, "", null); return; } b.classList.add("on"); hit(); $$(".dk-pick button").forEach((x) => x.disabled = true); coach("ai", T.s4ok, "", null); note("ai", did(T.s4n, 6, "outdated_or_nonbinding")); nextTo(S[5]); }); },
    () => { step = 5; const c = cit(9);
      main.innerHTML = `<div class="dk-two"><div class="dk-pane"><h5>${T.letter}</h5><p>${esc(c.s)}</p>${gl("l9")}</div><div class="dk-pane src"><h5>${T.law}</h5><p>${esc(c.src.m)}</p>${gl("r9")}</div></div><div class="dk-pick"><button type="button" data-a="y">${T.yes5}</button><button type="button" data-a="n">${T.no5}</button></div>`;
      guide(); coach("hu", T.s5, did(T.s5t, 9, "misapplied"), null);
      $$(".dk-pick button").forEach((b) => b.onclick = () => { if (b.dataset.a === "y") { coach("hu", T.s5no, "", null); return; } b.classList.add("on"); $$(".dk-pick button").forEach((x) => x.disabled = true); coach("hu", T.s5ok, "", null); if (cit(9).rule === "R8") note("pg", T.s5n); nextTo(S[6], T.toSign); }); },
    // Confirm page: everything that will be signed is on screen; nothing is written until the form is submitted with a name.
    () => { step = 6; const list = Object.entries(FOUR).map(([n, st]) => ({ n: +n, st, why: T.why4[n] })), rest = D.cits.map((c) => c.n).filter((n) => !FOUR[n]);
      const L = T.cth.map(esc);
      main.innerHTML = `<table class="dk-ct"><thead><tr>${L.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${list.map((x) => `<tr data-n="${x.n}"><td data-l="${L[0]}">${x.n}</td><td data-l="${L[1]}">${esc(name(cit(x.n).c))}</td><td data-l="${L[2]}">${tag(cit(x.n).st)}</td><td data-l="${L[3]}">${tag(x.st)}</td><td data-l="${L[4]}">${esc(x.why)}</td></tr>`).join("")}</tbody></table><p class="dk-rest">${esc(T.rest(rest.length, rest))}</p>`;
      links([]); coach("hu", T.c1, T.c1s, null);
      form({ submit: T.yes, onOk: ({ who }) => { sign(list, who); move(sheet); }, extra: [[T.back, () => move(S[5])], [T.cancel, () => { move(() => free(1)); coach("hu", T.gone, T.frs, T.dl, csv); }]] }); },
  ];

  // One form for every signature. The name always starts empty.
  const form = ({ title, warn, pick, reason, submit, extra, onOk }) => {
    main.querySelector(".dk-form")?.remove();
    main.querySelector(".dk-do")?.remove();
    const f = document.createElement("form"); f.className = "dk-form"; f.noValidate = true;
    f.innerHTML = (title ? `<h5>${esc(title)}</h5>` : "") + (warn ? `<p class="dk-old">${esc(warn)}</p>` : "")
      + (pick ? `<div class="dk-st" role="radiogroup" aria-label="${esc(title)}">${Object.entries(T.st).map(([k, v]) => `<label class="${k === pick ? "off" : ""}"><input type="radio" name="st" value="${k}"${k === pick ? " disabled" : ""}><span>${esc(v)}</span></label>`).join("")}</div>` : "")
      + (reason ? `<label class="dk-f"><span>${T.reasonL}</span><textarea name="why" rows="2" maxlength="300"></textarea></label>` : "")
      + `<label class="dk-f"><span>${T.name}</span><input name="who" maxlength="40" autocomplete="off" spellcheck="false"></label><p class="dk-err" role="alert"></p><div class="dk-btns"><button class="dkgo" type="submit">${esc(submit)}</button></div><p class="dk-keep">${T.keep}</p>`;
    extra.forEach(([t, fn]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = fn; f.querySelector(".dk-btns").append(b); });
    const bad = (el, msg) => { f.querySelector(".dk-err").textContent = msg; el.setAttribute("aria-invalid", "true"); el.focus(); };
    f.oninput = (e) => { e.target.removeAttribute("aria-invalid"); f.querySelector(".dk-err").textContent = ""; };
    f.onsubmit = (e) => { e.preventDefault();
      const st = pick ? f.querySelector("[name=st]:checked")?.value : null, why = reason ? clean(f.elements.why.value) : "", who = clean(f.elements.who.value);
      if (pick && !st) return bad(f.querySelector("[name=st]:not(:disabled)"), T.needS);
      if (reason && !why) return bad(f.elements.why, T.needR);
      if (!who) return bad(f.elements.who, T.need);
      onOk({ st, why, who }); };
    main.querySelector(".dk-slot") ? main.querySelector(".dk-slot").append(f) : main.append(f);
    return f;
  };

  const restart = () => { done = {}; S[0](); top(); $(".dk-intro .go").focus({ preventScroll: true }); };
  const row = (c) => { const d = done[c.n]; return [c.n, name(c.c), T.st[c.st], T.st[now(c.n)], T.ck[state(c.n)], d ? d.who : "", d ? d.why : ""]; };
  const sheet = () => { step = 0;
    main.innerHTML = `<p class="dk-swipe">${T.swipe} →</p><div class="dk-scr" tabindex="0" role="region" aria-label="${T.sheet}"><table class="dk-sh"><thead><tr>${T.th.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${D.cits.map((c) => { const r = row(c); return `<tr data-n="${c.n}" class="${done[c.n] ? "me" : ""}"><td>${r[0]}</td><td>${esc(r[1])}</td><td>${tag(c.st)}</td><td>${tag(now(c.n))}</td><td>${esc(r[4])}</td><td>${esc(r[5])}</td><td>${esc(r[6])}</td></tr>`; }).join("")}</tbody></table></div>`;
    coach("hu", T.s6(Object.keys(done).length), "", T.dl, csv); links([[T.free, () => move(() => free(1))], [T.again, restart]]); };
  // Text that a spreadsheet would run as a formula gets a leading apostrophe; quotes are doubled.
  const q = (s) => { s = String(s ?? ""); return `"${(/^\s*[=+\-@＝＋－＠]|^[\t\r\n]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
  const csv = () => { const t = "\ufeff" + [T.th, ...D.cits.map(row)].map((r) => r.map(q).join(",")).join("\r\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/csv" })); a.download = "check-sheet.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };

  const free = (n) => { step = 0; const c = cit(n), x = c.src, d = done[n];
    const right = c.other ? `<p class="dim">${T.noitem}</p><p>${c.other.map((o) => `<mark>${esc(o)}</mark>`).join("\n")}</p>` : x ? `<p><span class="dim">${esc(tidy(x.a))}</span><mark>${esc(x.m)}</mark><span class="dim">${esc(tidy(x.b))}</span></p>` : `<p class="dim">${c.st === "source_missing" ? T.nosrc : T.nopas}</p>`;
    const keep = $(".dk-list")?.scrollTop || 0, said = c.by !== "pg" && c.ai ? T.says(T.st[c.ai]) : "";
    main.innerHTML = `<div class="dk-app"><div class="dk-list">${D.cits.map((k) => `<button type="button" data-n="${k.n}" aria-current="${k.n === n}"><b>${k.n}</b><span>${esc(name(k.c))}<span class="dk-tag ${cls(now(k.n))}">${esc(T.st[now(k.n)])}</span>${done[k.n] ? `<span class="dk-by">${T.ck[state(k.n)]} · ${esc(done[k.n].who)}</span>` : ""}</span></button>`).join("")}</div><div class="dk-det"><h4><span>${n}. ${esc(name(c.c))}</span>${tag(now(n))}</h4><p>${esc(T.say[n] || c.plain)}${c.second ? ` · ${T.second}` : ""}</p><div class="dk-two"><div class="dk-pane"><h5>${T.letter}</h5><p><mark>${esc(c.s)}</mark></p></div><div class="dk-pane src"><h5>${esc(x?.t || (zh ? "原文" : "Source"))}</h5>${right}</div></div><p class="dk-note ${c.by === "pg" ? "pg" : ""}"><b>${T.why[c.by]}</b><span>${esc(said + c.why)}</span></p><dl class="dk-jd"><div><dt>${T.rec}</dt><dd>${tag(c.st)}</dd></div><div><dt>${T.cur}</dt><dd>${tag(now(n))}</dd></div><div><dt>${T.con}</dt><dd>${T.ck[state(n)]}${d ? ` · ${esc(T.by(d.who))}` : ""}</dd></div>${d?.why ? `<div><dt>${T.reason}</dt><dd>${esc(d.why)}</dd></div>` : ""}</dl><div class="dk-pick dk-do">${d ? "" : `<button type="button" class="ag">${T.agree}</button>`}<button type="button" class="ch">${T.change}</button></div><div class="dk-slot"></div></div></div>`;
    coach("hu", T.fr, T.frs, T.dl, csv); links([[T.sheet, () => move(sheet)], [T.again, restart]]); $(".dk-list").scrollTop = keep;
    const back = (sel) => { free(n); $(sel)?.focus({ preventScroll: true }); };
    $$(".dk-list button").forEach((b) => b.onclick = () => { free(+b.dataset.n); $(`.dk-list [data-n="${b.dataset.n}"]`).focus({ preventScroll: true }); });
    if ($(".ag")) $(".ag").onclick = () => form({ title: T.okT(n, T.st[now(n)]), submit: T.okB, onOk: ({ who }) => { sign([{ n, st: now(n), why: "" }], who); back(".ch"); }, extra: [[T.no, () => back(".ag")]] }).elements.who.focus({ preventScroll: true });
    $(".ch").onclick = () => form({ title: T.chT(n), warn: d ? T.old(d.who) : "", pick: now(n), reason: true, submit: T.chB, onOk: ({ st, why, who }) => { sign([{ n, st, why }], who); back(".ch"); }, extra: [[T.no, () => back(".ch")]] }).querySelector("[name=st]:not(:disabled)").focus({ preventScroll: true }); };
  S[0]();
})();
