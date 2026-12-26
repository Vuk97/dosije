/* English pages: explanations of terms on tap, and the filter of the case list. The pages read in full without it. */
(function () {
  'use strict';
  const touch = matchMedia('(hover: none)'), all = [...document.querySelectorAll('a.g')];
  const close = keep => all.forEach(a => a !== keep && a.classList.remove('on'));
  document.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a.g');
    close(a);
    if (a && touch.matches && ev.detail > 0 && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !ev.altKey) { ev.preventDefault(); a.classList.toggle('on'); if (!a.classList.contains('on')) a.blur(); }
    else if (a && touch.matches) a.classList.remove('on');
  });
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    close();
    all.filter(a => a.matches(':hover, :focus')).forEach(a => a.classList.add('off'));
  });
  all.forEach(a => ['mouseleave', 'blur'].forEach(t => a.addEventListener(t, () => a.classList.remove('off'))));

  const form = document.querySelector('.filters');
  if (!form) return;
  const picks = [...form.querySelectorAll('select')], items = [...document.querySelectorAll('.cases li')], count = form.querySelector('[data-count]');
  const query = form.querySelector('[data-search]');
  // Match only the visible English title and labels, never unpublished case data.
  const fold = text => String(text || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim().replace(/\s+/g, ' ');
  const visible = items.map(li => fold([li.querySelector('a')?.textContent, li.querySelector('.src')?.textContent].filter(Boolean).join(' ')));
  function readURL() {
    const url = new URL(location.href);
    for (const s of picks) {
      const v = url.searchParams.get(s.dataset.f);
      s.value = [...s.options].some(o => o.value === v) ? v : '';
    }
    if (query) query.value = url.searchParams.get('q') || '';
  }
  function draw(write = true) {
    const words = fold(query?.value).split(' ').filter(Boolean);
    let n = 0;
    for (let i = 0; i < items.length; i++) {
      const li = items[i];
      li.hidden = !picks.every(s => !s.value || li.dataset[s.dataset.f] === s.value) || !words.every(word => visible[i].includes(word));
      if (!li.hidden) n++;
    }
    count.textContent = n ? `Showing ${n} of ${items.length} cases` : 'No case matches this choice. Clear one of the filters.';
    if (!write) return;
    const next = new URL(location.href);
    for (const s of picks) s.value ? next.searchParams.set(s.dataset.f, s.value) : next.searchParams.delete(s.dataset.f);
    if (query) query.value.trim() ? next.searchParams.set('q', query.value.trim()) : next.searchParams.delete('q');
    if (next.href !== location.href) history.replaceState(null, '', next);
  }
  readURL();
  form.hidden = false;
  form.addEventListener('change', () => draw());
  query?.addEventListener('input', () => draw());
  form.addEventListener('submit', ev => ev.preventDefault());
  form.addEventListener('reset', () => setTimeout(draw));
  window.addEventListener('popstate', () => { readURL(); draw(false); });
  draw();
})();
