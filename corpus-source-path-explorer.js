(function(root){'use strict';
const docId=x=>typeof x==='string'&&/^doc:[a-f0-9]{64}$/.test(x),maxSteps=8;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function build({startDocumentId,choices=[],nativeIndex}={}){
 const hold=reason=>({available:false,reason,partial:true,automaticGraphFacts:0,bodyVersionReviewed:false});
 const runtime=root.DOSIJE_CORPUS_NATIVE_LINKS;
 if(!docId(startDocumentId)||!Array.isArray(choices)||choices.length>maxSteps||nativeIndex?.available!==true||nativeIndex.automaticGraphFacts!==0||typeof nativeIndex.forDocument!=='function'||typeof runtime?.validModel!=='function')return hold('PATH_OR_NATIVE_LAYER_UNAVAILABLE');
 let current=startDocumentId;const seen=new Set([current]),steps=[];
 const read=id=>{try{const m=nativeIndex.forDocument(id);return runtime.validModel(m)&&m.sourceDocumentId===id?m:null;}catch{return null;}};
 if(!read(current))return hold('START_DOCUMENT_UNAVAILABLE');
 for(const choice of choices){
  if(!choice||Object.keys(choice).sort().join(',')!=='sourceDocumentId,targetDocumentId,targetUrl'||choice.sourceDocumentId!==current||!docId(choice.targetDocumentId)||typeof choice.targetUrl!=='string')return hold('INVALID_EXPLICIT_CHOICE');
  const m=read(current);if(!m)return hold('SOURCE_DOCUMENT_UNAVAILABLE');
  const pairs=m.pairs.filter(p=>p.targetUrl===choice.targetUrl&&p.targetDocumentIds.includes(choice.targetDocumentId));
  if(pairs.length!==1||!read(choice.targetDocumentId))return hold('STALE_OR_AMBIGUOUS_TRANSITION');
  const p=pairs[0],revisitsVersion=seen.has(choice.targetDocumentId);
  steps.push({sourceDocumentId:current,sourceUrl:p.sourceUrl,targetUrl:p.targetUrl,targetDocumentId:choice.targetDocumentId,anchors:p.anchors.map(a=>({...a})),revisitsVersion,targetBytesAtSourceCapture:'UNKNOWN',relationKind:'USER_NAVIGATION_OVER_LITERAL_HYPERLINK',automaticGraphFacts:0,bodyVersionReviewed:false});
  current=choice.targetDocumentId;seen.add(current);
 }
 const last=read(current);if(!last)return hold('CURRENT_DOCUMENT_UNAVAILABLE');
 return {available:true,scope:'USER_SELECTED_LITERAL_PATH_NOT_EVIDENCE_CHAIN',startDocumentId,currentDocumentId:current,steps,choices:choices.map(c=>({...c})),next:last.pairs.map(p=>({sourceDocumentId:current,sourceUrl:p.sourceUrl,targetUrl:p.targetUrl,targetDocumentIds:[...p.targetDocumentIds],anchors:p.anchors.map(a=>({...a}))})),atStepLimit:steps.length===maxSteps,maxSteps,partial:true,identityStatus:'UNKNOWN',sourceIndependence:'NOT_ASSESSED',automaticGraphFacts:0,bodyVersionReviewed:false};
}
function render(input,{nativeIndex}={}){
 const m=input?.available===true?build({startDocumentId:input.startDocumentId,choices:input.choices,nativeIndex}):null;
 if(!m?.available||m.scope!=='USER_SELECTED_LITERAL_PATH_NOT_EVIDENCE_CHAIN'||m.automaticGraphFacts!==0||m.bodyVersionReviewed!==false)return '<p role="status">Путања није доступна или више не одговара текућем снимку. Не прескачемо неважећи корак.</p>';
 return '<section aria-label="Изабрана путања изворних линкова"><h3>Истражи путању, корак по корак</h3><p><strong>Ово је твој навигациони избор, не ланац потврде тврдње.</strong> Сачувани линк води ка адреси. Верзију на тој адреси бираш засебно; није познато које је циљне бајтове аутор тада видео. Кораци не доказују цитирање, независност, след догађаја или везу актера и предмета.</p><p>Почетна верзија: <code>'+esc(m.startDocumentId)+'</code></p><ol>'+m.steps.map(s=>'<li><p><a href="'+esc(s.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Изворна адреса</a> → <a href="'+esc(s.targetUrl)+'" target="_blank" rel="noopener noreferrer">Дословна циљна адреса</a></p><p>Изабрана циљна верзија: <code>'+esc(s.targetDocumentId)+'</code>'+(s.revisitsVersion?' · ПОВРАТАК НА РАНИЈУ ВЕРЗИЈУ, НЕ НОВА ПОТВРДА':'')+'</p><details><summary>Порекло овог корака и тачни локатори</summary><code>'+esc(s.sourceDocumentId)+'</code>'+s.anchors.map(a=>'<dl>'+Object.entries(a).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd style="overflow-wrap:anywhere">'+esc(v)+'</dd>').join('')+'</dl>').join('')+'</details></li>').join('')+'</ol><p>Обухват линкова је делимичан. Неприказан наставак није доказ одсуства линкова.</p>'+(m.atStepLimit?'<p role="status">Достигнуто је ограничење од осам корака. Можеш почети нову путању од текуће верзије.</p>':m.next.map(p=>'<fieldset><legend>Следећа адреса: '+esc(p.targetUrl)+'</legend><p>Изабери верзију експлицитно; не претпостављамо њен садржај у тренутку снимања изворног линка.</p>'+p.targetDocumentIds.map(id=>'<button type="button" data-corpus-action="path-step" data-target-url="'+esc(p.targetUrl)+'" data-document-id="'+esc(id)+'">Изабери верзију '+esc(id.slice(4))+'</button>').join('')+'</fieldset>').join(''))+'<button type="button" data-corpus-action="path-undo"'+(!m.steps.length?' disabled':'')+'>Врати један корак</button> <button type="button" data-corpus-action="path-reset">Заврши путању</button></section>';
}
root.DOSIJE_CORPUS_SOURCE_PATH_EXPLORER=Object.freeze({build,render,maxSteps});})(typeof window!=='undefined'?window:globalThis);
