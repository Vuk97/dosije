(() => {
'use strict';
'use strict';
/*
 * An explicit, supplementary public locator-keyword search. This indexing
 * layer does not alter the original query/pagination, verify a title or
 * join identities. A caller must render results as lexical locator leads.
 */
const cyr = Object.fromEntries(Array.from('абвгдђежзијклљмнњопрстћуфхцчџш')
  .map((c,i)=>[c,'a b v g d dj e z z i j k l lj m n nj o p r s t c u f h c c dz s'.split(' ')[i]]));

function words(s) {
  if(typeof s!=='string')return [];
  const source=s.toLocaleLowerCase('sr').normalize('NFC').replace(/đ/gu,'dj')
    .replace(/[абвгдђежзијклљмнњопрстћуфхцчџш]/gu,c=>cyr[c])
    .normalize('NFKD').replace(/\p{Mark}/gu,'');
  return source.match(/[a-z0-9]+/gu)||[];
}
function searchPhrase(s) {
  if(typeof s!=='string'||s.length>240||!/^\p{Letter}[\p{Letter}\p{Mark}\p{Number} -]*$/u.test(s.trim()))return [];
  const p=words(s);
  // No URL, ID or one-word autocorrection; no implicit expansion.
  return p.length>=2&&p.length<=12&&p.some(w=>w.length>2)?p:[];
}
function locatorWords(u) {
  try {
    const p=new URL(u);
    if(p.protocol!=='https:'||p.username||p.password||p.search||p.hash)return [];
    const stem=p.pathname.replace(/\/$/u,'').split('/').at(-1);
    if(!stem||/%(?:2f|5c|23|3f|00|25)/iu.test(stem))return [];
    const clear=decodeURIComponent(stem).replace(/\.(?:html?|aspx?|php)$/iu,'');
    if(!/^[\p{Letter}\p{Mark}\p{Number}-]+$/u.test(clear)||!clear.includes('-'))return [];
    return words(clear);
  } catch { return []; }
}
function build(items) {
  const postings=new Map(), entries=[];
  const ids=new Set();
  for(const row of items) {
    if(typeof row.documentId!=='string'||row.documentId!=='doc:'+row.bodyHash||
        !/^[a-f0-9]{64}$/u.test(row.bodyHash)||ids.has(row.documentId))throw Error('discovery identity mismatch');
    ids.add(row.documentId);
    for(const url of new Set(row.urls||[])){
      const tokens=locatorWords(url);
      if(tokens.length<2)continue;
      const index=entries.length;
      entries.push({documentId:row.documentId, bodyHash:row.bodyHash,url,tokens});
      for(const key of new Set(tokens.slice(0,-1).map((t,i)=>t+' '+tokens[i+1]))){
        if(!postings.has(key))postings.set(key,[]);
        postings.get(key).push(index);
      }
    }
  }
  return Object.freeze({entries:entries.length,query(q,{scopeIds,exactHitIds}={}){
    const phrase=searchPhrase(q), results=new Map();
    if(!phrase.length)return {hits:[],entriesEvaluated:0};
    // Search the rarest adjacent token pair, then verify the entire phrase in
    // the same locator. Never concatenate fields or mix across companion URLs.
    let smallest=null;
    for(let i=0;i<phrase.length-1;i++){
      const group=postings.get(phrase[i]+' '+phrase[i+1])||[];
      if(smallest===null||group.length<smallest.length)smallest=group;
    }
    let evaluated=0;
    for(const i of smallest){
      const e=entries[i];
      if(scopeIds&&!scopeIds.has(e.documentId)||exactHitIds?.has(e.documentId))continue;
      evaluated++;
      const at=e.tokens.findIndex((_,offset)=>phrase.every((t,j)=>t===e.tokens[offset+j]));
      if(at<0)continue;
      if(!results.has(e.documentId))results.set(e.documentId,{
        documentId:e.documentId, bodyHash:e.bodyHash, matchingLocatorUrls:[],
        kind:'PUBLIC_URL_LEXICAL_LEAD_ONLY', articleTitleInferred:false,
        identityAliasInferred:false, independentCorroborationInferred:false, automaticGraphFacts:0
      });
      results.get(e.documentId).matchingLocatorUrls.push(e.url);
    }
    return {hits:[...results.values()],entriesEvaluated:evaluated};
  }});
}

const list=x=>Array.isArray(x)?x:[];
const safe=x=>{try{const u=new URL(x);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}};
const encoded=x=>{try{return typeof x==='string'&&x?encodeURIComponent(x):'';}catch{return '';}};
function create({discovery,legacy,entities,cases,entityRoute,candidatePathsEnabled=false,evidenceIndex,evidenceAPI,questionCoverage,legacyCandidateIndex}={}){
 if(discovery?.mode!=='PUBLIC_METADATA_ONLY'||!Array.isArray(discovery.items))throw Error('Qualified metadata unavailable');
 const privateExcluded=Object.hasOwn(discovery.snapshot||{},'privacyExcludedDocuments')?discovery.snapshot.privacyExcludedDocuments:0;
 const hasPrivateAdmissionSnapshot=Object.hasOwn(discovery.snapshot||{},'privateAdmissionExcludedDocuments');
 const hasPrivateAdmissionExport=Object.hasOwn(discovery,'privateAdmissionExcludedDocuments');
 const privateAdmissionExcluded=hasPrivateAdmissionSnapshot?discovery.snapshot.privateAdmissionExcludedDocuments:hasPrivateAdmissionExport?discovery.privateAdmissionExcludedDocuments:0;
 if((hasPrivateAdmissionSnapshot&&hasPrivateAdmissionExport&&discovery.privateAdmissionExcludedDocuments!==privateAdmissionExcluded)||!Number.isSafeInteger(privateAdmissionExcluded)||privateAdmissionExcluded<0)throw Error('Snapshot private admission coverage unavailable');
 if(!Number.isSafeInteger(privateExcluded)||privateExcluded<0||discovery.snapshot?.omittedNoAdmissibleUrl<0||!Number.isSafeInteger(discovery.snapshot?.unionDistinctVersions)||!Number.isSafeInteger(discovery.snapshot?.omittedNoAdmissibleUrl)||discovery.snapshot.publicMetadataRows!==discovery.items.length||discovery.snapshot.unionDistinctVersions!==discovery.items.length+discovery.snapshot.omittedNoAdmissibleUrl+privateExcluded+privateAdmissionExcluded)throw Error('Snapshot coverage unavailable');
 const unique=(rows)=>{let m=new Map();for(const r of rows){if(!r?.id)continue;m.set(r.id,m.has(r.id)?null:r);}return m;};
 const historicalAvailable=legacyCandidateIndex?.available===true&&legacyCandidateIndex.automaticGraphFacts===0&&legacyCandidateIndex.identityStatus==='UNKNOWN'&&legacyCandidateIndex.byDocument instanceof Map;
 const targetDirectory=historicalAvailable?window.DOSIJE_CORPUS_TARGET_DIRECTORY?.build(legacyCandidateIndex):null;
 const nativeLinkIndex=window.DOSIJE_CORPUS_NATIVE_LINKS?.create({data:window.DOSIJE_CORPUS_NATIVE_LINK_DATA,discovery});
 const registryAvailable=historicalAvailable||candidatePathsEnabled===true&&Array.isArray(entities)&&Array.isArray(cases);
 const E=unique(list(entities)),C=unique(list(cases)),seen=new Set(),rows=[];
 for(const raw of discovery.items){
  if(!/^doc:[a-f0-9]{64}$/.test(raw?.documentId)||raw.documentId!=='doc:'+raw.bodyHash||seen.has(raw.documentId))throw Error('Ambiguous document identity');
  seen.add(raw.documentId);
  const urls=[...new Set(list(raw.urls).map(safe).filter(Boolean))];
  if(!urls.length)continue;
  const foundOld=legacy?.documents?.[raw.bodyHash],old=foundOld?.bodyHash===raw.bodyHash?foundOld:null,candidates=[];
  const historical=historicalAvailable?legacyCandidateIndex.byDocument.get(raw.documentId):null;
  if(historical?.available===true)candidates.push(...historical.candidates);
  for(const [field,type,registry] of (!historicalAvailable&&registryAvailable?[['actorCandidateIds','actor',E],['caseCandidateIds','case',C]]:[])){
   for(const targetId of [...new Set(list(old?.[field]))]){
    const target=registry.get(targetId);if(!target||!encoded(targetId))continue;
    let href=type==='case'?'#/slucaj/'+encoded(targetId):typeof entityRoute==='function'?entityRoute(target):'';
    if(!/^#\/(?:slucaj|subjekt|akter|osoba)\/[A-Za-z0-9%._~-]+$/.test(href))continue;
    candidates.push({documentId:raw.documentId,targetId,targetType:type,targetTitle:target.name||target.title||targetId,href,kind:'LEGACY_LEXICAL_CANDIDATE',reviewStatus:'UNREVIEWED',automaticGraphFacts:0,method:old.textCheck||'LEGACY_CANDIDATE_INDEX',matchedTerms:[],sourcePosition:{label:'Сачувано поклапање у старом индексу; тачан пасус није учитан.'}});
   }
  }
  const current=raw.custody==='CURRENT_BODY_HASH_VERIFIED',processed=['EXTRACTED_TEXT','PDF_TEXT_NOT_VISUAL','HTML_DOCUMENT_TEXT_UNSCOPED','HTML_SOURCE_CONTAINER_TEXT_UNREVIEWED','OOXML_BODY_PARAGRAPHS'].includes(raw.availability);
  rows.push({id:raw.documentId,bodyVersionSha256:raw.bodyHash,title:raw.titleStatus==='HOSTNAME_ONLY'?new URL(urls[0]).hostname:(typeof raw.title==='string'?raw.title:new URL(urls[0]).hostname),url:urls[0],urls,publisher:new URL(urls[0]).hostname,processingStatus:raw.availability||'UNKNOWN',downloadStatus:current?'CURRENT_BODY_HASH_VERIFIED':raw.custody==='LEGACY_INDEX_ONLY'?'LEGACY_INDEX_ONLY':'UNKNOWN',reviewStatus:'UNREVIEWED',extractionScope:'Потпуност чланка није утврђена. Стари индекс није нова провера тела.',verifiedQuestionCount:null,candidateKnownCount:historicalAvailable&&historical?.available?candidates.length:null,candidateCoveragePartial:historicalAvailable&&historical?.partial===true,candidateCount:historicalAvailable?(historical?.available&&!historical.partial?candidates.length:null):registryAvailable?candidates.length:null,candidatePathsAvailable:historicalAvailable?historical?.available===true:registryAvailable,candidates,current,processed});
 }
 const evidenceAvailable=evidenceIndex?.available===true&&evidenceIndex.automaticGraphFacts===0&&typeof evidenceAPI?.pathsForDocument==='function'&&typeof evidenceAPI?.balancedQualifiedSearch==='function';
 const evidenceByDocument=new Map(),qualifiedTextByDocument=new Map(),rawById=new Map(discovery.items.map(x=>[x.documentId,x]));
 if(evidenceAvailable)for(const row of rows){const raw=rawById.get(row.id);const paths=evidenceAPI.pathsForDocument(evidenceIndex,{urls:raw.urls});evidenceByDocument.set(row.id,paths);qualifiedTextByDocument.set(row.id,evidenceAPI.balancedQualifiedSearch(paths));row.sourceReviewCount=(paths.paths||[]).reduce((n,p)=>n+(p.records?.length||0),0);row.directReferenceCount=(paths.paths||[]).reduce((n,p)=>n+(p.directReferenceQuestions?.length||0),0);row.qualifiedQuestionPathCount=(paths.paths||[]).reduce((n,p)=>n+(p.questions?.length||0),0);}
 const sourceCatalogIndex=evidenceAvailable?window.DOSIJE_CORPUS_SOURCE_CATALOG?.create({discovery,evidenceByDocument}):null;
 const wholeVersionIds=sourceCatalogIndex?.available?rows.map(r=>r.id):null;
 // The facet needs membership only. Older catalog modules keep the exact full-query fallback.
 const compactMembership=wholeVersionIds&&sourceCatalogIndex.selectedResolvedVersionIds?.(wholeVersionIds);
 const catalogResolvedDocuments=new Set(Array.isArray(compactMembership)?compactMembership:
  ((wholeVersionIds&&sourceCatalogIndex.query(wholeVersionIds))?.groups||[]).flatMap(g=>g.documentIds));
 const targetWorkspace=historicalAvailable?window.DOSIJE_CORPUS_TARGET_WORKSPACE?.create({historicalIndex:legacyCandidateIndex,directory:targetDirectory,evidenceByDocument}):null;
 for(const row of rows){row.nativeLinkKnownCount=nativeLinkIndex?.available?nativeLinkIndex.forDocument(row.id).knownPairs:0;}
 const byId=new Map(rows.map(r=>[r.id,r]));
 const locatorOwnerPaths=()=>rows.flatMap(row=>{
  const raw=rawById.get(row.id), paths=evidenceByDocument.get(row.id)?.paths||[];
  const urls=[...new Set(paths.filter(p=>p.reviewAvailability==='AVAILABLE'&&safe(p.url)===p.url&&
    raw.urls.includes(p.url)&&p.records?.some(r=>r.sourceId===p.sourceId&&r.sourceUrl===p.url))
   .map(p=>p.url))];
  return urls.length?[{documentId:row.id,bodyHash:raw.bodyHash,urls}]:[];
 });
 let reviewedLocatorRows=null,locatorIndex=null;
 const reviewedSourceIds=new Set(),sourceQuestionPairs=new Set();let versionsWithSourceReview=0;
 for(const model of evidenceByDocument.values()){let hasReview=false;for(const path of model.paths||[]){if(path.records?.length){reviewedSourceIds.add(path.sourceId);hasReview=true;}for(const q of path.questions||[])sourceQuestionPairs.add(JSON.stringify([path.sourceId,q.questionId]));}if(hasReview)versionsWithSourceReview++;}
 const questionCoveragePartial=!!evidenceAvailable&&[...evidenceIndex.byUrl.values()].some(p=>p.questionAvailability!=='AVAILABLE');
 const questionPathsAvailable=evidenceAvailable&&evidenceIndex.questionsAvailable===true&&(!questionCoveragePartial||sourceQuestionPairs.size>0);
 const directPairs=new Set();for(const m of evidenceByDocument.values())for(const p of m.paths||[])for(const q of p.directReferenceQuestions||[])directPairs.add(JSON.stringify([p.sourceId,q.questionId]));
 const directPathsAvailable=evidenceAvailable&&evidenceIndex.directReferencesAvailable===true&&(evidenceIndex.directReferenceUnresolved===0||directPairs.size>0);
 const sourceEvidenceCoverage={available:evidenceAvailable,resolvedDirectReferencePairs:directPathsAvailable?directPairs.size:null,directReferencesPartial:!!evidenceIndex?.directReferenceUnresolved,reviewedSources:evidenceIndex?.reviewAvailable===true?reviewedSourceIds.size:null,versionsAtReviewedSourceUrls:evidenceIndex?.reviewAvailable===true?versionsWithSourceReview:null,qualifiedSourceQuestionPairs:questionPathsAvailable?sourceQuestionPairs.size:null,knownResolvedQuestionPairs:sourceQuestionPairs.size,questionCoveragePartial,partial:!!evidenceAvailable&&[...evidenceIndex.byUrl.values()].some(p=>p.reviewAvailability!=='AVAILABLE'||p.questionAvailability!=='AVAILABLE'),selectedBodyVersionsReviewed:0};
 const coverage=window.DOSIJE_CORPUS_COVERAGE?.build(discovery);
 const corridor=evidenceAvailable?window.DOSIJE_CORPUS_QUESTION_CORRIDOR?.build(evidenceByDocument):null;
 const chronologyCache=new Map();
 const corridorById=new Map((corridor?.questions||[]).map(q=>[q.id,q]));
 const comparisonQuestions=questionCoverage?.available===true&&questionCoverage.automaticGraphFacts===0?unique(list(questionCoverage.rows)):new Map();
 function compareQuestions(leftId,rightId){if(!evidenceAvailable||!window.DOSIJE_CORPUS_QUESTION_COMPARISON?.build)throw Error('QUESTION_COMPARISON_UNAVAILABLE');const left=comparisonQuestions.get(leftId),right=comparisonQuestions.get(rightId);if(!left||!right||leftId===rightId)throw Error('QUESTION_COMPARISON_IDENTITY_UNAVAILABLE');const chronology=q=>{if(!chronologyCache.has(q.id))chronologyCache.set(q.id,window.DOSIJE_CORPUS_QUESTION_CHRONOLOGY.build(evidenceByDocument,q));return chronologyCache.get(q.id);};const result=window.DOSIJE_CORPUS_QUESTION_COMPARISON.build({left:chronology(left),right:chronology(right),leftCoverage:left,rightCoverage:right});if(!result.available)throw Error('QUESTION_COMPARISON_UNAVAILABLE');return result;}
 const rawQuestions=unique(list(window.DOSIJE_SIGNALS?.signals));
 const counts={metadata:rows.length,downloaded:rows.filter(r=>r.current).length,processed:rows.filter(r=>r.processed).length,reviewed:null};
 function query(state={}){
  const v=window.DOSIJE_CORPUS_WORKBENCH.validateState(state);if(!v.valid)throw Error(v.error);
  if((v.presentation==='sources'||v.links==='source-unresolved')&&sourceCatalogIndex?.available!==true)throw Error('SOURCE_CATALOG_UNAVAILABLE');
  if(v.status==='reviewed'||v.links==='verified')throw Error('QUALIFIED_PATH_DATA_UNAVAILABLE');
  if(!registryAvailable&&(v.links==='candidate'||v.entityId||v.caseId))throw Error('CURRENT_TYPED_REGISTRY_UNAVAILABLE');
  if(v.links==='native-hyperlink'&&nativeLinkIndex?.available!==true)throw Error('LITERAL_NATIVE_LINK_DATA_UNAVAILABLE');
  if(v.links==='direct-reference'&&!directPathsAvailable)throw Error('DIRECT_REFERENCE_INDEX_UNAVAILABLE');
  if(v.links==='qualified-source'&&(!evidenceAvailable||evidenceIndex.reviewAvailable!==true)||v.links==='qualified-question'&&!questionPathsAvailable)throw Error('SOURCE_EVIDENCE_INDEX_UNAVAILABLE');
  if(v.questionId&&(!comparisonQuestions.get(v.questionId)||!rawQuestions.get(v.questionId)))throw Error('QUESTION_CORRIDOR_UNAVAILABLE');
  const corridorSelection=v.questionId?(corridorById.get(v.questionId)||{id:v.questionId,label:comparisonQuestions.get(v.questionId).label,documentIds:[],declaredDocumentIds:[],qualifiedDocumentIds:[],declaredSourceCount:comparisonQuestions.get(v.questionId).resolvedSourceRefs,qualifiedSourceCount:comparisonQuestions.get(v.questionId).qualifiedSourceCount}):null, corridorDocuments=corridorSelection?new Set(corridorSelection.documentIds):null;
  let questionChronology=null;if(corridorSelection&&window.DOSIJE_CORPUS_QUESTION_CHRONOLOGY?.build){if(!chronologyCache.has(v.questionId))chronologyCache.set(v.questionId,window.DOSIJE_CORPUS_QUESTION_CHRONOLOGY.build(evidenceByDocument,corridorSelection));questionChronology=chronologyCache.get(v.questionId);}
  const researchWorkspace=v.questionId?window.DOSIJE_CORPUS_RESEARCH_WORKSPACE?.build({question:rawQuestions.get(v.questionId),coverage:comparisonQuestions.get(v.questionId),chronology:questionChronology,snapshot:discovery.snapshot}):null;
  const questionComparison=v.compareLeft?compareQuestions(v.compareLeft,v.compareRight):null;
  const q=v.q.toLocaleLowerCase('sr');
  const inCurrentFilters=r=>(!v.host||r.urls.some(url=>new URL(url).hostname===v.host))&&
   (v.status==='all'||v.status==='metadata'&&!r.current||v.status==='downloaded'&&r.current||v.status==='processed'&&r.processed||v.status==='failed'&&['NO_SELECTABLE_TEXT','EXTRACTION_HOLD'].includes(r.processingStatus)||v.status==='unknown'&&r.processingStatus==='UNKNOWN')&&
   (v.links==='all'||v.links==='source-unresolved'&&!catalogResolvedDocuments.has(r.id)||v.links==='native-hyperlink'&&r.nativeLinkKnownCount>0||v.links==='direct-reference'&&(corridorSelection?corridorSelection.declaredDocumentIds.includes(r.id):r.directReferenceCount>0)||v.links==='candidate'&&r.candidates.length>0||v.links==='qualified-source'&&r.sourceReviewCount>0||v.links==='qualified-question'&&(corridorSelection?corridorSelection.qualifiedDocumentIds.includes(r.id):r.qualifiedQuestionPathCount>0))&&
   (!v.entityId||r.candidates.some(c=>c.targetType==='actor'&&c.targetId===v.entityId))&&(!v.caseId||r.candidates.some(c=>c.targetType==='case'&&c.targetId===v.caseId))&&(!corridorDocuments||corridorDocuments.has(r.id));
  const found=rows.filter(r=>(!q||[r.id,r.title,...r.urls,qualifiedTextByDocument.get(r.id)||''].join('\n').toLocaleLowerCase('sr').includes(q))&&inCurrentFilters(r));
  let locatorDiagnostics;
  if(found.length===0&&v.page===1&&v.presentation==='versions'&&!v.questionId&&
    evidenceAvailable&&evidenceIndex.reviewAvailable===true&&searchPhrase(v.q).length){
    reviewedLocatorRows ||= locatorOwnerPaths();
    if(reviewedLocatorRows.length){
      locatorDiagnostics={schema:'dosije.public.reviewed-url-diagnostics.v1',kind:'PUBLIC_URL_LEXICAL_LEAD_ONLY',
        requested:v.locatorOptIn===true,query:v.q,host:v.host,normalResultTotal:0,total:null,
        links:[],articleTitleInferred:false,bodyVersionReviewed:false,automaticGraphFacts:0};
      if(v.locatorOptIn===true){
        locatorIndex ||= build(reviewedLocatorRows);
        const scopeIds=new Set(rows.filter(inCurrentFilters).map(r=>r.id));
        const hits=locatorIndex.query(v.q,{scopeIds}).hits;
        const byUrl=new Set();
        for(const hit of hits)for(const address of hit.matchingLocatorUrls)if(!v.host||new URL(address).hostname===v.host)byUrl.add(address);
        locatorDiagnostics.total=byUrl.size;
        locatorDiagnostics.links=[...byUrl].sort().slice(0,12);
      }
    }
  }
  return {...(locatorDiagnostics?{locatorDiagnostics}:{}),sourceCatalog:sourceCatalogIndex?.query(found.map(r=>r.id)),items:found.slice((v.page-1)*30,v.page*30).map(({candidates,urls,current,processed,...r})=>r),total:found.length,pageSize:30,counts,coverage,questionCoverage,questionChronology,researchWorkspace,questionComparison,comparisonQuestions:[...comparisonQuestions.values()].filter(Boolean).map(q=>({id:q.id,label:q.label})),targetDirectory,targetWorkspace:v.entityId&&!v.caseId||v.caseId&&!v.entityId?targetWorkspace?.select({targetId:v.entityId||v.caseId,targetType:v.entityId?'actor':'case'}):null,historicalCandidateCoverage:historicalAvailable?{available:true,matchedDocuments:legacyCandidateIndex.byDocument.size,unknownDocuments:legacyCandidateIndex.unknownDocuments,heldReferences:legacyCandidateIndex.heldReferences,identityStatus:'UNKNOWN'}:{available:false},sourceEvidenceCoverage,questionCorridor:corridor,selectedQuestion:corridorSelection,nativeLinkCoverage:nativeLinkIndex?.available?nativeLinkIndex.coverage:null,capabilities:{literalNativeLinks:nativeLinkIndex?.available===true,directReferencePaths:directPathsAvailable,candidatePaths:registryAvailable,qualifiedSourcePaths:evidenceAvailable&&evidenceIndex.reviewAvailable===true,qualifiedQuestionPaths:questionPathsAvailable},coverageLabel:('Снимак садржи '+discovery.snapshot?.unionDistinctVersions+' верзија; '+rows.length+' има дозвољене јавне метаподатке, '+discovery.snapshot?.omittedNoAdmissibleUrl+' је задржано без прихватљивог јавног URL-а, а '+privateExcluded+' је искључено из јавног приказа због приватности или приступа'+(privateAdmissionExcluded?', а '+privateAdmissionExcluded+' није одобрено за јавне метаподатке':'')+'. Бројеви доступности и обраде односе се на јавно допуштени избор метаподатака, не на јавни приступ текстовима. Јавна претрага не претражује приватни текст. ')+ 'Верзије из заједничког снимка индекса. Претрага метаподатака, URL адреса и доступних квалификованих јавних прегледа; не приватног пуног текста. Стари корпус остаје укључен; број прегледаних чланака овде није утврђен. Филтери актера/предмета означавају непроверене кандидате.'};
 }
 function detail(documentId){const r=byId.get(documentId);if(!r)return {document:null,candidates:[]};const {candidates,current,processed,...document}=r;document.nativeLinks=nativeLinkIndex?.forDocument(documentId)||{available:false};document.sourceEvidence=evidenceAvailable?evidenceByDocument.get(documentId):{available:false,automaticGraphFacts:0};return {document,candidates};}
 function sourcePath(input){const api=window.DOSIJE_CORPUS_SOURCE_PATH_EXPLORER;if(!api)return {model:{available:false},html:'<p role="status">Путања није доступна.</p>'};const model=api.build({...input,nativeIndex:nativeLinkIndex});return {model,html:api.render(model,{nativeIndex:nativeLinkIndex})};}
 return Object.freeze({query,detail,sourcePath});
}
window.DOSIJE_CORPUS_WORKBENCH_ADAPTER=Object.freeze({create});
})();
