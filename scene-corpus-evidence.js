(() => {
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list=x=>Array.isArray(x)?x:[];
const id=x=>{try{return typeof x==='string'&&x.trim()?encodeURIComponent(x):'';}catch{return '';}};
const safe=x=>{try{const u=new URL(x);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?x:'';}catch{return '';}};
const locatorLabels={section:'Одељак',page:'Страна',paragraph:'Пасус',ooxmlParagraph:'DOCX пасус',headingText:'Наслов одељка',headingId:'ID одељка',kind:'Врста места',tableIndex:'Табела',rowIndex:'Ред',worksheet:'Лист',selector:'Избор у HTML-у',cells:'Ћелије'};
const structuralPositionLabels={blockIndex:'Број блока у локатору',segmentIndex:'Број сегмента у локатору',paragraphIndex:'Број пасуса у локатору'};
const positivePosition=x=>Number.isSafeInteger(x)&&x>0;
function noticePositionFields(l){
 if(!positivePosition(l?.segmentIndex))return positivePosition(l?.blockIndex)?[['blockIndex',structuralPositionLabels.blockIndex]]:[];
 const segment=['segmentIndex','Број сегмента у локатору'];
 if(l.kind==='paragraph'&&positivePosition(l.paragraphIndex))return [segment,['paragraphIndex','Број пасуса у локатору']];
 if(l.kind==='list-item'&&positivePosition(l.listIndex)&&positivePosition(l.itemIndex))return [segment,['listIndex','Број листе у локатору'],['itemIndex','Број ставке у локатору']];
 if(l.kind==='table-row'&&positivePosition(l.tableIndex)&&positivePosition(l.rowIndex))return [segment];
 return [];
}
function locators(record,translateLabel){
 const rows=list(record.locators).map(l=>{
  const fields=Object.entries(locatorLabels).filter(([k])=>typeof l?.[k]==='string'||Number.isSafeInteger(l?.[k])||k==='cells'&&Array.isArray(l?.cells));
  // Keep the publisher's printed label separate from the physical PDF position.
  if(Number.isSafeInteger(l?.physicalPage)&&l.physicalPage>0)fields.push(['physicalPage','Физичка страна PDF-а']);
  if(Number.isSafeInteger(l?.printedPage)&&l.printedPage>0||typeof l?.printedPage==='string'&&/^[1-9][0-9]{0,15}$/.test(l.printedPage))fields.push(['printedPage','Ознака штампане стране']);
  if(record.sourceType==='official-notice-review')fields.push(...noticePositionFields(l));
  if(record.sourceType==='official-statement')fields.push(...Object.entries(structuralPositionLabels).filter(([k])=>Number.isSafeInteger(l?.[k])&&l[k]>0));
  return fields.map(([k,label])=>esc(translateLabel(label))+': '+esc(Array.isArray(l[k])?l[k].join(', '):l[k])).join(' · ');
 }).filter(Boolean);
 return rows.length?'<ul class="ce-locators">'+rows.map(value=>'<li>'+value+'</li>').join('')+'</ul>':'';
}
function scopeRecord(r,translateLabel){return (window.DOSIJE_EDITORIAL_REVIEW_HISTORY?.render(r)||'')+'<section class="ce-qualified-record"><h4>'+esc(r.title||'Приписани преглед наведеног дела извора')+'</h4><dl><dt>Шта извор наводи</dt><dd>'+esc(r.summary||'Није доступно')+'</dd><dt>Шта то не утврђује</dt><dd>'+esc(r.qualification||'Није доступно')+'</dd><dt>Противконтекст</dt><dd>'+esc(r.countercontext||'Није доступно')+'</dd><dt>Порекло и права</dt><dd>'+esc(r.rights||'Није доступно')+'</dd></dl><h5>Тачна места прегледа</h5>'+locators(r,translateLabel)+'</section>';}
function directReferences(p){
 const rows=list(p.directReferenceQuestions).filter(q=>id(q.questionId)&&q.sourceId===p.sourceId&&q.sourceUrl===p.url&&q.pathKind==='DECLARED_EVIDENCE_REFERENCE_NOT_QUALIFIED_BINDING'&&q.bodyVersionReviewed===false&&q.automaticGraphFacts===0);
 return '<section class="ce-direct-references"><h4>Изворне референце питања</h4><p>Питање изричито наводи овај извор. То није квалификована допунска веза, потврда тврдње, независности извора или преглед ове верзије тела.</p>'+ (p.directReferenceAvailability!=='AVAILABLE'?'<p role="status">Приказан је само успешно разрешен део референци; потпун обухват није познат.</p>':'')+'<ul>'+rows.map(q=>'<li><a href="#/signali?pitanje='+id(q.questionId)+'">'+esc(q.label||q.questionId)+'</a>'+ (q.unresolvedRefs?'<p>Део других референци овог питања није разрешен. Оне нису коришћене за овај пут.</p>':'')+'</li>').join('')+'</ul>'+(!rows.length?'<p>У овом снимку није разрешена изворна референца ка питању; то не доказује да веза не постоји.</p>':'')+'</section>';
}
function render(model,{translateLabel=value=>value}={}){
 if(typeof translateLabel!=='function')translateLabel=value=>value;
 if(model?.available!==true||model.automaticGraphFacts!==0||model.scope!=='SOURCE_LEVEL_NOT_SELECTED_BODY_VERSION')return '<section class="corpus-evidence"><h2>Од корпуса до доказног трага</h2><p role="status">Квалификовани изворни путеви нису доступни. То није нула прегледа или доказних веза.</p></section>';
 const paths=list(model.paths).filter(p=>id(p.sourceId)&&safe(p.url)&&p.scope==='SOURCE_LEVEL_NOT_SELECTED_BODY_VERSION'&&p.bodyVersionReviewed===false);
 return '<section class="corpus-evidence" aria-label="Квалификовани изворни путеви из корпуса"><h2>Документ → извор → истраживачка питања</h2><p class="ce-boundary"><strong>Преглед извора на истој тачној адреси; ова сачувана верзија тела није потврђена тим прегледом.</strong> Механички статус и UNREVIEWED ознака записа остају непромењени.</p>'+(paths.length?paths.map(p=>'<article class="ce-source"><h3>'+esc(p.title||p.url)+'</h3><p><a href="#/izvori?source='+id(p.sourceId)+'">Отвори постојећи запис извора</a> · <a href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">Оригинал</a></p><div class="ce-trace"><span>Изабрана верзија корпуса</span><span aria-label="тачно поклапање URL адресе">→ тачна URL адреса →</span><span>Постојећи извор</span></div>'+(p.reviewAvailability!=='AVAILABLE'?'<p role="status">Доступност свих квалификованих прегледа није утврђена. Следе само успешно разрешени записи.</p>':'')+(list(p.records).length?list(p.records).map(r=>scopeRecord(r,translateLabel)).join(''):p.reviewAvailability==='AVAILABLE'?'<p>У учитаном пакету није разрешен квалификован преглед овог извора. То није оцена његове релевантности.</p>':'')+directReferences(p)+'<section class="ce-questions"><h4>Изричито квалификовани путеви ка питањима</h4><p>Ово нису машински закључене везе, доказ кривице или аутоматски затворене доказне празнине. Улога извора важи само у наведеном обухвату.</p>'+list(p.questions).filter(q=>id(q.questionId)).map(q=>'<details><summary>'+esc(q.label||q.questionId)+'</summary><p><a href="#/signali?pitanje='+id(q.questionId)+'">Отвори питање, захтеване доказе и противпровере</a></p><p><strong>Улога:</strong> '+esc(q.contextLabel||q.contextRoleLabel||q.contextRole||'Изричито одобрена допунска веза')+'</p>'+scopeRecord(q,translateLabel)+'</details>').join('')+(p.questionAvailability!=='AVAILABLE'?'<p role="status">Путеви ка питањима нису у потпуности доступни; број није познат.</p>':!list(p.questions).length?'<p>Нема разрешене квалификоване допунске везе у овом снимку. Изворне референце питања нису овде пребројане.</p>':'')+'</section></article>').join(''):'<p>Тачна адреса није разрешена у учитаном регистру извора. Нисмо је спајали по имену, теми или сличном URL-у.</p>')+'</section>';
}
window.DOSIJE_CORPUS_EVIDENCE_SCENE=Object.freeze({render});
})();
