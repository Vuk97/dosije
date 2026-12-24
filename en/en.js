/* English pages: explanations of terms on tap, and the filter of the case list. The pages read in full without it. */
(function () {
  'use strict';
  const touch = matchMedia('(hover: none)'), all = [...document.querySelectorAll('a.g')];
  const close = keep => all.forEach(a => a !== keep && a.classList.remove('on'));
  document.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a.g');
    close(a);
    if (a && touch.matches) { ev.preventDefault(); a.classList.toggle('on'); if (!a.classList.contains('on')) a.blur(); }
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
  const url = new URL(location.href);
  for (const s of picks) { const v = url.searchParams.get(s.dataset.f); if ([...s.options].some(o => o.value === v)) s.value = v; }
  function draw() {
    let n = 0;
    for (const li of items) { li.hidden = !picks.every(s => !s.value || li.dataset[s.dataset.f] === s.value); if (!li.hidden) n++; }
    count.textContent = n ? `Showing ${n} of ${items.length} cases` : 'No case matches this choice. Clear one of the filters.';
    const next = new URL(location.href);
    for (const s of picks) s.value ? next.searchParams.set(s.dataset.f, s.value) : next.searchParams.delete(s.dataset.f);
    if (next.href !== location.href) history.replaceState(null, '', next);
  }
  form.hidden = false;
  form.addEventListener('change', draw);
  form.addEventListener('submit', ev => ev.preventDefault());
  form.addEventListener('reset', () => setTimeout(draw));
  draw();
})();
