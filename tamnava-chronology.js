/* Reviewed Tamnava comparison; attributed document statements, never a graph fact. */
(function (host,factory) {
  'use strict';
  const api=factory();
  if (typeof module==='object' && module.exports) module.exports=api;
  else host.DOSIJE_TAMNAVA_CHRONOLOGY=api;
})(typeof globalThis==='object'?globalThis:this,function () {
  'use strict';
  const documents=Object.freeze({
    eps: Object.freeze({ publisherId:'eps', publisher:'ЕПС', documentId:'EPS-annual-report-2015',
      url:'https://www.eps.rs/SiteAssets/Lists/Sitemap/EditForm/izvestajioposlovanju/godisnjiizvestaji/Godisnji%20izvestaj%202015_%20srpski.pdf',
      reportDate:null }),
    isr: Object.freeze({ publisherId:'world-bank', publisher:'Светска банка', documentId:'ISR21857',
      url:'https://documents1.worldbank.org/curated/en/653031468298165857/pdf/Serbia-Floods-Emergency-Recovery-Project-P152018-Implementation-Status-Results-Report-Sequence-02.pdf',
      reportDate:Object.freeze({kind:'archive',day:'2016-01-08'}) }),
    icr: Object.freeze({ publisherId:'world-bank', publisher:'Светска банка', documentId:'ICR00005124',
      url:'https://documents1.worldbank.org/curated/en/421971588713817792/pdf/Serbia-Floods-Emergency-Recovery-Project.pdf',
      reportDate:Object.freeze({kind:'document',day:'2020-04-30'}) })
  });
  const locate=(document,physicalPage,printedPage)=>{
    const {documentId,url}=documents[document];
    return Object.freeze({documentId,physicalPage,printedPage,href:url+'#page='+physicalPage});
  };
  const make=(document,timing,claim,citations,qualification=null)=>Object.freeze({
    document:documents[document], role:'source_attributed_statement', timing:Object.freeze(timing),
    claim,citations:Object.freeze(citations),qualification
  });
  const rows=Object.freeze([
    make('eps',{precision:'day',day:'2015-04-26'},
      'ЕПС наводи да је ванредно испумпавање званично завршено 26. априла 2015. и да је настављено редовно заштитно испумпавање.',
      [locate('eps',25,25)]),
    make('isr',{precision:'quarter',year:2015,quarter:2},
      'Извештај о спровођењу Светске банке наводи други квартал 2015.',
      [locate('isr',2,2),locate('isr',4,4)],
      Object.freeze({kind:'indicator_observation',day:'2015-04-01',citation:locate('isr',4,4),
        note:'За 1. април 2015. индикатор није означен као завршен. То је стање индикатора на тај датум, не датум завршетка.'})),
    make('icr',{precision:'quarter',year:2015,quarter:1},
      'Завршни извештај Светске банке наводи први квартал 2015. (пасус 45(b)).',
      [locate('icr',21,17)])
  ]);
  return Object.freeze({
    kind:'source_timing_comparison', subject:'Завршетак испумпавања на копу Тамнава – Западно поље',
    rows, documentCount:new Set(rows.map(row=>row.document.documentId)).size,
    publisherCount:new Set(rows.map(row=>row.document.publisherId)).size,
    dateResolution:'not_resolved', automaticGraphFacts:0,
    scope:'Датум који наводи ЕПС пада у други квартал, који наводи извештај о спровођењу Светске банке. Завршни извештај Светске банке наводи први квартал. Ово поређење не утврђује јединствен датум, пријем радова, исплату нити одговорност.'
  });
});
