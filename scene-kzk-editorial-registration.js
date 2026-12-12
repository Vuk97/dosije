// A bounded editorial comparison of two mentions, not an entity join.
((w)=>{
  'use strict';
  const current=Object.freeze({id:'source-b117e39954bc88ea200b',url:'https://kzk.gov.rs/kzk/wp-content/uploads/2020/08/03-07-2020-460-Baynunah-Agriculture.pdf',title:'KZK: rešenje 6/0-02-460/2020-4',publisher:'Komisija za zaštitu konkurencije',kind:'document'});
  const older=Object.freeze({id:'source-1ae27efd61e693eec4f7',url:'https://kzk.gov.rs/kzk/wp-content/uploads/2018/11/722-Al-Dahra-PKB.pdf',title:'KZK: rešenje 6/0-02-722/2018-7 (Al Dahra – PKB), javna redigovana verzija',publisher:'Komisija za zaštitu konkurencije Republike Srbije',kind:'document'});
  const olderRights='Kratak pripisani bibliografski opis i link ka redigovanoj objavi izdavača; bez prenosa teksta ili priloga.';
  const absKey=value=>{
    try{
      if(typeof value!=='string')return '';
      const url=new URL(value), host=url.hostname.toLowerCase().replace(/\.+$/,'').replace(/^www\./,'');
      if(!['https:','http:'].includes(url.protocol)||host!=='kzk.gov.rs')return '';
      return decodeURIComponent(url.pathname).toLowerCase().replace(/\/+$/,'');
    }catch{return '';}
  };
  const unique=(rows,pin,id,key)=>{
    const wanted=absKey(pin.url);
    let match=null;
    for(const row of rows){
      if(!row||!(row[id]===pin.id||absKey(row[key])===wanted))continue;
      if(match||row[id]!==pin.id||row[key]!==pin.url)return null;
      match=row;
    }
    return match;
  };
  const sameFields=(row,pin)=>row&&Object.keys(pin).every(key=>Object.hasOwn(row,key)&&row[key]===pin[key]);
  const olderRole=row=>
    sameFields(row,{sourceId:older.id,sourceUrl:older.url,title:older.title,publisher:older.publisher,
      authorInstitution:older.publisher,sourceRepresentation:'issuer-published-redacted-act',sourceDate:'2018-11-02',
      dateKind:'act-date-not-verified-publication',kind:'official-act-bibliography',metadataOnly:true,publicNarrative:false,
      publicRaw:false,publicSummary:null,rights:olderRights})&&
    ['caseIds','actorIds','questionIds'].every(key=>Array.isArray(row[key])&&row[key].length===0);
  const projection=Object.freeze({
    kind:'EDITORIAL_COMPARISON_OF_PRINTED_REGISTRATION_NUMBER',issuer:'Комисија за заштиту конкуренције',
    sourceId:current.id,targetId:older.id,registrationNumber:'21372536',
    comparedMentions:Object.freeze([
      Object.freeze({sourceId:current.id,physicalPage:3}),
      Object.freeze({sourceId:older.id,physicalPage:2})
    ]),
    dateConflict:Object.freeze({sourceId:current.id,physicalPage:1,headerDate:'2020-07-03',textDate:'2020-06-26',resolution:'UNRESOLVED'}),
    actorIdentity:'NOT_ESTABLISHED',automaticGraphFacts:0
  });
  function select({sourceId,sources,metadata=w.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA}={}){
    try{
      if(sourceId!==current.id||!Array.isArray(sources)||!Array.isArray(metadata))return null;
      if(![current,older].every(pin=>sameFields(unique(sources,pin,'id','url'),pin)))return null;
      if(!olderRole(unique(metadata,older,'sourceId','sourceUrl')))return null;
      const result=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:older.id,sources,metadata});
      if(result?.automaticGraphFacts!==0||result.unresolvedCount!==0||!Array.isArray(result.records)||result.records.length!==1||
        !olderRole(result.records[0]))return null;
      return projection;
    }catch{return null;}
  }
  function render(input){
    const p=select(input);if(!p)return '';
    return '<section aria-label="Уредничко поређење два акта Комисије" data-kzk-editorial-registration><h2>Исти уписани број у два акта Комисије</h2>'+
      '<p>На физичкој страни '+p.comparedMentions[0].physicalPage+' акта из 2020. и физичкој страни '+p.comparedMentions[1].physicalPage+' јавне редиговане верзије акта из 2018. за Al Dahra Srbija d.o.o. наведен је матични број <strong>'+p.registrationNumber+'</strong>. <a href="#/izvori?source='+p.targetId+'">Отвори јавну редиговану верзију акта из 2018.</a></p>'+
      '<p>На физичкој страни 1 акта из 2020. у заглављу је 3. јул 2020, а у тексту се наводи 26. јун 2020. Овде нису изједначени нити је утврђен датум објаве.</p>'+
      '<p>Ово је уредничко поређење навода у документима, не потврда садашњег идентитета, седишта, власништва или правног стања.</p></section>';
  }
  w.DOSIJE_KZK_EDITORIAL_REGISTRATION=Object.freeze({select,render});
})(typeof window!=='undefined'?window:globalThis);
