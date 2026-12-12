/* Presentation only. The exact reviewed owner model authorizes every source. */
((w) => {
  'use strict';
  const status = Object.freeze({
    verified: 'Проверено у извору',
    reported: 'Навод извора',
    open: 'Није утврђено',
    held: 'Приказ задржан',
    next: 'Следећи документ'
  });
  const visibleStages = new Set(['verified', 'reported']);
  const neutralHold = 'Тачан обухват и прегледани извори нису потврђени за приказ.';
  const escape = (s) => s.replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const str = (v) => typeof v === 'string' && v.trim() ? escape(v) : '';
  const exactPdfs=Object.freeze({
    '#/izvori?source=source-c78aa644990b05deb0a8':'https://www.mfin.gov.rs//upload/media/tl0D41_6981be510cbb7.pdf',
    '#/izvori?source=source-736a1ceb0ed78e2c7b2e':'https://www.mfin.gov.rs//upload/media/zLUI4w_698ae893c9c70.pdf'
  });
  function src(s,id) {
    if (!s || typeof s.href !== 'string' || !str(s.label) || !str(s.locator)) return '';
    if (!/^#\/izvori\?source=(?:source|s)-[A-Za-z0-9_-]+$/.test(s.href)) return '';
    let originals='';
    const pinned=exactPdfs[s.href], rows=s.originalPages;
    if(pinned&&Array.isArray(rows)&&rows.length<=2&&rows.every(p=>p?.url===pinned&&(p.page===1||p.page===6))&&new Set(rows.map(p=>p.page)).size===rows.length){
     originals=rows.map(p=>'<a class="evidence-chain-original" href="'+escape(pinned+'#page='+p.page)+'" target="_blank" rel="noopener noreferrer">Оригинални PDF · страна '+p.page+'</a>').join(' ');
    }
    return '<li><a href="' + escape(s.href) + '" aria-describedby="'+id+'">'+str(s.label)+'</a><small id="'+id+'">'+str(s.locator)+'</small>'+originals+'</li>';
  }
  function budget(step,slot) {
    if (!step || !Object.hasOwn(status, step.state) || !str(step.label)) return null;
    if (!visibleStages.has(step.state)) {
      if (Array.isArray(step.sources) && step.sources.length) return null;
      return [];
    }
    if (!Array.isArray(step.sources) || !step.sources.length) return null;
    const projected = step.sources.map((s,i)=>src(s,slot+'-'+i));
    if (projected.some(s => !s) || new Set(step.sources.map(s => s.href)).size !== projected.length) return null;
    return projected;
  }
  function render(model, _options={}, mode='summaries') {
    if (!model || model.automaticGraphFacts !== 0 || mode !== 'summaries' || !Array.isArray(model.chains)) {
      return '<p role="status">'+neutralHold+'</p>';
    }
    if (!model.chains.length) return '<p role="status">Нема квалификованих трагова у овом избору.</p>';
    const ids = new Map();
    model.chains.forEach(chain => ids.set(chain?.id, (ids.get(chain?.id) || 0) + 1));
    return '<div class="evidence-chain-grid">'+model.chains.map((chain,card) => {
      if (!chain || (chain.automaticGraphFacts !== undefined && chain.automaticGraphFacts !== 0) || !str(chain.id) ||
          !str(chain.title) || ids.get(chain.id) !== 1 || !Array.isArray(chain.steps) || !chain.steps.length) {
        return '<p role="status">'+neutralHold+'</p>';
      }
      const all = chain.steps.map((step,i)=>budget(step,'evidence-chain-receipt-'+card+'-'+i));
      if (all.some(x=>x===null) || chain.steps.some(s=>s.state==='held')) {
        return '<article class="evidence-chain-card"><h3>'+str(chain.title)+'</h3><p role="status">'+neutralHold+'</p></article>';
      }
      return '<details class="evidence-chain-card"'+(model.chains.length===1?' open':'')+'><summary>'+str(chain.title)+'</summary><ol class="evidence-chain-walk">'+chain.steps.map((step,i) => {
        const links = all[i];
        return '<li data-chain-state="'+escape(step.state)+'"><h4>'+str(step.label)+'</h4><span class="evidence-chain-status">'+status[step.state]+'</span>'+
          (str(step.limit) ? '<p>'+str(step.limit)+'</p>' : '')+
          (links.length ? '<ul class="evidence-chain-source-list">'+links.join('')+'</ul>' : '')+'</li>';
      }).join('')+'</ol></details>';
    }).join('')+'</div>';
  }
  w.DOSIJE_EVIDENCE_CHAIN_SCENE=Object.freeze({render});
})(typeof window==='undefined'?globalThis:window);
