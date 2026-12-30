// The “does the letter leave this computer?” sketch. No requests: it only switches views and edits text on this page.
{
  const root = document.getElementById('where'), D = JSON.parse(document.getElementById('lw-d').textContent);
  const $ = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)], input = $('#lw-w'), note = $('.lw-n'), say = $('.lw-say');
  let hidden = [];
  // Text as pieces: words still there, and numbered tags where something was hidden.
  const pieces = text => hidden.reduce((list, word, i) => list.flatMap(p => typeof p !== 'string' ? [p] : p.split(word).flatMap((s, k) => k ? [{ tag: `[DETAIL ${i + 1}]` }, s] : [s])), [text]);
  const flat = text => pieces(text).map(p => p.tag ?? p).join('');
  const paint = message => {
    for (const el of all('[data-f]')) el.replaceChildren(...pieces(D[el.dataset.f]).flatMap(p => {
      const make = (tag, text, cls) => { const n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; return n; };
      if (p.tag) return [make('span', p.tag, 'tag')];
      const m = p.match(/^(.*phone )(and|or)( email.*)$/s); return m ? [m[1], make('mark', m[2], m[2] === 'or' ? 'y' : ''), m[3]] : [p];
    }));
    const left = ['sentence', 'source'].reduce((n, k) => n + pieces(D[k]).reduce((m, p) => m + (p.tag ? 0 : p.length), 0), 0);
    note.textContent = (message ? message + ' ' : '') + D.left + left + D.unit;
  };
  const view = name => { all('.lw-p').forEach(p => { p.hidden = p.dataset.p !== name; }); all('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === (name === 'done' ? 'cloud' : name))); say.textContent = ''; };
  const fresh = () => { hidden = []; input.value = 'H1 says'; paint(); };
  all('[data-v]').forEach(b => { b.onclick = () => { if (b.dataset.v === 'here') fresh(); view(b.dataset.v); }; });
  $('.lw-hide').onsubmit = e => {
    e.preventDefault(); const word = input.value.trim(); if (!word) return;
    const there = ['sentence', 'source'].some(k => pieces(D[k]).some(p => !p.tag && p.includes(word)));
    if (there) { hidden.push(word); input.value = ''; } paint(there ? '' : D.none);
  };
  $('[data-cancel]').onclick = () => { fresh(); view('here'); say.textContent = D.cancelled; $('[data-v=here]').focus(); };
  $('[data-ok]').onclick = () => { $('pre').textContent = JSON.stringify({ sentence: flat(D.sentence), source: flat(D.source) }, null, 2); view('done'); $('h5').focus(); };
  $('[data-back]').onclick = () => { view('cloud'); $('[data-ok]').focus(); };
  $('[data-locate]').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); all('[data-hit]').forEach(h => h.classList.toggle('on', on)); if (on) $('[data-hit]').scrollIntoView({ block: 'nearest' }); };
  fresh();
}
