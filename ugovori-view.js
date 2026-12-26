/* Source-scoped procurement navigation: reviewed links only, no totals. */
((w)=>{
'use strict';
const SCHEMA='dosije.public.procurement-references.v1';
const stages=Object.freeze({
  call:'Позив',cancelled:'Обустављен поступак',estimate:'Процена',
  award:'Додела',contract:'Уговор (према извору)',framework:'Обавештење о оквирном споразуму',
  calloff:'Обавештење о уговору на основу оквира',
  'advance-reported':'Аванс (према извору)','contract-cohort':'Група уговора (према извору)'
});
const contextStages=Object.freeze({"public-land-lease-call": "Позив за закуп јавног земљишта", "public-land-lease-contract": "Пријављени закуп јавног земљишта", "reported-termination": "Пријављени раскид", "advance-authorization": "Распоређивање аванса (не исплата)", "procurement-method": "Начин набавке", "regulatory-assessment-remand": "Поновно разматрање процене утицаја", "reported-payment-due": "Пријављени будући рок", "reported-payment-cohort": "Пријављени збир (не евиденција исплата)", "financing-unestablished": "Финансирање није утврђено", "invoice-claim": "Пријављено потраживање", "public-asset-management": "Управљање јавном имовином", "reported-suspension": "Пријављена суспензија поступка (не поништење)", "reported-purchase-aggregate": "Пријављени збир откупа (не појединачна исплата)", "arbitration-claim": "Пријављено арбитражно потраживање", "project-nonimplementation": "Запажање о реализацији пројекта", "project-scope-decision": "Одлука о обухвату јавног пројекта"});
const contextDateKinds=Object.freeze({
 'advance-authorization':'decision-date',
 'reported-payment-due':'reported-due-context-date',
 'reported-payment-cohort':'reported-period-not-contract-date'
});
function validGregorianDate(value,full=false){
 if(typeof value!=='string')return false;
 const match=/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
 if(!match||Number(match[1])===0||(full&&!match[3]))return false;
 if(!match[2])return true;
 const year=Number(match[1]),month=Number(match[2]);
 if(month<1||month>12)return false;
 if(!match[3])return true;
 const days=[31,year%4===0&&(year%100!==0||year%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
 return Number(match[3])>=1&&Number(match[3])<=days[month-1];
}
function validContext(r){
 const dateKind=Object.hasOwn(contextDateKinds,r.stage)?contextDateKinds[r.stage]:'reported-event-date';
 if(r.dateKind!==dateKind||!r.note.trim()||!r.subject.trim()||
    !r.source.id.trim()||!r.source.publisher.trim()||
    !['official-document','reported-source'].includes(r.source.kind))return false;
 if(dateKind==='reported-period-not-contract-date'){
  const period=/^(\d{4})\/(\d{4})$/.exec(r.date);
  return !!period&&Number(period[1])>0&&Number(period[2])>=Number(period[1]);
 }
 return validGregorianDate(r.date,dateKind!=='reported-event-date');
}
const money=Object.freeze({estimate:'Процена',tender:'Понуђена цена',award:'Износ доделе',
  contract:'Уговорена / наведена вредност',payment:'Пријављена исплата',advance:'Пријављени аванс',
  allocation:'Наведено издвајање средстава'});
const roles=Object.freeze({buyer:'Наручилац / купац',supplier:'Добављач / извођач',
  'selected-bidder':'Изабрани понуђач','public-investor':'Јавни инвеститор',
  concessionaire:'Концесионар','consortium-lead':'Предводник конзорцијума',
  'public-partner':'Јавни партнер','project-company':'Пројектно предузеће',
  'public-contract-party':'Јавна уговорна страна','consortium-member':'Члан конзорцијума',bidder:'Понуђач (понуда одбијена)','contract-party':'Уговорна страна'});
const sourceKinds=Object.freeze({'official-document':'службени документ','official-notice':'службено обавештење','official-report':'службени извештај','reported-source':'извештавање'});
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=v=>typeof v==='string'&&v.length>0;
const literalText=v=>`<span translate="no" data-exact-source-id>${esc(v)}</span>`;
function safeUrl(value){
 try{
  if(!text(value)||value!==value.trim()||/[\x00-\x1f\x7f]/.test(value))return false;
  const u=new URL(value);
  return /^(?:http|https):$/.test(u.protocol)&&!!u.hostname&&!u.username&&!u.password;
 }catch{return false;}
}
function validAmount(a){
 return !!a&&Object.hasOwn(money,a.kind)&&typeof a.value==='string'&&/^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(a.value)&&
   typeof a.currency==='string'&&/^[A-Z]{3}$/.test(a.currency)&&text(a.qualification);
}
function validSourceReview(s,org){
 return s.reviewStatus===undefined||s.reviewStatus===null||s.reviewStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'||(org&&s.reviewStatus==='SOURCE_PASSAGE_REVIEWED');
}
function validRow(r){
 const org=r?.association==='reviewed-organization-relation';
 return !!r&&text(r.id)&&(org?r.caseId===null&&Array.isArray(r.relationIds)&&r.relationIds.length>0&&r.relationIds.every(id=>typeof id==='string'&&/^r-\d+$/.test(id))&&new Set(r.relationIds).size===r.relationIds.length:text(r.caseId))&&['reviewed-organization-relation','reviewed-case-event','reviewed-question-context','reviewed-case-context'].includes(r.association)
  &&text(r.subject)&&(r.association==="reviewed-case-context"?Object.hasOwn(contextStages,r.stage):Object.hasOwn(stages,r.stage))&&text(r.date)&&text(r.dateKind)
  &&(r.procurementId===null||text(r.procurementId))&&typeof r.note==='string'
  &&r.source&&text(r.source.id)&&text(r.source.publisher)&&['official-document','official-notice','official-report','reported-source'].includes(r.source.kind)&&safeUrl(r.source.url)&&validSourceReview(r.source,org)
  &&Array.isArray(r.parties)&&r.parties.every(p=>p&&text(p.id)&&text(p.name)&&["company","institution","organization"].includes(p.type)&&Object.hasOwn(roles,p.role)&&(p.role!=="contract-party"||org)&&(p.role!=="bidder"||(org&&r.stage==="cancelled")))
  &&new Set(r.parties.map(p=>p.id)).size===r.parties.length
  &&(r.association!=='reviewed-question-context'||r.parties.length===0)
  &&Array.isArray(r.amounts)&&r.amounts.every(validAmount)
  &&(!org||(r.parties.length>=2&&['contract','contract-cohort','cancelled'].includes(r.stage)&&r.note.trim()&&r.amounts.every(a=>a.kind==='contract')&&
     (r.dateKind==='reported-period-not-contract-date'?/^\d{4}\/\d{4}$/.test(r.date)&&Number(r.date.slice(0,4))>0&&Number(r.date.slice(5))>=Number(r.date.slice(0,4)):
      ['contract-date','reported-contract-reference-date','registry-date-not-contract-date','reported-event-date'].includes(r.dateKind)&&validGregorianDate(r.date,r.dateKind!=='reported-event-date'))))
  &&(r.association!=='reviewed-case-context'||(r.parties.length===0&&r.amounts.length===0&&r.procurementId===null&&validContext(r)));
}
function select(id,actor=false){
 const d=w.DOSIJE_UGOVORI_DATA;
 if(!text(id)||!d||d.schema!==SCHEMA||d.automaticGraphFacts!==0||!Array.isArray(d.rows)||
    d.rows.some(r=>!validRow(r))||new Set(d.rows.map(r=>r.id)).size!==d.rows.length)return [];
 const projected=d.rows.filter(r=>r.organizationProjection!==undefined);
 if(projected.some(r=>!validRow(r.organizationProjection)||r.association!=='reviewed-case-event'||r.organizationProjection.association!=='reviewed-organization-relation'||r.stage!=='cancelled'||r.parties.length!==0||
    ['stage','date','subject','procurementId'].some(k=>r[k]!==r.organizationProjection[k])||
    ['id','url','publisher','kind','reviewStatus'].some(k=>r.source[k]!==r.organizationProjection.source[k])||r.organizationProjection.organizationProjection!==undefined))return [];
 const all=d.rows.concat(projected.map(r=>r.organizationProjection));
 if(new Set(all.map(r=>r.id)).size!==all.length)return [];
 return all.filter(r=>actor?['reviewed-case-event','reviewed-organization-relation'].includes(r.association)&&r.parties.some(p=>p.id===id):r.caseId===id);
}
// Resolve only against the current loaded catalogue, not the card or a prior render.
function sourceRecordLink(source){
 const rows=w.DOSIJE_DATA?.sources;
 if(!Array.isArray(rows)||typeof source.id!=='string'||!source.id)return '';
 const matches=rows.filter(row=>row?.id===source.id);
 if(matches.length!==1||matches[0].url!==source.url||
    rows.filter(row=>row?.url===source.url).length!==1)return '';
 try{return ' · <a class="text-link" href="#/izvori?source='+esc(encodeURIComponent(source.id))+'">Запис извора</a>';}
 catch{return '';}
}
function card(r){
 const context=r.association==='reviewed-question-context';
 const caseContext=r.association==='reviewed-case-context';
 const byRole=r.parties.map(p=>`<li>${esc(roles[p.role])}: <a href="#/subjekt/${encodeURIComponent(p.id)}">${literalText(p.name)}</a></li>`).join('');
 const amounts=r.amounts.length?r.amounts.map(a=>`<li><strong>${esc(money[a.kind])}:</strong> ${esc(a.value)} ${esc(a.currency)} — ${esc(a.qualification)}</li>`).join(''):caseContext?'<li>Нема утврђене уговорене вредности или појединачне исплате у овом контексту.</li>':'<li>Износ није утврђен у овом приказу.</li>';
 const noPayment=r.amounts.some(a=>a.kind==='payment')?'':'<p>Исплата није утврђена у овом приказу.</p>';
 const dateLabel=r.dateKind==='contract-date'?'Датум уговора према извору':
   r.dateKind==='reported-contract-reference-date'?'Наведени датум основног уговора':
   r.dateKind==='registry-date-not-contract-date'?'Датум уписа (не датум уговора)':
   r.dateKind==='reported-quarter-not-contract-date'?'Пријављени квартал (не датум потписа)':
   r.dateKind==='reported-period-not-contract-date'?'Пријављени период (не датум уговора)':
   r.dateKind==='reported-due-context-date'?'Датум извештаја (не датум исплате)':
   r.dateKind==='decision-date'?'Датум одлуке':r.dateKind==='reported-framework-date'?'Пријављени датум оквира':'Датум навода / догађаја';
 const quarter=r.dateKind==='reported-quarter-not-contract-date'?/^(\d{4})-Q([1-4])$/.exec(r.date):null;
 const dateDisplay=r.dateKind==='reported-quarter-not-contract-date'?(quarter?Number(quarter[2])+'. квартал '+quarter[1]+'.':'Непознат квартал'):r.date;
 return `<article class="ugovori-record"><h3>${esc(r.subject)}</h3><p><strong>${esc((caseContext?contextStages:stages)[r.stage])}</strong> · ${esc(dateLabel)}: ${esc(dateDisplay)}${r.procurementId===null?'':' · '+literalText(r.procurementId)}</p>${context?'<p><em>Прегледани контекст конкретног питања, не нова потврда везе у графу.</em></p>':''}
 ${caseContext?'<p><em>Прегледани контекст предмета, не нова додела, уговор, исплата или потврда везе у графу.</em></p>':''}
 ${byRole?`<ul>${byRole}</ul>`:'<p>Наручилац / добављач: веза са профилом није утврђена у овом приказу.</p>'}
 <ul>${amounts}</ul>${noPayment}${r.source.reviewStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'?'<p>Извор чека уредничку проверу.</p>':''}${r.note?`<p>${esc(r.note)}</p>`:''}
 <p><a href="${esc(r.source.url)}" target="_blank" rel="noopener noreferrer">${literalText(r.source.publisher)} — извор (${esc(sourceKinds[r.source.kind])})</a>${sourceRecordLink(r.source)}</p></article>`;
}
function render(id,actor){
 const rows=select(id,actor);
 if(!rows.length)return '';
 const direct=rows.filter(r=>r.association==='reviewed-case-event');
 const org=rows.filter(r=>r.association==='reviewed-organization-relation');
 const context=rows.filter(r=>r.association==='reviewed-question-context');
 const caseContext=rows.filter(r=>r.association==='reviewed-case-context');
 return `<section class="scene-ugovori"><h2>Уговори и набавке</h2><p>Само изворно везани, прегледани записи. Процена, понуда, додела, уговор, аванс и исплата су различити подаци; износи се не сабирају. Непознат податак није нула.</p>${direct.map(card).join('')}${context.length?`<h3>Контекст прегледаног питања</h3>${context.map(card).join('')}`:''}${caseContext.length?`<h3>Контекст предмета (није евиденција набавки)</h3>${caseContext.map(card).join('')}`:''}${org.length?`<h3>Прегледане везе организација (без везивања за предмет)</h3>${org.map(card).join('')}`:''}</section>`;
}
w.DOSIJE_UGOVORI_VIEW=Object.freeze({renderCase:id=>render(id,false),renderActor:id=>render(id,true)});
})(window);
