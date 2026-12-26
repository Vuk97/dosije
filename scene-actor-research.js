(() => {
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const valid=v=>{if(typeof v!=='string'||!v.trim())return false;try{encodeURIComponent(v);return true;}catch{return false;}};
  const ids=v=>Array.isArray(v)?[...new Set(v.filter(valid))]:[];
  const unique=rows=>{const counts=new Map();for(const row of rows)if(valid(row?.id))counts.set(row.id,(counts.get(row.id)||0)+1);return new Map(rows.filter(row=>valid(row?.id)&&counts.get(row.id)===1).map(row=>[row.id,row]));};
  const safeUrl=v=>{try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}};
  const questionCases=q=>ids([...(Array.isArray(q.caseIds)?q.caseIds:[]),...(Array.isArray(q.investigationPlan?.caseIds)?q.investigationPlan.caseIds:[]),q.caseId]);
  function build({entityId,data,questions,caution=()=>false}={}) {
    if(!valid(entityId)||!Array.isArray(data?.entities)||!Array.isArray(data?.cases)||!Array.isArray(data?.sources))return null;
    const entity=unique(data.entities).get(entityId);if(!entity)return null;
    const sources=unique(data.sources),urls=new Map();
    for(const s of data.sources)if(typeof s?.url==='string')urls.set(s.url,(urls.get(s.url)||0)+1);
    const resolve=(id,scope)=>{const s=sources.get(id);if(!s||!safeUrl(s.url)||urls.get(s.url)!==1)return null;try{if(caution(s,scope))return null;}catch{return null;}return s;};
    const declared=ids(entity.sourceIds),actorSources=declared.map(id=>resolve(id,entityId)).filter(Boolean);
    const actorSourceIds=new Set(actorSources.map(s=>s.id));
    const loaded=Array.isArray(questions?.signals);
    const signals=[...unique(loaded?questions.signals:[]).values()].filter(q=>typeof q.label==='string'&&q.label.trim());
    const ambiguousSubjectId=data.cases.some(record=>record?.id===entityId);
    const direct=signals.filter(q=>!ambiguousSubjectId&&ids(q.subjects).includes(entityId));
    const cases=[...unique(data.cases).values()].filter(record=>Array.isArray(record.participants)&&record.participants.some(p=>p?.id===entityId)).map(record=>{
      const roles=[...new Set(record.participants.filter(p=>p?.id===entityId&&typeof p.role==='string'&&p.role.trim()).map(p=>p.role))];
      const refs=ids(record.sourceIds),resolved=refs.map(id=>resolve(id,record.id)).filter(Boolean);
      const shared=resolved.filter(s=>actorSourceIds.has(s.id));
      const scopedQuestions=signals.filter(q=>questionCases(q).includes(record.id));
      return {record,roles,sources:resolved,shared,unresolved:refs.length-resolved.length,questions:scopedQuestions,directQuestions:scopedQuestions.filter(q=>!ambiguousSubjectId&&ids(q.subjects).includes(entityId))};
    });
    return {entity,ambiguousSubjectId,actorSources,unresolvedActorSources:declared.length-actorSources.length,cases,directQuestions:direct,questionsLoaded:loaded,automaticGraphFacts:0};
  }
  const sourceLink=s=>'<a href="#/izvori?source='+esc(encodeURIComponent(s.id))+'">'+esc(s.title||s.id)+'</a>'+
    (typeof s.publisher==='string'&&s.publisher.trim()?' · <small>Издавач у запису: <span translate="no" data-exact-source-id>'+esc(s.publisher)+'</span></small>':'');
  const questionLink=q=>'<a href="#/signali?pitanje='+esc(encodeURIComponent(q.id))+'">'+esc(q.label)+'</a>';
  function render(options={}) {
    const m=build(options);if(!m)return '';
    const caseRows=m.cases.map(row=>'<li><h4><a href="#/slucaj/'+esc(encodeURIComponent(row.record.id))+'">'+esc(row.record.title||row.record.id)+'</a></h4><p><strong>Улога наведена у предмету:</strong> '+(row.roles.length?row.roles.map(esc).join(' · '):'Није наведена; није допуњена претпоставком.')+'</p>'+
      '<p>'+row.sources.length+' разрешених извора предмета; '+row.shared.length+' истих ID-јева наведено је и у профилу. То нису независне потврде нити извори сваке тврдње о актеру.</p>'+
      '<details><summary>Упореди спискове извора профила и предмета</summary><h5>Изричито наведени у оба записа</h5>'+(row.shared.length?'<ul>'+row.shared.map(s=>'<li>'+sourceLink(s)+'</li>').join('')+'</ul>':'<p>Нема заједничког разрешеног ID-ја. То не доказује да нема релевантних извора.</p>')+
      '<h5>Остали извори предмета, не приписани актеру</h5>'+(()=>{const shared=new Set(row.shared.map(s=>s.id)),other=row.sources.filter(s=>!shared.has(s.id));return other.length?'<ul>'+other.map(s=>'<li>'+sourceLink(s)+'</li>').join('')+'</ul>':'<p>Нема других разрешених извора у овом списку.</p>';})()+
      (row.unresolved?'<p>'+row.unresolved+' референци предмета није разрешено или је задржано ради провере обухвата.</p>':'')+
      '<p>Отворите извор за квалификоване прегледе, противконтекст, тачна места и права; листа сама не потврђује преузимање или обраду текста.</p></details>'+
      (m.ambiguousSubjectId?'<p>Исти ID постоји за актера и предмет; директна питања о актеру нису аутоматски издвојена.</p>':m.questionsLoaded?'<p>'+row.questions.length+' питања изричито наводи овај предмет; '+row.directQuestions.length+' од њих такође наводи актера у пољу субјеката. Питање предмета није аутоматски питање о актеру.</p>':'<p>Питања нису учитана; број за овај предмет није познат.</p>')+
      (row.questions.length?'<details><summary>Питања предмета са раздвојеним обухватом</summary><ul>'+row.questions.map(q=>'<li>'+questionLink(q)+(m.ambiguousSubjectId?' · контекст предмета; поље субјеката није једнозначно за актера':row.directQuestions.some(d=>d.id===q.id)?' · актер је изричито у пољу субјеката':' · контекст предмета; актер није изричито у пољу субјеката')+'</li>').join('')+'</ul></details>':'')+'</li>');
    const groups=[];for(let i=0;i<caseRows.length;i+=12){const body='<ol start="'+(i+1)+'">'+caseRows.slice(i,i+12).join('')+'</ol>';groups.push(i?'<details><summary>Предмети '+(i+1)+'–'+Math.min(i+12,caseRows.length)+'</summary>'+body+'</details>':body);}
    return '<section class="actor-research-flow" aria-label="Улоге актера и путеви до извора"><h2>У којој улози, у ком предмету, по ком списку извора?</h2><p>Само тачна подударања ID-јева у постојећим пољима. Иста имена, градови, заједнички извори и број веза нису основ за нову везу или одговорност. Улоге су пренете из предмета, не правна оцена овог приказа.</p>'+
      '<p>'+m.cases.length+' предмета изричито наводи актера као учесника. '+m.actorSources.length+' разрешених извора је у самом профилу; то није број преузетих или обрађених чланака.</p>'+
      (m.unresolvedActorSources?'<p role="status">'+m.unresolvedActorSources+' референци профила није једнозначно разрешено или је задржано због обухвата.</p>':'')+
      '<h3>Питања која изричито наводе актера</h3>'+(!m.questionsLoaded?'<p>Питања нису учитана; обухват није познат.</p>':m.ambiguousSubjectId?'<p>Исти ID постоји у каталогу актера и предмета. Нетипизирано поље субјеката не разликује та два значења; директна питања о актеру нису приказана као потврђена веза.</p>':m.directQuestions.length?'<ul>'+m.directQuestions.map(q=>'<li>'+questionLink(q)+' · '+esc(q.classification||'класификација није наведена')+'</li>').join('')+'</ul>':'<p>Нема таквих једнозначних питања у учитаном снимку. То није потврда одсуства отворених питања.</p>')+
      '<h3>Улоге и изворни трагови по предмету</h3>'+ (groups.length?groups.join(''):'<p>Нема једнозначних предмета са овим ID-јем учесника у учитаном снимку. Нису додаване везе по имену или наслову.</p>')+
      '<details><summary>Сви разрешени извори самог профила</summary>'+(m.actorSources.length?'<ul>'+m.actorSources.map(s=>'<li>'+sourceLink(s)+'</li>').join('')+'</ul>':'<p>Нема разрешених извора у изричитом списку профила.</p>')+'</details></section>';
  }
  window.DOSIJE_ACTOR_RESEARCH=Object.freeze({build,render});
})();
