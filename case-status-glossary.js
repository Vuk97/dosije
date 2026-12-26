/* Definitions translated from data/en/_glossary.json; only the seven supported
   terms requested in the Serbian case-status glossary. No new case facts. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_CASE_STATUS_GLOSSARY = api;
})(typeof window === 'object' ? window : globalThis, function() {
  'use strict';
  // JSON table shared verbatim by the static Serbian renderer.
  const TERMS = [
    {"key":"detention","forms":["притвор","притвора","притвору","притвором","притворе","притворима"],"text":"Притвор је лишење слободе које одређује суд пре или током суђења, а није казна нити утврђивање кривице."},
    {"key":"custody","forms":["задржавање","задржавања","задржавању","задржавањем"],"text":"Задржавање осумњиченог до 48 часова могуће је без судске одлуке, а за дуже лишење слободе потребна је одлука суда."},
    {"key":"preinv","forms":["предистражни поступак","предистражног поступка","предистражном поступку","предистражним поступком","предистражне поступке"],"text":"Предистражни поступак обухвата прве провере тужилаштва, пре отварања формалне истраге."},
    {"key":"indictment","forms":["оптужница","оптужнице","оптужници","оптужницу","оптужницом","оптужницама"],"text":"Оптужница је формална оптужба тужилаштва коју суд мора да потврди пре суђења, а није утврђивање кривице."},
    {"key":"first","forms":["првостепено","првостепени","првостепена","првостепену","првостепене","првостепеном","првостепеног","првостепених","првостепеним","првостепеној"],"text":"Одлука суда у првом степену још може бити измењена или укинута по жалби, па није правноснажна."},
    {"key":"final","forms":["правноснажно","правноснажни","правноснажна","правноснажне","правноснажну","правноснажном","правноснажног","правноснажних","правноснажним","правноснажној","правноснажност","правноснажности","правоснажно","правоснажни","правоснажна","правоснажне","правоснажну","правоснажном","правоснажног","правоснажних","правоснажним","правоснажној","правоснажност","правоснажности"],"text":"Правноснажна одлука више не може бити побијана редовном жалбом, већ остају само ванредни правни лекови."},
    {"key":"plea","forms":["споразум о признању кривице","споразума о признању кривице","споразуму о признању кривице","споразумом о признању кривице"],"exactLabels":["споразум о признању"],"text":"Споразумом о признању кривице окривљени признаје кривицу и прихвата договорену казну, а споразум мора да потврди суд."}
  ];
  const latin = {'а':'a','б':'b','в':'v','г':'g','д':'d','ђ':'đ','е':'e','ж':'ž','з':'z','и':'i','ј':'j','к':'k','л':'l','љ':'lj','м':'m','н':'n','њ':'nj','о':'o','п':'p','р':'r','с':'s','т':'t','ћ':'ć','у':'u','ф':'f','х':'h','ц':'c','ч':'č','џ':'dž','ш':'š'};
  const forms = values => values.flatMap(s => [s, [...s].map(c=>latin[c]||c).join('')]);
  const normalize = s => s.normalize('NFC').toLowerCase().replace(/[ \t\r\n\u00a0]+/g,' ').replace(/^ +| +$/g,'');
  const word = /[\p{L}\p{M}\p{N}_]/u;
  const first = (s, term) => {
    for (let at=s.indexOf(term); at!==-1; at=s.indexOf(term,at+1)) {
      const before=[...s.slice(0,at)].at(-1), after=[...s.slice(at+term.length)][0];
      if (!(before&&word.test(before)) && !(after&&word.test(after))) return at;
    }
    return -1;
  };
  const lookup = label => {
    if (typeof label !== 'string') return [];
    const s=normalize(label);
    return TERMS.map(r => {
      const sites=forms(r.forms).map(term=>first(s,term)).filter(i=>i>=0);
      if (forms(r.exactLabels||[]).includes(s)) sites.push(0);
      return sites.length ? {key:r.key,text:r.text,at:Math.min(...sites)} : null;
    }).filter(Boolean).sort((a,b)=>a.at-b.at).map(({key,text})=>({key,text}));
  };
  const escape = value => value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const render = label => lookup(label).map(r=>`<p class="case-status-glossary">Појам: ${escape(r.text)}</p>`).join('');
  const renderInline = label => lookup(label).map(r=>`<br><span class="muted case-status-glossary">Појам: ${escape(r.text)}</span>`).join('');
  return {lookup,render,renderInline};
});
