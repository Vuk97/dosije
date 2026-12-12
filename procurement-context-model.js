(() => {
  'use strict';
  const text=x=>typeof x==='string'&&x.trim().length>0;
  const url=x=>{try{const u=new URL(x);return typeof x==='string'&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
  const positiveInt=x=>Number.isInteger(x)&&x>0;
  const empty=()=>({status:'unresolved',metrics:[],unresolvedCount:1,automaticGraphFacts:0});
  function selectForSource({sourceId,sources,context}={}) {
    if(!text(sourceId)||!Array.isArray(sources)||context?.schema!=='dosije.public.institutional-context.v1'||context.automaticGraphFacts!==0||!Array.isArray(context.sources)||!Array.isArray(context.metrics)||!Array.isArray(context.questionBindings)||context.questionBindings.length)return empty();
    const selected=sources.filter(s=>s?.id===sourceId);if(selected.length!==1||!url(selected[0].url))return empty();
    const declared=new Map(),declaredURLs=new Set();
    for(const source of context.sources){if(!text(source?.id)||!url(source.url)||declared.has(source.id)||declaredURLs.has(source.url))return empty();declared.set(source.id,source);declaredURLs.add(source.url);}
    const metricIds=new Set();for(const metric of context.metrics){if(!text(metric?.id)||metricIds.has(metric.id))return empty();metricIds.add(metric.id);}
    const resolve=ref=>{
      const definition=declared.get(ref?.sourceId);if(!definition||ref.sourceUrl!==definition.url)return null;
      const originalIds=sources.filter(s=>s?.id===definition.id);if(originalIds.some(s=>s.url!==definition.url))return null;
      const matches=sources.filter(s=>s?.url===definition.url);if(matches.length!==1||!text(matches[0].id)||sources.filter(s=>s?.id===matches[0].id).length!==1)return null;
      return {id:matches[0].id,url:matches[0].url,title:matches[0].title||definition.title||'',publisher:matches[0].publisher||definition.publisher||''};
    };
    const result={status:'resolved',metrics:[],unresolvedCount:0,summary:typeof context.summary==='string'?context.summary:'',qualification:typeof context.qualification==='string'?context.qualification:'',reviewScope:typeof context.reviewScope==='string'?context.reviewScope:'',reviewedAt:typeof context.reviewedAt==='string'?context.reviewedAt:'',automaticGraphFacts:0};
    for(const metric of context.metrics){
      const references=[...(Array.isArray(metric.values)?metric.values:[]),metric.corroboration].filter(Boolean);
      if(!references.some(ref=>declared.get(ref.sourceId)?.url===selected[0].url))continue;
      const validShape=['percent','EUR billion','procedures'].includes(metric.unit)&&text(metric.label)&&text(metric.caveat)&&text(metric.populationScope)&&Array.isArray(metric.values)&&metric.values.length===2;
      const years=new Set();let missing=0;
      const values=(Array.isArray(metric.values)?metric.values:[]).map(value=>{
        if(!value||typeof value!=='object'){missing++;return null;}
        const matchedSource=resolve(value);
        const valid=matchedSource&&(value.unit===undefined||value.unit===metric.unit)&&Number.isInteger(value.year)&&value.year>=1000&&value.year<=9999&&!years.has(value.year)&&typeof value.value==='number'&&Number.isFinite(value.value)&&value.value>=0&&(metric.unit!=='percent'||value.value<=100)&&(metric.unit!=='procedures'||Number.isInteger(value.value))&&value.valueKind==='reported-actual'&&(value.denominator===null||typeof value.denominator==='number'&&Number.isFinite(value.denominator)&&value.denominator>0)&&positiveInt(value.printedPage)&&positiveInt(value.physicalPdfPage);
        years.add(value.year);if(!valid){missing++;return null;}
        return {year:value.year,value:value.value,valueKind:value.valueKind,denominator:value.denominator,printedPage:value.printedPage,physicalPdfPage:value.physicalPdfPage,matchedSource};
      });
      let supportingReport=null,supportingReportStatus=metric.corroboration?'UNRESOLVED':'NOT_PROVIDED';
      const support=metric.corroboration;
      if(support){const matchedSource=resolve(support);if(matchedSource&&metric.unit==='procedures'&&Number.isInteger(support.value2025)&&support.value2025>=0&&Number.isInteger(support.target2025)&&support.target2025>=0&&support.actualValueKind==='reported-actual'&&support.targetValueKind==='planned-target'&&support.independentAudit===false&&positiveInt(support.printedPage)&&positiveInt(support.physicalPdfPage)){supportingReport={year:2025,actual:support.value2025,target:support.target2025,actualValueKind:support.actualValueKind,targetValueKind:support.targetValueKind,independentAudit:false,printedPage:support.printedPage,physicalPdfPage:support.physicalPdfPage,matchedSource};supportingReportStatus='RESOLVED';}}
      const incompatible=Boolean(metric.comparabilityBreak);
      const complete=validShape&&!missing&&!incompatible;
      if(!complete)result.unresolvedCount++;
      if(supportingReportStatus==='UNRESOLVED')result.unresolvedCount++;
      result.metrics.push({id:metric.id,label:metric.label,unit:metric.unit,caveat:metric.caveat,populationScope:metric.populationScope,comparisonStatus:'DESCRIPTIVE_ONLY',values:complete?values.sort((a,b)=>a.year-b.year):[],missingValueCount:complete?0:Math.max(missing,1),pairStatus:incompatible?'INCOMPATIBLE_DEFINITIONS':complete?'RESOLVED_REPORTED_VALUES':'UNRESOLVED_IDENTITY_OR_FIELDS',pairReason:incompatible?'Дефиниција или јединица показатеља се променила; ове вредности нису једна непрекинута серија.':'Није потврђен потпун идентитет извора или ваљаност године, јединице, вредности и локатора за обе тачке.',supportingReport,supportingReportStatus,comparison:{status:'NOT_ESTABLISHED',delta:null,reason:'Методолошка упоредивост и обухват нису независно потврђени. Приказане вредности су пријављени показатељи, не оцена појединачног уговора.'}});
    }
    if(!result.metrics.length)result.status='not-applicable';
    return result;
  }
  window.DOSIJE_PROCUREMENT_CONTEXT=Object.freeze({selectForSource});
})();
