(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const validId = value => { if(typeof value!=='string'||!value.trim())return false;try{encodeURIComponent(value);return true;}catch{return false;} };
  const strings = value => Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&x.trim()))]:[];
  const ids = value => strings(value).filter(validId);
  const safeUrl = value => {try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:'';}catch{return '';}};
  const caseIds = q => ids([...(Array.isArray(q.caseIds)?q.caseIds:[]),...(Array.isArray(q.investigationPlan?.caseIds)?q.investigationPlan.caseIds:[]),q.caseId]);
  function unique(rows) {
    const counts=new Map();
    for(const row of rows)if(validId(row?.id))counts.set(row.id,(counts.get(row.id)||0)+1);
    return new Map(rows.filter(row=>validId(row?.id)&&counts.get(row.id)===1).map(row=>[row.id,row]));
  }
  function build({caseRecord,cases=[],sources=[],data,caution=()=>false,resolveSupplement=window.DOSIJE_CURATED_QUESTION_BINDINGS?.resolve,resolveQuestionScope=window.DOSIJE_CURATED_QUESTION_BINDINGS?.resolveQuestionScope}={}) {
    if(!validId(caseRecord?.id)||!Array.isArray(cases)||!Array.isArray(sources))return null;
    const caseMap=unique(cases);
    if(!caseMap.has(caseRecord.id)||sources.some(source=>source?.id===caseRecord.id))return null;
    const selected=caseMap.get(caseRecord.id), sourceMap=unique(sources), urls=new Map();
    for(const source of sources)if(typeof source?.url==='string')urls.set(source.url,(urls.get(source.url)||0)+1);
    const catalogIds=new Set(sources.map(source=>source?.id));
    const resolveRefs=(raw,scope)=>{
      const reasons={malformed:0,missing:0,ambiguous:0,unsafe:0,scope:0};
      if(!Array.isArray(raw))return {sources:[],reasons,missingList:true};
      const accepted=[];const seen=new Set();
      for(const id of raw){
        if(!validId(id)){reasons.malformed++;continue;}
        if(seen.has(id))continue;seen.add(id);
        if(!catalogIds.has(id)){reasons.missing++;continue;}
        const source=sourceMap.get(id);
        if(!source){reasons.ambiguous++;continue;}
        if(!safeUrl(source.url)){reasons.unsafe++;continue;}
        if(urls.get(source.url)!==1){reasons.ambiguous++;continue;}
        try{if(caution(source,scope)){reasons.scope++;continue;}}catch{reasons.scope++;continue;}
        accepted.push(source);
      }
      return {sources:accepted,reasons,missingList:false};
    };
    const declaredReview=resolveRefs(selected.sourceIds,selected.id),available=declaredReview.sources;
    const signalsLoaded=Array.isArray(data?.signals);
    const scopeByQuestion=new Map();let scopeUnknown=false;
    for(const q of unique(signalsLoaded?data.signals:[]).values()){
      const raw=caseIds(q);
      if(raw.length){scopeByQuestion.set(q.id,{caseIds:raw,kind:'DECLARED_CASE_IDS'});continue;}
      let scope;try{scope=typeof resolveQuestionScope==='function'?resolveQuestionScope(q,sources):null;}catch{}
      if(scope?.available===true&&scope.automaticGraphFacts===0&&scope.actualEvidenceStatus==='UNKNOWN'&&scope.provenance==='EXACT_APPROVED_CURRENT_QUESTION_AND_CANONICAL_NAMESPACES'&&Array.isArray(scope.caseIds)&&scope.caseIds.length===1&&validId(scope.caseIds[0])&&caseMap.has(scope.caseIds[0])&&!sources.some(source=>source?.id===scope.caseIds[0]))scopeByQuestion.set(q.id,{caseIds:scope.caseIds,kind:scope.provenance});
      else scopeUnknown=true;
    }
    const questions=[...unique(signalsLoaded?data.signals:[]).values()].filter(q=>scopeByQuestion.get(q.id)?.caseIds.includes(selected.id)&&typeof q.label==='string'&&q.label.trim()).map(q=>{
      const scopeKind=scopeByQuestion.get(q.id).kind;
      const referenceReview=resolveRefs(q.evidenceRefs,q.id), resolved=referenceReview.sources;
      const supplement={available:typeof resolveSupplement==='function',records:[],held:0};
      if(supplement.available){try{
        const result=resolveSupplement(q,sources);
        if(result?.automaticGraphFacts!==0||!Array.isArray(result.records))supplement.available=false;
        else{
          const counts=new Map();for(const r of result.records)counts.set(r?.sourceId,(counts.get(r?.sourceId)||0)+1);
          supplement.held=Number.isSafeInteger(result.unresolvedCount)&&result.unresolvedCount>0?result.unresolvedCount:0;
          for(const r of result.records){
            const source=resolveRefs([r?.sourceId],q.id).sources[0];
            if(!source||counts.get(r.sourceId)!==1||r.sourceUrl!==source.url||!Array.isArray(r.questionIds)||r.questionIds.length!==1||r.questionIds[0]!==q.id||!['summary','qualification','countercontext'].every(k=>typeof r[k]==='string'&&r[k].trim())||(r.contextRole!==undefined&&!['institutional-context-not-resolution','institutional-counterstatement-not-resolution','normative-context-not-legality','judicial-record-not-case-closure'].includes(r.contextRole))){supplement.held++;continue;}
            supplement.records.push({source,record:r});
          }
        }
      }catch{supplement.available=false;}}
      return {question:q,scopeKind,sources:resolved,supplement,unresolved:Object.values(referenceReview.reasons).reduce((a,b)=>a+b,0),referenceReview,shared:resolved.filter(s=>available.some(a=>a.id===s.id)).map(s=>s.id)};
    });
    return {caseRecord:selected,sources:available,unresolvedSources:Object.values(declaredReview.reasons).reduce((a,b)=>a+b,0),declaredReview,questions,signalsLoaded,scopeUnknown,automaticGraphFacts:0};
  }
  const link=(id,label)=>'<a href="#/izvori?source='+esc(encodeURIComponent(id))+'">'+esc(label)+'</a>';
  const list=(values,empty)=>values.length?'<ul>'+values.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':'<p>'+empty+'</p>';
  // The source catalogue's recorded date is not necessarily an event date or
  // a verified date of publication. Preserve exact recorded precision only.
  function recordedSourceDate(source) {
    const value=source?.publishedAt;
    if(typeof value!=='string')return '';
    const match=/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
    if(!match||match[0]!==value||match[1]==='0000')return '';
    const [year,month,day]=match.slice(1).map(Number);
    if(match[2]&&(month<1||month>12))return '';
    const days=[31,year%4===0&&(year%100!==0||year%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
    if(match[3]&&(day<1||day>days[month-1]))return '';
    return ' · Датум забележен уз извор: '+esc(value);
  }

  function referenceGaps(review) {
    if(!review)return '';
    const labels={malformed:'Неисправна референца',missing:'ID није у учитаном каталогу',ambiguous:'ID или адреса нису једнозначни',unsafe:'Адреса није употребљива за безбедну навигацију',scope:'Задржано ради провере обухвата'};
    const rows=Object.entries(review.reasons).filter(([,count])=>count>0);
    if(!rows.length&&!review.missingList)return '';
    return '<details class="case-reference-gaps"><summary>Зашто неке референце нису приказане?</summary>'+(review.missingList?'<p>Списак референци није доступан у очекиваном облику; обухват је непознат, не нула.</p>':'')+(rows.length?'<ul>'+rows.map(([reason,count])=>'<li>'+labels[reason]+': '+count+'</li>').join('')+'</ul>':'')+'<p>Ово су проблеми разрешавања у учитаном снимку, не доказ да документ не постоји или да је тврдња нетачна. Поновљени исправни ID се броји једном; неисправне ставке засебно. Задржане адресе нису отворене нити замењене сличним изворима.</p></details>';
  }
  function supplementalLocator(source, record, locator) {
    const page=Number.isSafeInteger(locator.page)&&locator.page>0?locator.page:null;
    if(page&&source.kind==='document'&&record.sourceUrl===source.url){
      try{
        const u=new URL(source.url), host=u.hostname;
        if(u.protocol==='https:'&&u.href===source.url&&!u.username&&!u.password&&!u.search&&!u.hash&&
           host.includes('.')&&!/^[\d.]+$/.test(host)&&!host.includes(':')&&!/\.(?:local|internal|localhost)$/.test(host)&&
           /\.pdf$/i.test(u.pathname)){
          u.hash='page='+page;
          return '<li><a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">PDF страна '+page+'</a>: '+esc(locator.section)+'</li>';
        }
      }catch{}
    }
    const prefix=page?'PDF страна '+page+': ':Number.isInteger(locator.paragraph)?'Пасус сачуваног текста '+locator.paragraph+': ':Number.isInteger(locator.ooxmlParagraph)?'DOCX пасус '+locator.ooxmlParagraph+': ':Number.isInteger(locator.segmentIndex)?'HTML сегмент '+locator.segmentIndex+': ':Number.isInteger(locator.blockIndex)?'HTML br блок '+locator.blockIndex+': ':'';
    return '<li>'+esc(prefix+locator.section)+'</li>';
  }
  function supplementalLocators(source,record){
    const locators=(Array.isArray(record.locators)?record.locators:[]).filter(l=>l&&typeof l.section==='string');
    return locators.length?'<ul>'+locators.map(l=>supplementalLocator(source,record,l)).join('')+'</ul>':'<p>Локатор није доступан у овом приказу; отворите пуни запис извора.</p>';
  }
  function supplementalReferences(model) {
    if(!model.available)return '<p role="status">Допунске везе питања нису учитане или проверене; њихов обухват није познат.</p>';
    if(!model.records.length&&!model.held)return '';
    return '<details class="case-question-supplements"><summary>Квалификоване допуне и контекст питања ('+model.records.length+')</summary><p>Ово су већ одобрене везе постојећег питања, одвојене од његовог списка evidenceRefs и извора предмета. Категорије могу да се преклапају. Ниједна допуна сама не потврђује навод, не затвара питање и не мења граф.</p>'+model.records.map(({source,record:r})=>'<article><h5>'+link(source.id,source.title||source.id)+'</h5><p><strong>Улога:</strong> '+esc(r.contextRole?(r.contextLabel||'Квалификовани контекст, не разрешење питања'):'Одобрена допунска веза')+'</p><p>'+esc(r.summary)+'</p><p><strong>Граница закључивања:</strong> '+esc(r.qualification)+'</p><p><strong>Противконтекст:</strong> '+esc(r.countercontext)+'</p><p><strong>Наведена места у постојећој вези:</strong></p>'+supplementalLocators(source,r)+'<p>Веза „PDF страна“ отвара наведену страну ако PDF прегледач подржава тај приказ. Остали описи нису директна сидра. Локатор није тврдња да је прегледан цео документ.</p><p><strong>Атрибуција и услови:</strong> '+esc(r.rights||'Услови нису наведени овде; то није дозвола за поновно објављивање.')+'</p></article>').join('')+(model.held?'<p>'+model.held+' допунских ставки није приказано после провере идентитета, обухвата или квалификације. Нису замењене сличним изворима.</p>':'')+'</details>';
  }
  function assemblyConstitutionReading(requested, selected) {
    // Existing, unique case collection membership is the canonical scope.
    // No source IDs, case membership or officeholder links are created here.
    if (requested !== selected || selected?.id !== 'serbia-parliamentary-election-2026' ||
        [selected.kind, selected.type].some(kind=>kind != null && kind !== 'case') ||
        [selected.private,selected.withheld,selected.suppressed,selected.draft,selected.hidden].includes(true) ||
        [selected.public,selected.isPublic,selected.publicationApproved,selected.publicAllowed,selected.published,selected.eligibleForPublication].includes(false) ||
        [selected.visibility,selected.reviewState,selected.reviewStatus,selected.publicationStatus,selected.verificationStatus,selected.status]
          .some(value=>typeof value==='string' && /(?:^|_)(?:private|not_public|internal|draft|hidden|unpublished|unreviewed|pending|withheld|blocked|suppressed|failed|rejected|hold|lead)(?:_|$)/u.test(value.trim().toLowerCase().replace(/[ -]+/g,'_')))) return '';
    const acts=[
      ['59','114/26','Избор председника Народне скупштине','У тачки I изабран је Александар Чупић. На акту је као председавајући потписан Стојан Раденовић.'],
      ['60','115/26','Избор потпредседника Народне скупштине','У тачки II акт именује шест изабраних потпредседника: Марија Бјелобрк, Сара Валентик, Лидија Димитријевић, Тибор Лазар, Адем Маврић и Јелена Петровић. То није списак свих предложених кандидата.'],
      ['61','115/26','Постављење генералног секретара','Актом је постављена Мирјана Радаковић.']
    ];
    const assembly='https://www.parlament.gov.rs';
    const sitting=assembly+'/First_Sitting_of_the_National_Assembly_of_the_Republic_of_Serbia,_15th_Legislature_(in_progress).54100.537.html';
    const documents=acts.map(([number,gazette,title,description])=>'<li><h4>РС '+number+' · '+title+'</h4>'+
      '<p>Датум усвајања акта: <time datetime="2026-11-19">19.11.2026.</time> · „Службени гласник РС“, бр. '+gazette+'.</p>'+
      '<p>'+description+'</p><a href="'+assembly+'/upload/archive/files/lat/pdf/ostala_akta/15_saziv/RS'+number+'-26%20-%20Lat..pdf#page=1">Отвори изворни акт РС '+number+' (PDF)</a></li>').join('');
    return '<section class="case-reading-map" data-editorial-reading="assembly-15-constitution" aria-label="Засебно читање: конституисање 15. сазива">'+
      '<h2>Конституисање 15. сазива Народне скупштине</h2><p>Засебан уреднички преглед после парламентарних избора. Изборна документа и конститутивна седница нису исти поступак.</p>'+
      '<h3>Три усвојена акта Народне скупштине</h3><ol>'+documents+'</ol>'+
      '<h3>Запис о седници: гласање и најављени наставак</h3><p>Према скупштинском запису, на гласању <time datetime="2026-11-19">19.11.2026.</time> Александар Чупић добио је 140 гласова, а Стојан Раденовић 97. У запису је наведено да је за то гласање председавала Нада Мацура. То је улога забележена на седници, а не податак о потписнику акта РС 59.</p>'+
      '<p>Наставак исте седнице најављен је за <time datetime="2026-11-24T10:00:00+01:00">24.11.2026. у 10.00 по времену у Србији</time>. Избор чланова радних тела и сталних међународних делегација је на дневном реду; ово није потврда да су изабрани.</p>'+
      '<a href="'+sitting+'">Отвори званични запис о седници и дневни ред</a></section>';
  }
  function render(options={}) {
    const model=build(options);if(!model)return '';
    const sourceIds=new Set(model.sources.map(s=>s.id));
    const review = source => {
      if(typeof options.resolveReview!=='function'||typeof options.renderReview!=='function')return '';
      try{
        const m=options.resolveReview({sourceId:source.id,sources:options.sources,context:options.reviewContext});
        if(m?.automaticGraphFacts!==0||!Array.isArray(m.records)||!m.records.length||m.records.some(r=>r?.matchedSource?.id!==source.id||r?.matchedSource?.url!==source.url))return '';
        return options.renderReview(m)||'';
      }catch{return '';}
    };
    // Limit expensive reviewed previews, not the list of declared source links.
    let previews=0;
    const sourceRows=model.sources.map(source=>{
      const questions=model.questions.filter(row=>row.shared.includes(source.id));
      const reviewed=previews<6?review(source):'';
      if(reviewed)previews++;
      return '<li><h4>'+link(source.id,source.title||source.id)+'</h4><p>'+esc(source.publisher||'Издавач није наведен')+recordedSourceDate(source)+'</p><p>'+questions.length+' питања овог предмета такође изричито наводи овај ID. Заједничко навођење није потврда доказа.</p>'+
        (questions.length?'<ul>'+questions.map(row=>'<li><a href="#/signali?pitanje='+esc(encodeURIComponent(row.question.id))+'">'+esc(row.question.label)+'</a></li>').join('')+'</ul>':'')+
        (reviewed?'<details><summary>Прегледана места, противконтекст и права овог извора</summary>'+reviewed+'</details>':'<p>'+link(source.id,'Отвори извор, доступне прегледе и противконтекст')+'. Одсуство прегледа овде није доказ да преглед не постоји.</p>')+'</li>';
    }).join('');
    const questionRows=model.questions.map(({question:q,scopeKind,sources,unresolved,shared,referenceReview,supplement})=>'<li><h4><a href="#/signali?pitanje='+esc(encodeURIComponent(q.id))+'">'+esc(q.label)+'</a></h4>'+
      (scopeKind==='EXACT_APPROVED_CURRENT_QUESTION_AND_CANONICAL_NAMESPACES'?'<p>Обухват предмета је из засебно одобреног тачног снимка питања и тренутног једнозначног регистра. Изворно питање није преписано; статус доказа остаје непознат.</p>':'')+'<p>'+esc(q.classification||'Класификација није наведена')+' · '+esc(q.evidenceStatus||'Статус доказа није наведен')+'</p>'+
      '<details><summary>Потребни докази, противпровера и тачне референце</summary><p>Ово су захтеви постојећег питања. Ниједан извор овим приказом не затвара доказну празнину.</p><h5>Питање тражи</h5>'+list(strings(q.requiredEvidence),'Употребљив списак није наведен; то не значи да је доказивање потпуно.')+
      '<h5>Шта би оповргло претпоставку</h5>'+list(strings(q.disconfirmers),'Критеријум није наведен; то није потврда претпоставке.')+
      '<p>Критеријуми нису документовани одговори учесника. Противконтекст документа чита се у прегледу извора, заједно са ограничењима.</p><h5>Изричите референце питања ('+sources.length+')</h5>'+
      (sources.length?'<ul>'+sources.map(s=>'<li>'+link(s.id,s.title||s.id)+(sourceIds.has(s.id)?' · исти ID је наведен и у предмету':' · наведен у питању, не и у списку извора предмета')+'</li>').join('')+'</ul>':'<p>Нема једнозначно разрешених референци у овом приказу.</p>')+
      (unresolved?'<p>'+unresolved+' референци питања није разрешено или је задржано ради провере обухвата.</p>':'')+referenceGaps(referenceReview)+'</details>'+supplementalReferences(supplement)+'</li>').join('');
    return assemblyConstitutionReading(options.caseRecord,model.caseRecord)+'<section class="case-research-flow" aria-label="Истраживачки ток предмета"><h2>Од предмета до извора и отворених питања</h2><p>Ова мапа чита само изричите спискове извора и предмета. Не закључује везе актера, истинитост навода, кривицу или исход. Питања су из делимичног снимка, а не потврда да су и данас нерешена.</p><div class="case-research-flow-summary"><span>'+model.sources.length+' разрешених извора предмета</span><span>'+model.questions.length+' изричито везаних питања</span><span>'+previews+' прегледа извора отворивих овде</span></div><p>Број извора није број преузетих или потпуно обрађених чланака. До шест прегледа је приказано овде; сви разрешени извори имају везу ка свом пуном запису.</p>'+
      (model.unresolvedSources?'<p role="status">'+model.unresolvedSources+' ставки у референцама предмета није разрешено: неке су неисправне, двосмислене или задржане ради провере обухвата. Нису замењене претпоставкама.</p>':'')+
      referenceGaps(model.declaredReview)+(model.scopeUnknown?'<p role="status">За део учитаних питања обухват предмета није проверљив. Приказани су само разрешени путеви; потпун број питања овог предмета није познат.</p>':'')+'<div class="case-research-flow-columns"><section><h3>1. Провери изворе предмета</h3><ol>'+sourceRows+'</ol>'+(!sourceRows?'<p>Нема разрешених извора у изричитом списку; то не доказује да извори не постоје.</p>':'')+'</section><section><h3>2. Провери шта питања траже</h3>'+
      (!model.signalsLoaded?'<p>Питања нису учитана; њихов обухват није познат.</p>':questionRows?'<ol>'+questionRows+'</ol>':'<p>У учитаном снимку нема једнозначних питања која изричито наводе овај предмет. То није доказ да нема отворених питања.</p>')+'</section></div></section>';
  }
  window.DOSIJE_CASE_RESEARCH=Object.freeze({build,render});
})();
