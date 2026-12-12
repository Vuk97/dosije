(function(root){
'use strict';
const key=s=>s.normalize('NFC').replace(/[‐‑‒–−]/gu,'-').replace(/\s*([/-])\s*/gu,'$1').trim();
const valid=s=>typeof s==='string'&&s.length<=96&&/^[\p{L}0-9][\p{L}0-9./_-]*$/u.test(s)&&/[0-9]/.test(s);
const operator=/^\s*(?:broj|број)\s*:/iu;
function parse(query){
 if(typeof query!=='string'||!operator.test(query))return null;
 if(query.length>120||/[\r\n]/u.test(query))return {state:'invalid',query};
 const rest=query.replace(operator,'');
 const number=key(rest);
 return valid(number)?{state:'valid',query,number}:{state:'invalid',query};
}
function create({sources,context,owner,current}={}){
 return Object.freeze({query(query){
  const parsed=parse(query);
  if(!parsed||parsed.state!=='valid')return parsed;
  try{
   const active=owner||root.DOSIJE_EVIDENCE_HISTORY_OUTCOME;
   if(typeof active?.hasNativeNumberKzk!=='function')return {state:'unavailable',query};
   if(!active.hasNativeNumberKzk(parsed.number))return {state:'no-match-in-reviewed-index',query};
   const now=typeof current==='function'?current():{sources,context};
   const m=active.nativeNumbersForKzk?.({...now,number:parsed.number});
   if(m?.automaticGraphFacts!==0)return {state:'unavailable',query};
   if(m.state==='no-match-in-reviewed-index')return {state:m.state,query};
   if(m.state==='ambiguous-or-held')return {state:Array.isArray(now?.sources)&&now.context?m.state:'unavailable',query};
   const row=m.record;
   if(m.state!=='exact'||row?.role!=='exact-native-document-number'||row.automaticGraphFacts!==0||
      row.nativeNumber!==parsed.number||typeof row.sourceId!=='string'||!row.sourceId)return {state:'unavailable',query};
   return {state:'exact',query,nativeNumber:row.nativeNumber,href:'#/izvori?source='+encodeURIComponent(row.sourceId),automaticGraphFacts:0};
  }catch{return {state:'unavailable',query};}
 }});
}
const api=Object.freeze({parse,create});
if(typeof module==='object'&&module.exports)module.exports=api;else root.DOSIJE_DOCUMENT_NUMBER_LOOKUP=api;
})(typeof window==='undefined'?globalThis:window);
