(()=>{'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={'chronological-conflict':'Несагласност датума','report-only':'За сада само навод у извештају','execution-unverified':'Извршење није проверено овим прегледом','response-present':'Одговор је већ забележен'};
function select({sourceId,sources,reviews,tasks}={}){
 const empty={tasks:[],automaticGraphFacts:0};
 if(!Array.isArray(sources)||tasks?.schema!=='dosije.public.source-verification-tasks.v1'||!Array.isArray(tasks.tasks)||!Array.isArray(reviews?.sources)||typeof window.DOSIJE_SOURCE_REVIEWS?.selectForSource!=='function')return empty;
 const selected=sources.filter(s=>s?.id===sourceId);if(selected.length!==1||sources.filter(s=>s?.url===selected[0].url).length!==1)return empty;
 const definitions=reviews.sources.filter(s=>s?.url===selected[0].url);if(definitions.length!==1)return empty;
 const model=window.DOSIJE_SOURCE_REVIEWS.selectForSource({sourceId,sources,context:reviews});if(model.automaticGraphFacts!==0||!model.records.length)return empty;
 const qualifiedPrerequisites=new Map();
 const prerequisitesReady=t=>{
  if(!Object.hasOwn(t,'requiredReviewedSources'))return true;
  const required=t.requiredReviewedSources;
  if(!Array.isArray(required)||required.length===0)return false;
  const seen=new Set(),verified=[];
  for(const ref of required){
   if(!ref||typeof ref!=='object'||Array.isArray(ref)||typeof ref.sourceId!=='string'||!ref.sourceId.trim()||typeof ref.sourceUrl!=='string'||!Array.isArray(ref.pages)||!ref.pages.length||new Set(ref.pages).size!==ref.pages.length||!ref.pages.every(p=>Number.isInteger(p)&&p>0)||seen.has(ref.sourceId)||seen.has(ref.sourceUrl))return false;
   seen.add(ref.sourceId);seen.add(ref.sourceUrl);
   const definitions=reviews.sources.filter(s=>s?.id===ref.sourceId);
   if(definitions.length!==1||definitions[0].url!==ref.sourceUrl)return false;
   const canonical=sources.filter(s=>s?.url===ref.sourceUrl);
   if(canonical.length!==1||sources.filter(s=>s?.id===canonical[0].id).length!==1||sources.some(s=>s?.id===ref.sourceId&&s.url!==ref.sourceUrl))return false;
   let reviewed;try{reviewed=window.DOSIJE_SOURCE_REVIEWS.selectForSource({sourceId:canonical[0].id,sources,context:reviews});}catch{return false;}
   if(reviewed?.automaticGraphFacts!==0||reviewed.unresolvedCount||!Array.isArray(reviewed.records)||reviewed.records.length!==1)return false;
   const record=reviewed.records[0];
   if(!Array.isArray(record.visualReviewedPages)||!Array.isArray(record.locators)||!ref.pages.every(p=>record.visualReviewedPages.includes(p)&&record.locators.some(l=>l?.page===p)))return false;
   verified.push({sourceId:canonical[0].id,sourceUrl:ref.sourceUrl,title:record.title,pages:[...ref.pages]});
  }
  qualifiedPrerequisites.set(t,verified);
  return true;
 };
 const pages=new Set(model.records.flatMap(r=>r.visualReviewedPages||[]));const counts=new Map();for(const t of tasks.tasks)counts.set(t?.taskId,(counts.get(t?.taskId)||0)+1);
 return {automaticGraphFacts:0,tasks:tasks.tasks.filter(t=>t&&t.sourceUrl===selected[0].url&&t.sourceId===definitions[0].id&&t.automaticGraphFacts===0&&Object.hasOwn(labels,t.status)&&['taskId','prompt','why','whatWouldResolve'].every(k=>typeof t[k]==='string'&&t[k].trim())&&counts.get(t.taskId)===1&&Number.isInteger(t.locator?.page)&&pages.has(t.locator.page)&&prerequisitesReady(t)).map(t=>({taskId:t.taskId,status:t.status,prompt:t.prompt,why:t.why,whatWouldResolve:t.whatWouldResolve,page:t.locator.page,sourceUrl:t.sourceUrl,...(qualifiedPrerequisites.has(t)?{reviewedSources:qualifiedPrerequisites.get(t)}:{})}))};
}
function reviewedSourceLinks(task){
 if(!Array.isArray(task.reviewedSources))return '';
 const links=task.reviewedSources.map(source=>{
  try{if(typeof source?.sourceId!=='string'||!source.sourceId.trim()||!Array.isArray(source.pages)||!source.pages.length||!source.pages.every(p=>Number.isInteger(p)&&p>0))return '';
   const url=new URL(source.sourceUrl);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return '';
   const route='#/izvori?source='+encodeURIComponent(source.sourceId);
   return '<li><a href="'+esc(route)+'">'+esc(source.title||source.sourceId)+'</a> · '+source.pages.map(page=>{const target=new URL(url.href);target.hash='page='+page;return '<a href="'+esc(target.href)+'" target="_blank" rel="noopener noreferrer">PDF страна '+page+'</a>';}).join(' · ')+'</li>';
  }catch{return '';}
 }).filter(Boolean);
 return links.length?'<div class="task-reviewed-sources"><h4>Већ прегледани извори за ову проверу</h4><p>Ове референце објашњавају исправку задатка; не доказују извршење или плаћање.</p><ul>'+links.join('')+'</ul></div>':'';
}
function render(model){if(model?.automaticGraphFacts!==0||!Array.isArray(model.tasks)||!model.tasks.length)return '';return '<section class="source-verification-tasks"><h2>Следеће провере и већ забележени одговори</h2><p>Непроверено у овом пакету не значи да документ не постоји. Ово нису нови налази о одговорности нити аутоматске везе са другим предметима.</p>'+model.tasks.map(t=>{let u;try{u=new URL(t.sourceUrl);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return '';u.hash='page='+t.page;}catch{return '';}
return '<article><h3>'+esc(t.prompt)+'</h3><p><strong>Статус:</strong> '+esc(labels[t.status])+'</p><p>'+esc(t.why)+'</p><p><strong>'+(t.status==='response-present'?'Сачувати постојећи контекст:':'Шта је потребно за проверу:')+'</strong> '+esc(t.whatWouldResolve)+'</p><a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">Место у извештају: PDF страна '+esc(t.page)+'</a>'+reviewedSourceLinks(t)+'</article>';}).join('')+'</section>';}
window.DOSIJE_SOURCE_VERIFICATION=Object.freeze({select,render});})();
