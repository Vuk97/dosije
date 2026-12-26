(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const styles = `.office-explorer{margin:1.5rem 0;padding:clamp(1rem,3vw,2rem);background:#eef2e8;border:1px solid #abbcac;color:#203b34}.office-explorer h2{margin:.3rem 0;font-size:clamp(1.4rem,2.5vw,2rem)}.office-explorer>p{max-width:75ch;line-height:1.5}.office-controls{display:flex;flex-wrap:wrap;gap:.75rem;align-items:end;margin:1rem 0}.office-controls label{display:grid;gap:.3rem;font-weight:700;font-size:.8rem}.office-controls select,.office-controls input,.office-controls button,.office-pagination button{min-height:2.6rem;padding:.5rem;border:1px solid #688778;background:#fff;color:#173d30;font:inherit}.office-controls select{max-width:min(36rem,90vw)}.office-controls button,.office-pagination button{cursor:pointer;background:#284d3e;color:#fff;font-weight:700}.office-controls button:disabled,.office-pagination button:disabled{opacity:.5;cursor:default}.office-results{display:grid;gap:1.2rem}.office-group h3{margin:0 0 .3rem}.office-group>p{margin:.2rem 0 .6rem;color:#496158;font-size:.85rem}.office-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem}.office-record{padding:.8rem;background:#fff;border-left:3px solid #688d77;overflow-wrap:anywhere}.office-record h4{margin:0 0 .35rem;font-size:1rem}.office-record p{margin:.25rem 0;font-size:.84rem;line-height:1.45}.office-record small{display:block;margin-top:.4rem;color:#4e6259;line-height:1.4}.office-record a{color:#164e3b;text-decoration:underline}.office-pagination{display:flex;align-items:center;flex-wrap:wrap;gap:.6rem;margin-top:.65rem;font-size:.82rem}.office-explorer :focus-visible{outline:3px solid #bd7624;outline-offset:2px}.office-error{color:#8a241c;font-weight:700}@media(max-width:700px){.office-list{grid-template-columns:1fr}.office-controls label{width:100%}.office-controls select,.office-controls input{max-width:100%;width:100%}}`;
  if (typeof document !== 'undefined' && !document.getElementById('office-explorer-style')) {
    const style = document.createElement('style');
    style.id = 'office-explorer-style'; style.textContent = styles; document.head.append(style);
  }

  function safeSource(source) {
    try {
      const url = new URL(source.url);
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      return `<a href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">${escape(source.title || source.publisher || 'Извор')} ↗</a>`;
    } catch { return ''; }
  }

  function mount(root, data, options = {}) {
    if (!root || !Array.isArray(data?.relations) || !Array.isArray(data?.sources) || !window.DosijeOfficeDimensions) throw new TypeError('Потребни су елемент, подаци и модул за период функција.');
    const sources = new Map(data.sources.map(source => [source.id, source]));
    const roles = data.relations.filter(r => r.id?.startsWith('registry-role-') && r.metadata?.relationshipType === 'APPOINTMENT');
    const authorities = [...new Set(roles.map(r => r.metadata.appointingAuthorityName).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'sr'));
    // Missing field is a separate retrieval option, never an authority name.
    const missing = roles.filter(r => r.metadata.appointingAuthorityName == null || r.metadata.appointingAuthorityName === '');
    let missingAuthority = '__missing_authority__';
    while (authorities.includes(missingAuthority)) missingAuthority += '_';
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    let day = options.day || today, authority = '', result, error = '', pages = {withinRecordedBounds:0, uncertain:0};
    const pageSize = 12;
    function calculate() {
      try { result = authority === missingAuthority ? window.DosijeOfficeDimensions.select(missing, day, null) : window.DosijeOfficeDimensions.select(roles, day, authority || null); error = ''; }
      catch { result = {withinRecordedBounds:[], uncertain:[]}; error = 'Унеси исправан датум.'; }
    }
    function record(r) {
      const name = escape(r.fromName || 'Име није наведено');
      const person = /^[\w-]+$/.test(r.from || '') ? `<a href="#/osoba/${escape(r.from)}">${name}</a>` : name;
      const links = (r.sourceIds || []).map(id => sources.get(id)).filter(Boolean).map(safeSource).filter(Boolean).join(' · ');
      return `<article class="office-record"><h4>${person}</h4><p>${escape(r.label || 'Функција није наведена')} · ${escape(r.toName || 'Орган није наведен')}</p><p>Период у извору: ${escape(r.period || 'није наведен')}</p><p>Орган именовања: ${escape(r.metadata.appointingAuthorityName || 'није наведен')}</p><small>${links || 'Веза ка извору није доступна.'}${r.evidenceLocator ? ` · ${escape(r.evidenceLocator)}` : ''}${r.asOf ? ` · приказ преузет ${escape(r.asOf)}` : ''}</small></article>`;
    }
    function group(key, title, explanation) {
      const rows = result[key], totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
      pages[key] = Math.min(pages[key], totalPages-1);
      const slice = rows.slice(pages[key]*pageSize, (pages[key]+1)*pageSize);
      return `<section class="office-group"><h3>${title} · ${rows.length.toLocaleString('sr-RS')}</h3><p>${explanation}</p>${slice.length ? `<div class="office-list">${slice.map(record).join('')}</div><div class="office-pagination"><button type="button" data-office-page="${key}" data-step="-1" ${pages[key] === 0 ? 'disabled' : ''}>Претходна страна</button><span>Страна ${pages[key]+1} / ${totalPages}</span><button type="button" data-office-page="${key}" data-step="1" ${pages[key] >= totalPages-1 ? 'disabled' : ''}>Следећа страна</button></div>` : '<p>Нема записа у овом избору.</p>'}</section>`;
    }
    function render() {
      root.innerHTML = `<section class="office-explorer" aria-label="Функције по датуму"><span>РЕГИСТАР ФУНКЦИЈА</span><h2>Ко је обављао функцију на изабрани дан?</h2><p>Претрага обухвата преузете записе из огледала регистра. Датуми и органи именовања су приказани онако како су забележени. Увоз није потпун, а огледало није независна потврда тренутног мандата.</p><form class="office-controls"><label>Датум<input type="date" name="day" required value="${escape(day)}"></label><label>Орган именовања<select name="authority"><option value="">Сви органи, укључујући ненаведене</option><option value="${escape(missingAuthority)}" ${authority === missingAuthority ? 'selected' : ''}>Само орган именовања није наведен</option>${authorities.map(a => `<option value="${escape(a)}" ${a === authority ? 'selected' : ''}>${escape(a)}</option>`).join('')}</select></label><button type="submit">Прикажи</button></form>${error ? `<p class="office-error" role="alert">${error}</p>` : `<div class="office-results" aria-live="polite">${group('withinRecordedBounds','Према забележеном периоду','Изабрани дан је унутар оба наведена датума. Ово је приказ податка из извора, не независна провера мандата.')}${group('uncertain','Непотпун или непрецизан период','Запис може обухватати изабрани дан, али недостаје датум или његова прецизност није довољна. Отворен крај не потврђује садашњу функцију.')}</div>`}</section>`;
    }
    function submit(event) {
      if (!event.target.matches('.office-controls')) return;
      event.preventDefault(); day = event.target.elements.day.value; authority = event.target.elements.authority.value;
      pages = {withinRecordedBounds:0, uncertain:0}; calculate(); render();
    }
    function click(event) {
      const button = event.target.closest('[data-office-page]');
      if (!button || !root.contains(button) || button.disabled) return;
      const key = button.dataset.officePage;
      if (!Object.hasOwn(pages, key)) return;
      pages[key] = Math.max(0, pages[key] + Number(button.dataset.step)); render();
      const heading = root.querySelector(`[data-office-page="${key}"]`)?.closest('.office-group')?.querySelector('.office-record h4');
      if (heading) { heading.tabIndex = -1; heading.focus(); }
    }
    root.addEventListener('submit', submit); root.addEventListener('click', click);
    calculate(); render();
    return () => { root.removeEventListener('submit', submit); root.removeEventListener('click', click); root.innerHTML = ''; };
  }
  window.DOSIJE_OFFICE_SCENE = Object.freeze({mount});
})();
