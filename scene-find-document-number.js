/* Detached projection of owner-resolved exact document numbers into Find. */
((w)=>{
 'use strict';
 const string=x=>typeof x==='string'&&x.trim().length>0;
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const route=/^#\/izvori\?source=(?:s|source)-[A-Za-z0-9_-]+$/;
 const help='<span class="find-document-number-help">За тачан број документа унесите <kbd>broj:</kbd> па цео број, нпр. <kbd>broj: 5/0-02-62/2017-3</kbd>.</span>';
 const library='<a class="text-link" href="#/izvori">Библиотека извора</a>';
 function render(result,normalHtml=''){
  const fallback={html:normalHtml,status:null};
  // Non-number queries retain the ordinary Find result, including its original empty copy.
  if(!result||result.status==='not-applicable')return fallback;
  if(result.status==='invalid'||result.status==='unavailable'){
   if(result.record!==undefined)return fallback;
   const invalid=result.status==='invalid';
   const status=invalid?'Унесите важећи цео број документа.':'Претрага прегледаних бројева тренутно није доступна.';
   return {html:'<div class="find-document-number-message"><p>'+status+'</p>'+(invalid?'<p>'+help+'</p>':'<p>Тачно подударање није проверено.</p>')+
    library+'</div>',status};
  }
  if(!string(result.number)||!['exact','unmatched','ambiguous'].includes(result.status))return fallback;
  const number=escape(result.number);
  if(result.status==='exact'){
   const r=result.record;
   if(!r||!string(r.href)||!route.test(r.href)||!string(r.title)||!string(r.publisher))return fallback;
   return {html:'<a class="search-result" data-find-exact-document href="'+escape(r.href)+'"><div><strong>'+number+
    '</strong><small>'+escape(r.title)+' · '+escape(r.publisher)+'</small></div></a>',
    status:'Један тачан запис по броју документа.'};
  }
  if(result.record!==undefined)return fallback;
  const ambiguous=result.status==='ambiguous';
  const status=ambiguous?'Број није једнозначан у прегледаним записима.':'Нема тачног подударања у прегледаним бројевима.';
  const next=ambiguous?'Додајте назив органа у обичну претрагу или проверите записе у библиотеци извора.':
   'Проверите косе црте и цртице. Ово не значи да документ не постоји.';
  return {html:'<div class="find-document-number-message"><p>'+status+' <strong>'+number+'</strong></p><p>'+next+
   '</p><a class="text-link" href="#/izvori">Библиотека извора</a></div>',status};
 }
 w.DOSIJE_FIND_DOCUMENT_NUMBER=Object.freeze({render,help});
})(typeof window==='undefined'?globalThis:window);
