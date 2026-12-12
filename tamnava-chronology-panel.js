/* Standalone comparison. The host supplies the already verified comparison pair and complete loaded sources. */
(function (host,factory) {
  'use strict';
  if (typeof module==='object' && module.exports) module.exports=factory(require('./tamnava-chronology.js'));
  else host.DOSIJE_TAMNAVA_CHRONOLOGY_PANEL=factory(host.DOSIJE_TAMNAVA_CHRONOLOGY);
})(typeof globalThis==='object'?globalThis:this,function (data) {
  'use strict';
  const identityByUrl=value=>{
    if (typeof value!=='string') return '';
    try {
      const u=new URL(value);
      if (!['http:','https:'].includes(u.protocol)||u.username||u.password) return '';
      const path=decodeURIComponent(u.pathname).toLowerCase();
      const host=u.hostname.toLowerCase().replace(/^www\./,'');
      if (host==='eps.rs' && /(?:\/godisnjiizvestaji\/godisnji izvestaj 2015_ srpski|\/yearreports\/godisnji izvestaj 2015 english final)\.pdf\/?$/.test(path)) return 'EPS-annual-report-2015';
      if (['documents1.worldbank.org','documents.worldbank.org'].includes(host)) {
        if (/(?:^|\/)653031468298165857(?:\/|$)/.test(path)) return 'ISR21857';
        if (/(?:^|\/)421971588713817792(?:\/|$)/.test(path)) return 'ICR00005124';
      }
    } catch { return ''; }
    return '';
  };
  function hasAmbiguity(sources) {
    const seen=new Set(), identityById=new Map();
    for (const source of sources) {
      const urlIdentity=identityByUrl(source?.url);
      const identity=typeof source?.documentId==='string' ? source.documentId : '';
      const explicit=data.rows.some(row=>row.document.documentId===identity) ? identity : '';
      if (typeof source?.id==='string') {
        const known=identityById.get(source.id);
        if (identityById.has(source.id)&&(known||explicit||urlIdentity)) return true;
        identityById.set(source.id,explicit||urlIdentity);
      }
      if (!explicit&&!urlIdentity) continue;
      if ((explicit && explicit!==urlIdentity) || seen.has(urlIdentity)) return true;
      seen.add(urlIdentity);
    }
    return false;
  }
  const dayLabel=day=>{
    const [year,month,date]=day.split('-');
    return [Number(date),Number(month),year].join('.')+'.';
  };
  const pair=Object.freeze(['source-f457e731c389284266aa','source-0beb0311302ee132482e']);
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const time=day=>'<time datetime="'+escape(day)+'">'+escape(dayLabel(day))+'</time>';
  function renderComparison({pairIds,registrySources}={}) {
    if (!data||!Array.isArray(pairIds)||pairIds.length!==2||!pair.every(id=>pairIds.includes(id))||
        !Array.isArray(registrySources)||pair.some(id=>registrySources.filter(row=>row?.id===id).length!==1)||
        hasAmbiguity(registrySources)) return '';
    const heading='Тамнава – Западно поље: шта извори наводе о завршетку испумпавања';
    const rows=data.rows.map(row=>{
      const {timing}=row;
      const period=timing.precision==='day'?time(timing.day):escape((timing.quarter===1?'I':'II')+' квартал '+timing.year+'.');
      const reportDate=row.document.reportDate;
      const meta='tamnava-chronology__metadata';
      const when=reportDate?'<p class="'+meta+'">'+(reportDate.kind==='archive'?'Извештај архивиран: ':'Датум документа: ')+time(reportDate.day)+'</p>':'';
      const status=row.qualification?'<p class="'+meta+'">'+escape(row.qualification.note)+'</p>':'';
      const refs=row.citations.map(ref=>{
        const label=row.document.publisher+' · '+(row.document.publisherId==='eps'?'Годишњи извештај за 2015.':ref.documentId)+', PDF стр. '+ref.physicalPage+
          (ref.physicalPage!==ref.printedPage?' (штампана стр. '+ref.printedPage+')':'');
        return '<li><a href="'+escape(ref.href)+'">'+escape(label)+'</a></li>';
      }).join('');
      return '<li><h3>'+escape(row.document.publisher)+' · '+period+'</h3><p>'+escape(row.claim)+'</p>'+when+status+
        '<ul class="tamnava-chronology__citations">'+refs+'</ul></li>';
    }).join('');
    return '<section class="tamnava-chronology" aria-label="'+escape(heading)+'"><h2>'+escape(heading)+'</h2>'+
      '<p>Три документа, два издавача. Два извештаја Светске банке потичу од истог издавача.</p>'+
      '<p>'+escape(data.scope)+'</p><ul>'+rows+'</ul></section>';
  }
  return Object.freeze({renderComparison});
});
