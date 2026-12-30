(()=>{const root=document.querySelector('.productviews'),one=s=>root.querySelector(s),tabs=[...root.querySelectorAll('[data-view]')],zoom=one('.zoom'),detail=one('.detailshot');
tabs.forEach((b,i)=>b.addEventListener('click',()=>{
 tabs.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 one('.appshot').hidden=i!==0;detail.hidden=i===0;detail.src=one('.big').src=b.dataset.view;detail.alt=one('.big').alt=b.textContent;
}));
one('.expandview').onclick=one('.bigger').onclick=()=>zoom.showModal();
one('.dismiss').onclick=()=>zoom.close();zoom.onclick=e=>{if(e.target===zoom)zoom.close()};
})();
