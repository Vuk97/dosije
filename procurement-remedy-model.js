(()=>{'use strict';
const safe=v=>{try{const u=new URL(v);return typeof v==='string'&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
function selectForSource({sourceId,sources,context}={}){
 const out={status:'unresolved',observations:[],automaticGraphFacts:0};
 if(typeof sourceId!=='string'||!sourceId||!Array.isArray(sources)||context?.schema!=='dosije.public.qualified-institutional-facts.v1'||!Array.isArray(context.facts)||context.questionBindings?.length)return out;
 const selected=sources.filter(s=>s?.id===sourceId);if(selected.length!==1||!safe(selected[0].url))return out;
 const facts=context.facts.filter(f=>f?.sourceUrl===selected[0].url);
 if(!facts.length){out.status='not-applicable';return out;}
 if(facts.length!==1)return out;
 const f=facts[0];if(sources.filter(s=>s?.url===f.sourceUrl).length!==1||sources.some(s=>s?.id===f.sourceId&&s.url!==f.sourceUrl)||typeof f.sourceId!=='string'||!f.sourceId)return out;
 if(f.metric!=='partially-or-fully-annulled-rights-protection-cases'||f.unit!=='cases'||f.valueKind!=='actual'||f.automaticGraphFacts!==0||!Number.isInteger(f.year)||f.year<1000||f.year>9999||!Number.isInteger(f.value)||f.value<0||!Number.isInteger(f.denominatorCount)||f.denominatorCount<=0||f.value>f.denominatorCount||!Number.isInteger(f.reportedPercent)||f.reportedPercent<0||f.reportedPercent>100||Math.round(f.value/f.denominatorCount*100)!==f.reportedPercent||!Number.isInteger(f.pdfPage)||f.pdfPage<=0||!Number.isInteger(f.printedPage)||f.printedPage<=0||typeof f.scope!=='string'||!f.scope.trim()||typeof f.caveat!=='string'||!f.caveat.trim())return out;
 out.status='resolved';out.reviewedAt=typeof context.reviewedAt==='string'?context.reviewedAt:'';out.reviewScope=typeof context.reviewScope==='string'?context.reviewScope:'';
 out.observations=[{metric:f.metric,year:f.year,numerator:f.value,denominator:f.denominatorCount,unit:'cases',reportedPercent:f.reportedPercent,percentKind:'source-reported-rounded-integer',scope:f.scope,caveat:f.caveat,physicalPdfPage:f.pdfPage,printedPage:f.printedPage,matchedSource:{id:sourceId,url:f.sourceUrl,title:selected[0].title||''},allowContinuousLine:false,computedPercent:null}];return out;
}
window.DOSIJE_PROCUREMENT_REMEDY=Object.freeze({selectForSource});})();
