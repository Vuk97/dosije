(() => {
  'use strict';
  const text=v=>typeof v==='string'&&v.trim().length>0;
  const safe=v=>{try{const u=new URL(v);return text(v)&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
  const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
  const metricUnits=Object.freeze({'average-bids-per-procedure':'bids/procedure','monitored-contracting-authorities':'contracting authorities','monitored-procedures':'procedures'});
  const year=v=>Number.isInteger(v)&&v>=1000&&v<=9999;
  const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  // Keep a literal prior-year baseline distinct from an explicitly carried value.
  // Neither is another observation or evidence of a continuous unit/series.
  function reportedBaseline(f){
    const fields=['baseline','baselineAsReported'].filter(key=>Object.hasOwn(f,key));
    if(fields.length!==1)return {};
    const key=fields[0], b=f[key];
    if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==2||
       !Object.hasOwn(b,'year')||!Object.hasOwn(b,'value')||!year(b.year)||b.year>=f.year||!number(b.value))return {};
    return {reportedBaseline:{kind:key,year:b.year,value:b.value}};
  }
  function selectForSource({sourceId,sources,context}={}){
    const out={status:'unresolved',observations:[],unresolvedCount:0,comparisonStatus:'NOT_ESTABLISHED',allowContinuousLine:false,automaticGraphFacts:0};
    if(!text(sourceId)||!Array.isArray(sources)||context?.schema!=='dosije.public.qualified-institutional-facts.v1'||context.automaticGraphFacts!==0||!Array.isArray(context.questionBindings)||context.questionBindings.length||!Array.isArray(context.sources)||!Array.isArray(context.facts))return out;
    const selected=sources.filter(s=>s?.id===sourceId);if(selected.length!==1||!safe(selected[0].url))return out;
    const ids=new Map(),urls=new Set();
    for(const s of context.sources){if(!text(s?.sourceId)||!safe(s.sourceUrl)||!hash(s.rawSha256)||ids.has(s.sourceId)||urls.has(s.sourceUrl))return out;ids.set(s.sourceId,s);urls.add(s.sourceUrl);}
    if(!urls.has(selected[0].url)){out.status='not-applicable';return out;}
    const seen=new Set();
    for(const f of context.facts){
      if(f?.sourceUrl!==selected[0].url)continue;
      const def=ids.get(f.sourceId),matches=sources.filter(s=>s?.url===f.sourceUrl),original=sources.filter(s=>s?.id===f.sourceId);
      const key=JSON.stringify([f.sourceId,f.year,f.metric]);
      const valid=def&&def.sourceUrl===f.sourceUrl&&def.rawSha256===f.rawSha256&&hash(f.pageTextSha256)&&matches.length===1&&matches[0].id===sourceId&&!original.some(s=>s.url!==f.sourceUrl)&&year(f.year)&&text(f.metric)&&Object.hasOwn(metricUnits,f.metric)&&metricUnits[f.metric]===f.unit&&number(f.value)&&number(f.target)&&((f.unit==='bids/procedure')||(Number.isInteger(f.value)&&Number.isInteger(f.target)))&&f.valueKind==='reported-actual'&&f.targetKind==='planned-target'&&f.denominator===null&&Number.isInteger(f.pdfPage)&&f.pdfPage>0&&text(f.caveat)&&!seen.has(key);
      seen.add(key);if(!valid){out.unresolvedCount++;continue;}
      out.observations.push({metric:f.metric,year:f.year,value:f.value,target:f.target,unit:f.unit,valueKind:f.valueKind,targetKind:f.targetKind,denominator:null,physicalPdfPage:f.pdfPage,printedPage:null,sourceLabel:text(f.sourceLabel)?f.sourceLabel:'',scope:text(f.scope)?f.scope:null,caveat:f.caveat,...reportedBaseline(f),matchedSource:{id:sourceId,url:f.sourceUrl,title:selected[0].title||''},comparisonStatus:'NOT_ESTABLISHED',allowContinuousLine:false});
    }
    // Ambiguous repeated observations are withheld, including their first copy.
    const duplicateKeys=new Set();const counts=new Map();for(const f of context.facts){if(f?.sourceUrl===selected[0].url){const k=JSON.stringify([f.sourceId,f.year,f.metric]);counts.set(k,(counts.get(k)||0)+1);if(counts.get(k)>1)duplicateKeys.add(JSON.stringify([f.year,f.metric]));}}
    out.observations=out.observations.filter(f=>!duplicateKeys.has(JSON.stringify([f.year,f.metric])));
    out.status='resolved';out.reviewedAt=typeof context.reviewedAt==='string'?context.reviewedAt:'';
    out.comparabilityBreaks=(Array.isArray(context.comparabilityBreaks)?context.comparabilityBreaks:[]).filter(b=>b?.allowContinuousLine===false&&text(b.reason)&&Array.isArray(b.betweenYears)&&b.betweenYears.every(year)&&out.observations.some(f=>b.betweenYears.includes(f.year))).map(b=>({betweenYears:[...b.betweenYears],reason:b.reason,allowContinuousLine:false}));
    return out;
  }
  window.DOSIJE_PROCUREMENT_HISTORY=Object.freeze({selectForSource});
})();
