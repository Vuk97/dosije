(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const url = v => {try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}};
  const units = {percent:'%', 'EUR billion':'милијарди EUR', procedures:'поступака'};
  const number = v => Number.isFinite(v) ? new Intl.NumberFormat('sr-RS',{maximumFractionDigits:2}).format(v) : 'непознато';
  const source = v => {
    const s=v?.matchedSource, href=url(s?.url);
    if(!href)return '<p>Извор није једнозначно повезан.</p>';
    let original=href; if(Number.isInteger(v.physicalPdfPage)&&v.physicalPdfPage>0){const pageUrl=new URL(href);pageUrl.hash='page='+v.physicalPdfPage;original=pageUrl.href;}
    let internal='';try{internal='<a href="#/izvori?source='+esc(encodeURIComponent(s.id))+'">Запис извора</a> · ';}catch{}
    return '<p>'+internal+'<a href="'+esc(original)+'" target="_blank" rel="noopener noreferrer">'+esc(s.publisher||s.title||'Оригинални извор')+' ↗</a> · PDF страна '+esc(v.physicalPdfPage??'непозната')+'; штампана страна '+esc(v.printedPage??'непозната')+'</p>';
  };
  function render(model) {
    const context = model || {};
    if(model?.status!=='resolved'||model.automaticGraphFacts!==0||!Array.isArray(model.metrics))return '';
    return '<section class="source-institutional-context" aria-label="Институционални показатељи јавних набавки"><h2>Јавне набавке: шта извештаји мере</h2><p>Година податка није година објаве извештаја. Ово су пријављене вредности, не налази о појединачном предмету или актеру.</p><p>'+esc(context.qualification||'Поређење институционалних извештаја није доказ индивидуалне одговорности.')+'</p>'+model.metrics.map(m=>'<article><h3>'+esc(m.label)+'</h3><p><strong>Обухват показатеља:</strong> '+esc(m.populationScope||'Није потврђен у овом издвојеном прегледу.')+'</p><p><strong>Ограничење:</strong> '+esc(m.caveat)+'</p>'+(Array.isArray(m.values)&&m.values.length ? '<ul>'+m.values.map(v=>'<li><strong>Година податка '+esc(v.year)+': '+number(v.value)+' '+esc(units[m.unit]||m.unit)+'</strong> · пријављена вредност'+source(v)+'</li>').join('')+'</ul>' : '<p role="status">Поређење није приказано: '+esc(m.pairReason||'Веза ка изворима или поља податка нису потврђени.')+'</p>')+'<p>Методолошка упоредивост није независно утврђена; разлика, тренд и стопа промене се не израчунавају.</p>'+(m.unit==='percent'?'<p>Основни број поступака (именилац процента) није наведен у овом издвојеном прегледу.</p>':'')+(m.supportingReport?'<details><summary>Пратећи извештај и циљ нису нова независна провера</summary><p>Пријављено за 2025: '+number(m.supportingReport.actual)+'; циљ за 2025: '+number(m.supportingReport.target)+'. Циљ није остварени резултат.</p>'+source(m.supportingReport)+'</details>':m.supportingReportStatus==='UNRESOLVED'?'<p role="status">Пратећи извештај није приказан јер веза ка његовом извору није потврђена.</p>':'')+'</article>').join('')+'<p><strong>Обухват прегледа:</strong> '+esc(context.reviewScope||'Није наведен')+'</p><p>Прегледано: '+esc(context.reviewedAt||'непознато')+'. Нема аутоматских веза ка предметима или актерима.</p></section>';
  }
  window.DOSIJE_PROCUREMENT_SCENE=Object.freeze({render});
})();
