// Diagrams, picture dialog, folds opened by links. Shared by zh.html and index.html.
{
  const pick = (s, k) => {
    s.querySelectorAll('.nd').forEach(n => { const on = n.dataset.k === k; n.classList.toggle('on', on); n.setAttribute('aria-pressed', on); });
    s.querySelectorAll('.pn details').forEach(d => { d.open = d.id === s.dataset.g + '-' + k; });
  };
  const small = matchMedia('(max-width:900px)');
  document.querySelectorAll('.sys').forEach(s => {
    pick(s, s.querySelector('.pn details[open]').id.split('-')[1]);
    s.querySelectorAll('.nd').forEach(n => {
      n.onclick = () => pick(s, n.dataset.k);
      n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(s, n.dataset.k); } };
    });
    // On a wide screen the panel follows the diagram, so its heading is not a control of its own.
    const heads = s.querySelectorAll('.pn summary'), set = () => heads.forEach(m => { m.tabIndex = small.matches ? 0 : -1; });
    heads.forEach(m => m.addEventListener('click', e => { if (!small.matches) e.preventDefault(); }));
    small.addEventListener('change', set); set();
  });

  const dlg = document.getElementById('dlg'), show = k => {
    const t = document.getElementById('d-' + k); if (!t) return;
    document.getElementById('dlg-t').textContent = t.dataset.title;
    document.getElementById('dlg-b').replaceChildren(t.content.cloneNode(true)); document.querySelectorAll('#dlg-b img').forEach(i => { i.alt = t.dataset.title; }); dlg.showModal();
    const box = document.getElementById('dlg-b'); box.scrollLeft = box.scrollWidth > box.clientWidth ? box.scrollWidth * .285 : 0; // on a phone, start at the letter and source, not at the list
  };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) show(o.dataset.open);
    if (e.target.closest('[data-close]') || e.target === dlg) dlg.close();
  });

  // A link to something inside a closed fold opens the fold first.
  const reveal = hash => {
    const el = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1))); if (!el) return;
    let shut = false; for (let d = el; d; d = d.parentElement) if (d.tagName === 'DETAILS' && !d.open) { d.open = true; shut = true; }
    if (shut) el.scrollIntoView();
  };
  addEventListener('hashchange', () => reveal(location.hash)); reveal(location.hash);
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) reveal(a.hash); });
  // The other language opens at the same place.
  document.querySelectorAll('a[hreflang], nav .lang').forEach(lang => {
    const to = lang.getAttribute('href').split('#')[0];
    const setLink = () => { lang.href = to + location.hash; };
    setLink();
    addEventListener('hashchange', setLink);
    lang.addEventListener('click', setLink);
  });
}
