// Independently reviewed reading suggestion; not a saved question reference.
if(Object.hasOwn(window,"DOSIJE_REVIEWED_QUESTION_CONTEXT_SUGGESTIONS")) throw new Error("Reading suggestion registry already initialized");
window.DOSIJE_REVIEWED_QUESTION_CONTEXT_SUGGESTIONS=Object.freeze([{"suggestionId":"jadar-saved-gap-mre-2024-07-17-context","kind":"SUGGESTED_DATED_CONTEXT_TO_REVIEW","questionId":"largest-documented-event-gap:jadar-environmental-assessment-scope","caseId":"jadar-environmental-assessment-scope","sourceId":"source-5df29f4f3b48c5aec6e9","label":"Dodatni datirani institucionalni kontekst za proveru sačuvanog pitanja","sourceDate":"2024-07-17","dateKind":"visible-publication-date","locatorParagraphs":[1,2],"meaning":"Sačuvano pitanje traži datirani kontekst između 20. januara 2022. i 17. septembra 2024. Ovaj zasebno pregledani izvor sadrži pripisano saopštenje ministarstva od 17. jula 2024. Ovo je novi predlog za čitanje, a ne postojeća referenca u sačuvanom pitanju.","limitation":"Ne potvrđuje nezavisno akt od 16. jula, sudski ishod, saglasnost na procenu uticaja, dozvolu ili izvršenje projekta. Jedan datirani izvor ne popunjava celu vremensku liniju.","gapClosed":false,"conditionSatisfied":false,"automaticGraphFacts":0},{"suggestionId":"novi-sad-institutional-conduct-ec-2025-context","kind":"SUGGESTED_INSTITUTIONAL_CONTEXT_TO_REVIEW","questionId":"mechanism-institutional-conduct:novi-sad","caseId":"novi-sad","sourceId":"source-dc834135777e9da4936a","label":"Izveštaj Evropske komisije za 2025: istorijski kontekst o istragama","sourceDate":"2025-11-04","dateKind":"report-document-date","locatorPages":[{"physicalPage":35,"printedPage":34},{"physicalPage":36,"printedPage":35}],"meaning":"Evropska komisija u izveštaju datiranom 4. novembra 2025. navodi da su posle pada nadstrešnice pokrenute istrage o navodnoj korupciji i da prema istorijskom prikazu u tom izveštaju nisu bile završene. Pregledani pasus pruža istorijski kontekst za proveru postupanja institucija, a nije postojeća referenca u sačuvanom pitanju.","limitation":"Institucionalni izveštaj nije optužnica niti sudska odluka. Ne utvrđuje krivicu, identitet i datum pokretanja svakog postupka, današnje procesno stanje niti da kasniji izveštaj opisuje iste postupke. Datum 4. novembar 2025. pripada izveštaju, ne pojedinačnoj procesnoj radnji; navedeni period praćenja je 1. septembar 2024–1. septembar 2025.","gapClosed":false,"conditionSatisfied":false,"automaticGraphFacts":0}].map(row=>Object.freeze({...row,...(row.locatorPages?{locatorPages:Object.freeze(row.locatorPages.map(Object.freeze))}:{locatorParagraphs:Object.freeze(row.locatorParagraphs)})})));
(function(w){'use strict';
const expected={"suggestionId": "jadar-saved-gap-mre-2024-07-17-context", "kind": "SUGGESTED_DATED_CONTEXT_TO_REVIEW", "questionId": "largest-documented-event-gap:jadar-environmental-assessment-scope", "caseId": "jadar-environmental-assessment-scope", "sourceId": "source-5df29f4f3b48c5aec6e9", "label": "Dodatni datirani institucionalni kontekst za proveru sačuvanog pitanja", "sourceDate": "2024-07-17", "dateKind": "visible-publication-date", "locatorParagraphs": [1, 2], "meaning": "Sačuvano pitanje traži datirani kontekst između 20. januara 2022. i 17. septembra 2024. Ovaj zasebno pregledani izvor sadrži pripisano saopštenje ministarstva od 17. jula 2024. Ovo je novi predlog za čitanje, a ne postojeća referenca u sačuvanom pitanju.", "limitation": "Ne potvrđuje nezavisno akt od 16. jula, sudski ishod, saglasnost na procenu uticaja, dozvolu ili izvršenje projekta. Jedan datirani izvor ne popunjava celu vremensku liniju.", "gapClosed": false, "conditionSatisfied": false, "automaticGraphFacts": 0},question={"id": "largest-documented-event-gap:jadar-environmental-assessment-scope", "label": "Проверити празнину у документованој временској линији", "method": "largest-documented-event-gap", "version": "1.3.0", "classification": "EVIDENCE_GAP", "why": "Између документованих датума 2022-01-20 и 2024-09-17 у временској линији нема наведених догађаја; ово је празнина у покривености података, не трајање поступка.", "requiredEvidence": ["Изворе који покривају међупериод и евиденцију свих кључних датума предмета."], "disconfirmers": ["Додатни датирани и документовани догађаји у међупериоду.", "Потврда да предмет у том периоду није имао релевантне јавне догађаје."], "sourceReferences": ["s-8a18d66ad", "s-a4cf62eeb"]},sourceURL="https://mre.gov.rs/vest/sr/6072/djedovic-handanovic-usvajanjem-uredbe-o-prostornom-planu-za-projekat-jadar-vlada-sprovela-odluku-ustavnog-suda.php",locators=[{"paragraph": 1, "textSha256": "12c1c385ef58269693f3e3fb2c75daa986535ec1b6ae6c45270fb1e45cfcef37", "section": "Pasus ograničenog izvornog članka"}, {"paragraph": 2, "textSha256": "b2c44c309b3a879a1ab429892577e33988f958fc306e8bf086d92d3753c3c62c", "section": "Pasus ograničenog izvornog članka"}];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const nsExpected={"suggestionId":"novi-sad-institutional-conduct-ec-2025-context","kind":"SUGGESTED_INSTITUTIONAL_CONTEXT_TO_REVIEW","questionId":"mechanism-institutional-conduct:novi-sad","caseId":"novi-sad","sourceId":"source-dc834135777e9da4936a","label":"Izveštaj Evropske komisije za 2025: istorijski kontekst o istragama","sourceDate":"2025-11-04","dateKind":"report-document-date","locatorPages":[{"physicalPage":35,"printedPage":34},{"physicalPage":36,"printedPage":35}],"meaning":"Evropska komisija u izveštaju datiranom 4. novembra 2025. navodi da su posle pada nadstrešnice pokrenute istrage o navodnoj korupciji i da prema istorijskom prikazu u tom izveštaju nisu bile završene. Pregledani pasus pruža istorijski kontekst za proveru postupanja institucija, a nije postojeća referenca u sačuvanom pitanju.","limitation":"Institucionalni izveštaj nije optužnica niti sudska odluka. Ne utvrđuje krivicu, identitet i datum pokretanja svakog postupka, današnje procesno stanje niti da kasniji izveštaj opisuje iste postupke. Datum 4. novembar 2025. pripada izveštaju, ne pojedinačnoj procesnoj radnji; navedeni period praćenja je 1. septembar 2024–1. septembar 2025.","gapClosed":false,"conditionSatisfied":false,"automaticGraphFacts":0};
const nsReview={"sourceId":"source-dc834135777e9da4936a","sourceUrl":"https://enlargement.ec.europa.eu/document/download/6e68ce26-b95b-48e1-921a-c60c12da8f00_en?filename=serbia-report-2025.pdf","sourceDate":"2025-11-04","dateKind":"report-document-date","rawSha256":"dea6d649ea159e3b4885a8623ecdf26f0e804a2fde583c692fe2fb196b1b1699","locators":[{"physicalPage":35,"printedPage":34,"section":"Canopy investigation paragraph, continuing across pages","textPageSha256":"00abc9f57fde2f002ba8da0eb0ae87ee17622c568884298755fe578e88068b26","pageImageSha256":"c28005d512050df8ce18a6e862b8cb1f5bb8f0c2801e3940bd30d3704c6b27b0"},{"physicalPage":36,"printedPage":35,"section":"Canopy investigation paragraph, continuing across pages","textPageSha256":"b9808da3ac14ecc90cdffb6e859d900d1ae94838bfe93231802321f3ea3c0dce","pageImageSha256":"9e3a95bc3a30582026903833fdf48baaeea08774775a0a0d97b4e44f0d47ec69"}],"sourceCredit":"European Commission, Serbia 2025 Report, SWD(2025) 755 final","rights":"Originalna kratka beleška uz atribuciju Evropskoj komisiji i izvorni lokator; EU-owned tekst prema politici ponovne upotrebe uz izuzetke. Ne prenose se grafikoni, slike, tabele ili puni tekst; prava trećih lica nisu obuhvaćena.","countercontext":"Pasus o nadstrešnici prelazi sa štampane strane 34 na 35. Sažetak ne prenosi nacionalne statistike sa istih strana niti utvrđuje da kasniji godišnji izveštaj govori o potpuno istim postupcima.","automaticGraphFacts":0};
const nsQuestion={"label":"Поступање институција и проверљива хипотеза о механизму: Нови Сад: траговима јавног новца","method":"mechanism-institutional-conduct","version":"2.0.0","classification":"HYPOTHESIS","why":"Предмет Нови Сад: траговима јавног новца садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"disconfirmers":["Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"questionId":"mechanism-institutional-conduct:novi-sad"};
const nsSavedRefs=["s-77f3a6439","s-78af3bdd6","s-999e60ee9","s-b509226a3","s-b6153678e"];
function selectNoviSad(options){
 const out={status:'UNAVAILABLE',suggestions:[],automaticGraphFacts:0,closedGaps:0};
 if(!Array.isArray(options.suggestions)||!Array.isArray(options.sources))return out;
 const rows=options.suggestions.filter(x=>x?.suggestionId===nsExpected.suggestionId||(x?.caseId===nsExpected.caseId&&x?.questionId===nsExpected.questionId&&x?.sourceId===nsExpected.sourceId));
 if(rows.length!==1||!same(rows[0],nsExpected))return out;
 if(typeof w.DOSIJE_CASE_CHECKLIST?.select!=='function'||typeof w.DOSIJE_SOURCE_REVIEWS?.selectForSource!=='function')return out;
 let c,m;try{c=w.DOSIJE_CASE_CHECKLIST.select(options);m=w.DOSIJE_SOURCE_REVIEWS.selectForSource({sourceId:nsExpected.sourceId,sources:options.sources,context:options.context});}catch{return out;}
 if(c?.status!=='AVAILABLE_CURATED_SNAPSHOT'||c.caseId!==nsExpected.caseId||c.automaticGraphFacts!==0||c.closedGaps!==0||!Array.isArray(c.questions))return out;
 const qs=c.questions.filter(x=>x?.questionId===nsExpected.questionId),q=qs[0];
 if(qs.length!==1||q.gapClosed!==false||!Object.entries(nsQuestion).every(([k,v])=>same(q[k],v))||!same(q.sourceReferences?.map(x=>x.sourceId),nsSavedRefs)||nsSavedRefs.includes(nsExpected.sourceId))return out;
 if(m?.automaticGraphFacts!==0||m.unresolvedCount!==0||!Array.isArray(m.records)||m.records.length!==1)return out;
 const r=m.records[0];
 if(!Object.entries(nsReview).every(([k,v])=>same(r[k],v)))return out;
 if(options.sources.filter(x=>x?.id===nsExpected.sourceId).length!==1||options.sources.filter(x=>x?.url===nsReview.sourceUrl).length!==1)return out;
 return {status:'AVAILABLE_REVIEWED_SUGGESTION',suggestions:[{...JSON.parse(JSON.stringify(nsExpected)),sourceRoute:'#/izvori?source='+encodeURIComponent(r.sourceId),questionSnapshotDate:c.sourceSnapshotDate||null,currentQuestionCheck:q.currentQuestionCheck,sourceRights:r.rights,sourceCountercontext:r.countercontext}],automaticGraphFacts:0,closedGaps:0};
}
function select(options={}){
 if(options?.caseId===nsExpected.caseId)return selectNoviSad(options);
 const out={status:'UNAVAILABLE',suggestions:[],automaticGraphFacts:0,closedGaps:0};
 if(!options||typeof options!=='object'||Array.isArray(options)||options.caseId!==expected.caseId||!Array.isArray(options.suggestions))return out;
 const rows=options.suggestions.filter(x=>x&&x.suggestionId===expected.suggestionId);if(rows.length!==1||!same(rows[0],expected))return out;
 if(typeof w.DOSIJE_CASE_CHECKLIST?.select!=='function'||typeof w.DOSIJE_SOURCE_REVIEWS?.selectForSource!=='function'||!Array.isArray(options.sources))return out;
 let checklist,review;try{checklist=w.DOSIJE_CASE_CHECKLIST.select(options);review=w.DOSIJE_SOURCE_REVIEWS.selectForSource({sourceId:expected.sourceId,sources:options.sources,context:options.context});}catch{return out;}
 if(checklist?.status!=='AVAILABLE_CURATED_SNAPSHOT'||checklist.closedGaps!==0||checklist.automaticGraphFacts!==0||!Array.isArray(checklist.questions))return out;
 const qs=checklist.questions.filter(q=>q.questionId===expected.questionId);if(qs.length!==1)return out;const q=qs[0];
 if(q.gapClosed!==false||!same(q.sourceReferences?.map(r=>r.sourceId),question.sourceReferences)||q.questionId!==question.id||['label','method','version','classification','why','requiredEvidence','disconfirmers'].some(k=>!same(q[k],question[k])))return out;
 if(review?.automaticGraphFacts!==0||!Array.isArray(review.records)||review.records.length!==1)return out;const r=review.records[0];
 if(r.sourceId!==expected.sourceId||r.sourceUrl!==sourceURL||r.sourceDate!==expected.sourceDate||!same(r.locators,locators)||r.automaticGraphFacts!==0)return out;
 if(options.sources.filter(s=>s?.id===expected.sourceId).length!==1||options.sources.filter(s=>s?.url===sourceURL).length!==1)return out;
 return {status:'AVAILABLE_REVIEWED_SUGGESTION',suggestions:[{...JSON.parse(JSON.stringify(expected)),sourceRoute:'#/izvori?source='+encodeURIComponent(expected.sourceId),questionSnapshotDate:checklist.sourceSnapshotDate||null,currentQuestionCheck:q.currentQuestionCheck,sourceRights:r.rights,sourceCountercontext:r.countercontext}],automaticGraphFacts:0,closedGaps:0};
}
w.DOSIJE_QUESTION_CONTEXT_SUGGESTIONS=Object.freeze({select});
})(window);

(function(root){'use strict';
function select(options={}){
 const out={status:'UNAVAILABLE',sources:[],questionCount:0,referenceOccurrences:0,distinctSourceCount:0,repeatedReferenceOccurrences:0,automaticGraphFacts:0,closedGaps:0};
 if(typeof root.DOSIJE_CASE_CHECKLIST?.select!=='function'||typeof root.DOSIJE_QUESTION_SOURCE_MAP?.select!=='function')return out;
 let checklist,mapping;try{checklist=root.DOSIJE_CASE_CHECKLIST.select(options);mapping=root.DOSIJE_QUESTION_SOURCE_MAP.select(options);}catch{return out;}
 if(checklist?.status!=='AVAILABLE_CURATED_SNAPSHOT'||mapping?.status!=='AVAILABLE_SAVED_REFERENCE_MAP'||checklist.caseId!==mapping.caseId||checklist.automaticGraphFacts!==0||mapping.automaticGraphFacts!==0||checklist.closedGaps!==0||mapping.closedGaps!==0||!Array.isArray(checklist.questions)||!Array.isArray(mapping.questions)||mapping.questions.length!==checklist.questions.length)return out;
 const groups=new Map();
 for(const q of checklist.questions){if(!q||typeof q.questionId!=='string')return out;const maps=mapping.questions.filter(m=>m?.questionId===q.questionId);if(maps.length!==1||q.gapClosed!==false||!Array.isArray(q.sourceReferences)||!Array.isArray(maps[0].references)||maps[0].references.length!==q.sourceReferences.length)return out;
 const seen=new Set();for(const ref of q.sourceReferences){if(!ref||typeof ref.sourceId!=='string'||seen.has(ref.sourceId))return out;seen.add(ref.sourceId);
 const mr=maps[0].references.filter(r=>r?.sourceId===ref.sourceId);if(mr.length!==1)return out;const r=mr[0];
 if(!['QUALIFIED_BOUNDED_REVIEW','QUALIFIED_BIBLIOGRAPHY_ONLY','NO_CURRENT_QUALIFIED_PROJECTION','UNRESOLVED_REFERENCE','QUALIFICATION_UNAVAILABLE'].includes(r.status))return out;
 if(ref.status==='EXPLICIT_REFERENCE_RESOLVED_NOT_EVIDENCE_QUALIFICATION'){if(r.title!==ref.title||r.route!=='#/izvori?source='+encodeURIComponent(ref.sourceId))return out;}else if(r.status!=='UNRESOLVED_REFERENCE'||r.route!==undefined||r.title!==undefined)return out;
 if(!groups.has(ref.sourceId))groups.set(ref.sourceId,{sourceId:ref.sourceId,title:r.title||null,route:r.route||null,status:r.status,questions:[],referenceCount:0});
 const g=groups.get(ref.sourceId);if(g.status!==r.status||g.title!==(r.title||null)||g.route!==(r.route||null))return out;
 g.questions.push({questionId:q.questionId,label:q.label,anchor:'saved-question-'+encodeURIComponent(checklist.caseId)+'-'+encodeURIComponent(q.questionId)});g.referenceCount++;
 }}
 out.status='AVAILABLE_EXPLICIT_READING_MAP';out.caseId=checklist.caseId;out.provenance=checklist.provenance;out.sources=[...groups.values()];out.questionCount=checklist.questions.length;out.referenceOccurrences=out.sources.reduce((n,s)=>n+s.referenceCount,0);out.distinctSourceCount=out.sources.length;out.repeatedReferenceOccurrences=out.referenceOccurrences-out.distinctSourceCount;
 out.meaning='Исти извор је груписан једном ради навигације кроз сачувана питања. Понављање референце није независна потврда, оцена важности или доказ да је услов провере испуњен.';
 return out;
}
root.DOSIJE_CASE_READING_MAP=Object.freeze({select});
})(typeof window==='object'?window:globalThis);

(function(root){'use strict';
function select({sourceId,sources,cases,compatibility=root.DOSIJE_CURRENT_QUESTION_COMPATIBILITY}={}){
 const out={status:'UNAVAILABLE',sourceId:null,questions:[],automaticGraphFacts:0,closedGaps:0,scope:'EXPLICIT_REFERENCES_IN_PINNED_SAVED_QUESTIONS',meaning:'Питање из сачуваног снимка изричито упућује на овај извор. То није нова веза у графу, потврда навода или затварање питања.'};
 if(typeof sourceId!=='string'||!sourceId||!Array.isArray(sources)||!Array.isArray(cases)||!Array.isArray(compatibility)||typeof root.DOSIJE_CASE_CHECKLIST?.select!=='function')return out;
 const matches=sources.filter(s=>s?.id===sourceId);if(matches.length!==1)return out;const s=matches[0];
 try{const u=new URL(s.url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return out;}catch{return out;}
 if(sources.filter(x=>x?.url===s.url).length!==1)return out;
 out.sourceId=sourceId;
 const candidateIds=[...new Set(compatibility.filter(x=>x&&typeof x.caseId==='string'&&Array.isArray(x.sourceRefs)&&x.sourceRefs.includes(sourceId)).map(x=>x.caseId))];
 for(const caseId of candidateIds){let m;try{m=root.DOSIJE_CASE_CHECKLIST.select({caseId,cases,sources,compatibility});}catch{continue;}
 if(m?.status!=='AVAILABLE_CURATED_SNAPSHOT'||m.automaticGraphFacts!==0||m.closedGaps!==0||!Array.isArray(m.questions))continue;
 for(const q of m.questions){if(q.gapClosed!==false||!Array.isArray(q.sourceReferences))continue;const refs=q.sourceReferences.filter(r=>r.sourceId===sourceId);if(refs.length!==1||refs[0].status!=='EXPLICIT_REFERENCE_RESOLVED_NOT_EVIDENCE_QUALIFICATION')continue;
 out.questions.push({questionId:q.questionId,label:q.label,caseId:m.caseId,caseTitle:m.caseTitle,caseRoute:'#/izvori?case='+encodeURIComponent(m.caseId),currentQuestionCheck:q.currentQuestionCheck,provenance:m.provenance,gapClosed:false,relationship:'SAVED_QUESTION_EXPLICITLY_REFERENCES_SOURCE'});
 }}
 if(new Set(out.questions.map(q=>q.questionId)).size!==out.questions.length)return {...out,status:'UNAVAILABLE',questions:[]};
 out.status=out.questions.length?'AVAILABLE_SAVED_REFERENCES':'NO_REFERENCE_IN_SAVED_SNAPSHOT';
 if(!out.questions.length)out.meaning+=' У овом сачуваном снимку није разрешена изричита референца. То није доказ да извор нема друге везе или истраживачку вредност.';
 return out;
}
root.DOSIJE_SOURCE_QUESTION_BACKLINKS=Object.freeze({select});
})(typeof window==='object'?window:globalThis);

(function(root){'use strict';
function select(options={}){
 const out={status:'UNAVAILABLE',questions:[],automaticGraphFacts:0,closedGaps:0};
 if(typeof root.DOSIJE_CASE_CHECKLIST?.select!=='function')return out;
 let checklist;try{checklist=root.DOSIJE_CASE_CHECKLIST.select(options);}catch{return out;}
 if(checklist.status!=='AVAILABLE_CURATED_SNAPSHOT')return out;
 out.status='AVAILABLE_SAVED_REFERENCE_MAP';out.caseId=checklist.caseId;out.provenance=checklist.provenance;
 out.meaning='Статус означава доступност квалификованог приказа сачуване референце, не прочитаност целог извора, испуњен доказни услов или исход предмета.';
 const model=root.DOSIJE_SOURCE_REVIEWS;
 out.questions=checklist.questions.map(q=>({questionId:q.questionId,label:q.label,gapClosed:false,references:q.sourceReferences.map(ref=>{
 const entry={sourceId:ref.sourceId,status:'UNRESOLVED_REFERENCE',qualificationChecked:false};
 if(ref.status!=='EXPLICIT_REFERENCE_RESOLVED_NOT_EVIDENCE_QUALIFICATION')return entry;
 entry.title=ref.title;entry.route='#/izvori?source='+encodeURIComponent(ref.sourceId);entry.status='QUALIFICATION_UNAVAILABLE';
 if(typeof model?.selectForSource!=='function'||typeof model?.selectBibliographicForSource!=='function')return entry;
 try{const review=model.selectForSource({sourceId:ref.sourceId,sources:options.sources,context:options.context});const bib=model.selectBibliographicForSource({sourceId:ref.sourceId,sources:options.sources,metadata:options.metadata});
 if(review?.automaticGraphFacts!==0||bib?.automaticGraphFacts!==0||!Array.isArray(review?.records)||!Array.isArray(bib?.records))return entry;
 if([...review.records,...bib.records].some(r=>!r||r.sourceId!==ref.sourceId))return entry;
 if(review.records.length>1||bib.records.length>1||(review.records.length===1&&bib.records.length===1))return entry;
 entry.qualificationChecked=true;
 entry.status=review.records.length===1?'QUALIFIED_BOUNDED_REVIEW':bib.records.length===1?'QUALIFIED_BIBLIOGRAPHY_ONLY':'NO_CURRENT_QUALIFIED_PROJECTION';
 }catch{}return entry;
 })}));return out;
}
root.DOSIJE_QUESTION_SOURCE_MAP=Object.freeze({select});
})(typeof window==='object'?window:globalThis);

(function(root){'use strict';
const snapshot={"provenance":{"verifiedAgainstCommit":"74ede72f99fa375432a819ce6d45979bd8737d46","curatedBindingsGitBlob":"e6bb0e654cb78c499275ed8a180936c0d5a4b4f1","checkedAtDay":"2026-11-14","sourceSnapshotDate":null,"meaning":"CURATED_QUESTION_SNAPSHOT_NOT_CURRENT_OUTCOME"},"rows":[{"questionId":"largest-documented-event-gap:jadar-environmental-assessment-scope","caseId":"jadar-environmental-assessment-scope","caseTitle":"Јадар: спор о обухвату процене утицаја рударског пројекта","currentQuestion":{"id":"largest-documented-event-gap:jadar-environmental-assessment-scope","method":"largest-documented-event-gap","version":"1.3.0","subjects":["jadar-environmental-assessment-scope"],"evidenceRefs":["jadar-environmental-assessment-scope","s-8a18d66ad","s-a4cf62eeb"],"why":"Између документованих датума 2022-01-20 и 2024-09-17 у временској линији нема наведених догађаја; ово је празнина у покривености података, не трајање поступка.","requiredEvidence":["Изворе који покривају међупериод и евиденцију свих кључних датума предмета."],"disconfirmers":["Додатни датирани и документовани догађаји у међупериоду.","Потврда да предмет у том периоду није имао релевантне јавне догађаје."],"label":"Проверити празнину у документованој временској линији","classification":"EVIDENCE_GAP"},"sourceRefs":["s-8a18d66ad","s-a4cf62eeb"],"sourcePins":[{"id":"s-8a18d66ad","url":"https://www.srbija.gov.rs/vest/en/183853/government-revokes-spatial-plan-for-jadar.php","title":"Government revokes spatial plan for Jadar"},{"id":"s-a4cf62eeb","url":"https://reri.org.rs/en/rio-tinto-salami-slicing-in-accordance-with-the-highest-european-standards-of-environmental-protection/","title":"Rio Tinto – Salami slicing in accordance with “the highest European standards of environmental protection”"}]},{"questionId":"mechanism-institutional-conduct:jadar-environmental-assessment-scope","caseId":"jadar-environmental-assessment-scope","caseTitle":"Јадар: спор о обухвату процене утицаја рударског пројекта","currentQuestion":{"id":"mechanism-institutional-conduct:jadar-environmental-assessment-scope","method":"mechanism-institutional-conduct","version":"2.0.0","subjects":["government-serbia","jadar-environmental-assessment-scope","ministry-environment","reri","rio-tinto"],"evidenceRefs":["jadar-environmental-assessment-scope","s-8a18d66ad","s-a4cf62eeb"],"why":"Предмет Јадар: спор о обухвату процене утицаја рударског пројекта садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"disconfirmers":["Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Поступање институција и проверљива хипотеза о механизму: Јадар: спор о обухвату процене утицаја рударског пројекта","classification":"HYPOTHESIS","anchorCaseId":"jadar-environmental-assessment-scope","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"INSTITUTIONAL_CONDUCT","caseIds":["jadar-environmental-assessment-scope"],"entityIds":["government-serbia","ministry-environment","reri","rio-tinto"],"chronology":[{"caseId":"jadar-environmental-assessment-scope","eventIndex":0,"eventDate":"2022-01-20","sourceIds":["s-8a18d66ad"],"evidenceLocator":"data.js#cases/jadar-environmental-assessment-scope/events/0"},{"caseId":"jadar-environmental-assessment-scope","eventIndex":1,"eventDate":"2024-09-17","sourceIds":["s-a4cf62eeb"],"evidenceLocator":"data.js#cases/jadar-environmental-assessment-scope/events/1"}],"coverage":[{"caseId":"jadar-environmental-assessment-scope","sourcedEvents":2,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"jadar-environmental-assessment-scope","entityId":"rio-tinto","role":"Подносилац захтева за утврђивање обима студије."},{"caseId":"jadar-environmental-assessment-scope","entityId":"ministry-environment","role":"Орган који је објавио јавни увид и поступа по примедбама."},{"caseId":"jadar-environmental-assessment-scope","entityId":"reri","role":"Подносилац примедби и извор оспорене процене."},{"caseId":"jadar-environmental-assessment-scope","entityId":"government-serbia","role":"Укинула је просторни план 2022. године."}],"relationships":[{"id":"r-599","from":"rio-tinto","to":"ministry-environment","label":"захтев за одређивање обима студије о процени утицаја","claimClass":"FACT","sourceIds":["s-a4cf62eeb"],"period":"2024-09","validFrom":null,"validTo":null,"evidenceLocator":"RERI, текст под датумом 8. октобар 2024, пасус о објављивању јавног увида 17. септембра"}],"legalOutcomes":{"jadar-environmental-assessment-scope":"NOT_APPLICABLE"},"rebuttalSourceIds":[],"sourceOrigins":{"s-8a18d66ad":"s-8a18d66ad","s-a4cf62eeb":"s-a4cf62eeb"},"recordedOriginStatus":"MULTIPLE_RECORDED_ORIGINS","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"alternativeTest":"Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","institutionIds":["government-serbia","ministry-environment","reri"],"processAnomaly":"NOT_ASSESSED","protectionHypothesis":"NOT_ESTABLISHED"},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-8a18d66ad","s-a4cf62eeb"],"sourcePins":[{"id":"s-8a18d66ad","url":"https://www.srbija.gov.rs/vest/en/183853/government-revokes-spatial-plan-for-jadar.php","title":"Government revokes spatial plan for Jadar"},{"id":"s-a4cf62eeb","url":"https://reri.org.rs/en/rio-tinto-salami-slicing-in-accordance-with-the-highest-european-standards-of-environmental-protection/","title":"Rio Tinto – Salami slicing in accordance with “the highest European standards of environmental protection”"}]},{"questionId":"mechanism-legal-elements:jadar-environmental-assessment-scope","caseId":"jadar-environmental-assessment-scope","caseTitle":"Јадар: спор о обухвату процене утицаја рударског пројекта","currentQuestion":{"id":"mechanism-legal-elements:jadar-environmental-assessment-scope","method":"mechanism-legal-elements","version":"2.0.0","subjects":["government-serbia","jadar-environmental-assessment-scope","ministry-environment","reri","rio-tinto"],"evidenceRefs":["jadar-environmental-assessment-scope","s-8a18d66ad","s-a4cf62eeb"],"why":"Предмет Јадар: спор о обухвату процене утицаја рударског пројекта садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши конкретне радње, датуме и документоване улоге пре правне квалификације.","Утврди применљиву норму и верзију на датум сваке радње; без потврде означи UNKNOWN.","Упореди сваки елемент норме са доказом, спорним доказом и непознатим чињеницама, па изведи ограничен закључак."],"disconfirmers":["Провери документ или закониту надлежност која би показала да елемент норме није испуњен или да норма тада није важила.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Радње и могућа повреда правила: Јадар: спор о обухвату процене утицаја рударског пројекта","classification":"HYPOTHESIS","anchorCaseId":"jadar-environmental-assessment-scope","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"LEGAL_VIOLATION","caseIds":["jadar-environmental-assessment-scope"],"entityIds":["government-serbia","ministry-environment","reri","rio-tinto"],"chronology":[{"caseId":"jadar-environmental-assessment-scope","eventIndex":0,"eventDate":"2022-01-20","sourceIds":["s-8a18d66ad"],"evidenceLocator":"data.js#cases/jadar-environmental-assessment-scope/events/0"},{"caseId":"jadar-environmental-assessment-scope","eventIndex":1,"eventDate":"2024-09-17","sourceIds":["s-a4cf62eeb"],"evidenceLocator":"data.js#cases/jadar-environmental-assessment-scope/events/1"}],"coverage":[{"caseId":"jadar-environmental-assessment-scope","sourcedEvents":2,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"jadar-environmental-assessment-scope","entityId":"rio-tinto","role":"Подносилац захтева за утврђивање обима студије."},{"caseId":"jadar-environmental-assessment-scope","entityId":"ministry-environment","role":"Орган који је објавио јавни увид и поступа по примедбама."},{"caseId":"jadar-environmental-assessment-scope","entityId":"reri","role":"Подносилац примедби и извор оспорене процене."},{"caseId":"jadar-environmental-assessment-scope","entityId":"government-serbia","role":"Укинула је просторни план 2022. године."}],"relationships":[{"id":"r-599","from":"rio-tinto","to":"ministry-environment","label":"захтев за одређивање обима студије о процени утицаја","claimClass":"FACT","sourceIds":["s-a4cf62eeb"],"period":"2024-09","validFrom":null,"validTo":null,"evidenceLocator":"RERI, текст под датумом 8. октобар 2024, пасус о објављивању јавног увида 17. септембра"}],"legalOutcomes":{"jadar-environmental-assessment-scope":"NOT_APPLICABLE"},"rebuttalSourceIds":[],"sourceOrigins":{"s-8a18d66ad":"s-8a18d66ad","s-a4cf62eeb":"s-a4cf62eeb"},"recordedOriginStatus":"MULTIPLE_RECORDED_ORIGINS","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Реконструиши конкретне радње, датуме и документоване улоге пре правне квалификације.","Утврди применљиву норму и верзију на датум сваке радње; без потврде означи UNKNOWN.","Упореди сваки елемент норме са доказом, спорним доказом и непознатим чињеницама, па изведи ограничен закључак."],"alternativeTest":"Провери документ или закониту надлежност која би показала да елемент норме није испуњен или да норма тада није важила.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","recordedLawVersion":"UNKNOWN","lawVersionVerification":"UNKNOWN","ruleElements":[{"element":"Применљивост норме и верзија на датум радње","status":"UNKNOWN"},{"element":"Радња и документована улога","status":"UNKNOWN"},{"element":"Остали елементи норме и релевантна противдоказна објашњења","status":"UNKNOWN"}]},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-8a18d66ad","s-a4cf62eeb"],"sourcePins":[{"id":"s-8a18d66ad","url":"https://www.srbija.gov.rs/vest/en/183853/government-revokes-spatial-plan-for-jadar.php","title":"Government revokes spatial plan for Jadar"},{"id":"s-a4cf62eeb","url":"https://reri.org.rs/en/rio-tinto-salami-slicing-in-accordance-with-the-highest-european-standards-of-environmental-protection/","title":"Rio Tinto – Salami slicing in accordance with “the highest European standards of environmental protection”"}]},{"questionId":"mechanism-beneficiary:belgrade-metro-direct-contracting","caseId":"belgrade-metro-direct-contracting","caseTitle":"Београдски метро: директно уговарање радова по међудржавном споразуму","currentQuestion":{"id":"mechanism-beneficiary:belgrade-metro-direct-contracting","method":"mechanism-beneficiary","version":"2.0.0","subjects":["alstom","belgrade-metro-direct-contracting","mgsi","power-china"],"evidenceRefs":["belgrade-metro-direct-contracting","s-f8dd1fe34"],"why":"Предмет Београдски метро: директно уговарање радова по међудржавном споразуму садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Повежи документовану одлуку или трансакцију са тачно наведеним примаоцем, датумом и врстом користи.","Раздвоји уговорено, исплаћено, враћено, власнички удео и изведени интерес; непознат износ остаје непознат.","Изведи ограничен налаз о току користи и одвојено оцени шта недостаје за закључак о злоупотреби."],"disconfirmers":["Провери извршење уговора, противчинидбу, стварног примаоца и конкурентно или друго законито објашњење користи.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Одлука, ток користи и стварни прималац: Београдски метро: директно уговарање радова по међудржавном споразуму","classification":"HYPOTHESIS","anchorCaseId":"belgrade-metro-direct-contracting","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"BENEFICIARY","caseIds":["belgrade-metro-direct-contracting"],"entityIds":["alstom","mgsi","power-china"],"chronology":[{"caseId":"belgrade-metro-direct-contracting","eventIndex":0,"eventDate":"2025-01-10","sourceIds":["s-f8dd1fe34"],"evidenceLocator":"data.js#cases/belgrade-metro-direct-contracting/events/0"},{"caseId":"belgrade-metro-direct-contracting","eventIndex":1,"eventDate":"2025-07-31","sourceIds":["s-f8dd1fe34"],"evidenceLocator":"data.js#cases/belgrade-metro-direct-contracting/events/1"}],"coverage":[{"caseId":"belgrade-metro-direct-contracting","sourcedEvents":2,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"belgrade-metro-direct-contracting","entityId":"mgsi","role":"Уговорни орган и финансијер према опису пројекта Министарства."},{"caseId":"belgrade-metro-direct-contracting","entityId":"power-china","role":"Извођач грађевинских радова."},{"caseId":"belgrade-metro-direct-contracting","entityId":"alstom","role":"Извођач транспортних система и набавке возова."}],"relationships":[{"id":"r-601","from":"mgsi","to":"power-china","label":"Директно уговарање грађевинских радова за Линију 1 метроа","claimClass":"FACT","sourceIds":["s-f8dd1fe34"],"period":"2025; трајање уговора није утврђено у извору","validFrom":null,"validTo":null,"evidenceLocator":"Одељак „Стратешка и правна основа“ и списак уговора за Линију 1"}],"legalOutcomes":{"belgrade-metro-direct-contracting":"UNKNOWN"},"rebuttalSourceIds":[],"sourceOrigins":{"s-f8dd1fe34":"s-f8dd1fe34"},"recordedOriginStatus":"SHARED_RECORDED_ORIGIN","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Повежи документовану одлуку или трансакцију са тачно наведеним примаоцем, датумом и врстом користи.","Раздвоји уговорено, исплаћено, враћено, власнички удео и изведени интерес; непознат износ остаје непознат.","Изведи ограничен налаз о току користи и одвојено оцени шта недостаје за закључак о злоупотреби."],"alternativeTest":"Провери извршење уговора, противчинидбу, стварног примаоца и конкурентно или друго законито објашњење користи.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","benefitCandidateIds":["alstom","power-china"],"directFinancialBenefit":"NOT_ESTABLISHED","inferredInterest":"NOT_ASSESSED"},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-f8dd1fe34"],"sourcePins":[{"id":"s-f8dd1fe34","url":"https://www.mgsi.gov.rs/en/node/29228","title":"Пројектовање и изградња прве линије метроа"}]},{"questionId":"mechanism-institutional-conduct:belgrade-metro-direct-contracting","caseId":"belgrade-metro-direct-contracting","caseTitle":"Београдски метро: директно уговарање радова по међудржавном споразуму","currentQuestion":{"id":"mechanism-institutional-conduct:belgrade-metro-direct-contracting","method":"mechanism-institutional-conduct","version":"2.0.0","subjects":["alstom","belgrade-metro-direct-contracting","mgsi","power-china"],"evidenceRefs":["belgrade-metro-direct-contracting","s-f8dd1fe34"],"why":"Предмет Београдски метро: директно уговарање радова по међудржавном споразуму садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"disconfirmers":["Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Поступање институција и проверљива хипотеза о механизму: Београдски метро: директно уговарање радова по међудржавном споразуму","classification":"HYPOTHESIS","anchorCaseId":"belgrade-metro-direct-contracting","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"INSTITUTIONAL_CONDUCT","caseIds":["belgrade-metro-direct-contracting"],"entityIds":["alstom","mgsi","power-china"],"chronology":[{"caseId":"belgrade-metro-direct-contracting","eventIndex":0,"eventDate":"2025-01-10","sourceIds":["s-f8dd1fe34"],"evidenceLocator":"data.js#cases/belgrade-metro-direct-contracting/events/0"},{"caseId":"belgrade-metro-direct-contracting","eventIndex":1,"eventDate":"2025-07-31","sourceIds":["s-f8dd1fe34"],"evidenceLocator":"data.js#cases/belgrade-metro-direct-contracting/events/1"}],"coverage":[{"caseId":"belgrade-metro-direct-contracting","sourcedEvents":2,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"belgrade-metro-direct-contracting","entityId":"mgsi","role":"Уговорни орган и финансијер према опису пројекта Министарства."},{"caseId":"belgrade-metro-direct-contracting","entityId":"power-china","role":"Извођач грађевинских радова."},{"caseId":"belgrade-metro-direct-contracting","entityId":"alstom","role":"Извођач транспортних система и набавке возова."}],"relationships":[{"id":"r-601","from":"mgsi","to":"power-china","label":"Директно уговарање грађевинских радова за Линију 1 метроа","claimClass":"FACT","sourceIds":["s-f8dd1fe34"],"period":"2025; трајање уговора није утврђено у извору","validFrom":null,"validTo":null,"evidenceLocator":"Одељак „Стратешка и правна основа“ и списак уговора за Линију 1"}],"legalOutcomes":{"belgrade-metro-direct-contracting":"UNKNOWN"},"rebuttalSourceIds":[],"sourceOrigins":{"s-f8dd1fe34":"s-f8dd1fe34"},"recordedOriginStatus":"SHARED_RECORDED_ORIGIN","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"alternativeTest":"Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","institutionIds":["mgsi"],"processAnomaly":"NOT_ASSESSED","protectionHypothesis":"NOT_ESTABLISHED"},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-f8dd1fe34"],"sourcePins":[{"id":"s-f8dd1fe34","url":"https://www.mgsi.gov.rs/en/node/29228","title":"Пројектовање и изградња прве линије метроа"}]},{"questionId":"mechanism-legal-elements:belgrade-metro-direct-contracting","caseId":"belgrade-metro-direct-contracting","caseTitle":"Београдски метро: директно уговарање радова по међудржавном споразуму","currentQuestion":{"id":"mechanism-legal-elements:belgrade-metro-direct-contracting","method":"mechanism-legal-elements","version":"2.0.0","subjects":["alstom","belgrade-metro-direct-contracting","mgsi","power-china"],"evidenceRefs":["belgrade-metro-direct-contracting","s-f8dd1fe34"],"why":"Предмет Београдски метро: директно уговарање радова по међудржавном споразуму садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши конкретне радње, датуме и документоване улоге пре правне квалификације.","Утврди применљиву норму и верзију на датум сваке радње; без потврде означи UNKNOWN.","Упореди сваки елемент норме са доказом, спорним доказом и непознатим чињеницама, па изведи ограничен закључак."],"disconfirmers":["Провери документ или закониту надлежност која би показала да елемент норме није испуњен или да норма тада није важила.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Радње и могућа повреда правила: Београдски метро: директно уговарање радова по међудржавном споразуму","classification":"HYPOTHESIS","anchorCaseId":"belgrade-metro-direct-contracting","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"LEGAL_VIOLATION","caseIds":["belgrade-metro-direct-contracting"],"entityIds":["alstom","mgsi","power-china"],"chronology":[{"caseId":"belgrade-metro-direct-contracting","eventIndex":0,"eventDate":"2025-01-10","sourceIds":["s-f8dd1fe34"],"evidenceLocator":"data.js#cases/belgrade-metro-direct-contracting/events/0"},{"caseId":"belgrade-metro-direct-contracting","eventIndex":1,"eventDate":"2025-07-31","sourceIds":["s-f8dd1fe34"],"evidenceLocator":"data.js#cases/belgrade-metro-direct-contracting/events/1"}],"coverage":[{"caseId":"belgrade-metro-direct-contracting","sourcedEvents":2,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"belgrade-metro-direct-contracting","entityId":"mgsi","role":"Уговорни орган и финансијер према опису пројекта Министарства."},{"caseId":"belgrade-metro-direct-contracting","entityId":"power-china","role":"Извођач грађевинских радова."},{"caseId":"belgrade-metro-direct-contracting","entityId":"alstom","role":"Извођач транспортних система и набавке возова."}],"relationships":[{"id":"r-601","from":"mgsi","to":"power-china","label":"Директно уговарање грађевинских радова за Линију 1 метроа","claimClass":"FACT","sourceIds":["s-f8dd1fe34"],"period":"2025; трајање уговора није утврђено у извору","validFrom":null,"validTo":null,"evidenceLocator":"Одељак „Стратешка и правна основа“ и списак уговора за Линију 1"}],"legalOutcomes":{"belgrade-metro-direct-contracting":"UNKNOWN"},"rebuttalSourceIds":[],"sourceOrigins":{"s-f8dd1fe34":"s-f8dd1fe34"},"recordedOriginStatus":"SHARED_RECORDED_ORIGIN","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Реконструиши конкретне радње, датуме и документоване улоге пре правне квалификације.","Утврди применљиву норму и верзију на датум сваке радње; без потврде означи UNKNOWN.","Упореди сваки елемент норме са доказом, спорним доказом и непознатим чињеницама, па изведи ограничен закључак."],"alternativeTest":"Провери документ или закониту надлежност која би показала да елемент норме није испуњен или да норма тада није важила.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","recordedLawVersion":"UNKNOWN","lawVersionVerification":"UNKNOWN","ruleElements":[{"element":"Применљивост норме и верзија на датум радње","status":"UNKNOWN"},{"element":"Радња и документована улога","status":"UNKNOWN"},{"element":"Остали елементи норме и релевантна противдоказна објашњења","status":"UNKNOWN"}]},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-f8dd1fe34"],"sourcePins":[{"id":"s-f8dd1fe34","url":"https://www.mgsi.gov.rs/en/node/29228","title":"Пројектовање и изградња прве линије метроа"}]},{"questionId":"mechanism-institutional-conduct:vienna-voter-registration-2026","caseId":"vienna-voter-registration-2026","caseTitle":"Беч: регистрација бирача и политичко условљавање","currentQuestion":{"id":"mechanism-institutional-conduct:vienna-voter-registration-2026","method":"mechanism-institutional-conduct","version":"2.0.0","subjects":["aleksandar-vucic","ambasada-srbije-bec","andrej-leskovac","srpska-napredna-stranka","udruzenje-srba-austrija-vienna","vienna-voter-registration-2026","zeljko-vojnovic-vienna"],"evidenceRefs":["s-22d80ab7e","s-29fc30c8f","s-a9bc1a919","s-d9dfec26c","vienna-voter-registration-2026"],"why":"Предмет Беч: регистрација бирача и политичко условљавање садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"disconfirmers":["Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Поступање институција и проверљива хипотеза о механизму: Беч: регистрација бирача и политичко условљавање","classification":"HYPOTHESIS","anchorCaseId":"vienna-voter-registration-2026","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"INSTITUTIONAL_CONDUCT","caseIds":["vienna-voter-registration-2026"],"entityIds":["aleksandar-vucic","ambasada-srbije-bec","andrej-leskovac","srpska-napredna-stranka","udruzenje-srba-austrija-vienna","zeljko-vojnovic-vienna"],"chronology":[{"caseId":"vienna-voter-registration-2026","eventIndex":0,"eventDate":"2026-09-09","sourceIds":["s-22d80ab7e"],"evidenceLocator":"data.js#cases/vienna-voter-registration-2026/events/0"},{"caseId":"vienna-voter-registration-2026","eventIndex":1,"eventDate":"2026-10-21","sourceIds":["s-d9dfec26c"],"evidenceLocator":"data.js#cases/vienna-voter-registration-2026/events/1"},{"caseId":"vienna-voter-registration-2026","eventIndex":2,"eventDate":"2026-10-23","sourceIds":["s-a9bc1a919"],"evidenceLocator":"data.js#cases/vienna-voter-registration-2026/events/2"}],"coverage":[{"caseId":"vienna-voter-registration-2026","sourcedEvents":3,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"vienna-voter-registration-2026","entityId":"andrej-leskovac","role":"Саговорник у истраживању; оспорава наводе"},{"caseId":"vienna-voter-registration-2026","entityId":"zeljko-vojnovic-vienna","role":"Саговорник у наставку истраживања"},{"caseId":"vienna-voter-registration-2026","entityId":"udruzenje-srba-austrija-vienna","role":"Удружење поменуто у наводима"},{"caseId":"vienna-voter-registration-2026","entityId":"ambasada-srbije-bec","role":"Институција поменута у питањима новинара"},{"caseId":"vienna-voter-registration-2026","entityId":"aleksandar-vucic","role":"Поменут као политички избор саговорника; није тиме утврђена његова одговорност"},{"caseId":"vienna-voter-registration-2026","entityId":"srpska-napredna-stranka","role":"Странка чије материјале и подршку описује истраживање"}],"relationships":[{"id":"r-1259","from":"aleksandar-vucic","to":"srpska-napredna-stranka","label":"изабран за заменика председника странке","claimClass":"FACT","sourceIds":["s-29fc30c8f"],"period":"догађај: октобар 2008; трајање функције није утврђено овим записом","validFrom":null,"validTo":null,"evidenceLocator":"Пасус који почиње: Са Томиславом Николићем оснива Српску напредну странку."},{"id":"r-1260","from":"aleksandar-vucic","to":"srpska-napredna-stranka","label":"изабран за председника странке","claimClass":"FACT","sourceIds":["s-29fc30c8f"],"period":"догађај: 29. септембар 2012; трајање функције није утврђено овим записом","validFrom":null,"validTo":null,"evidenceLocator":"Пасус о вршиоцу дужности од 24. маја 2012. и избору на Другом конгресу 29. септембра 2012."},{"id":"r-813","from":"andrej-leskovac","to":"udruzenje-srba-austrija-vienna","label":"КРИК описује учешће, уз његов деманти","claimClass":"DISPUTED","sourceIds":["s-d9dfec26c"],"period":"2026-10-21","validFrom":null,"validTo":null,"evidenceLocator":"Увод, пасуси о Андреју Лесковцу и његовом одговору, редови 37 и 53-56."},{"id":"r-814","from":"udruzenje-srba-austrija-vienna","to":"srpska-napredna-stranka","label":"КРИК наводи политичку агитацију; саговорници негирају везу","claimClass":"DISPUTED","sourceIds":["s-d9dfec26c"],"period":"2026-10-21","validFrom":null,"validTo":null,"evidenceLocator":"Опис снимака и одговор удружења, редови 29-36 и 53-56."}],"legalOutcomes":{"vienna-voter-registration-2026":"UNKNOWN"},"rebuttalSourceIds":["s-d9dfec26c"],"sourceOrigins":{"s-22d80ab7e":"s-22d80ab7e","s-29fc30c8f":"s-29fc30c8f","s-a9bc1a919":"s-a9bc1a919","s-d9dfec26c":"s-d9dfec26c"},"recordedOriginStatus":"MULTIPLE_RECORDED_ORIGINS","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"alternativeTest":"Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","institutionIds":["ambasada-srbije-bec","udruzenje-srba-austrija-vienna"],"processAnomaly":"NOT_ASSESSED","protectionHypothesis":"NOT_ESTABLISHED"},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-22d80ab7e","s-29fc30c8f","s-a9bc1a919","s-d9dfec26c"],"sourcePins":[{"id":"s-22d80ab7e","url":"https://mduls.gov.rs/obavestenja/obavestava-birace-koji-imaju-boraviste-u-inostranstvu-o-ostvarivanju-birackog-prava-na-izborima-koji-ce-biti-odrzani-25-oktobra-2026-godine/","title":"Обавештавају се бирачи који имају боравиште у иностранству о остваривању бирачког права на изборима који ће бити одржани 25. октобра 2026. године"},{"id":"s-29fc30c8f","url":"https://www.predsednik.rs/predsednik/biografija","title":"Биографија Александра Вучића"},{"id":"s-a9bc1a919","url":"https://www.krik.rs/u-austriji-podnete-prijave-nakon-otkrica-krik-a-o-manipulacijama-u-vezi-sa-izborima/","title":"U Austriji podnete prijave nakon otkrića KRIK-a o manipulacijama u vezi sa izborima"},{"id":"s-d9dfec26c","url":"https://www.krik.rs/tajni-snimci-dokazuju-manipulacije-u-vezi-sa-prijavljivanjem-za-glasanje-u-becu/","title":"Tajni snimci dokazuju manipulacije u vezi sa prijavljivanjem za glasanje u Beču"}]},{"questionId":"mechanism-legal-elements:vienna-voter-registration-2026","caseId":"vienna-voter-registration-2026","caseTitle":"Беч: регистрација бирача и политичко условљавање","currentQuestion":{"id":"mechanism-legal-elements:vienna-voter-registration-2026","method":"mechanism-legal-elements","version":"2.0.0","subjects":["aleksandar-vucic","ambasada-srbije-bec","andrej-leskovac","srpska-napredna-stranka","udruzenje-srba-austrija-vienna","vienna-voter-registration-2026","zeljko-vojnovic-vienna"],"evidenceRefs":["s-22d80ab7e","s-29fc30c8f","s-a9bc1a919","s-d9dfec26c","vienna-voter-registration-2026"],"why":"Предмет Беч: регистрација бирача и политичко условљавање садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши конкретне радње, датуме и документоване улоге пре правне квалификације.","Утврди применљиву норму и верзију на датум сваке радње; без потврде означи UNKNOWN.","Упореди сваки елемент норме са доказом, спорним доказом и непознатим чињеницама, па изведи ограничен закључак."],"disconfirmers":["Провери документ или закониту надлежност која би показала да елемент норме није испуњен или да норма тада није важила.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Радње и могућа повреда правила: Беч: регистрација бирача и политичко условљавање","classification":"HYPOTHESIS","anchorCaseId":"vienna-voter-registration-2026","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"LEGAL_VIOLATION","caseIds":["vienna-voter-registration-2026"],"entityIds":["aleksandar-vucic","ambasada-srbije-bec","andrej-leskovac","srpska-napredna-stranka","udruzenje-srba-austrija-vienna","zeljko-vojnovic-vienna"],"chronology":[{"caseId":"vienna-voter-registration-2026","eventIndex":0,"eventDate":"2026-09-09","sourceIds":["s-22d80ab7e"],"evidenceLocator":"data.js#cases/vienna-voter-registration-2026/events/0"},{"caseId":"vienna-voter-registration-2026","eventIndex":1,"eventDate":"2026-10-21","sourceIds":["s-d9dfec26c"],"evidenceLocator":"data.js#cases/vienna-voter-registration-2026/events/1"},{"caseId":"vienna-voter-registration-2026","eventIndex":2,"eventDate":"2026-10-23","sourceIds":["s-a9bc1a919"],"evidenceLocator":"data.js#cases/vienna-voter-registration-2026/events/2"}],"coverage":[{"caseId":"vienna-voter-registration-2026","sourcedEvents":3,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"vienna-voter-registration-2026","entityId":"andrej-leskovac","role":"Саговорник у истраживању; оспорава наводе"},{"caseId":"vienna-voter-registration-2026","entityId":"zeljko-vojnovic-vienna","role":"Саговорник у наставку истраживања"},{"caseId":"vienna-voter-registration-2026","entityId":"udruzenje-srba-austrija-vienna","role":"Удружење поменуто у наводима"},{"caseId":"vienna-voter-registration-2026","entityId":"ambasada-srbije-bec","role":"Институција поменута у питањима новинара"},{"caseId":"vienna-voter-registration-2026","entityId":"aleksandar-vucic","role":"Поменут као политички избор саговорника; није тиме утврђена његова одговорност"},{"caseId":"vienna-voter-registration-2026","entityId":"srpska-napredna-stranka","role":"Странка чије материјале и подршку описује истраживање"}],"relationships":[{"id":"r-1259","from":"aleksandar-vucic","to":"srpska-napredna-stranka","label":"изабран за заменика председника странке","claimClass":"FACT","sourceIds":["s-29fc30c8f"],"period":"догађај: октобар 2008; трајање функције није утврђено овим записом","validFrom":null,"validTo":null,"evidenceLocator":"Пасус који почиње: Са Томиславом Николићем оснива Српску напредну странку."},{"id":"r-1260","from":"aleksandar-vucic","to":"srpska-napredna-stranka","label":"изабран за председника странке","claimClass":"FACT","sourceIds":["s-29fc30c8f"],"period":"догађај: 29. септембар 2012; трајање функције није утврђено овим записом","validFrom":null,"validTo":null,"evidenceLocator":"Пасус о вршиоцу дужности од 24. маја 2012. и избору на Другом конгресу 29. септембра 2012."},{"id":"r-813","from":"andrej-leskovac","to":"udruzenje-srba-austrija-vienna","label":"КРИК описује учешће, уз његов деманти","claimClass":"DISPUTED","sourceIds":["s-d9dfec26c"],"period":"2026-10-21","validFrom":null,"validTo":null,"evidenceLocator":"Увод, пасуси о Андреју Лесковцу и његовом одговору, редови 37 и 53-56."},{"id":"r-814","from":"udruzenje-srba-austrija-vienna","to":"srpska-napredna-stranka","label":"КРИК наводи политичку агитацију; саговорници негирају везу","claimClass":"DISPUTED","sourceIds":["s-d9dfec26c"],"period":"2026-10-21","validFrom":null,"validTo":null,"evidenceLocator":"Опис снимака и одговор удружења, редови 29-36 и 53-56."}],"legalOutcomes":{"vienna-voter-registration-2026":"UNKNOWN"},"rebuttalSourceIds":["s-d9dfec26c"],"sourceOrigins":{"s-22d80ab7e":"s-22d80ab7e","s-29fc30c8f":"s-29fc30c8f","s-a9bc1a919":"s-a9bc1a919","s-d9dfec26c":"s-d9dfec26c"},"recordedOriginStatus":"MULTIPLE_RECORDED_ORIGINS","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Реконструиши конкретне радње, датуме и документоване улоге пре правне квалификације.","Утврди применљиву норму и верзију на датум сваке радње; без потврде означи UNKNOWN.","Упореди сваки елемент норме са доказом, спорним доказом и непознатим чињеницама, па изведи ограничен закључак."],"alternativeTest":"Провери документ или закониту надлежност која би показала да елемент норме није испуњен или да норма тада није важила.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","recordedLawVersion":"UNKNOWN","lawVersionVerification":"UNKNOWN","ruleElements":[{"element":"Применљивост норме и верзија на датум радње","status":"UNKNOWN"},{"element":"Радња и документована улога","status":"UNKNOWN"},{"element":"Остали елементи норме и релевантна противдоказна објашњења","status":"UNKNOWN"}]},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-22d80ab7e","s-29fc30c8f","s-a9bc1a919","s-d9dfec26c"],"sourcePins":[{"id":"s-22d80ab7e","url":"https://mduls.gov.rs/obavestenja/obavestava-birace-koji-imaju-boraviste-u-inostranstvu-o-ostvarivanju-birackog-prava-na-izborima-koji-ce-biti-odrzani-25-oktobra-2026-godine/","title":"Обавештавају се бирачи који имају боравиште у иностранству о остваривању бирачког права на изборима који ће бити одржани 25. октобра 2026. године"},{"id":"s-29fc30c8f","url":"https://www.predsednik.rs/predsednik/biografija","title":"Биографија Александра Вучића"},{"id":"s-a9bc1a919","url":"https://www.krik.rs/u-austriji-podnete-prijave-nakon-otkrica-krik-a-o-manipulacijama-u-vezi-sa-izborima/","title":"U Austriji podnete prijave nakon otkrića KRIK-a o manipulacijama u vezi sa izborima"},{"id":"s-d9dfec26c","url":"https://www.krik.rs/tajni-snimci-dokazuju-manipulacije-u-vezi-sa-prijavljivanjem-za-glasanje-u-becu/","title":"Tajni snimci dokazuju manipulacije u vezi sa prijavljivanjem za glasanje u Beču"}]},{"questionId":"missing-final-outcome:vienna-voter-registration-2026","caseId":"vienna-voter-registration-2026","caseTitle":"Беч: регистрација бирача и политичко условљавање","currentQuestion":{"id":"missing-final-outcome:vienna-voter-registration-2026","method":"missing-final-outcome","version":"1.3.0","subjects":["vienna-voter-registration-2026"],"evidenceRefs":["s-22d80ab7e","s-a9bc1a919","s-d9dfec26c","vienna-voter-registration-2026"],"why":"У доступном скупу није наведен правноснажан исход на наведени датум провере; то не показује да је институција неактивна.","requiredEvidence":["Званичну евиденцију предмета и евентуалну правноснажну одлуку са датумом провере."],"disconfirmers":["Проверен извор који потврђује коначни исход.","Поступак је и даље у току, што потврђује да непознат исход није доказ неактивности."],"label":"Проверити да ли је коначни исход објављен","classification":"EVIDENCE_GAP"},"sourceRefs":["s-22d80ab7e","s-a9bc1a919","s-d9dfec26c"],"sourcePins":[{"id":"s-22d80ab7e","url":"https://mduls.gov.rs/obavestenja/obavestava-birace-koji-imaju-boraviste-u-inostranstvu-o-ostvarivanju-birackog-prava-na-izborima-koji-ce-biti-odrzani-25-oktobra-2026-godine/","title":"Обавештавају се бирачи који имају боравиште у иностранству о остваривању бирачког права на изборима који ће бити одржани 25. октобра 2026. године"},{"id":"s-a9bc1a919","url":"https://www.krik.rs/u-austriji-podnete-prijave-nakon-otkrica-krik-a-o-manipulacijama-u-vezi-sa-izborima/","title":"U Austriji podnete prijave nakon otkrića KRIK-a o manipulacijama u vezi sa izborima"},{"id":"s-d9dfec26c","url":"https://www.krik.rs/tajni-snimci-dokazuju-manipulacije-u-vezi-sa-prijavljivanjem-za-glasanje-u-becu/","title":"Tajni snimci dokazuju manipulacije u vezi sa prijavljivanjem za glasanje u Beču"}]},{"questionId":"mechanism-institutional-conduct:novi-sad","caseId":"novi-sad","caseTitle":"Нови Сад: траговима јавног новца","currentQuestion":{"id":"mechanism-institutional-conduct:novi-sad","method":"mechanism-institutional-conduct","version":"2.0.0","subjects":["anita-dimoski","cric-cccc","goran-vesic","nebojsa-surlan","novi-sad","tok","tomislav-momirovic","ukp-srbije"],"evidenceRefs":["novi-sad","s-77f3a6439","s-78af3bdd6","s-999e60ee9","s-b509226a3","s-b6153678e"],"why":"Предмет Нови Сад: траговима јавног новца садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"disconfirmers":["Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Поступање институција и проверљива хипотеза о механизму: Нови Сад: траговима јавног новца","classification":"HYPOTHESIS","anchorCaseId":"novi-sad","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"INSTITUTIONAL_CONDUCT","caseIds":["novi-sad"],"entityIds":["anita-dimoski","cric-cccc","goran-vesic","nebojsa-surlan","tok","tomislav-momirovic","ukp-srbije"],"chronology":[{"caseId":"novi-sad","eventIndex":0,"eventDate":"2025-02-12","sourceIds":["s-b509226a3"],"evidenceLocator":"data.js#cases/novi-sad/events/0"},{"caseId":"novi-sad","eventIndex":1,"eventDate":"2025-08-01","sourceIds":["s-78af3bdd6"],"evidenceLocator":"data.js#cases/novi-sad/events/1"},{"caseId":"novi-sad","eventIndex":2,"eventDate":"2025-08-01","sourceIds":["s-999e60ee9"],"evidenceLocator":"data.js#cases/novi-sad/events/2"},{"caseId":"novi-sad","eventIndex":3,"eventDate":"2026-01-30","sourceIds":["s-78af3bdd6"],"evidenceLocator":"data.js#cases/novi-sad/events/3"},{"caseId":"novi-sad","eventIndex":4,"eventDate":"2026-07-30","sourceIds":["s-77f3a6439"],"evidenceLocator":"data.js#cases/novi-sad/events/4"},{"caseId":"novi-sad","eventIndex":5,"eventDate":"2026-10-24","sourceIds":["s-b6153678e"],"evidenceLocator":"data.js#cases/novi-sad/events/5"}],"coverage":[{"caseId":"novi-sad","sourcedEvents":6,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"novi-sad","entityId":"goran-vesic","role":"Осумњичени бивши министар."},{"caseId":"novi-sad","entityId":"tomislav-momirovic","role":"Осумњичени бивши министар."},{"caseId":"novi-sad","entityId":"tok","role":"Тужилаштво које описује поступање и недостајуће извештаје"},{"caseId":"novi-sad","entityId":"anita-dimoski","role":"Осумњичена бивша помоћница министра и пројектна менторка."},{"caseId":"novi-sad","entityId":"nebojsa-surlan","role":"Осумњичени бивши в.д. генералног директора инвеститора."},{"caseId":"novi-sad","entityId":"cric-cccc","role":"Извођач за ког је ТОК навео да је према сумњама стекао корист; конзорцијум није овим податком означен као правноснажно крив."},{"caseId":"novi-sad","entityId":"ukp-srbije","role":"Орган од кога тужилаштво очекује извештај"}],"relationships":[{"id":"r-803","from":"tomislav-momirovic","to":"cric-cccc","label":"тужилачки навод о погодовању извођачу кроз измене уговора","claimClass":"ALLEGATION","sourceIds":["s-999e60ee9"],"period":"2021-2024, наводи саопштени 2025-08-01","validFrom":null,"validTo":null,"evidenceLocator":"Страна 1, пасуси о осумњиченима и закључивању Анекса 1, Споразума 1, Анекса 2-4; страна 2, наставак о извођачу и финансијским износима"},{"id":"r-804","from":"goran-vesic","to":"cric-cccc","label":"тужилачки навод о погодовању извођачу кроз измене уговора","claimClass":"ALLEGATION","sourceIds":["s-999e60ee9"],"period":"2022-2024, наводи саопштени 2025-08-01","validFrom":null,"validTo":null,"evidenceLocator":"Страна 1, пасуси о Весићу и уговорним изменама; страна 2, пасус о користи извођача и штети буџету"},{"id":"r-805","from":"anita-dimoski","to":"cric-cccc","label":"тужилачки навод о погодовању извођачу кроз измене уговора","claimClass":"ALLEGATION","sourceIds":["s-999e60ee9"],"period":"2021-2024, наводи саопштени 2025-08-01","validFrom":null,"validTo":null,"evidenceLocator":"Страна 1, одељци о Димоски и осумњиченима за уговорне анексе; страна 2, пасус о користи извођача"},{"id":"r-806","from":"nebojsa-surlan","to":"cric-cccc","label":"тужилачки навод о погодовању извођачу кроз измене уговора","claimClass":"ALLEGATION","sourceIds":["s-999e60ee9"],"period":"2021-2024, наводи саопштени 2025-08-01","validFrom":null,"validTo":null,"evidenceLocator":"Страна 1, пасуси о Шурлану и заједничком поступању осумњичених; страна 2, пасус о користи извођача"},{"id":"r-807","from":"tok","to":"tomislav-momirovic","label":"истрага о злоупотреби службеног положаја и новчаним токовима","claimClass":"FACT","sourceIds":["s-999e60ee9","s-78af3bdd6"],"period":"од 2025-08-01; статус последњи пут јавно описан 2026-01-30","validFrom":null,"validTo":null,"evidenceLocator":"Саопштење 30.01.2026, стр. 1, први пасус и пасуси о стању истраге; листа саопштења прегледана 24.10.2026"},{"id":"r-808","from":"tok","to":"goran-vesic","label":"истрага о злоупотреби службеног положаја и новчаним токовима","claimClass":"FACT","sourceIds":["s-999e60ee9","s-78af3bdd6"],"period":"од 2025-08-01; статус последњи пут јавно описан 2026-01-30","validFrom":null,"validTo":null,"evidenceLocator":"Саопштење 30.01.2026, стр. 1, први пасус; за раздвајање одлука: саопштење Вишег суда 24.12.2025, стр. 1, делови I и III"},{"id":"r-812","from":"tok","to":"ukp-srbije","label":"наводи да чека целовите извештаје","claimClass":"ALLEGATION","sourceIds":["s-77f3a6439"],"period":"према одговору објављеном 2026-07-30","validFrom":null,"validTo":null,"evidenceLocator":"Одељак о поступању полиције, пасуси 47-50."}],"legalOutcomes":{"novi-sad":"UNKNOWN"},"rebuttalSourceIds":[],"sourceOrigins":{"s-77f3a6439":"s-77f3a6439","s-78af3bdd6":"s-78af3bdd6","s-999e60ee9":"s-999e60ee9","s-b509226a3":"s-b509226a3","s-b6153678e":"s-b6153678e"},"recordedOriginStatus":"MULTIPLE_RECORDED_ORIGINS","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Реконструиши документовано поступање органа, надлежности, одлуке, одговоре и измене поступка.","Раздвоји конкретну процесну аномалију од непотпуне временске линије, законитог одлагања и непознатог исхода.","Само ако постоји извор за конкретну интервенцију, изложи приписану хипотезу о механизму заштите и њене границе."],"alternativeTest":"Потражи образложену одлуку, одговор органа или упоредив законит процес који објашњава наводну аномалију без заштите.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","institutionIds":["tok","ukp-srbije"],"processAnomaly":"NOT_ASSESSED","protectionHypothesis":"NOT_ESTABLISHED"},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-77f3a6439","s-78af3bdd6","s-999e60ee9","s-b509226a3","s-b6153678e"],"sourcePins":[{"id":"s-77f3a6439","url":"https://nova.rs/vesti/hronika/saznajemo-jtok-godinu-dana-ceka-policiju-istraga-protiv-vesica-i-momirovica-tapka-u-mestu-zbog-nedostavljenih-izvestaja-ukp/","title":"SAZNAJEMO JTOK čeka policiju: Istraga protiv Vesića i Momirovića u slučaju Nadstrešnica"},{"id":"s-78af3bdd6","url":"https://tok.jt.rs/html_tok/saopstenja/saopstenje_20260130_lat.pdf","title":"Саопштење за јавност, 30. јануар 2026."},{"id":"s-999e60ee9","url":"https://tok.jt.rs/html_tok/saopstenja/saopstenje_20250801_1_lat.pdf","title":"Саопштење о истрази финансијских токова на прузи Нови Сад - Суботица"},{"id":"s-b509226a3","url":"https://www.tok.jt.rs/html_tok/saopstenja/saopstenje_20250212_lat.pdf","title":"Саопштење за јавност, 12. фебруар 2025."},{"id":"s-b6153678e","url":"https://tok.jt.rs/html_tok/saopstenja_lat.htm","title":"Јавно доступна листа саопштења Јавног тужилаштва за организовани криминал"}]},{"questionId":"mechanism-legal-elements:novi-sad","caseId":"novi-sad","caseTitle":"Нови Сад: траговима јавног новца","currentQuestion":{"id":"mechanism-legal-elements:novi-sad","method":"mechanism-legal-elements","version":"2.0.0","subjects":["anita-dimoski","cric-cccc","goran-vesic","nebojsa-surlan","novi-sad","tok","tomislav-momirovic","ukp-srbije"],"evidenceRefs":["novi-sad","s-77f3a6439","s-78af3bdd6","s-999e60ee9","s-b509226a3","s-b6153678e"],"why":"Предмет Нови Сад: траговима јавног новца садржи датиране догађаје са познатим изворима и конкретне улоге. Реконструиши механизам, изведи ограничен налаз и провери алтернативу; присуство актера није доказ злоупотребе.","requiredEvidence":["Реконструиши конкретне радње, датуме и документоване улоге пре правне квалификације.","Утврди применљиву норму и верзију на датум сваке радње; без потврде означи UNKNOWN.","Упореди сваки елемент норме са доказом, спорним доказом и непознатим чињеницама, па изведи ограничен закључак."],"disconfirmers":["Провери документ или закониту надлежност која би показала да елемент норме није испуњен или да норма тада није важила.","Документован деманти, ослобађајући исход или законито поступање које мења закључак."],"label":"Радње и могућа повреда правила: Нови Сад: траговима јавног новца","classification":"HYPOTHESIS","anchorCaseId":"novi-sad","methodFamily":"mechanism-investigation","investigationPlan":{"mechanism":"LEGAL_VIOLATION","caseIds":["novi-sad"],"entityIds":["anita-dimoski","cric-cccc","goran-vesic","nebojsa-surlan","tok","tomislav-momirovic","ukp-srbije"],"chronology":[{"caseId":"novi-sad","eventIndex":0,"eventDate":"2025-02-12","sourceIds":["s-b509226a3"],"evidenceLocator":"data.js#cases/novi-sad/events/0"},{"caseId":"novi-sad","eventIndex":1,"eventDate":"2025-08-01","sourceIds":["s-78af3bdd6"],"evidenceLocator":"data.js#cases/novi-sad/events/1"},{"caseId":"novi-sad","eventIndex":2,"eventDate":"2025-08-01","sourceIds":["s-999e60ee9"],"evidenceLocator":"data.js#cases/novi-sad/events/2"},{"caseId":"novi-sad","eventIndex":3,"eventDate":"2026-01-30","sourceIds":["s-78af3bdd6"],"evidenceLocator":"data.js#cases/novi-sad/events/3"},{"caseId":"novi-sad","eventIndex":4,"eventDate":"2026-07-30","sourceIds":["s-77f3a6439"],"evidenceLocator":"data.js#cases/novi-sad/events/4"},{"caseId":"novi-sad","eventIndex":5,"eventDate":"2026-10-24","sourceIds":["s-b6153678e"],"evidenceLocator":"data.js#cases/novi-sad/events/5"}],"coverage":[{"caseId":"novi-sad","sourcedEvents":6,"omittedEvents":0,"omittedRelationships":0}],"roles":[{"caseId":"novi-sad","entityId":"goran-vesic","role":"Осумњичени бивши министар."},{"caseId":"novi-sad","entityId":"tomislav-momirovic","role":"Осумњичени бивши министар."},{"caseId":"novi-sad","entityId":"tok","role":"Тужилаштво које описује поступање и недостајуће извештаје"},{"caseId":"novi-sad","entityId":"anita-dimoski","role":"Осумњичена бивша помоћница министра и пројектна менторка."},{"caseId":"novi-sad","entityId":"nebojsa-surlan","role":"Осумњичени бивши в.д. генералног директора инвеститора."},{"caseId":"novi-sad","entityId":"cric-cccc","role":"Извођач за ког је ТОК навео да је према сумњама стекао корист; конзорцијум није овим податком означен као правноснажно крив."},{"caseId":"novi-sad","entityId":"ukp-srbije","role":"Орган од кога тужилаштво очекује извештај"}],"relationships":[{"id":"r-803","from":"tomislav-momirovic","to":"cric-cccc","label":"тужилачки навод о погодовању извођачу кроз измене уговора","claimClass":"ALLEGATION","sourceIds":["s-999e60ee9"],"period":"2021-2024, наводи саопштени 2025-08-01","validFrom":null,"validTo":null,"evidenceLocator":"Страна 1, пасуси о осумњиченима и закључивању Анекса 1, Споразума 1, Анекса 2-4; страна 2, наставак о извођачу и финансијским износима"},{"id":"r-804","from":"goran-vesic","to":"cric-cccc","label":"тужилачки навод о погодовању извођачу кроз измене уговора","claimClass":"ALLEGATION","sourceIds":["s-999e60ee9"],"period":"2022-2024, наводи саопштени 2025-08-01","validFrom":null,"validTo":null,"evidenceLocator":"Страна 1, пасуси о Весићу и уговорним изменама; страна 2, пасус о користи извођача и штети буџету"},{"id":"r-805","from":"anita-dimoski","to":"cric-cccc","label":"тужилачки навод о погодовању извођачу кроз измене уговора","claimClass":"ALLEGATION","sourceIds":["s-999e60ee9"],"period":"2021-2024, наводи саопштени 2025-08-01","validFrom":null,"validTo":null,"evidenceLocator":"Страна 1, одељци о Димоски и осумњиченима за уговорне анексе; страна 2, пасус о користи извођача"},{"id":"r-806","from":"nebojsa-surlan","to":"cric-cccc","label":"тужилачки навод о погодовању извођачу кроз измене уговора","claimClass":"ALLEGATION","sourceIds":["s-999e60ee9"],"period":"2021-2024, наводи саопштени 2025-08-01","validFrom":null,"validTo":null,"evidenceLocator":"Страна 1, пасуси о Шурлану и заједничком поступању осумњичених; страна 2, пасус о користи извођача"},{"id":"r-807","from":"tok","to":"tomislav-momirovic","label":"истрага о злоупотреби службеног положаја и новчаним токовима","claimClass":"FACT","sourceIds":["s-999e60ee9","s-78af3bdd6"],"period":"од 2025-08-01; статус последњи пут јавно описан 2026-01-30","validFrom":null,"validTo":null,"evidenceLocator":"Саопштење 30.01.2026, стр. 1, први пасус и пасуси о стању истраге; листа саопштења прегледана 24.10.2026"},{"id":"r-808","from":"tok","to":"goran-vesic","label":"истрага о злоупотреби службеног положаја и новчаним токовима","claimClass":"FACT","sourceIds":["s-999e60ee9","s-78af3bdd6"],"period":"од 2025-08-01; статус последњи пут јавно описан 2026-01-30","validFrom":null,"validTo":null,"evidenceLocator":"Саопштење 30.01.2026, стр. 1, први пасус; за раздвајање одлука: саопштење Вишег суда 24.12.2025, стр. 1, делови I и III"},{"id":"r-812","from":"tok","to":"ukp-srbije","label":"наводи да чека целовите извештаје","claimClass":"ALLEGATION","sourceIds":["s-77f3a6439"],"period":"према одговору објављеном 2026-07-30","validFrom":null,"validTo":null,"evidenceLocator":"Одељак о поступању полиције, пасуси 47-50."}],"legalOutcomes":{"novi-sad":"UNKNOWN"},"rebuttalSourceIds":[],"sourceOrigins":{"s-77f3a6439":"s-77f3a6439","s-78af3bdd6":"s-78af3bdd6","s-999e60ee9":"s-999e60ee9","s-b509226a3":"s-b509226a3","s-b6153678e":"s-b6153678e"},"recordedOriginStatus":"MULTIPLE_RECORDED_ORIGINS","sourceIndependence":"NOT_ASSESSED","analysisSteps":["Реконструиши конкретне радње, датуме и документоване улоге пре правне квалификације.","Утврди применљиву норму и верзију на датум сваке радње; без потврде означи UNKNOWN.","Упореди сваки елемент норме са доказом, спорним доказом и непознатим чињеницама, па изведи ограничен закључак."],"alternativeTest":"Провери документ или закониту надлежност која би показала да елемент норме није испуњен или да норма тада није важила.","outputKey":"investigations","outputSchema":"mechanism-result-schema.json","verificationStatus":"AI_SOURCE_REVIEW_PENDING_EDITORIAL","originalDiscovery":"UNKNOWN","recordedLawVersion":"UNKNOWN","lawVersionVerification":"UNKNOWN","ruleElements":[{"element":"Применљивост норме и верзија на датум радње","status":"UNKNOWN"},{"element":"Радња и документована улога","status":"UNKNOWN"},{"element":"Остали елементи норме и релевантна противдоказна објашњења","status":"UNKNOWN"}]},"findingContract":"У investigations врати образложен налаз, не само списак извора или план претраге. Реконструиши коју радњу, датум, ток одлуке или новца сваки извор непосредно подржава, па одвојено објасни механизам који се тиме подржава или оповргава. Озбиљне наводе изричито припиши именованом извору; не проглашавај појединца кривим. Ниво DOCUMENTED_IRREGULARITY користи само за конкретан налаз надлежног органа, уз атрибуцију. За правну анализу у ruleAnalysis.rule наведи норму и верзију која је важила на датум радње, или UNKNOWN ако то није потврђено. Не измишљај законске рокове. За сваки елемент означи SUPPORTED, DISPUTED или UNKNOWN и повежи га са evidence.id; непознат елемент није испуњен. Раздвоји уговорен износ, стварну исплату, директног примаоца и изведени интерес. Кашњење, обустава, ослобађање, сведочење, адвокатска улога и сродство сами не доказују заштиту. Сачувај деманте и законита алтернативна објашњења. Сваком алтернативном објашњењу придружи конкретан тест који може оборити почетну хипотезу. Различити URL-ови не доказују независност извора. За сваки доказ наведи eventDate засебно од датума објаве, тачан sourceURL и evidenceLocator. Користи само приложене канонске entityIds/caseIds и стварно прегледане познате sourceURLs. Не укључуј приватне контакте, адресе или нерелевантне породичне податке. Сажми највише 180 речи по извору и цитирај највише 25 речи по извору. Сваки налаз остаје AI_SOURCE_REVIEW_PENDING_EDITORIAL, originalDiscovery=UNKNOWN. Структурна валидација није независна потврда истинитости, правне применљивости или оригиналности."},"sourceRefs":["s-77f3a6439","s-78af3bdd6","s-999e60ee9","s-b509226a3","s-b6153678e"],"sourcePins":[{"id":"s-77f3a6439","url":"https://nova.rs/vesti/hronika/saznajemo-jtok-godinu-dana-ceka-policiju-istraga-protiv-vesica-i-momirovica-tapka-u-mestu-zbog-nedostavljenih-izvestaja-ukp/","title":"SAZNAJEMO JTOK čeka policiju: Istraga protiv Vesića i Momirovića u slučaju Nadstrešnica"},{"id":"s-78af3bdd6","url":"https://tok.jt.rs/html_tok/saopstenja/saopstenje_20260130_lat.pdf","title":"Саопштење за јавност, 30. јануар 2026."},{"id":"s-999e60ee9","url":"https://tok.jt.rs/html_tok/saopstenja/saopstenje_20250801_1_lat.pdf","title":"Саопштење о истрази финансијских токова на прузи Нови Сад - Суботица"},{"id":"s-b509226a3","url":"https://www.tok.jt.rs/html_tok/saopstenja/saopstenje_20250212_lat.pdf","title":"Саопштење за јавност, 12. фебруар 2025."},{"id":"s-b6153678e","url":"https://tok.jt.rs/html_tok/saopstenja_lat.htm","title":"Јавно доступна листа саопштења Јавног тужилаштва за организовани криминал"}]},{"questionId":"missing-final-outcome:morava-corridor-cost-and-contract-disclosure","caseId":"morava-corridor-cost-and-contract-disclosure","caseTitle":"Моравски коридор: раст цене и недоступни уговорни анекси","currentQuestion":{"id":"missing-final-outcome:morava-corridor-cost-and-contract-disclosure","method":"missing-final-outcome","version":"1.3.0","subjects":["morava-corridor-cost-and-contract-disclosure"],"evidenceRefs":["morava-corridor-cost-and-contract-disclosure","s-eb0f6aafd"],"why":"У доступном скупу није наведен правноснажан исход на наведени датум провере; то не показује да је институција неактивна.","requiredEvidence":["Званичну евиденцију предмета и евентуалну правноснажну одлуку са датумом провере."],"disconfirmers":["Проверен извор који потврђује коначни исход.","Поступак је и даље у току, што потврђује да непознат исход није доказ неактивности."],"label":"Проверити да ли је коначни исход објављен","classification":"EVIDENCE_GAP"},"sourceRefs":["s-eb0f6aafd"],"sourcePins":[{"id":"s-eb0f6aafd","url":"https://insajder.net/teme/otvoren-autoput-zatvorena-pitanja-kako-je-moravski-koridor-poskupeo-sa-745-milliona-na-215-milijardi-evra-video","title":"Отворен ауто-пут, затворена питања: Како је Моравски коридор поскупео са 745 милиона на 2,15 милијарди евра"}]},{"questionId":"largest-documented-event-gap:military-helicopter-2015","caseId":"military-helicopter-2015","caseTitle":"Пад војног хеликоптера Ми-17","currentQuestion":{"id":"largest-documented-event-gap:military-helicopter-2015","method":"largest-documented-event-gap","version":"1.3.0","subjects":["military-helicopter-2015"],"evidenceRefs":["military-helicopter-2015","s-83c7eec46","s-e7966f4a5"],"why":"Између документованих датума 2015-03-18 и 2016-06-30 у временској линији нема наведених догађаја; ово је празнина у покривености података, не трајање поступка.","requiredEvidence":["Изворе који покривају међупериод и евиденцију свих кључних датума предмета."],"disconfirmers":["Додатни датирани и документовани догађаји у међупериоду.","Потврда да предмет у том периоду није имао релевантне јавне догађаје."],"label":"Проверити празнину у документованој временској линији","classification":"EVIDENCE_GAP"},"sourceRefs":["s-83c7eec46","s-e7966f4a5"],"sourcePins":[{"id":"s-83c7eec46","url":"https://www.mod.gov.rs/cir/7988/saopstenje-7988","title":"Saopštenje o izveštaju komisije za udes helikoptera"},{"id":"s-e7966f4a5","url":"https://n1info.rs/vesti/a172980-Nece-biti-pokrenut-krivicni-postupak-za-pad-helikoptera/","title":"Tužilaštvo: Nema krivične odgovornosti za pad helikoptera"}]},{"questionId":"missing-final-outcome:tesic-mreza","caseId":"tesic-mreza","caseTitle":"Тешић: мрежа компанија и санкције","currentQuestion":{"id":"missing-final-outcome:tesic-mreza","method":"missing-final-outcome","version":"1.3.0","subjects":["tesic-mreza"],"evidenceRefs":["s-4f1c1ec32","tesic-mreza"],"why":"У доступном скупу није наведен правноснажан исход на наведени датум провере; то не показује да је институција неактивна.","requiredEvidence":["Званичну евиденцију предмета и евентуалну правноснажну одлуку са датумом провере."],"disconfirmers":["Проверен извор који потврђује коначни исход.","Поступак је и даље у току, што потврђује да непознат исход није доказ неактивности."],"label":"Проверити да ли је коначни исход објављен","classification":"EVIDENCE_GAP"},"sourceRefs":["s-4f1c1ec32"],"sourcePins":[{"id":"s-4f1c1ec32","url":"https://home.treasury.gov/news/press-releases/sm849","title":"Министарство финансија САД уводи санкције корупционашким мрежама и мрежама материјалне подршке"}]},{"questionId":"largest-documented-event-gap:savamala","caseId":"savamala","caseTitle":"Савамала: ко је заштитио грађане?","currentQuestion":{"id":"largest-documented-event-gap:savamala","method":"largest-documented-event-gap","version":"1.3.0","subjects":["savamala"],"evidenceRefs":["s-6b27b66e7","s-e8c8ffd84","savamala"],"why":"Између документованих датума 2016-05-09 и 2023-04-24 у временској линији нема наведених догађаја; ово је празнина у покривености података, не трајање поступка.","requiredEvidence":["Изворе који покривају међупериод и евиденцију свих кључних датума предмета."],"disconfirmers":["Додатни датирани и документовани догађаји у међупериоду.","Потврда да предмет у том периоду није имао релевантне јавне догађаје."],"label":"Проверити празнину у документованој временској линији","classification":"EVIDENCE_GAP"},"sourceRefs":["s-6b27b66e7","s-e8c8ffd84"],"sourcePins":[{"id":"s-6b27b66e7","url":"https://www.ombudsman.rs/index.php/2012-02-07-14-03-33/4723-2016-05-09-14-55-34","title":"Полиција у насељу Савамала није благовремено поступила по пријавама грађана"},{"id":"s-e8c8ffd84","url":"https://www.danas.rs/vesti/politika/vucic-ja-sam-doneo-odluku-o-rusenju-u-savamali/","title":"Vučić: Ja sam doneo odluku o rušenju u Savamali"}]},{"questionId":"largest-documented-event-gap:jovanjica","caseId":"jovanjica","caseTitle":"Јовањица","currentQuestion":{"id":"largest-documented-event-gap:jovanjica","method":"largest-documented-event-gap","version":"1.3.0","subjects":["jovanjica"],"evidenceRefs":["jovanjica","s-606587d46","s-ef2bc9a6c"],"why":"Између документованих датума 2022-10-20 и 2024-09-18 у временској линији нема наведених догађаја; ово је празнина у покривености података, не трајање поступка.","requiredEvidence":["Изворе који покривају међупериод и евиденцију свих кључних датума предмета."],"disconfirmers":["Додатни датирани и документовани догађаји у међупериоду.","Потврда да предмет у том периоду није имао релевантне јавне догађаје."],"label":"Проверити празнину у документованој временској линији","classification":"EVIDENCE_GAP"},"sourceRefs":["s-606587d46","s-ef2bc9a6c"],"sourcePins":[{"id":"s-606587d46","url":"https://www.krik.rs/slucaj-jovanjica/","title":"Случај „Јовањица“: хронологија и најновије вести"},{"id":"s-ef2bc9a6c","url":"https://n1info.rs/vesti/neobjavljeni-iskaz-slobodana-milenkovica-o-pritiscima-da-se-jovanjica-zataska/","title":"Neobjavljeni iskaz Slobodana Milenkovića o pritiscima da se Jovanjica zataška"}]},{"questionId":"missing-final-outcome:expo-procurement-disclosure","caseId":"expo-procurement-disclosure","caseTitle":"Набавке за ЕКСПО 2027 и објављивање података о извођачима","currentQuestion":{"id":"missing-final-outcome:expo-procurement-disclosure","method":"missing-final-outcome","version":"1.3.0","subjects":["expo-procurement-disclosure"],"evidenceRefs":["expo-procurement-disclosure","s-7ee228496","s-9a0c289c2"],"why":"У доступном скупу није наведен правноснажан исход на наведени датум провере; то не показује да је институција неактивна.","requiredEvidence":["Званичну евиденцију предмета и евентуалну правноснажну одлуку са датумом провере."],"disconfirmers":["Проверен извор који потврђује коначни исход.","Поступак је и даље у току, што потврђује да непознат исход није доказ неактивности."],"label":"Проверити да ли је коначни исход објављен","classification":"EVIDENCE_GAP"},"sourceRefs":["s-7ee228496","s-9a0c289c2"],"sourcePins":[{"id":"s-7ee228496","url":"https://forbes.n1info.rs/novac/istrazujemo-interesovanje-firmi-za-expo-nabavke-gde-ima-konkurencije-a-gde-je-ponudjac-jedan/","title":"Interesovanje firmi za EXPO nabavke: Gde ima konkurencije, a gde je ponuđač jedan"},{"id":"s-9a0c289c2","url":"https://www.cins.rs/baza-podataka-u-cije-ruke-ide-novac-za-expo/","title":"Baza podataka: U čije ruke ide novac za EXPO"}]},{"questionId":"missing-final-outcome:belgrade-metro-direct-contracting","caseId":"belgrade-metro-direct-contracting","caseTitle":"Београдски метро: директно уговарање радова по међудржавном споразуму","currentQuestion":{"id":"missing-final-outcome:belgrade-metro-direct-contracting","method":"missing-final-outcome","version":"1.3.0","subjects":["belgrade-metro-direct-contracting"],"evidenceRefs":["belgrade-metro-direct-contracting","s-f8dd1fe34"],"why":"У доступном скупу није наведен правноснажан исход на наведени датум провере; то не показује да је институција неактивна.","requiredEvidence":["Званичну евиденцију предмета и евентуалну правноснажну одлуку са датумом провере."],"disconfirmers":["Проверен извор који потврђује коначни исход.","Поступак је и даље у току, што потврђује да непознат исход није доказ неактивности."],"label":"Проверити да ли је коначни исход објављен","classification":"EVIDENCE_GAP"},"sourceRefs":["s-f8dd1fe34"],"sourcePins":[{"id":"s-f8dd1fe34","url":"https://www.mgsi.gov.rs/en/node/29228","title":"Пројектовање и изградња прве линије метроа"}]},{"questionId":"largest-documented-event-gap:miskovic-tax-evasion","caseId":"miskovic-tax-evasion","caseTitle":"Порески поступак против Мирослава и Марка Мишковића","currentQuestion":{"id":"largest-documented-event-gap:miskovic-tax-evasion","method":"largest-documented-event-gap","version":"1.3.0","subjects":["miskovic-tax-evasion"],"evidenceRefs":["miskovic-tax-evasion","s-7ec2aa7f8"],"why":"Између документованих датума 2019-03-08 и 2022-02-23 у временској линији нема наведених догађаја; ово је празнина у покривености података, не трајање поступка.","requiredEvidence":["Изворе који покривају међупериод и евиденцију свих кључних датума предмета."],"disconfirmers":["Додатни датирани и документовани догађаји у међупериоду.","Потврда да предмет у том периоду није имао релевантне јавне догађаје."],"label":"Проверити празнину у документованој временској линији","classification":"EVIDENCE_GAP"},"sourceRefs":["s-7ec2aa7f8"],"sourcePins":[{"id":"s-7ec2aa7f8","url":"https://www.rtv.rs/sr_lat/hronika/miskovici-pravosnazno-oslobodjeni-djuraskovic-osudjen_1317021.html","title":"Miškovići pravosnažno oslobođeni, Đurašković osuđen"}]},{"questionId":"largest-documented-event-gap:saric-cocaine-conviction","caseId":"saric-cocaine-conviction","caseTitle":"Дарко Шарић: предмет кријумчарења 5,7 тона кокаина","currentQuestion":{"id":"largest-documented-event-gap:saric-cocaine-conviction","method":"largest-documented-event-gap","version":"1.3.0","subjects":["saric-cocaine-conviction"],"evidenceRefs":["s-5c3ac7f5e","s-aa7b687fd","saric-cocaine-conviction"],"why":"Између документованих датума 2022-05-16 и 2026-09-25 у временској линији нема наведених догађаја; ово је празнина у покривености података, не трајање поступка.","requiredEvidence":["Изворе који покривају међупериод и евиденцију свих кључних датума предмета."],"disconfirmers":["Додатни датирани и документовани догађаји у међупериоду.","Потврда да предмет у том периоду није имао релевантне јавне догађаје."],"label":"Проверити празнину у документованој временској линији","classification":"EVIDENCE_GAP"},"sourceRefs":["s-5c3ac7f5e","s-aa7b687fd"],"sourcePins":[{"id":"s-5c3ac7f5e","url":"https://track.unodc.org/uploads/documents/UNCAC/WorkingGroups/workinggroup4/2025-June-17-20/Contributions-Organized-Crime/Serbia_EN.pdf","title":"Republic of Serbia Questionnaire Answers: Organized Crime"},{"id":"s-aa7b687fd","url":"https://www.euronews.rs/srbija/aktuelno/244475/visi-sud-odbio-molbu-darka-sarica-za-uslovni-otpust/vest","title":"Darko Šarić ostaje u zatvoru: Viši sud odbio molbu za uslovni otpust"}]}]},clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),validUrl=x=>{try{const u=new URL(x);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
function select({caseId,cases,sources,compatibility=root.DOSIJE_CURRENT_QUESTION_COMPATIBILITY,signals}={}){
 const out={status:'UNAVAILABLE',caseId:null,caseTitle:null,questions:[],provenance:clone(snapshot.provenance),automaticGraphFacts:0,closedGaps:0,meaning:'Ово су питања и потребни докази из учитаног курираног снимка, не потврда данашњег стања поступка. Нови извор не затвара питање аутоматски. Недоступан или неразрешен запис није доказ да документ не постоји.'};
 if(typeof caseId!=='string'||!Array.isArray(cases)||!Array.isArray(sources)||!Array.isArray(compatibility))return out;
 const expected=snapshot.rows.filter(r=>r.caseId===caseId),matches=cases.filter(c=>c?.id===caseId);if(!expected.length||matches.length!==1||matches[0].title!==expected[0].caseTitle)return out;
 out.caseId=caseId;out.caseTitle=expected[0].caseTitle;out.status='AVAILABLE_CURATED_SNAPSHOT';out.heldQuestions=0;
 for(const e of expected){const rows=compatibility.filter(x=>x?.questionId===e.questionId);if(rows.length!==1||rows[0].caseId!==e.caseId||!same(rows[0].currentQuestion,e.currentQuestion)||!same(rows[0].sourceRefs,e.sourceRefs)){out.heldQuestions++;continue;}
 const q=e.currentQuestion,current=Array.isArray(signals)?signals.filter(x=>x?.id===q.id):[],live=current.length===1&&Object.keys(q).every(k=>same(current[0][k],q[k]));
 const refs=e.sourceRefs.map(sourceId=>{const pin=e.sourcePins.find(p=>p.id===sourceId);const matches=sources.filter(s=>s?.id===sourceId);if(!pin||pin.unresolved||matches.length!==1||matches[0].url!==pin.url||!validUrl(matches[0].url)||sources.filter(s=>s?.url===matches[0].url).length!==1)return {sourceId,status:'UNRESOLVED_IN_SUPPLIED_REGISTRY'};return {sourceId,status:'EXPLICIT_REFERENCE_RESOLVED_NOT_EVIDENCE_QUALIFICATION',title:pin.title,url:pin.url};});
 out.questions.push({questionId:e.questionId,label:q.label,method:q.method,version:q.version,classification:q.classification,why:q.why,requiredEvidence:clone(q.requiredEvidence||[]),disconfirmers:clone(q.disconfirmers||[]),sourceReferences:refs,currentQuestionCheck:live?'EXACT_SNAPSHOT_FIELDS_MATCH_RUNTIME_QUESTION':'CURRENT_QUESTION_NOT_VERIFIED',gapClosed:false});
 }
 return out;
}
root.DOSIJE_CASE_CHECKLIST=Object.freeze({select});
})(typeof window==='object'?window:globalThis);

(function(root){'use strict';
function findBetween({fromSourceId,toSourceId,sources,context,maxDepth=3,kind='all',direction='all'}={}){
 const out={status:'UNAVAILABLE',fromSourceId:null,toSourceId:null,nodes:[],links:[],paths:[],automaticGraphFacts:0,meaning:'Приказују се само већ квалификовани документарни кораци. Путања није нова доказна веза, потврда навода, независности или одговорности.'};
 if(typeof fromSourceId!=='string'||!fromSourceId||typeof toSourceId!=='string'||!toSourceId||typeof root.DOSIJE_EVIDENCE_NAVIGATION?.select!=='function')return out;
 const m=root.DOSIJE_EVIDENCE_NAVIGATION.select({sources,context,startSourceId:fromSourceId,maxDepth,kind,direction});if(m.status!=='AVAILABLE')return out;
 const from=m.nodes.filter(n=>n.sourceId===fromSourceId),to=m.nodes.filter(n=>n.sourceId===toSourceId);if(from.length!==1||to.length!==1)return out;
 out.fromSourceId=fromSourceId;out.toSourceId=toSourceId;out.maxDepth=maxDepth;out.filter={kind,direction};out.nodes=fromSourceId===toSourceId?[from[0]]:[from[0],to[0]];
 if(fromSourceId===toSourceId){out.status='SAME_SOURCE';out.meaning+=' Изабран је исти извор, не два независна документа.';return out;}
 out.paths=m.paths.filter(p=>p.sourceIds.at(-1)===toSourceId).sort((a,b)=>a.steps.length-b.steps.length||JSON.stringify(a.sourceIds).localeCompare(JSON.stringify(b.sourceIds)));
 if(!out.paths.length){out.status='NO_ADMITTED_PATH';out.searchCompleteWithinLimit=!m.pathLimitReached;out.meaning+=' У овом избору и граници корака није пронађена квалификована путања. То не доказује да изворна веза или други документи не постоје.';return out;}
 const ids=new Set(out.paths.flatMap(p=>p.sourceIds)),linkIds=new Set(out.paths.flatMap(p=>p.steps.map(s=>s.linkId)));out.nodes=m.nodes.filter(n=>ids.has(n.sourceId));out.links=m.links.filter(l=>linkIds.has(l.id));out.status='FOUND';out.shortestNavigationSteps=out.paths[0].steps.length;out.searchCompleteWithinLimit=!m.pathLimitReached;return out;
}
root.DOSIJE_EVIDENCE_BETWEEN=Object.freeze({findBetween});
})(typeof window==='object'?window:globalThis);

(function(root){'use strict';
const KINDS=Object.freeze(['all','article','baseline','footnote','native-document','common-act']),DIRECTIONS=Object.freeze(['all','outgoing','incoming-navigation']);
function select(options={}){
 const kind=options.kind===undefined?'all':options.kind,direction=options.direction===undefined?'all':options.direction,maxDepth=options.maxDepth===undefined?3:options.maxDepth;
 const unavailable={status:'UNAVAILABLE',nodes:[],links:[],paths:[],automaticGraphFacts:0,reason:'INVALID_NAVIGATION_FILTER'};
 if(typeof kind!=='string'||!KINDS.includes(kind)||typeof direction!=='string'||!DIRECTIONS.includes(direction)||!Number.isSafeInteger(maxDepth)||maxDepth<1||maxDepth>3)return unavailable;
 if(typeof root.DOSIJE_EVIDENCE_WORKSPACE?.select!=='function')return {...unavailable,reason:'QUALIFIED_SELECTOR_UNAVAILABLE'};
 const base=root.DOSIJE_EVIDENCE_WORKSPACE.select(options);if(base.status!=='AVAILABLE')return base;
 const links=base.links.filter(l=>kind==='all'||l.kind===kind),paths=[],queue=[{sourceIds:[base.selectedSourceId],steps:[]}];
 while(queue.length&&paths.length<100){const p=queue.shift();if(p.steps.length>=maxDepth)continue;const current=p.sourceIds.at(-1);for(const l of links){let target,stepDirection;if(l.sourceId===current){target=l.targetId;stepDirection='outgoing';}else if(l.targetId===current){target=l.sourceId;stepDirection='incoming-navigation';}else continue;if(direction!=='all'&&direction!==stepDirection||p.sourceIds.includes(target))continue;const next={sourceIds:[...p.sourceIds,target],steps:[...p.steps,{linkId:l.id,direction:stepDirection}]};paths.push(next);queue.push(next);if(paths.length===100)break;}}
 return {...base,links,paths,frontier:paths.filter(p=>p.steps.length===maxDepth).map(p=>p.sourceIds.at(-1)),pathLimitReached:paths.length===100,filter:{kind,direction,maxDepth},eligiblePairCount:base.links.length,visiblePairCount:links.length,reachablePairCount:new Set(paths.flatMap(p=>p.steps.map(s=>s.linkId))).size,navigationMeaning:'Филтер мења само навигацију кроз већ квалификоване парове. Број путања није оцена истинитости, независности или одговорности; празан избор није доказ одсуства докумената.'};
}
root.DOSIJE_EVIDENCE_NAVIGATION=Object.freeze({select,kinds:KINDS,directions:DIRECTIONS});
})(typeof window==='object'?window:globalThis);

(function(root){'use strict';
const pick=(x,keys)=>Object.fromEntries(keys.filter(k=>x[k]!==undefined).map(k=>[k,copy(x[k])])),copy=x=>JSON.parse(JSON.stringify(x)),id=x=>typeof x==='string'&&x.length>0;
function select({edgeId,graph,sources,context,startSourceId,maxDepth=3}={}){
 const out={status:'UNAVAILABLE',nodes:[],links:[],paths:[],selectedSourceId:null,edgeContext:null,graphStatus:'NOT_REQUESTED',automaticGraphFacts:0,limitations:['Пут прати документарна упућивања, не доказује истинитост навода, кривицу, контролу или плаћање.','Обратни корак је навигација до извора који упућује, не обрнути цитат.','Датуми су датуми извора са њиховим ограничењима, не јединствена хронологија догађаја.']};
 const api=root.DOSIJE_SOURCE_REVIEWS;if(!api||!Array.isArray(sources)||!Array.isArray(context?.records)||!Number.isSafeInteger(maxDepth)||maxDepth<1||maxDepth>3)return out;
 const requestedIds=new Set(context.records.map(r=>r?.sourceId).filter(id));
 const matchingUrls=new Set(sources.filter(s=>requestedIds.has(s?.id)).map(s=>s?.url).filter(x=>typeof x==='string'));
 const canonicalRegistry=sources.filter(s=>requestedIds.has(s?.id)||matchingUrls.has(s?.url));
 const models=new Map();for(const sourceId of requestedIds){let m;try{m=api.selectForSource({sourceId,sources:canonicalRegistry,context});}catch(_){continue;}if(m?.automaticGraphFacts===0&&m.records?.length===1&&m.records[0].sourceId===sourceId)models.set(sourceId,m.records[0]);}
 const nodes=[...models.values()].map(r=>({sourceId:r.sourceId,title:r.title,sourceUrl:r.sourceUrl,sourceType:r.sourceType,sourceDate:r.sourceDate??null,sourceDateKind:r.sourceDateKind??null,dateKind:r.dateKind??null,summary:r.summary,qualification:r.qualification??null,countercontext:r.countercontext??null,rights:r.rights,locators:copy(r.locators||[]),mandatoryLaterContext:copy(r.mandatoryLaterContext||null)}));
 const links=[],seen=new Set();function add(r,kind,targetId,proof,note){const target=models.get(targetId);if(!target||targetId===r.sourceId)return;const key=JSON.stringify([r.sourceId,kind,targetId]);if(seen.has(key))return;seen.add(key);links.push({id:key,kind,sourceId:r.sourceId,targetId,note:note||null,proof:{...copy(proof),...pick(proof,['limitations'])},sourceLocators:copy(r.locators||[]),targetLocators:copy(target.locators||[]),inference:false});}
 for(const r of models.values()){
 for(const x of r.articleSourceCitations||[])if(x.relation==='ARTICLE_CITES_SOURCE')add(r,'article',x.targetSourceId,{sourceParagraph:x.sourceParagraph,paragraphSha256:x.paragraphSha256,exactHref:x.exactHref,nativeHtmlReplayed:x.nativeHtmlReplayed,linkMapProvenance:x.linkMapProvenance,...pick(x,['contextType','attributedContextNote','reviewScope','outcome','sourceRights','targetRights','verifiedTargetBodyHashes','captureReceiptHash'])},x.publicProvenanceLabel);
 for(const x of r.explicitSourceCitations||[])if(x.relationType==='SOURCE_EXPLICITLY_CITES_SOURCE')add(r,'footnote',x.targetSourceId,{footnote:x.footnote,footnoteSha256:x.footnoteSha256,...pick(x,['sourceBodySha256','targetBodySha256','qualification'])},x.qualification);
 for(const x of r.planningBaselineCitations||[])if(x.relation==='PLANNING_DOCUMENT_EXPLICITLY_CITES_BASELINE_PLAN')add(r,'baseline',x.targetSourceId,{sourcePhysicalPage:x.sourcePhysicalPage,targetPhysicalPage:x.targetPhysicalPage,locator:x.locator,...pick(x,['sourceTextSha256','targetTextSha256','sourceSha256','targetSha256','limitations','qualification','sourceRights','targetRights','targetIdentity'])},x.publicLabel);
 for(const x of r.verifiedDocumentCitations||[])if(['OFFICIAL_STATEMENT_LINKS_TO_ACT','OFFICIAL_STATEMENT_CITES_PRIMARY_ACT'].includes(x.relation)||x.relationType==='OFFICIAL_STATEMENT_LINKS_TO_ACT')add(r,'native-document',x.targetSourceId,{htmlLine:x.htmlLine??null,htmlColumn:x.htmlColumn??null,relation:x.relation||x.relationType,...pick(x,['literalHref','href','targetCapturedUrl','sourceNativeSha256','targetNativeSha256','targetPageTextSha256','targetPhysicalPage','targetNativeAct','targetActDate','targetDocumentStage','identityBasis','aliasReceiptSha256','sourceRole','sourceContext','mandatoryLaterContext','meaning','limitations','outcome','sourceRights','targetRights'])},'Саопштење упућује на акт; није независна потврда његовог налаза.');
 for(const x of r.commonActContexts||[])if(x.relationType==='EXPLICIT_COMMON_UNDERLYING_PROCEDURAL_ACT')for(const endpoint of x.sources||[])add(r,'common-act',endpoint.sourceId,{underlyingActNumber:x.underlyingActNumber,underlyingActDate:x.underlyingActDate,...pick(x,['publicNote','claimStatus','limitations','rights','sources'])},'Заједнички наведен процесни акт, не директан цитат извора.');
 }
 let selected=startSourceId;if(edgeId!==undefined){out.graphStatus='UNAVAILABLE';if(!id(edgeId)||!Array.isArray(graph?.relations))return out;const rows=graph.relations.filter(e=>e?.id===edgeId);if(rows.length!==1||!Array.isArray(rows[0].sourceIds)||!rows[0].sourceIds.every(id)||new Set(rows[0].sourceIds).size!==rows[0].sourceIds.length)return out;const e=rows[0],ids=e.sourceIds.filter(x=>models.has(x));out.graphStatus='EXPLICIT_EDGE_SOURCES_ONLY';out.edgeContext={edgeId,sourceIds:ids,unavailableSourceIds:e.sourceIds.filter(x=>!models.has(x))};if(selected!==undefined&&!ids.includes(selected))return out;selected=selected||ids[0];}
 if(selected===undefined)selected=links[0]?.sourceId||nodes[0]?.sourceId;
 if(!id(selected)||!models.has(selected))return out;
 out.status='AVAILABLE';out.nodes=nodes;out.links=links;out.selectedSourceId=selected;
 const queue=[{sourceIds:[selected],steps:[]}];while(queue.length&&out.paths.length<100){const p=queue.shift();if(p.steps.length>=maxDepth)continue;const current=p.sourceIds.at(-1);for(const l of links){let target,direction;if(l.sourceId===current){target=l.targetId;direction='outgoing';}else if(l.targetId===current){target=l.sourceId;direction='incoming-navigation';}else continue;if(p.sourceIds.includes(target))continue;const next={sourceIds:[...p.sourceIds,target],steps:[...p.steps,{linkId:l.id,direction}]};out.paths.push(next);queue.push(next);if(out.paths.length===100)break;}}
 out.pathLimitReached=out.paths.length===100;out.frontier=out.paths.filter(p=>p.steps.length===maxDepth).map(p=>p.sourceIds.at(-1));return out;
}
root.DOSIJE_EVIDENCE_WORKSPACE=Object.freeze({select});
})(typeof window==='object'?window:globalThis);

(() => {
  'use strict';
  const PAGE_SIZE = 12;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
  const kinds = {article:'Чланак', document:'Документ', reporting:'Извештај или напис', platform:'Извештај платформе', lead:'Траг за проверу', monitoring:'Извештај мониторинга', 'registry-mirror':'Огледало регистра'};
  const date = value => {
    if (!value) return 'није наведен';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (match && !exactPublicationDate(value)) return `${String(value)} (неважећи календарски датум у метаподацима)`;
    return match ? `${Number(match[3])}.${Number(match[2])}.${match[1]}.` : String(value);
  };
  const safeUrl = value => {
    try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; }
    catch { return ''; }
  };
  // Curated publisher abbreviations for discovery only, never actor/case resolution.
  function publisherSearchAliases(publisher) {
    if (publisher === 'Republički zavod za statistiku' || publisher === 'Републички завод за статистику') return 'RZS РЗС';
    if (publisher === 'Ministarstvo rudarstva i energetike' || publisher === 'Министарство рударства и енергетике') return 'MRE МРЕ';
    return '';
  }
  // Search only source metadata; a match is not article-body availability.
  // Serbian Latin digraph glyphs are compatibility characters, not NFD equivalents.
  // Fold only these nine characters, and only in human-readable search text.
  const hasSearchDigraph = /[Ǆ-ǌ]/;
  const foldSearchDigraphs = value => value.replace(/[Ǆ-ǌ]/g, char => char.normalize('NFKC'));
  function matchingAuditBibliography(needle, normalize, identitySources, matchesText){
    const matches=new Map();
    const m=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA;
    const select=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;
    if(!Array.isArray(identitySources)||!Array.isArray(m)||typeof select!=='function')return matches;
    for(const r of m){
      if(r?.metadataOnly!==true||r.publicNarrative!==false||r.publicRaw!==false)continue;
      const reporting=r.kind==='reporting';
      const audit=r.kind==='audit-report-bibliography'||
        (r.kind==='financial-statement-audit-report-bibliography'&&r.documentStage==='FINANCIAL_STATEMENT_AUDIT_REPORT_NOT_JUDGMENT')||
        (r.kind==='performance-audit-report-bibliography'&&r.documentStage==='PERFORMANCE_AUDIT_REPORT_NOT_JUDGMENT')||
        (r.kind==='post-audit-report-bibliography'&&r.documentStage==='POST_AUDIT_REPORT_NOT_COMPLIANCE_OR_JUDGMENT');
      const fields=reporting&&r.publicSummary==null&&Array.isArray(r.authors)&&r.authors.every(v=>typeof v==='string'&&v.trim())?
        r.authors:audit?[r.title,r.documentIdentifier]:[];
      if(!fields.some((v,i)=>typeof v==='string'&&(normalize(v).includes(needle)||((reporting||i===0)&&matchesText(v)))))continue;
      if(m.filter(row=>row?.sourceId===r.sourceId||row?.sourceUrl===r.sourceUrl).length!==1)continue;
      let gated;
      try { gated=select({sourceId:r.sourceId,sources:identitySources,metadata:m}); }
      catch { continue; }
      if(gated?.automaticGraphFacts!==0||gated.unresolvedCount!==0||gated.records?.length!==1)continue;
      const record=gated.records[0];
      if(record.sourceId!==r.sourceId||record.sourceUrl!==r.sourceUrl||record.kind!==r.kind||
         (reporting&&(record.metadataOnly!==true||record.publicNarrative!==false||record.publicRaw!==false||record.publicSummary!=null||
           !Array.isArray(record.authors)||fields.length!==record.authors.length||!fields.every((v,i)=>v===record.authors[i]))))continue;
      matches.set(r.sourceId,identitySources.find(s=>s?.id===r.sourceId));
    }
    return matches;
  }
  function selectOfficialActBibliographyScope({sources,identitySources}={}){
    const out={available:false,partial:false,rows:[]};
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA;
    const select=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;
    if(!Array.isArray(sources)||!Array.isArray(identitySources)||!Array.isArray(metadata)||typeof select!=='function')return out;
    out.available=true;
    const visible=new Set(sources.map(row=>row?.id));
    const role=row=>row?.kind==='official-act-bibliography'&&row.metadataOnly===true&&row.publicNarrative===false&&row.publicRaw===false;
    const nominees=new Map();
    for(const row of metadata)if(role(row)&&typeof row.sourceId==='string'&&row.sourceId&&visible.has(row.sourceId))nominees.set(row.sourceId,row.sourceUrl);
    if(!nominees.size)return out;
    const targetUrls=new Set(nominees.values()),canonical=new Map(),metaIds=new Map(),metaUrls=new Map(),sourceUrls=new Map();
    const count=(map,key)=>map.set(key,(map.get(key)||0)+1);
    for(const row of identitySources){
      if(nominees.has(row?.id))canonical.set(row.id,canonical.has(row.id)?null:row);
      if(targetUrls.has(row?.url))count(sourceUrls,row.url);
    }
    for(const row of metadata){
      if(nominees.has(row?.sourceId))count(metaIds,row.sourceId);
      if(targetUrls.has(row?.sourceUrl))count(metaUrls,row.sourceUrl);
    }
    const qualified=new Set();
    for(const [sourceId,sourceUrl] of nominees){
      const source=canonical.get(sourceId);
      if(!source||source.url!==sourceUrl||typeof sourceUrl!=='string'||!safeUrl(sourceUrl)||sourceUrls.get(sourceUrl)!==1||metaIds.get(sourceId)!==1||metaUrls.get(sourceUrl)!==1){out.partial=true;continue;}
      let result;try{result=select({sourceId,sources:identitySources,metadata});}catch{out.partial=true;continue;}
      const row=result?.records?.[0];
      if(result?.automaticGraphFacts!==0||result.unresolvedCount!==0||!Array.isArray(result.records)||result.records.length!==1||!role(row)||row.sourceId!==sourceId||row.sourceUrl!==sourceUrl){out.partial=true;continue;}
      qualified.add(source);
    }
    const emitted=new Set();
    for(const row of sources){
      if(qualified.has(row)){if(!emitted.has(row)){out.rows.push(row);emitted.add(row);}}
      else if(nominees.has(row?.id))out.partial=true;
    }
    return out;
  }

  // Search-only: order-independent exact keys for this specific PIS endpoint.
  // All other URL queries, source identities and outbound links stay literal.
  const pisSearchPrefix='https://slgl.pravno-informacioni-sistem.rs/api/Prins/viewdoc?';
  function pisSearchKey(value) {
    if(typeof value!=='string'||!value.startsWith(pisSearchPrefix)||/\s|#/.test(value))return '';
    const fields=value.slice(pisSearchPrefix.length).split('&');
    if(fields.length!==3)return '';
    const params=new Map();
    for(const field of fields){
      const matched=/^(actId|uuid|doctype)=([^=]+)$/.exec(field);
      if(!matched||params.has(matched[1]))return '';
      params.set(matched[1],matched[2]);
    }
    const id=params.get('actId'),uuid=params.get('uuid');
    if(!/^\d+$/.test(id||'')||!/^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$/.test(uuid||'')||params.get('doctype')!=='slgl')return '';
    return id+'|'+uuid+'|slgl';
  }
  function pisSearchFallback(query,sources,identitySources,kind){
    const wanted=pisSearchKey(query);
    if(!wanted||!Array.isArray(identitySources))return [];
    let selected=null;
    for(const entry of identitySources){
      if(pisSearchKey(entry?.url)!==wanted)continue;
      if(selected)return [];
      selected=entry;
    }
    if(typeof selected?.id!=='string'||!selected.id||!sources.includes(selected)||(kind!=='all'&&selected.kind!==kind))return [];
    let count=0;
    for(const row of identitySources)if(row?.id===selected.id&&++count>1)return [];
    return [selected];
  }
  function filterSources(sources, {kind = 'all', query = '', normalize = value => String(value).toLowerCase(), identitySources, bibliographyRole = 'all'} = {}) {
    if(bibliographyRole!=='all'){
      if(bibliographyRole!=='official-act-bibliography')return [];
      sources=selectOfficialActBibliographyScope({sources,identitySources}).rows;
    }
    const needle = normalize(query);
    if (!needle) return sources.filter(source => kind === 'all' || source.kind === kind);
    const queryText=String(query), queryHasDigraph=hasSearchDigraph.test(queryText);
    const textNeedle=queryHasDigraph?normalize(foldSearchDigraphs(queryText)):needle;
    const matchesText=value=>(queryHasDigraph||hasSearchDigraph.test(value))&&normalize(foldSearchDigraphs(value)).includes(textNeedle);
    const enriched=matchingAuditBibliography(needle,normalize,identitySources,matchesText);
    const literal = sources.filter(source => {
      if (kind !== 'all' && source.kind !== kind) return false;
      const alias=publisherSearchAliases(source.publisher);
      if (normalize([source.title,source.publisher,source.id,alias].filter(value=>value!=null).join(' ')).includes(needle)) return true;
      if ((queryHasDigraph||hasSearchDigraph.test(source.title)||hasSearchDigraph.test(source.publisher)||hasSearchDigraph.test(alias))&&
          matchesText([source.title,source.publisher,alias].filter(value=>value!=null).join(' '))) return true;
      if (enriched.get(source.id)===source) return true;
      // Parse only candidate URL matches; do not parse the whole archive per keystroke.
      return typeof source.url === 'string' && normalize(source.url).includes(needle) && Boolean(safeUrl(source.url));
    });
    return literal.length?literal:pisSearchFallback(query,sources,identitySources,kind);
  }
  function scopeHref(key, value) {
    try { return '#/izvori?' + key + '=' + encodeURIComponent(value); }
    catch { return ''; }
  }
  function exactPublicationDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(value + 'T00:00:00Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
  }
  function publicationRangeHref(query, from = '', to = '') {
    const current = new URLSearchParams(query);
    current.delete('from');
    current.delete('to');
    const scope = sourceScope(current.toString());
    if (!scope.valid || (from && !exactPublicationDate(from)) || (to && !exactPublicationDate(to)) || (from && to && from > to)) return '';
    const params = new URLSearchParams();
    for (const key of ['publisher','host','case','actor','order','q','kind','bibliography']) if (scope[key] != null) params.set(key,scope[key]);
    if (from) params.set('from',from);
    if (to) params.set('to',to);
    return '#/izvori' + (params.size ? '?' + params.toString() : '');
  }
  function renderPublicationRange(scope) {
    return '<details' + (scope.from || scope.to ? ' open' : '') + '><summary>Период објављивања извора</summary><form id="source-publication-form"><p id="source-publication-help">Укључене су обе границе. Користи се само поље датума објаве у облику YYYY-MM-DD, не датум догађаја или провере. Записи без таквог датума нису укључени када је период задат.</p><label for="source-date-from">Објављено од</label><input id="source-date-from" name="from" type="date" aria-describedby="source-publication-help source-publication-error" value="' + escape(scope.from || '') + '"><label for="source-date-to">Објављено до</label><input id="source-date-to" name="to" type="date" aria-describedby="source-publication-help source-publication-error" value="' + escape(scope.to || '') + '"><button type="submit">Примени период</button><p id="source-publication-error" role="status" aria-live="polite"></p><p>Оставите оба датума празна да уклоните период, уз очување избора издавача и домена.</p></form></details>';
  }
  function sourceScope(query = '') {
    const params = new URLSearchParams(query), result = {valid:true, publisher:null, host:null, from:null, to:null, case:null, actor:null, order:null, q:null, kind:null};
    for (const key of ['publisher','host','from','to','case','actor','order','q','kind','bibliography']) {
      if (!params.has(key)) continue;
      const values = params.getAll(key);
      if (values.length !== 1 || (!values[0] && !['q','kind'].includes(key))) return {valid:false, publisher:null, host:null};
      result[key] = values[0];
    }
    if ([...params.keys()].some(key=>!['publisher','host','from','to','case','actor','order','q','kind','bibliography'].includes(key))) result.valid=false;
    if (params.has('bibliography') && result.bibliography!=='official-act') result.valid=false;
    if (result.kind && result.kind!=='all' && !Object.hasOwn(kinds,result.kind)) result.valid=false;
    if (result.order !== null && !['oldest','newest'].includes(result.order)) result.valid = false;
    if (result.case !== null && result.actor !== null) result.valid = false;
    if ((result.from && !exactPublicationDate(result.from)) || (result.to && !exactPublicationDate(result.to)) || (result.from && result.to && result.from > result.to)) result.valid = false;
    return result;
  }
  function orderSources(sources, order = null) {
    if (!order) return sources;
    if (!['oldest','newest'].includes(order)) return [];
    return sources.map((source,index)=>({source,index,dated:exactPublicationDate(source?.publishedAt)})).sort((a,b)=>{
      if(a.dated!==b.dated)return a.dated?-1:1;
      if(!a.dated)return a.index-b.index;
      const diff=a.source.publishedAt<b.source.publishedAt?-1:a.source.publishedAt>b.source.publishedAt?1:0;
      return (order==='oldest'?diff:-diff)||a.index-b.index;
    }).map(row=>row.source);
  }
  function sourceOrderHref(query, order = '') {
    if (!['','oldest','newest'].includes(order)) return '';
    const p=new URLSearchParams(query);
    if(['source','compare','reviewed'].some(key=>p.has(key)))return '';
    p.delete('order');
    const scope=sourceScope(p.toString());
    if(!scope.valid)return '';
    const result=new URLSearchParams();
    for(const key of ['publisher','host','from','to','case','actor','order','q','kind','bibliography'])if(scope[key])result.set(key,scope[key]);
    if(order)result.set('order',order);
    return '#/izvori'+(result.size?'?'+result.toString():'');
  }
  function sourceBibliographyHref(query, active) {
    if(typeof active!=='boolean'||!sourceScope(query).valid)return '';
    const params=new URLSearchParams(query);
    params.delete('bibliography');
    if(active)params.set('bibliography','official-act');
    return '#/izvori'+(params.size?'?'+params.toString():'');
  }
  function renderSourceBibliographyControl(query){
    const scope=sourceScope(query);if(!scope.valid)return '';
    const active=scope.bibliography==='official-act', href=sourceBibliographyHref(query,!active);
    if(!href)return '';
    return '<section aria-label="Библиографски избор аката" data-source-bibliography-filter>'+(active?'<p><strong>Избор: библиографски записи аката</strong></p>':'')+'<p><a href="'+escape(href)+'">'+(active?'Уклони избор врсте акта':'Прикажи само библиографске записе аката')+'</a></p><p>Врста документа није оцена исхода поступка или прегледаности текста.</p></section>';
  }
  function sourceSearchHref(query, text, kind) {
    const p=new URLSearchParams(query);
    // Do not silently repair ambiguous or mixed routes.
    if(!sourceScope(query).valid)return '';
    p.delete('q');p.delete('kind');
    if(text)p.set('q',text);
    if(kind && kind!=='all')p.set('kind',kind);
    return sourceScope(p.toString()).valid?'#/izvori'+(p.size?'?'+p.toString():''):'';
  }
  function renderPublicationOrder(scope) {
    if(!scope.valid)return '';
    return '<section aria-label="Редослед читања извора"><h3>Редослед читања</h3><div role="group" aria-label="Датум објаве, не догађаја">'+[['','Редослед каталога'],['oldest','Од најстаријег'],['newest','Од најновијег']].map(([value,label])=>'<button type="button" data-action="source-order" data-order="'+value+'" aria-pressed="'+((scope.order||'')===value)+'">'+label+'</button>').join('')+'</div><p>Хронолошки избор користи само исправан датум објаве YYYY-MM-DD. Недатирани записи, датуми са временом и неисправни датуми су на крају, у редоследу каталога. То није хронологија догађаја, потврда актуелности или ранг поузданости. Претрага и врста извора остају изабрани током промене редоследа.</p></section>';
  }
  function scopeSources(sources, scope) {
    if (!scope.valid) return [];
    return orderSources(sources.filter(source => source && (!(scope.from || scope.to) || (exactPublicationDate(source.publishedAt) && (!scope.from || source.publishedAt >= scope.from) && (!scope.to || source.publishedAt <= scope.to))) && (scope.publisher === null || source.publisher === scope.publisher) && (scope.host === null || (() => { const url = safeUrl(source.url); return url && new URL(url).host === scope.host; })())), scope.order);
  }
  function renderSourceScope(scope, sources) {
    if (!scope.valid) return '<p role="alert">Избор издавача, домена, периода или редоследа није исправан или једнозначан. Ниједан запис није аутоматски изабран. <a href="#/izvori">Очисти избор</a></p>';
    if (scope.publisher === null && scope.host === null && !scope.from && !scope.to) return '';
    const rangeParams = new URLSearchParams();
    for (const key of ['publisher','host','from','to','case','actor','order','q','kind','bibliography']) if (scope[key] != null) rangeParams.set(key,scope[key]);
    const clearRangeHref=(scope.from||scope.to)&&sourceScope(rangeParams.toString()).valid?publicationRangeHref(rangeParams.toString(),'',''):'';
    const excludedDates = scope.from || scope.to ? scopeSources(sources,{...scope,from:null,to:null}).filter(source=>!exactPublicationDate(source.publishedAt)).length : 0;
    return '<section aria-label="Обухват библиотеке"><p>' + (scope.publisher !== null ? 'Тачан назив издавача: <strong>' + escape(scope.publisher) + '</strong>. ' : '') + (scope.host !== null ? 'Тачан домен адресе оригинала: <strong dir="ltr" data-original-source>' + escape(scope.host) + '</strong>. ' : '') + (scope.from || scope.to ? 'Период објаве: ' + escape(scope.from || 'без доње границе') + ' – ' + escape(scope.to || 'без горње границе') + '. ' : '') + 'Записа у овом обухвату: ' + scopeSources(sources, scope).length + '.</p>' + (scope.from || scope.to ? '<p>Без употребљивог датума објаве у истом избору издавача/домена: ' + excludedDates + '. Ти записи су искључени из периода; датуми са временом се не прерачунавају.</p>' : '') + (clearRangeHref ? '<p><a href="' + escape(clearRangeHref) + '" data-source-clear-publication-range>Уклони распон објаве</a></p>' : '') + '<p>Назив издавача није потврда идентитета организације. Домен адресе није доказ независности извора, а број записа није број преузетих или обрађених чланака.</p><a href="#/izvori">Сви извори без овог ограничења</a></section>';
  }
  function requestedPage(value) {
    if (String(value).trim() === '') return null;
    const page = Number(value);
    return Number.isSafeInteger(page) && page >= 1 ? page - 1 : null;
  }
  function selection({sources = [], page = 0}) {
    const pages = Math.max(1, Math.ceil(sources.length / PAGE_SIZE));
    const current = Math.min(Math.max(0, Math.floor(Number(page) || 0)), pages - 1);
    return {pages, current, shown:sources.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)};
  }
  // Only explicit sourceIds references, never inferred identity or corroboration.
  function referenceIndex(records = [], selectedIds = null, identityRecords = records) {
    const result = new Map(), identities = new Map();
    const keyFor = record => {
      if (!record || typeof record.id !== 'string' || !record.id) return null;
      const route = record.type === 'case' ? 'slucaj' : record.type === 'person' ? 'osoba' : 'subjekt';
      return route + '/' + record.id;
    };
    for (const record of identityRecords) { const key = keyFor(record); if (key) identities.set(key,(identities.get(key)||0)+1); }
    for (const record of records) {
      if (!record || typeof record.id !== 'string' || !record.id) continue;
      if (identities.get(keyFor(record)) !== 1) continue;
      const label = record.title || record.name;
      if (typeof label !== 'string' || !label.trim()) continue;
      const ids = new Set();
      for (const id of Array.isArray(record.sourceIds) ? record.sourceIds : []) {
        if (typeof id === 'string' && id && (!selectedIds || selectedIds.has(id))) ids.add(id);
      }
      if (!ids.size) continue;
      const route = record.type === 'case' ? 'slucaj' : record.type === 'person' ? 'osoba' : 'subjekt';
      const key = `${route}/${record.id}`;
      let href = '';
      try { href = `#/${route}/${encodeURIComponent(record.id)}?source-reference=encoded`; }
      catch { /* Malformed Unicode remains visible without a broken navigation link. */ }
      for (const id of ids) {
        if (!result.has(id)) result.set(id, new Map());
        result.get(id).set(key, {label, href});
      }
    }
    return result;
  }
  function references(source, index, page = null) {
    const entries = index?.get(source.id);
    if (!entries?.size) return '';
    const pages = Math.ceil(entries.size / 20);
    const requested = typeof page === 'string' && /^[1-9][0-9]*$/.test(page) ? Number(page) : typeof page === 'number' ? page : 1;
    const current = Number.isSafeInteger(requested) && requested >= 1 ? Math.min(requested, pages) : 1;
    const shown = [];
    let offset = 0;
    for (const entry of entries.values()) {
      if (offset++ < (current - 1) * 20) continue;
      shown.push(entry);
      if (shown.length === 20) break;
    }
    const pageHref = number => {
      try { return typeof source.id === 'string' && source.id ? '#/izvori?source=' + encodeURIComponent(source.id) + '&references=' + number : ''; }
      catch { return ''; }
    };
    const previous = current > 1 ? pageHref(current - 1) : '';
    const next = current < pages ? pageHref(current + 1) : '';
    const first = current > 2 ? pageHref(1) : '';
    const last = current < pages - 1 ? pageHref(pages) : '';
    const navigation = pages > 1 && (previous || next) ? `<nav aria-label="Странице повезаних записа">${first ? `<a href="${escape(first)}">Први повезани записи</a>` : ''}${previous ? `<a href="${escape(previous)}">Претходни повезани записи</a>` : ''}<span>Страна ${current} / ${pages}</span>${next ? `<a href="${escape(next)}">Следећи повезани записи</a>` : ''}${last ? `<a href="${escape(last)}">Последњи повезани записи</a>` : ''}</nav>` : '';
    const range = current === 1 ? `Приказано је првих ${shown.length} од ${entries.size} записа.` : `Приказани су записи ${(current - 1) * 20 + 1}–${(current - 1) * 20 + shown.length} од ${entries.size}.`;
    return `<details class="source-scene-references"${page !== null && page !== undefined ? ' open' : ''}><summary>Записи који наводе овај извор (${entries.size})</summary><p>Веза је преузета из списка извора записа. Не потврђује сваку тврдњу нити одговорност учесника.</p><ul>${shown.map(item => `<li>${item.href ? `<a href="${escape(item.href)}">${escape(item.label)}</a>` : `<span>${escape(item.label)}</span>`}</li>`).join('')}</ul>${entries.size > shown.length ? `<p>${range}</p>` : ''}${navigation}</details>`;
  }
  function reviewAvailability(shown,sources){
    const result={byId:new Map(),unknown:false};
    if(!shown.length)return result;
    const resolve=window.DOSIJE_SOURCE_REVIEWS?.selectForSource,context=window.DOSIJE_SOURCE_REVIEW_DATA;
    if(typeof resolve!=='function'||context?.schema!=='dosije.public.source-scoped-reviews.v1'||
       context.automaticGraphFacts!==0||!Array.isArray(context.records)||!Array.isArray(context.sources)){
      result.unknown=true;return result;
    }
    for(const source of shown){
      try{
        const sameId=sources.filter(s=>s?.id===source?.id);
        if(typeof source?.id!=='string'||!source.id||!safeUrl(source.url)||sameId.length!==1||
           sameId[0].url!==source.url||sources.filter(s=>s?.url===source.url).length!==1){result.unknown=true;continue;}
        const model=resolve({sourceId:source.id,sources,context}), rows=model?.records;
        if(model?.automaticGraphFacts!==0||model.unresolvedCount!==0||!Array.isArray(rows)||rows.length>1){
          result.unknown=true;continue;
        }
        if(!rows.length){
          if(context.sources.some(s=>s?.id===source.id||s?.url===source.url)||
             context.records.some(s=>s?.sourceId===source.id||s?.sourceUrl===source.url))result.unknown=true;
          continue;
        }
        const match=rows[0]?.matchedSource;
        if(match?.id!==source.id||match.url!==source.url){result.unknown=true;continue;}
        result.byId.set(source.id,1);
      }catch{result.unknown=true;}
    }
    return result;
  }
  function card(source, index, referenceMap, referencePage, picker, reviews, recordScopedFacetLinks) {
    const facetSuffix = recordScopedFacetLinks ? ' (цела библиотека)' : '';
    const url = safeUrl(source.url), host = url ? new URL(url).host : '', title = escape(source.title || 'Наслов није наведен');
    let recordHref = '';
    try { if (typeof source.id === 'string' && source.id) recordHref = '#/izvori?source=' + encodeURIComponent(source.id); }
    catch { /* Malformed Unicode has no internal record link. */ }
    return `<article class="source-scene-card"><div class="source-scene-card-top"><span class="source-scene-number">${String(index + 1).padStart(3, '0')}</span><span class="source-scene-kind">${escape(kinds[source.kind] || 'Извор за проверу')}</span></div>
      <h2 data-original-source>${url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer" aria-label="${title} (нова картица)">${title} <span aria-hidden="true">↗</span></a>` : title}</h2>
      <dl><div><dt>ID записа</dt><dd dir="ltr" class="source-scene-record-id" data-exact-source-id>${escape(typeof source.id === 'string' && source.id ? source.id : 'Није наведен')}</dd></div>${host ? `<div><dt>Домен извора</dt><dd data-original-source dir="ltr">${`<a href="#/izvori?host=${escape(encodeURIComponent(host))}">${escape(host)}${facetSuffix}</a>`}</dd></div>` : ''}<div><dt>Издавач</dt><dd>${typeof source.publisher === 'string' && source.publisher ? (scopeHref('publisher',source.publisher) ? `<a href="${escape(scopeHref('publisher',source.publisher))}">${escape(source.publisher)}${facetSuffix}</a>` : escape(source.publisher)) : 'Није наведен'}</dd></div><div><dt>Објављено</dt><dd>${escape(date(source.publishedAt))}</dd></div>${source.checkedAt ? `<div><dt>Проверено</dt><dd>${escape(date(source.checkedAt))}</dd></div>` : ''}</dl>
      ${recordHref ? `<p><a class="text-link" href="${escape(recordHref)}" aria-label="Отвори запис извора у Досијеу: ${title}">Отвори запис извора</a></p>` : ''}
      ${recordHref && reviews?.byId.has(source.id) ? '<p class="source-review-availability"><a href="'+escape(recordHref)+'" aria-label="Отвори прегледане делове извора: '+title+'">Прегледани делови извора ('+reviews.byId.get(source.id)+')</a> · јавни квалификовани прегледи, не цело тело чланка.</p>' : ''}
      ${recordHref && picker?.eligible.has(source.id) ? '<p><button type="button" data-action="source-compare-pick" data-source-id="'+escape(source.id)+'" aria-pressed="'+picker.selected.has(source.id)+'" aria-label="'+(picker.selected.has(source.id)?'Уклони из поређења: ':'Додај у поређење: ')+title+'">'+(picker.selected.has(source.id)?'Изабрано за поређење':'Изабери за поређење')+'</button></p>' : ''}
      ${window.DOSIJE_SOURCE_SCOPE_CAUTION?.render(source) || ''}
      ${references(source, referenceMap, referencePage)}
      ${source.note ? `<p class="source-scene-note">${escape(source.note)}</p>` : ''}
      ${url ? `<a class="source-scene-open" href="${escape(url)}" target="_blank" rel="noopener noreferrer" aria-label="Отвори извор: ${title} (нова картица)">Отвори извор <span aria-hidden="true">↗</span></a>` : '<span class="source-scene-unavailable">Линк није доступан</span>'}</article>`;
  }
  const OFFICIAL_PROCUREMENT_RESOURCES=[
  {
    "year": 2013,
    "format": "zip",
    "url": "https://data.gov.rs/s/resources/podatsi-iz-oglasa-javnikh-nabavki-sa-portala-javnikh-nabavki/20261020-112607/opendata-2013.zip",
    "publisher": "Kancelarija za javne nabavke",
    "capturedAt": "2026-11-14T05:18:38.523733+00:00",
    "sha256": "5c40ed78d6412e31f467e2c5515e6737dd32feec779de3b717f9c84024398661",
    "bytes": 3547568,
    "parsedRows": 24802,
    "xmlRowsIncludingHeader": null
  },
  {
    "year": 2014,
    "format": "zip",
    "url": "https://data.gov.rs/s/resources/podatsi-iz-oglasa-javnikh-nabavki-sa-portala-javnikh-nabavki/20261020-112605/opendata-2014.zip",
    "publisher": "Kancelarija za javne nabavke",
    "capturedAt": "2026-11-14T05:18:30.410162+00:00",
    "sha256": "d2ac8ac2ba79eb12ee5de4dc004136d1fa71ed8751baf796ec7bdafea0e53b02",
    "bytes": 8017455,
    "parsedRows": 59972,
    "xmlRowsIncludingHeader": null
  },
  {
    "year": 2015,
    "format": "zip",
    "url": "https://data.gov.rs/s/resources/podatsi-iz-oglasa-javnikh-nabavki-sa-portala-javnikh-nabavki/20261020-112601/opendata-2015.zip",
    "publisher": "Kancelarija za javne nabavke",
    "capturedAt": "2026-11-14T05:18:24.770272+00:00",
    "sha256": "d2b7b1ff6a8361e691d90f1fcaeab2967fcd050bd74c111257ab8f2352748766",
    "bytes": 8326711,
    "parsedRows": 61772,
    "xmlRowsIncludingHeader": null
  },
  {
    "year": 2016,
    "format": "zip",
    "url": "https://data.gov.rs/s/resources/podatsi-iz-oglasa-javnikh-nabavki-sa-portala-javnikh-nabavki/20261020-112559/opendata-2016.zip",
    "publisher": "Kancelarija za javne nabavke",
    "capturedAt": "2026-11-14T05:18:17.107084+00:00",
    "sha256": "4c833d6708c3ebf42c8a98349c1dc79cae22e2ca74f8e112be2438982502e30a",
    "bytes": 7490031,
    "parsedRows": 56025,
    "xmlRowsIncludingHeader": null
  },
  {
    "year": 2017,
    "format": "zip",
    "url": "https://data.gov.rs/s/resources/podatsi-iz-oglasa-javnikh-nabavki-sa-portala-javnikh-nabavki/20261020-112557/opendata-2017.zip",
    "publisher": "Kancelarija za javne nabavke",
    "capturedAt": "2026-11-14T05:18:07.087553+00:00",
    "sha256": "70fa9eb6c3e410fa20bb1f5f9936f0d1baf398f53ce80c819323dc234de9bf8c",
    "bytes": 7761464,
    "parsedRows": 58627,
    "xmlRowsIncludingHeader": null
  },
  {
    "year": 2018,
    "format": "csv",
    "url": "https://data.gov.rs/s/resources/podatsi-iz-oglasa-javnikh-nabavki-sa-portala-javnikh-nabavki/20261020-112555/opendata-2018.csv",
    "publisher": "Kancelarija za javne nabavke",
    "capturedAt": "2026-11-14T05:17:59.394884+00:00",
    "sha256": "32647a51d3a488449c09071ed943d286f790b5fbf1cb44fc4662fa222642e974",
    "bytes": 38216632,
    "parsedRows": 61417,
    "xmlRowsIncludingHeader": null
  },
  {
    "year": 2019,
    "format": "xlsx",
    "url": "https://data.gov.rs/s/resources/podatsi-iz-oglasa-javnikh-nabavki-sa-portala-javnikh-nabavki/20261020-112425/opendata-2019.xlsx",
    "publisher": "Kancelarija za javne nabavke",
    "capturedAt": "2026-11-14T05:19:13.563796+00:00",
    "sha256": "6c45860ec544dc68b03be02b1e4f4e054ea268562f534000281ed5e7630cef6e",
    "bytes": 13398797,
    "parsedRows": null,
    "xmlRowsIncludingHeader": 51107
  },
  {
    "year": 2020,
    "format": "xlsx",
    "url": "https://data.gov.rs/s/resources/podatsi-iz-oglasa-javnikh-nabavki-sa-portala-javnikh-nabavki/20261020-112423/opendata-2020.xlsx",
    "publisher": "Kancelarija za javne nabavke",
    "capturedAt": "2026-11-14T05:18:59.151106+00:00",
    "sha256": "9843931261bca0680cb52a432e93bc6ee609cc0c2dc129b6615f3aa4826645c1",
    "bytes": 10460098,
    "parsedRows": null,
    "xmlRowsIncludingHeader": 36033
  }
]
;
  const PROCUREMENT_DOCUMENT_PHASES=Object.freeze({'award-decision':'Одлука о додели: историјски документ','annulment-notice':'Поништење: обавештење','nullity-decision':'Ништавост: решење','continuation-decision':'Активности пре исхода захтева: одлука','invitation':'Позив за понуде','tender':'Конкурсна документација','clarification':'Појашњење','clarification-and-tender-amendment':'Појашњење и измена документације (један документ)','deadline-extension':'Продужење рока','tender-amendment':'Измена документације','rights-request-notice':'Захтев за заштиту права: обавештење','discontinuation-notice':'Обустава: обавештење','contract-notice':'Закључење уговора: обавештење','award':'Одлука о додели','monitor':'Надзорни извештај'});
  function qualifiedDocumentPhases(record,sources,dataset){
    const select=window.DOSIJE_SOURCE_REVIEWS?.selectProcurementDocumentLinks;if(typeof select!=='function')return null;
    let m;try{m=select({sourceId:record.sourceId,sources,procurementData:dataset,reviewContext:window.DOSIJE_SOURCE_REVIEW_DATA});}catch{return null;}
    if(m?.automaticGraphFacts!==0||!Array.isArray(m.links)||m.unresolvedCount>0)return null;
    const phases=new Map();for(const l of m.links){if(l?.automaticGraphFacts!==0||l.procurement?.sourceId!==record.sourceId||!l.document?.sourceId)continue;
      const phase=l.scope==='PROCEDURE_ARCHIVE_DOCUMENT_ONLY'&&['SAME_PROCEDURE_BY_EXACT_REFERENCE_BUYER_AND_SERVICE_SUBJECT','ISSUER_CATALOG_BLOCK_AND_EXACT_BUYER_SUBJECT'].includes(l.relationKind)?l.documentStage:l.scope==='PROCEDURE_MONITOR_CORRESPONDENCE_ONLY'&&l.relationKind==='REPORT_DESCRIBES_SAME_PROCUREMENT_PROCEDURE'?'monitor':l.scope==='PROCEDURE_CORRESPONDENCE_ONLY'?'tender':l.scope==='CATALOG_ASSOCIATED_AWARD_ONLY'&&l.relationKind==='issuer-catalog-procedure-association'?'award':null;
      if(!Object.hasOwn(PROCUREMENT_DOCUMENT_PHASES,phase))continue;if(!phases.has(phase))phases.set(phase,new Set());phases.get(phase).add(l.document.sourceId);
    }return phases;
  }
  function documentPhaseSummary(phases){return phases===null?'<p>Везе докумената: UNKNOWN; квалификација није доступна.</p>':phases.size?'<p>Врсте проверено повезаних докумената: '+[...phases].map(([k,v])=>escape(PROCUREMENT_DOCUMENT_PHASES[k])+' ('+v.size+')').join(' · ')+'. Бројеви означавају документе, не исходе или уплате.</p>':'<p>Нема приказаних квалификованих веза у овом пакету. То није доказ да документација не постоји.</p>';}
  function renderDocumentCoverage(rows,params){
    const known=rows.filter(r=>r.phases!==null),unknown=rows.length-known.length;
    const counts=Object.entries(PROCUREMENT_DOCUMENT_PHASES).map(([phase,label])=>{const matching=known.filter(r=>r.phases.has(phase)),documents=new Set(matching.flatMap(r=>[...r.phases.get(phase)]));return {phase,label,procedures:matching.length,documents:documents.size};}).filter(r=>r.documents>0);
    const href=phase=>{const p=new URL('https://dosije.invalid/?'+params.toString()).searchParams;p.set('procurement-stage',phase);p.delete('procurement-page');return '#/izvori?'+p.toString();};
    return '<section aria-label="Покривеност квалификованом документацијом"><h4>Коју документацију можемо да отворимо?</h4><p>Обухват: '+rows.length+' квалификованих каталошких записа у изабраној години и претрази, пре филтера врсте документа. За '+known.length+' записа провера веза је доступна; за '+unknown+' је UNKNOWN.</p><dl><dt>Проверено</dt><dd>Тачна веза између извора и поступка у овом снимку.</dd><dt>Приписано извору</dt><dd>Шта документ наводи. Провера везе није независна потврда сваке тврдње.</dd><dt>Непознато</dt><dd>Неприказан документ, исход, потпис, извршење или исплата не постају нула или доказ одсуства.</dd></dl>'+(counts.length?'<div style="overflow-x:auto"><table><thead><tr><th>Врста извора</th><th>Поступци са везом</th><th>Јединствени документи</th></tr></thead><tbody>'+counts.map(r=>'<tr><td><a href="'+escape(href(r.phase))+'">'+escape(r.label)+'</a></td><td>'+r.procedures+'</td><td>'+r.documents+'</td></tr>').join('')+'</tbody></table></div>':'<p>У овом избору нема приказаних квалификованих документарних веза. Покривеност свих постојећих докумената није позната.</p>')+'<p>Бројеви су инвентар доступних веза, не ранг ризика, број правноснажних исхода, потписаних уговора или уплата. Не сабирамо уговорне вредности или трајања. Одсуство врсте из табеле не доказује да такав извор не постоји.</p></section>';
  }
  function renderQualifiedProcurementDirectory(allSources,params,year){
    const dataset=window.DOSIJE_PROCUREMENT_RECORDS_DATA,select=window.DOSIJE_SOURCE_REVIEWS?.selectProcurementRecords;
    if(!Array.isArray(dataset?.records)||typeof select!=='function')return '<p role="status">Именик квалификованих поступака није учитан; број није познат. Изворни ресурси нису замена за проверу појединачних записа.</p>';
    const phase=params.get('procurement-stage')||'',q=params.get('procurement-query')||'',pageText=params.get('procurement-page')||'1',page=Number(pageText),valid=params.getAll('procurement-stage').length<=1&&(!phase||Object.hasOwn(PROCUREMENT_DOCUMENT_PHASES,phase))&&params.getAll('procurement-query').length<=1&&q.length<=200&&params.getAll('procurement-page').length<=1&&/^[1-9][0-9]*$/.test(pageText)&&Number.isSafeInteger(page);
    const normalized=v=>String(v??'').normalize('NFKC').toLocaleLowerCase('sr');
    const results=[],seen=new Set();let held=0;
    for(const item of dataset.records){if(seen.has(item?.sourceId))continue;seen.add(item?.sourceId);let m;try{m=select({sourceId:item?.sourceId,sources:allSources,dataset});}catch{held++;continue;}if(m?.automaticGraphFacts!==0||m.unresolvedCount||!Array.isArray(m.records)){held++;continue;}if(m.records.length!==1){held++;continue;}const r=m.records[0],y=r.sourceFormat==='xlsx-table'&&Number.isInteger(r.resourceYear)&&r.resourceYear>=2013&&r.resourceYear<=2020?String(r.resourceYear):/^OpenData_(\d{4})\.csv$/.exec(r.locator?.archiveMember||'')?.[1];if(!y||r.sourceNamespace!=='RS_UJN_LEGACY_PORTAL'||r.contractValue!==null||r.paymentAmount!==null||r.actualExecutionEstablished!==false){held++;continue;}results.push({r,y,phases:qualifiedDocumentPhases(r,allSources,dataset)});}
    const scopeRows=valid?results.filter(({r,y})=>(!year||year===y)&&(!q||[r.procurementId,r.procedureReferenceEditorialTransliteration,r.title,r.originalTitle,r.authorityAsReported].some(x=>normalized(x).includes(normalized(q))))):[];const selected=scopeRows.filter(({phases})=>!phase||phases?.has(phase));
    const pages=Math.max(1,Math.ceil(selected.length/30)),current=valid?Math.min(page,pages):1,shown=selected.slice((current-1)*30,current*30);
    const href=p=>{const next=new URL('https://dosije.invalid/?'+params.toString()).searchParams;next.set('procurement-page',p);return '#/izvori?'+next.toString();};
    return '<section class="qualified-procurement-directory" aria-label="Квалификовани поступци"><h3>Од званичног записа до проверене документационе везе</h3>'+(valid?renderDocumentCoverage(scopeRows,params):'')+'<form data-official-procurement-search><label>Тачан ID, број поступка или појам<input name="procurementQuery" maxlength="200" value="'+escape(q)+'" placeholder="540368 или 76/14"></label><label>Доступна врста документа <select name="procurementStage"><option value="">Све врсте / сви записи</option>'+Object.entries(PROCUREMENT_DOCUMENT_PHASES).map(([key,label])=>'<option value="'+key+'"'+(phase===key?' selected':'')+'>'+escape(label)+'</option>').join('')+'</select></label><button type="submit">Претражи поступке</button><button type="submit" name="clear" value="1">Очисти појам</button></form><p role="status">'+(valid?selected.length+' квалификованих записа у избору; '+results.length+' разрешених у учитаном пакету.':'Неисправан упит или страница; избор није проширен.')+' '+held+' записа није разрешено. Ово није попис свих поступака из преузетих ресурса.</p><p>Година филтрира ресурс, не датум уговора. Формат филтрира само ресурсе испод. Претрага није провера идентитета, законитости или припадности предмету. Филтер врсте тражи само квалификоване документарне везе: обавештење о уговору није потписан уговор, а обавештење о захтеву није одлука.</p>'+shown.map(({r,y,phases})=>'<article><h4><a href="#/izvori?source='+escape(encodeURIComponent(r.sourceId))+'">'+escape(r.title)+' · '+escape(r.procurementId)+'</a></h4><p>Број поступка: '+escape(r.procedureReferenceEditorialTransliteration)+' · ресурс '+y+'</p>'+documentPhaseSummary(phases)+'<p>Наручилац према каталогу: '+escape(r.authorityAsReported)+'</p><p><strong>Граница:</strong> '+escape(r.qualification)+'</p><p>Уговорена вредност и исплата: нису установљене овим записом. Непознато није нула.</p><p>Отвори запис за изворне локаторе, документацију и квалификоване везе. Веза ка предмету није аутоматски додата.</p></article>').join('')+(!shown.length?'<p>Нема приказаних поступака за овај избор. То није доказ да набавка не постоји.</p>':'')+(pages>1?'<nav aria-label="Странице квалификованих поступака">'+(current>1?'<a href="'+escape(href(current-1))+'">Претходна</a>':'')+' '+current+' / '+pages+' '+(current<pages?'<a href="'+escape(href(current+1))+'">Следећа</a>':'')+'</nav>':'')+'</section>';
  }
  if(typeof document!=='undefined')document.addEventListener('submit',event=>{
    const form=event.target;if(!form?.matches?.('[data-official-procurement-search]'))return;event.preventDefault();
    const hash=window.location?.hash||'';if(!/^#\/izvori(?:\?|$)/.test(hash))return;
    const p=new URL('https://dosije.invalid/?'+hash.split('?').slice(1).join('?')).searchParams,q=event.submitter?.name==='clear'?'':form.elements.namedItem('procurementQuery')?.value||'';
    const phase=form.elements.namedItem('procurementStage')?.value||'';if(phase&&!Object.hasOwn(PROCUREMENT_DOCUMENT_PHASES,phase))return;if(phase)p.set('procurement-stage',phase);else p.delete('procurement-stage');if(q.length>200)return;if(q)p.set('procurement-query',q);else p.delete('procurement-query');p.delete('procurement-page');window.location.hash='#/izvori'+(p.toString()?'?'+p.toString():'');
  });
  function renderOfficialProcurementResources(allSources=[]){
    const resources=OFFICIAL_PROCUREMENT_RESOURCES;
    let params;try{params=new URL('https://dosije.invalid/?'+(window.location?.hash||'').split('?').slice(1).join('?')).searchParams;}catch{params=new URL('https://dosije.invalid').searchParams;}
    const selectedYear=params.get('procurement-year')||'',selectedFormat=params.get('procurement-format')||'';
    const validYear=params.getAll('procurement-year').length<=1&&(!selectedYear||resources.some(r=>String(r.year)===selectedYear)),validFormat=params.getAll('procurement-format').length<=1&&(!selectedFormat||['zip','csv','xlsx'].includes(selectedFormat));
    const href=(key,value)=>{const p=new URL('https://dosije.invalid/?'+params.toString()).searchParams;if(value)p.set(key,value);else p.delete(key);return '#/izvori'+(p.toString()?'?'+p.toString():'');};
    const choice=(key,value,label,selected)=>'<a href="'+escape(href(key,value))+'"'+(selected?' aria-current="true"':'')+'>'+escape(label)+'</a>';
    const shown=validYear&&validFormat?resources.filter(r=>(!selectedYear||String(r.year)===selectedYear)&&(!selectedFormat||r.format===selectedFormat)):[];
    return '<section class="official-procurement-resources" aria-label="Званични отворени ресурси набавки"><h2>Истражи званичне податке о набавкама · 2013–2020</h2><p>Осам преузетих ресурса Канцеларије за јавне набавке са data.gov.rs. Ово је каталог извора и пут ка квалификованим записима, не јавни приказ сваког реда нити доказ набавке, уговора или исплате. Година ресурса није датум доделе; датум преузимања није година поступка.</p><nav aria-label="Филтер године ресурса">'+choice('procurement-year','','Све године',!selectedYear)+' · '+resources.map(r=>choice('procurement-year',String(r.year),String(r.year),selectedYear===String(r.year))).join(' · ')+'</nav><nav aria-label="Филтер формата ресурса">'+choice('procurement-format','','Сви формати',!selectedFormat)+' · '+['zip','csv','xlsx'].map(f=>choice('procurement-format',f,f.toUpperCase(),selectedFormat===f)).join(' · ')+'</nav><p role="status">'+(!validYear||!validFormat?'Непознат филтер: избор није аутоматски проширен.':shown.length+' од '+resources.length+' ресурса у избору. Ови филтери не мењају библиотечки избор извора испод.')+'</p>'+renderQualifiedProcurementDirectory(allSources,params,validYear?selectedYear:'INVALID')+shown.map(r=>'<article><h3>Отворени подаци '+r.year+' · '+r.format.toUpperCase()+'</h3><p>'+escape(r.publisher)+'</p><p>'+(r.parsedRows!==null?r.parsedRows+' парсираних CSV записа после заглавља. Број није број квалификованих јавних поступака, уговора или независних извора.':r.xmlRowsIncludingHeader+' XML редова укључујући заглавље. То није потврђен број записа; семантичка обрада није приказана овим каталогом.')+'</p><p><a href="'+escape(r.url)+'" target="_blank" rel="noopener noreferrer">Отвори изворни '+r.format.toUpperCase()+' ресурс ('+r.bytes+' бајтова)</a> · Линк води до оригиналног скупа, који може садржати контактна поља; она нису пренета у овај јавни приказ.</p><details><summary>Порекло, датум и права</summary><dl><dt>Преузето</dt><dd>'+escape(r.capturedAt)+'</dd><dt>SHA-256 преузетог ресурса</dt><dd style="overflow-wrap:anywhere"><code>'+r.sha256+'</code></dd><dt>Измена за овај приказ</dt><dd>Издвојени година, формат, издавач, адреса, датум, величина и контролни збир. Контакти, имена физичких лица и слободни текст редова нису укључени.</dd></dl><p><a href="https://data.gov.rs/sl/terms/" target="_blank" rel="noopener noreferrer">Српска лиценца за отворене податке 1.0</a> · Атрибуција не значи подршку издавача закључцима Досијеа. Контролни збир потврђује верзију преузетих бајтова, не истинитост садржаја.</p></details>'+'</article>').join('')+'<details><summary>Како повезати поступак са предметом без лажног спајања</summary><ol><li>Сачувати namespace старог портала, тачан ID поступка, изворни ресурс и његову верзију.</li><li>Засебно проверити идентитет наручиоца. Поклапање назива или PIB-а организације није доказ везе са предметом.</li><li>Везу са предметом потврдити конкретним документом и квалификацијом. Каталог, план, одлука, уговор и исплата остају различити нивои.</li></ol><p>Ова секција не додаје аутоматске везе ка актерима или предметима и не објављује непроверене оптужбе.</p></details></section>';
  }
  function renderWorkspaceNavigation(allSources){
    const topics=[['sepa','SEPA: станична мерења','Прелиминарни сатни подаци, дневни преглед доступних часова.'],['rzs','RZS: национални контекст','Годишње националне серије; нису локална мерења.'],['procurement','Набавке: поступак и документ','Тачни ID-јеви и квалификоване документарне везе; исплата није установљена.'],['library','Библиотека извора','Претражите изворе и отворите преглед, ограничења и наведену локацију.']];
    const mre=allSources.filter(s=>s?.publisher==='Ministarstvo rudarstva i energetike'||s?.publisher==='Министарство рударства и енергетике');
    return '<nav aria-label="Истраживачки радни простор"><h2>Шта желите да проверите?</h2><ul>'+topics.map(([id,title,scope])=>'<li><button type="button" data-source-workspace-jump="'+id+'">'+title+'</button> '+scope+'</li>').join('')+'</ul><p>Ови прикази су различити доказни контексти. Заједничка страница не успоставља везу између плана, набавке, мерења и одговорности актера.</p>'+(mre.length?'<p><a href="#/izvori?q=MRE">MRE примарни извори: планови и јавне расправе</a> · отворите појединачни извор за статус верзије; претрага није доказ усвајања.</p>':'')+'</nav>';
  }
  if(typeof document!=='undefined')document.addEventListener('click',event=>{
    const control=event.target.closest?.('[data-source-workspace-jump]');if(!control)return;
    const key=control.getAttribute('data-source-workspace-jump');if(!['sepa','rzs','procurement','library'].includes(key))return;
    const target=document.getElementById('source-workspace-'+key);if(!target)return;
    event.preventDefault();target.scrollIntoView({block:'start'});target.focus({preventScroll:true});
  });
  const EBRD_ROLES=Object.freeze({'complainant-submission':'Поднесак подносиоца','registry-processing-record':'Регистар процесних корака','pcm-eligibility-assessment':'Процена прихватљивости','pcm-monitoring-report':'Извештај мониторинга','pcm-compliance-review':'Контрола усклађености PCM','management-action-plan':'План активности руководства','requester-comments':'Коментари подносиоца'});
  // Visibility is not qualification: callers still pass the whole registry and metadata to the selector.
  function ambiguousBibliographyIdentity(metadata,sourceId,sourceUrl){
    return Array.isArray(metadata)&&metadata.filter(row=>row?.sourceId===sourceId||row?.sourceUrl===sourceUrl).length>1;
  }
  function bibliographyCandidates(metadata, visibleIds){
    return visibleIds===undefined?metadata:visibleIds instanceof Set?metadata.filter(row=>visibleIds.has(row?.sourceId)&&!ambiguousBibliographyIdentity(metadata,row.sourceId,row.sourceUrl)):[];
  }
    function renderEventBibliography(sources,visibleIds){
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;if(!Array.isArray(metadata)||!selector)return '';
    const records=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r.metadataOnly===true&&r.publicNarrative===false&&r.sourceType==='conference-program-and-abstracts').map(r=>r.sourceId))){const m=selector({sourceId:id,sources,metadata});if(m.automaticGraphFacts===0&&m.records?.length===1&&m.records[0].sourceType==='conference-program-and-abstracts')records.push(m.records[0]);}
    if(!records.length)return '';
    return '<section aria-label="Библиографија програма скупова"><h2>Програми скупова: само библиографски подаци</h2><p>Заказани датуми нису датум објаве, потврда одржавања, присуства или институционалног консензуса. Не преносимо програм, сажетке излагања, слике или контакт податке.</p>'+records.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>Издавач: '+escape(r.publisher)+'</p><p>Организатори: '+escape((r.organizers||[]).join('; '))+'</p><p>Заказано: '+escape((r.scheduledDates||[]).join(' · '))+'</p><p>'+escape(r.qualification)+'</p><p>'+escape(r.rights)+'</p><a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Отвори изворни програм</a></article>').join('')+'</section>';
  }

    function renderResearchProjectBibliography(sources,visibleIds){
 const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;
 if(!Array.isArray(metadata)||typeof selector!=='function'||!Array.isArray(sources))return '';
 const records=[];
 for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r?.metadataOnly===true&&r.publicNarrative===false&&r.kind==='research-project-bibliography').map(r=>r.sourceId))){
 let m;try{m=selector({sourceId:id,sources,metadata});}catch{continue;}
 if(m?.automaticGraphFacts!==0||m.records?.length!==1)continue;
 const r=m.records[0];
 if(r.sourceId!==id||r.kind!=='research-project-bibliography'||r.metadataOnly!==true||r.publicNarrative!==false||r.publicRaw!==false||r.publicSummary!==null||r.sourceDate!==null||r.dateKind!=='UNKNOWN'||!safeUrl(r.sourceUrl))continue;
 if(!['caseIds','actorIds','questionIds'].every(k=>Array.isArray(r[k])&&r[k].length===0))continue;
 records.push(r);
 }
 if(!records.length)return '';
 return '<section aria-label="Истраживачки пројекти: библиографија"><h2>Истраживачки пројекти: само библиографски записи</h2><p>Регистар пројекта, страница радног пакета и извештај нису истоветне врсте доказа. Ово је избор извора за читање, не финансијски ток, одобрење пројекта или доказна веза са предметом.</p>'+records.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>Издавач: '+escape(r.publisher)+' · '+escape(r.sourceCredit)+'</p><p>Датум документа и објаве: није утврђен у овом библиографском запису. Година у URL путањи није датум објаве.</p><p>'+escape(r.rights)+'</p><p>Без јавног сажетка, изворног тела, слика, података или аутоматских веза.</p><a href="#/izvori?source='+escape(encodeURIComponent(r.sourceId))+'">Отвори запис извора</a> · <a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Отвори оригинални извор (нова картица)</a></article>').join('')+'</section>';
}
    function renderProjectBibliography(sources,visibleIds){
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;if(!Array.isArray(metadata)||!selector)return '';
    const records=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r.metadataOnly===true&&r.publicNarrative===false&&r.kind==='project-profile').map(r=>r.sourceId))){const m=selector({sourceId:id,sources,metadata});if(m.automaticGraphFacts===0&&m.records?.length===1&&m.records[0].kind==='project-profile')records.push(m.records[0]);}
    if(!records.length)return '';
    return '<section aria-label="Библиографија пројектних профила"><h2>Пројектни профили: само библиографски подаци</h2><p>Ово није јавни сажетак садржаја, потврда реализације, емисија или исплата. Не преносимо изворни наратив, слике, бројке, табеле или приватне белешке обраде.</p>'+records.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>Издавач: '+escape(r.publisher)+' · '+escape(r.sourceCredit)+'</p>'+(r.projectId?'<p>Идентификатор пројекта: <strong>'+escape(r.projectId)+'</strong> · простор идентификатора '+escape(r.projectIdNamespace)+'. Ова ознака сама не спаја профил са другим изворима, набавкама или притужбама.</p>':'')+'<p>Датум објаве: '+escape(r.publishedAt||'UNKNOWN')+'. Датум преузимања: '+escape(r.capturedAt||'UNKNOWN')+' (није датум објаве или завршетка пројекта).</p><p>'+escape(r.rights)+'</p><a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Отвори изворни пројектни профил</a></article>').join('')+'</section>';
  }

    function renderBriefingBibliography(sources,visibleIds){
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;if(!Array.isArray(metadata)||!selector)return '';
    const records=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r.metadataOnly===true&&r.publicNarrative===false&&r.kind==='briefing').map(r=>r.sourceId))){const m=selector({sourceId:id,sources,metadata});if(m.automaticGraphFacts===0&&m.records?.length===1&&m.records[0].kind==='briefing')records.push(m.records[0]);}
    if(!records.length)return '';
    return '<section aria-label="Библиографија тематских публикација"><h2>Тематске публикације: само библиографски подаци</h2><p>Без јавног прилагођеног сажетка, превода, изворног текста, насловне фотографије или приватних бележака. Навођење публикације није потврда њених навода или садашњег исхода.</p>'+records.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>Аутори: '+escape((r.authors||[]).join('; '))+' · издавач: '+escape(r.publisher)+'</p><p>Датум публикације: '+escape(r.sourceDate||'UNKNOWN')+(r.datePrecision==='month'?' (прецизност: месец; дан није наведен)':'')+'</p><p>'+escape(r.rights)+'</p>'+(r.licenseUrl?'<p><a href="'+escape(safeUrl(r.licenseUrl))+'" target="_blank" rel="noopener noreferrer">'+escape(r.license||'Услови лиценце документа')+'</a></p>':'')+'<a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Отвори изворну публикацију</a></article>').join('')+'</section>';
  }

    function renderStatementBibliography(sources,visibleIds){
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;if(!Array.isArray(metadata)||!selector)return '';
    const records=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r.metadataOnly===true&&r.publicNarrative===false&&r.kind==='civil-society-statement').map(r=>r.sourceId))){const m=selector({sourceId:id,sources,metadata});if(m.automaticGraphFacts===0&&m.records?.length===1&&m.records[0].kind==='civil-society-statement')records.push(m.records[0]);}
    if(!records.length)return '';
    return '<section aria-label="Библиографија саопштења цивилног друштва"><h2>Саопштења цивилног друштва: само библиографски подаци</h2><p>Наслов је наслов изворног саопштења, не утврђење овог сајта. Не преносимо наратив, оптужбе, спискове потписника, слике или приватне белешке.</p>'+records.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>Издавач: '+escape(r.publisher)+' · видљиви датум објаве: '+escape(r.sourceDate||'UNKNOWN')+'</p><p>'+escape(r.rights)+'</p><a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Отвори изворно саопштење</a></article>').join('')+'</section>';
  }

    function issuerUpdatedMonth(r){
    if(r?.kind!=='institutional-statement'||r.dateKind!=='issuer-last-updated-month-not-verified-publication'||
       r.sourceDate!==null||typeof r.issuerUpdatedMonth!=='string'||!/^([1-9][0-9]{3})-(0[1-9]|1[0-2])$/.test(r.issuerUpdatedMonth))return null;
    return r.issuerUpdatedMonth;
  }
  function coverBibliographyMonth(r){
    if(r?.kind!=='compliance-review-report'||r.dateKind!=='cover-month-not-verified-publication'||
       r.sourceDate!==null||typeof r.coverMonth!=='string'||!/^([1-9][0-9]{3})-(0[1-9]|1[0-2])$/.test(r.coverMonth))return null;
    return r.coverMonth;
  }
  function bibliographyMonthTime(month){
    const labels=['јануар','фебруар','март','април','мај','јун','јул','август','септембар','октобар','новембар','децембар'];
    return '<time datetime="'+escape(month)+'">'+labels[Number(month.slice(5))-1]+' '+escape(month.slice(0,4))+'.</time>';
  }
  function renderCoverBibliographyMonth(r){
    const month=coverBibliographyMonth(r);
    return month?'Месец на насловној страни: '+bibliographyMonthTime(month)+' Дан и датум објаве нису утврђени.':'Месец на насловној страни није утврђен.';
  }
  function renderIssuerUpdateMonth(r){
    const month=issuerUpdatedMonth(r);
    if(!month)return 'Месец последњег ажурирања није утврђен.';
    return 'Последње ажурирање према издавачу: '+bibliographyMonthTime(month)+' Дан и датум објаве нису утврђени.';
  }
  function institutionalStatementDateRole(r){
    if(r?.kind!=='institutional-statement'||!exactPublicationDate(r.sourceDate))return null;
    if(r.dateKind==='website-notice-date')return ['Датум наведен на веб-саопштењу',r.sourceDate];
    if(r.dateKind==='visible-publication-date')return ['Датум објаве према издавачу',r.sourceDate];
    return null;
  }
  function renderInstitutionalStatementDate(r){
    const role=institutionalStatementDateRole(r);
    if(role)return escape(role[0])+': '+escape(role[1])+'.'+(r.dateKind==='website-notice-date'?' Датум објаве или догађаја није независно утврђен.':'');
    if(exactPublicationDate(r.sourceDate))return 'Датум наведен у запису: '+escape(r.sourceDate)+'. Улога датума није утврђена.';
    return 'Датум и улога датума нису утврђени.';
  }
  const issuerRedactedAct=r=>r?.kind==='official-act-bibliography'&&r.sourceRepresentation==='issuer-published-redacted-act';
  function renderInstitutionalBibliography(sources,visibleIds){
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;if(!Array.isArray(metadata)||!selector)return '';
    const hostedCopy=r=>r.kind==='official-act-bibliography'&&r.sourceRepresentation==='editorial-hosted-act-copy';
    const roles={'post-audit-report-bibliography':'Послеревизиони извештај ДРИ: само библиографија','performance-audit-report-bibliography':'Ревизија сврсисходности пословања: само библиографија','execution-supervision-resolution-bibliography':'Резолуција Комитета министара Савета Европе о извршењу пресуде: само библиографија','financial-statement-audit-report-bibliography':'Ревизија финансијских извештаја: само библиографија','audit-report-bibliography':'Ревизија правилности пословања: само библиографија','ipam-problem-solving-completion-bibliography':'Извештај IPAM о завршетку поступка решавања проблема: само библиографија','commission-proposal-bibliography':'Предлог Европске комисије: само библиографија','privatization-notice-bibliography':'Објава у поступку приватизације: само библиографија','institutional-annual-report-bibliography':'Годишњи извештај институције: библиографски запис','environmental-procedure-bibliography':'Документ поступка процене утицаја: само библиографија','official-act-bibliography':'Званични акт: библиографска идентификација','official-procurement-notice-bibliography':'Обавештење о набавци, не уговор или исплата','consultation-document-bibliography':'Документ јавне расправе, не потврда усвајања','compliance-review-report':'Извештај механизма банке о усклађености (наслов документа, не судски исход)','processing-steps':'Преглед корака обраде притужбе','organization-profile-bibliography':'Профил предузећа: само библиографија','institutional-compilation-bibliography':'Институционална збирка: само библиографија','statistical-dataset-catalogue-bibliography':'Каталошки запис националног статистичког скупа','statistical-methodology-bibliography':'Методолошки метаподаци: само библиографија','official-statistical-release-bibliography':'Званично статистичко саопштење: само библиографија','publisher-report-document-bibliography':'Извештај који је повезао издавач: само библиографија','publisher-report-webpage-bibliography':'Страница издавача о извештају: само библиографија','official-catalogue-bibliography':'Званични каталог мера и правних аката: само библиографија','registry-entry-bibliography':'Запис у службеном регистру','newsletter':'Билтен институције','institutional-statement':'Историјско институционално саопштење','eligibility-assessment':'Процена прихватљивости притужбе'};
    const records=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r.metadataOnly===true&&r.publicNarrative===false&&Object.hasOwn(roles,r.kind)&&(r.kind!=='financial-statement-audit-report-bibliography'||r.documentStage==='FINANCIAL_STATEMENT_AUDIT_REPORT_NOT_JUDGMENT')&&(r.kind!=='performance-audit-report-bibliography'||r.documentStage==='PERFORMANCE_AUDIT_REPORT_NOT_JUDGMENT')&&(r.kind!=='post-audit-report-bibliography'||r.documentStage==='POST_AUDIT_REPORT_NOT_COMPLIANCE_OR_JUDGMENT')).map(r=>r.sourceId))){const m=selector({sourceId:id,sources,metadata});if(m.automaticGraphFacts===0&&m.records?.length===1&&Object.hasOwn(roles,m.records[0].kind))records.push(m.records[0]);}
    if(!records.length)return '';
    return '<section aria-label="Библиографија институционалних саопштења и процесних извештаја"><h2>Институционални и процесни извори: само библиографија</h2><p>Наслови и ознаке су приписани издавачима. Износ у наслову није независно потврђен износ исплате. Процена прихватљивости није пресуда нити одлука о основаности свих навода. Сличан наслов, тема или година не успостављају истоветност пројеката и догађаја.</p>'+records.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>Врста: '+escape(hostedCopy(r)?'Копија званичног акта: библиографска идентификација':issuerRedactedAct(r)?'Јавна редигована верзија акта':roles[r.kind])+(hostedCopy(r)?' · домаћин копије: ':' · издавач: ')+escape(r.publisher)+(r.sourceCredit?' · '+escape(r.sourceCredit):'')+'</p>'+(r.requestNumber?'<p>Ознака притужбе у документу: <strong>'+escape(r.requestNumber)+'</strong>. Ознака није датум публикације, судски исход или доказ везе са другим предметом.</p>':'')+(r.projectId?'<p>Идентификатор наведеног пројекта: '+escape(r.projectId)+' · '+escape(r.projectIdNamespace)+'. То није нова веза ка актеру, набавци или другом документу.</p>':'')+(r.publicationDateLabel?'<p>Изворна ознака периода публикације: '+escape(r.publicationDateLabel)+'. Није прерачуната у тачан дан.</p>':'')+(['official-act-bibliography','consultation-document-bibliography'].includes(r.kind)&&r.authorInstitution?'<p>Институција аутора: '+escape(r.authorInstitution)+'. Издавач или домаћин документа није нужно његов аутор.</p>':'')+(r.documentStage?'<p>Фаза документа: '+escape(({'POST_AUDIT_REPORT_NOT_COMPLIANCE_OR_JUDGMENT':'Послеревизиони извештај, не судска одлука или потврда садашње усклађености','FINANCIAL_STATEMENT_AUDIT_REPORT_NOT_JUDGMENT':'Извештај о ревизији финансијских извештаја, не судска одлука','PERFORMANCE_AUDIT_REPORT_NOT_JUDGMENT':'Извештај о ревизији сврсисходности пословања, не судска одлука','COMMITTEE_OF_MINISTERS_EXECUTION_RESOLUTION_NOT_DOMESTIC_JUDGMENT':'Резолуција о надзору над извршењем пресуде, не домаћа судска одлука','AUDIT_REPORT_NOT_JUDGMENT':'Извештај о ревизији правилности пословања, не судска одлука','PROBLEM_SOLVING_COMPLETION_REPORT_NOT_COURT_DECISION':'Извештај о завршетку решавања проблема, не судска одлука нити исход жалбе на процену утицаја','PROPOSAL_NOT_ADOPTED':'Предлог одлуке Савета ЕУ о ставу Уније, не усвојена одлука','PUBLIC_AUCTION_CALL':'Јавни позив за надметање, не доказ продаје','AUCTION_CANCELLATION_NOTICE_NOT_SIGNED_DECISION':'Обавештење о поништењу, не потписана одлука','environmental-impact-study-consent-decision':'Решење о сагласности на студију процене утицаја','official-procedural-screening-notice-not-underlying-decision':'Процесно обавештење, не изворно решење','official-procedural-screening-request-notice-not-underlying-application':'Обавештење о поднетом захтеву за одлучивање о потреби процене утицаја, не изворни захтев или одлука','administrative-public-consultation-conclusion':'Закључак о спровођењу јавне расправе','public-consultation-programme':'Програм јавне расправе','DRAFT-law-amendment-consultation-version':'Нацрт измене закона за јавну расправу'})[r.documentStage]||'није утврђена')+'. Не потврђује усвајање или извршење.</p>':'')+'<p>'+(r.kind==='execution-supervision-resolution-bibliography'?(r.dateKind==='resolution-adoption-date-not-verified-publication'&&exactPublicationDate(r.sourceDate)?'Датум усвајања резолуције: '+escape(r.sourceDate)+'.':'Датум усвајања резолуције није утврђен.')+' Датум објаве није независно утврђен.'+(r.documentIdentifier?' Ознака резолуције: '+escape(r.documentIdentifier)+'.':''):['financial-statement-audit-report-bibliography','audit-report-bibliography','performance-audit-report-bibliography','post-audit-report-bibliography'].includes(r.kind)?(r.dateKind==='cover-document-date-not-publication'&&exactPublicationDate(r.sourceDate)?'Датум на документу: '+escape(r.sourceDate)+'.':'Датум документа није утврђен.')+(r.issuerListedDateKind==='issuer-report-label-date-not-publication'&&exactPublicationDate(r.issuerListedDate)?' Датум извештаја у списку издавача: '+escape(r.issuerListedDate)+'.':'')+' Ниједан није потврђен датум објаве.'+(r.documentIdentifier?' Ознака документа: '+escape(r.documentIdentifier)+'.':''):r.kind==='ipam-problem-solving-completion-bibliography'?(r.dateKind==='cover-month'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(r.sourceDate)?'Месец на насловној страни: '+escape(r.sourceDate)+'.':'Месец на насловној страни није утврђен.')+(r.registryListedDateKind==='issuer-document-list-date'&&exactPublicationDate(r.registryListedDate)?' Датум у списку докумената издавача: '+escape(r.registryListedDate)+'.':'')+' Ове ознаке нису датум судског исхода.':r.kind==='compliance-review-report'&&r.dateKind==='cover-month-not-verified-publication'?renderCoverBibliographyMonth(r):r.kind==='institutional-statement'&&r.dateKind==='issuer-last-updated-month-not-verified-publication'?renderIssuerUpdateMonth(r):r.kind==='institutional-statement'&&r.dateKind==='committee-meeting-date-not-publication-or-adoption'?(exactPublicationDate(r.sourceDate)?'Датум седнице одбора: '+escape(r.sourceDate)+'.':'Датум седнице одбора није утврђен.')+' Датум седнице није потврђени датум објаве нити датум усвајања акта.':r.kind==='publisher-report-webpage-bibliography'?(r.dateKind==='publisher-webpage-displayed-date-not-verified-publication'&&exactPublicationDate(r.sourceDate)?'Датум приказан на страници издавача: '+escape(r.sourceDate)+'. Није потврђени датум објаве или датум извештаја.':'Датум приказан на страници издавача није утврђен.'):r.kind==='statistical-dataset-catalogue-bibliography'?'Датум објаве није утврђен. Каталошки запис прегледан: '+escape(r.catalogueAccessedOn)+'. Ознака скупа према каталогу: '+escape(r.datasetIdentifier)+'. Није преузета нити обрађена серија.':r.kind==='statistical-methodology-bibliography'?(/^[0-9]{4}$/.test(r.metadataReferenceYear)?'Референтна година метаподатака: '+escape(r.metadataReferenceYear)+'. ':'')+'Датум објаве није утврђен.':r.kind==='official-statistical-release-bibliography'?(r.dateKind==='visible-publication-date'&&exactPublicationDate(r.sourceDate)?'Датум објаве према издавачу: '+escape(r.sourceDate)+'.':'Датум објаве није утврђен.'):['publisher-report-document-bibliography','official-catalogue-bibliography','registry-entry-bibliography','organization-profile-bibliography','institutional-compilation-bibliography'].includes(r.kind)?'Датум и улога датума нису утврђени.':r.kind==='institutional-statement'?renderInstitutionalStatementDate(r):r.kind==='privatization-notice-bibliography'?(r.dateKind==='publisher-visible-notice-date'?'Датум на страници издавача: '+escape(r.sourceDate||'UNKNOWN')+'. Није датум одлуке о поништењу.':'Датум на страници издавача није утврђен.'):['commission-proposal-bibliography','institutional-annual-report-bibliography','environmental-procedure-bibliography','official-act-bibliography','official-procurement-notice-bibliography','consultation-document-bibliography'].includes(r.kind)?(r.dateKind==='notice-dispatch-date-not-verified-publication'?'Датум отпремања обавештења: ':r.dateKind==='website-notice-date-not-appeal-start'?'Датум обавештења на веб-страници, не утврђен почетак жалбеног рока: ':r.dateKind==='decision-date-not-verified-publication'?'Датум решења: ':['act-date-not-verified-publication','act-date-not-gazette-publication'].includes(r.dateKind)?'Датум акта: ':r.dateKind==='document-date-not-verified-publication'?'Датум документа: ':'Датум документа није утврђен: ')+escape(r.sourceDate||'UNKNOWN')+'. Датум објаве није независно утврђен.':'Датум објаве: '+escape(r.sourceDate||r.publishedAt||'UNKNOWN')+'.')+(r.kind==='statistical-dataset-catalogue-bibliography'?'':' Преузето: '+escape(r.capturedAt||'UNKNOWN')+' (није замена за датум објаве). Сезона или период у наслову и датум путање URL-а нису утврђен датум објаве.')+'</p><p>'+escape(r.rights)+'</p><a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">'+(hostedCopy(r)?'Отвори копију документа (нова картица)':issuerRedactedAct(r)?'Отвори јавну редиговану верзију акта (нова картица)':r.kind==='organization-profile-bibliography'?'Отвори профил на сајту издавача (нова картица)':r.kind==='institutional-compilation-bibliography'?'Отвори збирку на сајту издавача (нова картица)':r.kind==='statistical-dataset-catalogue-bibliography'?'Отвори запис на Порталу отворених података (нова картица)':r.kind==='statistical-methodology-bibliography'?'Отвори метаподатке РЗС (нова картица)':r.kind==='official-statistical-release-bibliography'?'Отвори статистичко саопштење (нова картица)':r.kind==='publisher-report-document-bibliography'?'Отвори PDF који је повезао издавач (нова картица)':r.kind==='publisher-report-webpage-bibliography'?'Отвори страницу издавача (нова картица)':r.kind==='official-catalogue-bibliography'?'Отвори званични каталог (нова картица)':r.kind==='registry-entry-bibliography'?'Отвори запис у службеном регистру (нова картица)':'Отвори повезани извор (нова картица)')+'</a><p>Без јавног сажетка, изворног тела, прилога, личних података, финансијских израчунавања или аутоматских веза.</p></article>').join('')+'</section>';
  }

    function renderScientificBibliography(sources,visibleIds){
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;if(!Array.isArray(metadata)||!selector)return '';
    const records=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r.metadataOnly===true&&r.publicNarrative===false&&r.kind==='scientific-paper').map(r=>r.sourceId))){const m=selector({sourceId:id,sources,metadata});if(m.automaticGraphFacts===0&&m.records?.length===1&&m.records[0].kind==='scientific-paper')records.push(m.records[0]);}
    if(!records.length)return '';
    return '<section aria-label="Научна библиографија без јавног сажетка"><h2>Научни радови: само библиографски запис</h2><p>Без преведеног апстракта, формула, метода, табела, слика, приватних бележака или контакт података. Историјски рад није сам по себи мерење данашњих емисија, потврда усаглашености или доказ конкретне набавке.</p>'+records.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>Аутори: '+escape((r.authors||[]).join('; '))+'</p><p>Часопис: '+escape(r.journal)+' · издавач: '+escape(r.publisher)+'</p><p>Година: '+escape(r.sourceDate||'UNKNOWN')+(r.datePrecision==='year'?' (прецизност: година; месец и дан нису наведени)':'')+' · волумен '+escape(r.volume)+' · број '+escape(r.issue)+' · странице '+escape(r.pages)+'.</p><p>DOI: <code>'+escape(r.doi)+'</code></p><p>'+escape(r.rights)+'</p>'+(safeUrl(r.licenseUrl)?'<p><a href="'+escape(safeUrl(r.licenseUrl))+'" target="_blank" rel="noopener noreferrer">'+escape(r.license||'Услови лиценце')+'</a></p>':'')+'<a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Отвори изворни библиографски запис</a></article>').join('')+'</section>';
  }

function renderScopedArchiveRecord(r){
 if(r?.metadataOnly!==true||r.publicNarrative!==false||r.publicRaw!==false||r.sourceDate!==null||!Array.isArray(r.entries)||!r.entries.length||!r.title||!r.publisher)return '';
 let u;try{u=new URL(r.sourceUrl);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return '';}catch{return '';}
 const seen=new Set();for(const e of r.entries){if(!e||e.sourceUrl!==r.sourceUrl||e.publicMode!=='bibliographic-metadata-link-only'||typeof e.title!=='string'||!e.title||!/^\d{4}-\d{2}-\d{2}$/.test(e.sourceDate||'')||!e.publisher)return '';const key=e.sourceDate+'\n'+e.title;if(seen.has(key))return '';seen.add(key);}
 return '<section aria-label="Једна архивска адреса са издвојеним библиографским записима"><h3>'+escape(r.title)+'</h3><p>Један регистровани извор, '+r.entries.length+' библиографска записа у архиви. Датум објављивања целе архиве није утврђен.</p><p>Наслови су приписани издавачу; нису независна потврда испоруке, исплате или везе са поступком набавке.</p><ul>'+r.entries.map(e=>'<li><strong>'+escape(e.title)+'</strong><br>Датум ове објаве: '+escape(e.sourceDate)+' · издавач: '+escape(e.publisher)+(e.authorInstitution?' · ауторска институција: '+escape(e.authorInstitution):'')+(e.sourceCredit?'<br>'+escape(e.sourceCredit):'')+'</li>').join('')+'</ul><p><a href="'+escape(u.href)+'" target="_blank" rel="noopener noreferrer">Отвори заједничку изворну архиву</a> · Нису измишљена засебна сидра за објаве.</p><p>Само библиографски метаподаци и линк. Без јавног тела, сажетка, слика, приватних података или нових веза ка предметима.</p></section>';
}

  function renderScopedArchiveBibliography(sources,visibleIds){
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,select=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;
    if(!Array.isArray(metadata)||typeof select!=='function')return '';
    const output=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r?.kind==='scoped-archive-bibliography').map(r=>r.sourceId))){
      let m;try{m=select({sourceId:id,sources,metadata});}catch{continue;}
      if(m?.automaticGraphFacts!==0||!Array.isArray(m.records)||m.records.length!==1||m.records[0]?.kind!=='scoped-archive-bibliography')continue;
      const r=m.records[0],card=renderScopedArchiveRecord(r);if(card)output.push(card+'<p><strong>Права:</strong> '+escape(r.rights)+'</p>');
    }return output.join('');
  }

  function renderRestrictedBibliography(sources,visibleIds){
    const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;if(!Array.isArray(metadata)||!selector)return '';
    const records=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r.metadataOnly===true&&r.publicNarrative===false&&r.kind!=='scoped-archive-bibliography'&&r.sourceType!=='conference-program-and-abstracts'&&r.kind!=='project-profile'&&r.kind!=='research-project-bibliography'&&r.kind!=='briefing'&&r.kind!=='scientific-paper'&&r.kind!=='civil-society-statement'&&!['financial-statement-audit-report-bibliography','post-audit-report-bibliography','performance-audit-report-bibliography','execution-supervision-resolution-bibliography','audit-report-bibliography','ipam-problem-solving-completion-bibliography','commission-proposal-bibliography','privatization-notice-bibliography','institutional-annual-report-bibliography','environmental-procedure-bibliography','official-act-bibliography','official-procurement-notice-bibliography','consultation-document-bibliography','organization-profile-bibliography','institutional-compilation-bibliography','statistical-dataset-catalogue-bibliography','statistical-methodology-bibliography','official-statistical-release-bibliography','publisher-report-document-bibliography','publisher-report-webpage-bibliography','official-catalogue-bibliography','registry-entry-bibliography','institutional-statement','eligibility-assessment','processing-steps','newsletter','compliance-review-report'].includes(r.kind)).map(r=>r.sourceId))){const m=selector({sourceId:id,sources,metadata});if(m.automaticGraphFacts===0&&m.records?.length===1&&m.records[0].metadataOnly===true&&m.records[0].publicNarrative===false)records.push(m.records[0]);}
    if(!records.length)return '';
    return '<section aria-label="Библиографија без јавног сажетка"><h2>Новинска библиографија: само метаподаци</h2><p>Наведени су наслов, аутор, издавач, време објаве и веза. Право на јавни сажетак или пренос чланка није потврђено. Наслов је наслов извора, не утврђење овог сајта. Без јавног текста чланка, изведених оптужби, осетљивих детаља или аутоматских веза ка предметима.</p>'+records.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>Издавач: '+escape(r.publisher)+(Array.isArray(r.authors)&&r.authors.length?' · аутор(и): '+escape(r.authors.join('; ')):'')+'</p><p>Објављено: '+escape(r.publishedAt||'UNKNOWN')+'</p><a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Отвори оригинални чланак</a></article>').join('')+'</section>';
  }
  function renderBibliographicDirectory(sources,visibleIds){
    const selector=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource,metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA;if(!selector||!Array.isArray(metadata))return '';
    const params=new URL('https://local.invalid/?'+(visibleIds===undefined?((window.location?.hash||'').split('?')[1]||''):'')).searchParams,role=params.get('ebrd-role')||'all',selected=params.get('ebrd-source');
    if(params.getAll('ebrd-role').length>1||params.getAll('ebrd-source').length>1||(role!=='all'&&!Object.hasOwn(EBRD_ROLES,role)))return '<p role="status">Неважећи избор EBRD библиографије. Избор није проширен.</p>';
    const qualified=[];for(const id of new Set(bibliographyCandidates(metadata,visibleIds).filter(r=>r.metadataOnly!==true).map(r=>r.sourceId))){const m=selector({sourceId:id,sources,metadata});if(m.automaticGraphFacts===0&&m.records?.length===1)qualified.push(m.records[0]);}
    if(visibleIds!==undefined&&!qualified.length)return '';
    if(selected&&!qualified.some(r=>r.sourceId===selected))return '<p role="status">Тражени библиографски запис није квалификован у овом избору.</p>';
    const shown=qualified.filter(r=>(role==='all'||r.documentRole===role)&&(!selected||r.sourceId===selected));
    const href=(key,value)=>{const next=new URL('https://local.invalid/?'+params.toString()).searchParams;if(value)next.set(key,value);else next.delete(key);return '#/izvori?'+next.toString();};
    return '<section aria-label="EBRD библиографија"><h2>EBRD / PCM: библиографија докумената</h2><p>Само проверени метаподаци и приписани линкови на оригинале, без јавних копија или адаптираних сажетака извештаја. Контрола банке није судска пресуда нити потврда целокупног извршења пројекта. Поднесак, преглед, одговор руководства и мониторинг су различите улоге.</p><nav aria-label="Улога EBRD документа">'+[['all','Све улоге'],...Object.entries(EBRD_ROLES)].map(([key,label])=>'<a href="'+escape(href('ebrd-role',key==='all'?'':key))+'"'+(role===key?' aria-current="true"':'')+'>'+escape(label)+'</a>').join(' · ')+'</nav>'+(selected?'<p><a href="'+escape(href('ebrd-source',''))+'">Уклони избор појединачног записа</a></p>':'')+'<p>Приказано '+shown.length+' од '+qualified.length+' квалификованих библиографских записа; то није број обрађених јавних сажетака.</p>'+shown.map(r=>'<article><h3>'+escape(r.title)+'</h3><p>'+escape(EBRD_ROLES[r.documentRole]||r.documentRole)+' · ауторска институција: '+escape(r.authorInstitution||'UNKNOWN')+' · домаћин/издавач: '+escape(r.hostPublisher||r.publisher)+'</p><p>Домаћин није нужно аутор нити потврђује наводе. '+escape(r.authorAttributionBasis||'')+'</p><p>Датум како је наведен: '+escape(r.documentDate||'UNKNOWN')+' · улога датума: '+escape({'submission-date':'датум поднеска','last-updated':'последње ажурирање регистра','cover-month':'месец на насловној страни','unknown':'непозната'}[r.dateKind]||r.dateKind)+'. Месечном датуму не додајемо дан; ово није хронологија утврђених исхода.</p><p>Ознаке на насловној страни: '+escape(r.nativeRequestReferences.length?r.nativeRequestReferences.join(', '):'нису наведене у прегледаним метаподацима')+'. Преглед насловне стране није исцрпан списак ознака кроз цео документ.</p><p>Контекст каталога: '+escape(r.catalogRequestContext)+'. Путања каталога није изворна ознака предмета документа и не ствара везу ка актеру или предмету сајта.</p><p><a href="'+escape(safeUrl(r.sourceUrl))+'" target="_blank" rel="noopener noreferrer">Оригинал на EBRD</a> · <a href="'+escape(safeUrl(r.sourceIndex))+'" target="_blank" rel="noopener noreferrer">Званични регистар</a> · <a href="'+escape(href('ebrd-source',r.sourceId))+'">Изолуј библиографски запис</a></p><details><summary>Порекло и права</summary><p>'+escape(r.rights)+'</p><p>SHA-256 извора <code>'+escape(r.sourceSha256)+'</code></p>'+r.locators.map(l=>'<p>Метаподаци физичке стране '+escape(l.page)+' · SHA-256 текста стране <code>'+escape(l.textPageSha256)+'</code>. Отисак није доказ истинитости садржаја.</p>').join('')+'</details></article>').join('')+(shown.length?'':'<p>Нема записа за овај избор; то не значи да документ не постоји.</p>')+'</section>';
  }

  function evidenceAvailability({sources=[],allSources=sources}={}){
    const subset=Array.isArray(sources)?sources:[];
    const result={registeredEntries:subset.length,qualifiedReviews:0,bibliographyOnly:0,noQualifiedReview:0,unresolved:0};
    if(!subset.length)return result;
    const select=window.DOSIJE_SOURCE_REVIEWS?.selectForSource,bib=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;
    const context=window.DOSIJE_SOURCE_REVIEW_DATA,metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA;
    if(!Array.isArray(allSources)||typeof select!=='function'||context?.schema!=='dosije.public.source-scoped-reviews.v1'||
       context.automaticGraphFacts!==0||!Array.isArray(context.sources)||!Array.isArray(context.records)){
      result.unresolved=subset.length;return result;
    }
    const idRows=new Map(),urlCounts=new Map();
    for(const row of allSources){
      if(typeof row?.id==='string')idRows.set(row.id,idRows.has(row.id)?null:row);
      if(typeof row?.url==='string')urlCounts.set(row.url,(urlCounts.get(row.url)||0)+1);
    }
    const nominationIndexes=(groups)=>{
      const ids=new Map(),urls=new Map();
      for(const [group,idKey,urlKey] of groups)for(const row of group){
        if(typeof row?.[idKey]==='string')ids.set(row[idKey],(ids.get(row[idKey])||0)+1);
        if(typeof row?.[urlKey]==='string')urls.set(row[urlKey],(urls.get(row[urlKey])||0)+1);
      }
      return {ids,urls};
    };
    const reviewNominations=nominationIndexes([[context.sources,'id','url'],[context.records,'sourceId','sourceUrl']]);
    const bibNominations=Array.isArray(metadata)?nominationIndexes([[metadata,'sourceId','sourceUrl']]):null;
    const clean=m=>m?.automaticGraphFacts===0&&m.unresolvedCount===0&&Array.isArray(m.records)&&m.records.length<=1;
    for(const source of subset){
      const id=source?.id,url=source?.url;
      if(typeof id!=='string'||!id||!safeUrl(url)||idRows.get(id)?.url!==url||urlCounts.get(url)!==1){
        result.unresolved++;continue;
      }
      try{
        if(reviewNominations.ids.has(id)||reviewNominations.urls.has(url)){
          const r=select({sourceId:id,sources:allSources,context});
          if(!clean(r)||r.records.length!==1||r.records[0]?.matchedSource?.id!==id||r.records[0].matchedSource.url!==url){
            result.unresolved++;continue;
          }
          result.qualifiedReviews++;continue;
        }
        if(!bibNominations||typeof bib!=='function'||(bibNominations.ids.get(id)||0)>1||(bibNominations.urls.get(url)||0)>1){
          result.unresolved++;continue;
        }
        const m=bib({sourceId:id,sources:allSources,metadata}),row=m?.records?.[0];
        if(!clean(m)||(m.records.length===1&&(row?.sourceId!==id||row.sourceUrl!==url||
             bibNominations.ids.get(id)!==1||bibNominations.urls.get(url)!==1))||
             (!m.records.length&&(bibNominations.ids.has(id)||bibNominations.urls.has(url)))){
          result.unresolved++;continue;
        }
        if(m.records.length===1)result.bibliographyOnly++;
        else result.noQualifiedReview++;
      }catch{result.unresolved++;}
    }
    return result;
  }
  function renderEvidenceAvailability(options){
    const n=evidenceAvailability(options);return '<section aria-label="Доступност квалификованих прегледа у избору"><h2>Доступни прегледи и библиографија у избору</h2><p>Броје се регистровани записи у тренутном филтеру, не странице приказане пагинацијом: '+n.registeredEntries+'.</p><ul><li>Квалификован ограничени преглед: '+n.qualifiedReviews+'</li><li>Квалификована библиографија без прегледа у овом пакету: '+n.bibliographyOnly+'</li><li>Провера разрешена, без квалификованог прегледа: '+n.noQualifiedReview+'</li><li>Провера није разрешена: '+n.unresolved+'</li></ul>'+(n.registeredEntries===0?'<p>Нема изабраних записа за проверу доступности.</p>':'')+(n.unresolved>0?'<p>Број записа за које доступност није утврђена: '+n.unresolved+'. То није потврђено одсуство прегледа.</p>':'')+'<p>Регистрован линк није прочитан доказ. Ограничен преглед није потврда целог документа, истинитости навода или тренутног исхода. Одсуство квалификованог прегледа у учитаним подацима не значи да извор не постоји или да је неистинит. Ово нису бројеви преузетих/обрађених чланака, оцена поузданости нити нове везе са предметом.</p></section>';
  }
  function renderDeskDateLanes(workspace){
    if(workspace?.status!=='AVAILABLE'||!Array.isArray(workspace.nodes)||!Array.isArray(workspace.paths))return '';
    if(workspace.nodes.some(n=>!n||Array.isArray(n)||typeof n.sourceId!=='string'||typeof n.title!=='string'||(n.sourceDate!=null&&typeof n.sourceDate!=='string'))||workspace.paths.some(p=>!p||!Array.isArray(p.sourceIds)||p.sourceIds.some(id=>typeof id!=='string'))||new Set(workspace.nodes.map(n=>n.sourceId)).size!==workspace.nodes.length)return '';
    const connected=new Set([workspace.selectedSourceId]);for(const path of workspace.paths)for(const id of path.sourceIds||[])connected.add(id);
    const rows=workspace.nodes.filter(n=>connected.has(n.sourceId));if(!rows.length)return '';
    const dated=[],other=[];for(const n of rows){const d=n.sourceDate;let day=false;if(typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)){const t=new Date(d+'T00:00:00Z');day=Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===d;}(day?dated:other).push(n);}
    dated.sort((a,b)=>a.sourceDate.localeCompare(b.sourceDate)||a.sourceId.localeCompare(b.sourceId));
    const row=n=>'<li style="border-left:3px solid #548c76;padding:8px 12px;margin:10px 0;overflow-wrap:anywhere"><strong>'+escape(n.sourceDate||'Датум није утврђен')+'</strong><br><a href="#/izvori?source='+escape(encodeURIComponent(n.sourceId))+'">'+escape(n.title)+'</a><br><small>Изворна врста датума: '+escape(n.dateKind||n.sourceDateKind||'није наведена')+(n.dateKind&&n.sourceDateKind&&n.dateKind!==n.sourceDateKind?' · додатна изворна ознака: '+escape(n.sourceDateKind):'')+'</small></li>';
    return '<section aria-label="Временски контекст докумената"><h3>03 / Датуми извора</h3><p>Само извори на приказаним путевима, до три корака. Редослед датума није редослед радњи, узрочност нити потврда данашњег исхода.</p>'+(dated.length?'<h4>Пун календарски датум извора</h4><ol>'+dated.map(row).join('')+'</ol>':'<p>Нема употребљивих пуних календарских датума у овом избору.</p>')+(other.length?'<h4>Друга прецизност или непознат датум</h4><p>Ови записи нису смештени на дневну временску линију. Изворни месец, година, временска ознака или двосмислен датум нису прерачунати.</p><ul>'+other.map(row).join('')+'</ul>':'')+'<p>Изворне временске противречности и каснији контекст читајте у квалификованим прегледима.</p></section>';
  }

  function renderInvestigationDesk(options={}) {
    const sources=options.allSources||options.sources||[],context=window.DOSIJE_SOURCE_REVIEW_DATA;
    const api=window.DOSIJE_SOURCE_REVIEWS, scene=window.DOSIJE_SOURCE_REVIEWS_SCENE;
    if(!Array.isArray(sources)||typeof api?.selectForSource!=='function')return '<section class="investigation-desk"><h2>Истраживачки сто</h2><p role="status">Квалификовани контекст није доступан. Нису изведене нове везе.</p></section>';
    const params=new URLSearchParams((window.location?.hash||'').split('?')[1]||'');
    const trailKind=params.get('trail-kind')||'all',trailDirection=params.get('trail-direction')||'all',trailDepth=params.has('trail-depth')?Number(params.get('trail-depth')):3;
    if((params.has('trail-depth')&&!/^[1-3]$/.test(params.get('trail-depth')))||['trail-kind','trail-direction','trail-depth'].some(k=>params.getAll(k).length>1||(params.has(k)&&!params.get(k))))return '<p role="status">Избор путање није једнозначан. Приказ није проширен.</p>';

    let workspace;try{workspace=window.DOSIJE_EVIDENCE_NAVIGATION?.select({sources,context,kind:trailKind,direction:trailDirection,maxDepth:trailDepth,startSourceId:params.getAll('source').length===1?params.get('source'):undefined});}catch{}
    let links=(workspace?.links||[]).map(l=>({...l,sourceTitle:workspace.nodes.find(n=>n.sourceId===l.sourceId)?.title,targetTitle:workspace.nodes.find(n=>n.sourceId===l.targetId)?.title}));
    const exact=params.has('source');
    if(exact&&(params.getAll('source').length!==1||!params.get('source')))return '';
    if(workspace?.status!=='AVAILABLE')return '<section class="investigation-desk"><h2>Истраживачки сто</h2><p role="status">Изабрана путања није доступна или филтер није важећи. Избор није проширен.</p></section>';
    const visible=new Set((options.sources||sources).map(s=>s?.id));
    if(!exact&&visible.size===0)return '<section class="investigation-desk" aria-label="Истраживачки сто"><h2>Истраживачки сто</h2><p role="status">Нема једнозначно разрешеног извора у овом избору. Избор није проширен на друге актере или предмете. Празан приказ није доказ да документи не постоје.</p><p>Проверите активне филтере и изричите референце у запису.</p></section>';
    const id=exact?params.get('source'):(links.find(x=>visible.has(x.sourceId))?.sourceId||(options.sources||sources)[0]?.id);
    if(workspace?.selectedSourceId!==id)try{workspace=window.DOSIJE_EVIDENCE_NAVIGATION?.select({sources,context,startSourceId:id,kind:trailKind,direction:trailDirection,maxDepth:trailDepth});}catch{}
    let selected;try{selected=api.selectForSource({sourceId:id,sources,context});}catch{}
    const r=selected?.automaticGraphFacts===0&&selected.records?.length===1?selected.records[0]:null;
    const source=sources.filter(s=>s?.id===id);if(source.length!==1)return '';
    const choices=(options.sources||sources).filter(x=>workspace?.nodes?.some(n=>n.sourceId===x.id));
    const title=r?.title||source[0].title, href=sid=>'#/izvori?source='+encodeURIComponent(sid);
    const trailHref=(key,value)=>{const q=new URLSearchParams();q.set('source',id);for(const [k,v] of [['trail-kind',trailKind],['trail-direction',trailDirection],['trail-depth',String(trailDepth)]])if(v!=='all')q.set(k,v);if(value==='all')q.delete(key);else q.set(key,value);return '#/izvori?'+q.toString();};
    const labels={article:'Чланак цитира извор',baseline:'План цитира ранији план',footnote:'Изворна фуснота','native-document':'Саопштење упућује на акт','common-act':'Заједнички наведени акт'};
    const firstHopIds=new Set((workspace.paths||[]).filter(p=>p.steps.length===1).map(p=>p.steps[0].linkId));const neighbors=links.filter(x=>firstHopIds.has(x.id));
    const refs=referenceIndex(options.records||[],new Set([id])).get(id);
    const references=refs?[...refs.values()]:[];
    const list=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'):typeof v==='string'?[v]:[];
    const summary=list(r?.summary), limits=list(r?.qualification),counter=list(r?.countercontext);
    const sourceLink=safeUrl(source[0].url);
    const rightsText=typeof r?.rights==='string'?r.rights:'Погледајте услове коришћења у пуном квалификованом прегледу; репродукција није аутоматски дозвољена.';
    const proofHTML=x=>{const p=x.proof||{},texts=['sourceContext','attributedContextNote','publicNote'].flatMap(k=>list(p[k]));const boundaries={article:'Цитирање не потврђује сваки навод; два текста истог издавача нису независна потврда.',baseline:'Наведени ранији план није исто што и каснији пројектни план, грађевинска дозвола или потврда извођења радова.', 'native-document':'Саопштење упућује на акт; правни исход и касније одлуке проверавају се засебно.', 'common-act':'Оба извора наводе исти акт о својству странке. Изворни заједнички акт није прегледан; ова веза не доказује судску оцену условног одобрења или санкције из 2017.',footnote:'Фуснота показује навођење извора, не независну потврду његовог садржаја.'};if(boundaries[x.kind])texts.push(boundaries[x.kind]);const at=p.htmlLine!=null?'HTML ред '+p.htmlLine+' / колона '+p.htmlColumn:p.sourceParagraph!=null?'Изворни пасус '+p.sourceParagraph:p.footnote!=null?'Фуснота '+p.footnote:p.sourcePhysicalPage!=null?'Изворна страна '+p.sourcePhysicalPage:'';for(const sid of [x.sourceId,x.targetId]){const n=workspace?.nodes?.find(n=>n.sourceId===sid);texts.push(...list(n?.countercontext));}return (at?'<p><strong>'+escape(at)+'</strong></p>':'')+texts.map(t=>'<p>'+escape(t)+'</p>').join('');};
    const locatorLabel=l=>l.block!=null?'Издвојени блок '+l.block+' (не изворно HTML сидро)':l.zeroBasedParagraph!=null?'DOCX пасус, индекс од нуле: '+l.zeroBasedParagraph:l.question?'Јединствени пасус одговора: '+l.question:l.physicalPage!=null?'Физичка страна '+l.physicalPage:l.page!=null?'Страна '+l.page:l.ooxmlParagraph!=null?'OOXML пасус '+l.ooxmlParagraph:l.paragraphIndexZeroBased!=null?'DOCX индекс '+l.paragraphIndexZeroBased+' (од нуле)':l.paragraph!=null?'Пасус '+l.paragraph:l.sourceRow!=null?'Изворни ред '+l.sourceRow:l.section||l.type||'Наведено место';
    return `<style>.investigation-desk{--desk-ink:#102c34;--desk-accent:#a8eece;border:1px solid #b8c9c7;border-radius:20px;overflow:hidden;margin:24px 0;background:#f4f8f5;color:var(--desk-ink)}.desk-hero{padding:28px;background:#102c34;color:#f2fff8}.desk-hero h2{font-size:clamp(1.8rem,4vw,3.3rem);line-height:1.1;margin:8px 0 16px;max-width:20ch}.desk-eyebrow{letter-spacing:.15em;font-size:.75rem;font-weight:800;color:#a8eece}.desk-hero p{max-width:80ch}.desk-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:1px;background:#b8c9c7}.desk-map,.desk-proof{padding:24px;background:#f4f8f5;min-width:0}.desk-proof{background:#fff}.desk-map h3,.desk-proof h3{font-size:1.3rem}.desk-node{border:1px solid #a4bcb7;border-left:5px solid #247454;border-radius:10px;padding:16px;margin:12px 0;background:white;overflow-wrap:anywhere}.desk-node.is-selected{background:#e1f5e8;border-color:#247454}.desk-step{font-size:.75rem;text-transform:uppercase;letter-spacing:.1em;font-weight:800}.desk-edge{margin:12px 12px 12px 24px;padding:8px 16px;border-left:2px dashed #648c81}.desk-edge p{margin:8px 0}.desk-actions{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}.desk-actions a{display:inline-block;border:1px solid #52786d;border-radius:7px;padding:9px 13px;background:#fff;color:#143f30;text-decoration:underline}.desk-facts{display:grid;grid-template-columns:1fr 1fr;gap:12px}.desk-facts div{border-bottom:1px solid #cddbd6;padding:8px 0}.desk-facts dt{font-size:.8rem}.desk-facts dd{margin:4px 0;font-weight:700;overflow-wrap:anywhere}.desk-gap{background:#fff4d9;border-left:4px solid #ac7717;padding:14px;margin:16px 0}.desk-proof details{border-top:1px solid #ccd9d3;padding:14px 0}.desk-proof summary{cursor:pointer;font-weight:700}.desk-proof p,.desk-proof li{overflow-wrap:anywhere}.investigation-desk a:focus-visible,.investigation-desk summary:focus-visible{outline:3px solid #b95b1e;outline-offset:4px}@media(max-width:760px){.desk-grid{grid-template-columns:1fr}.desk-hero,.desk-map,.desk-proof{padding:18px}.desk-facts{grid-template-columns:1fr}.desk-actions a{min-height:44px;box-sizing:border-box}}</style>
    <section class="investigation-desk" aria-label="Истраживачки сто"><header class="desk-hero"><span class="desk-eyebrow">ДОСИЈЕ / ИСТРАЖИВАЧКИ СТО</span><h2>Прати траг. Провери границу.</h2><p>Од изабраног записа до цитираних докумената или заједнички наведеног акта. Отворите повезани извор, упоредите два прегледа и проверите где се доказни пут прекида.</p><p>Приказане су само квалификоване изворне везе. Путања није независна потврда навода, узрочност, оцена поузданости или доказ кривице.</p></header><div class="desk-grid"><section class="desk-map" aria-label="Путања кроз изворе"><h3>01 / Карта провере</h3><details open><summary>Подеси доказну путању</summary><nav class="desk-actions" aria-label="Врста везе путање">${[['all','Све врсте'],...Object.entries(labels)].map(([k,label])=>'<a href="'+escape(trailHref('trail-kind',k))+'"'+(k===trailKind?' aria-current="true"':'')+'>'+escape(label)+'</a>').join('')}</nav><nav class="desk-actions" aria-label="Смер путање">${[['all','Оба смера'],['outgoing','Полазни парови'],['incoming-navigation','Долазна навигација']].map(([k,label])=>'<a href="'+escape(trailHref('trail-direction',k))+'"'+(k===trailDirection?' aria-current="true"':'')+'>'+label+'</a>').join('')}</nav><nav class="desk-actions" aria-label="Број корака">${[1,2,3].map(n=>'<a href="'+escape(trailHref('trail-depth',String(n)))+'"'+(n===trailDepth?' aria-current="true"':'')+'>'+n+' '+(n===1?'корак':'корака')+'</a>').join('')}</nav><p>Долазна навигација није обрнути цитат. Филтер не ствара нове везе; заједнички акт није цитирање.</p></details>${choices.length>1?'<details><summary>Изабери полазни документ из овог избора ('+choices.length+')</summary><p>Избор је ограничен тренутном претрагом или записом; одсуство прегледа није оцена извора.</p><ul>'+choices.slice(0,12).map(x=>'<li><a href="'+escape(href(x.id))+'"'+(x.id===id?' aria-current="true"':'')+'>'+escape(x.title)+'</a></li>').join('')+'</ul>'+(choices.length>12?'<p>Приказано првих 12. За остале користите библиотеку и филтере испод.</p>':'')+'</details>':''}${workspace?.paths?.some(p=>p.steps.length>1)?'<details><summary>Истражи дуже путање (до 3 корака)</summary><ol>'+workspace.paths.filter(p=>p.steps.length>1).map(p=>'<li>'+p.sourceIds.map((sid,i)=>{const n=workspace.nodes.find(n=>n.sourceId===sid);return (i?' <span>→ '+escape((labels[workspace.links.find(l=>l.id===p.steps[i-1].linkId)?.kind]||'Квалификована веза')+' / '+(p.steps[i-1].direction==='incoming-navigation'?'долазна навигација':'полазни пар'))+' →</span> ':'')+'<a href="'+escape(href(sid))+'">'+escape(n?.title||sid)+'</a>'+(i?'<details><summary>Контекст овог корака</summary>'+proofHTML(workspace.links.find(l=>l.id===p.steps[i-1].linkId))+'</details>':'');}).join('')+'</li>').join('')+'</ol><p>Више корака не повећава доказну снагу. Сваки пар се проверава засебно; највише 100 путања.</p></details>':''}${references.length?'<details><summary>Записи који изричито наводе овај извор ('+references.length+')</summary><ul>'+references.map(x=>'<li><a href="'+escape(x.href)+'">'+escape(x.label)+'</a></li>').join('')+'</ul><p>Навођење извора није потврда сваког навода нити одговорности актера.</p></details>':'<p>Нема разрешене изричите везе актера или предмета у достављеном избору. Имена нису аутоматски спојена.</p>'}<article class="desk-node is-selected"><span class="desk-step">Изабрани извор</span><h4>${escape(title)}</h4><p>${escape(r?.publisher||source[0].publisher||'Издавач није наведен')}</p></article>${neighbors.length?neighbors.map(x=>{const outgoing=x.sourceId===id,other=outgoing?x.targetId:x.sourceId;return '<div class="desk-edge"><strong>'+escape(labels[x.kind]||'Квалификована изворна веза')+'</strong><p>'+escape(outgoing?'Изабрани извор → повезани извор':'Други извор → изабрани извор')+'</p><p>'+escape(x.note)+'</p>'+proofHTML(x)+'</div><article class="desk-node"><h4><a href="'+escape(href(other))+'">'+escape(outgoing?x.targetTitle:x.sourceTitle)+'</a></h4><div class="desk-actions"><a href="'+escape(href(other))+'">Прати овај траг</a><a href="'+escape(comparisonHref([id,other]))+'">Упореди 2 документа</a></div></article>';}).join(''):'<div class="desk-gap"><strong>Путања се овде зауставља.</strong><p>Нема доступне квалификоване изворне везе за овај запис у изабраном филтеру и смеру. То не значи да нема других докумената. Прегледајте оригинал и његове наведене референце.</p></div>'}<p>Смер је улога извора у пару, не смер утицаја. Заједнички акт није директно цитирање. Везе набавки остају у засебном приказу поступка.</p></section><aside class="desk-proof" aria-label="Доказни панел"><h3>02 / Шта овај запис заиста даје?</h3><dl class="desk-facts"><div><dt>Датум извора, не аутоматски догађаја</dt><dd>${escape(r?.sourceDate||'Није утврђен')}<br><small>Изворна ознака врсте датума: ${escape(r?.dateKind||r?.sourceDateKind||'није наведена')}</small></dd></div><div><dt>Доступност</dt><dd>${r?'Квалификован ограничени преглед':'Нема квалификованог прегледа'}</dd></div></dl>${summary.length?'<h4>Приписани преглед</h4>'+summary.map(t=>'<p>'+escape(t)+'</p>').join(''):''}<div class="desk-gap"><strong>Граница закључка</strong>${limits.map(t=>'<p>'+escape(t)+'</p>').join('')}<p>Није изведен нови исход поступка. Данашња важност, извршење уговора или плаћање не следе из саме путање.</p></div>${counter.length?'<h4>Противконтекст и каснији догађаји</h4>'+counter.map(t=>'<p>'+escape(t)+'</p>').join(''):''}<details><summary>Тачна места и права</summary><ul>${(r?.locators||[]).map(l=>'<li>'+escape(locatorLabel(l))+(l.itemNumber!=null?' · ставка '+escape(l.itemNumber):'')+(l.scopeTextSha256?' · само ограничени део стране':'')+'</li>').join('')}</ul><p>${escape(rightsText)}</p></details><div class="desk-actions"><a href="${escape(href(id))}">Цео преглед, хешеви и ограничења</a>${sourceLink?'<a href="'+escape(sourceLink)+'">Отвори оригинални извор</a>':''}</div>${renderDeskDateLanes(workspace)}</aside></div></section>`;
  }

  function renderSourceSavedQuestions({sourceId,sources,cases}={}){
    let m;try{m=window.DOSIJE_SOURCE_QUESTION_BACKLINKS?.select({sourceId,sources,cases});}catch{}
    if(m?.status!=='AVAILABLE_SAVED_REFERENCES'||m.automaticGraphFacts!==0||m.closedGaps!==0||!Array.isArray(m.questions))return '';
    return '<section class="desk-saved-backlinks" aria-label="Сачувана питања која наводе овај извор"><style>.desk-saved-backlinks{margin:24px 0;padding:24px;border:1px solid #99b6a7;border-radius:16px;background:#eef5ef;overflow-wrap:anywhere}.desk-saved-backlinks ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;list-style:none;padding:0}.desk-saved-backlinks li{background:white;padding:18px;border-radius:10px}.desk-saved-backlinks a{display:block;padding:8px 0}.desk-saved-backlinks a:focus-visible{outline:3px solid #a64e19;outline-offset:3px}@media(max-width:720px){.desk-saved-backlinks ul{grid-template-columns:1fr}.desk-saved-backlinks{padding:16px}}</style><h2>Сачувана питања која наводе овај извор</h2><p>Изричите референце из сачуваног курираног снимка. Ово није нова припадност предмету, независна потврда навода или затварање питања. Данашње стање и исход нису утврђени овом навигацијом.</p><ul>'+m.questions.map(q=>'<li><a href="'+escape(q.caseRoute)+'">'+escape(q.label)+'</a><p>'+escape(q.caseTitle)+'</p><p>Провера снимка: '+escape(q.provenance?.checkedAtDay||'није познато')+'. Датум снимка питања: '+escape(q.provenance?.sourceSnapshotDate||'није утврђен')+'.</p><p>Ова навигација не утврђује да ли је питање у међувремену разрешено; наведени извор није аутоматски испуњен доказни услов.</p></li>').join('')+'</ul></section>';
  }
  function renderCaseReadingMap({caseId,cases,sources}={}){
    let m;try{m=window.DOSIJE_CASE_READING_MAP?.select({caseId,cases,sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA});}catch{}
    if(m?.status!=='AVAILABLE_EXPLICIT_READING_MAP'||m.automaticGraphFacts!==0||m.closedGaps!==0||!Array.isArray(m.sources))return '';
    const labels={QUALIFIED_BOUNDED_REVIEW:'Квалификован преглед наведених делова',QUALIFIED_BIBLIOGRAPHY_ONLY:'Само квалификовани библиографски подаци',NO_CURRENT_QUALIFIED_PROJECTION:'Нема квалификованог приказа у достављеном скупу',UNRESOLVED_REFERENCE:'Референца није разрешена',QUALIFICATION_UNAVAILABLE:'Провера квалификованог приказа није доступна'};
    return '<section class="case-reading-map" aria-label="Извори кроз питања"><h3>Извори кроз питања</h3><p>'+m.distinctSourceCount+' различитих ID-јева извора · '+m.referenceOccurrences+' навођења у сачуваним питањима.</p><p>Исти извор приказан је једном, редом првог навођења. Понављање није независна потврда, оцена важности или испуњен доказни услов. Статуси описују само достављени скуп; не доказују да је остатак извора непрочитан или непостојећи.</p><div class="case-reading-grid">'+m.sources.map(s=>'<article class="case-reading-card"><h4>'+(s.route&&s.route==='#/izvori?source='+encodeURIComponent(s.sourceId)?'<a href="'+escape(s.route)+'">'+escape(s.title||s.sourceId)+'</a>':escape(s.title||s.sourceId))+'</h4><p>'+escape(labels[s.status]||labels.QUALIFICATION_UNAVAILABLE)+'</p><p>'+s.referenceCount+' навођења у овом снимку питања</p><ul>'+s.questions.map(q=>'<li><button type="button" data-anchor="'+escape(q.anchor)+'">'+escape(q.label)+'</button></li>').join('')+'</ul></article>').join('')+'</div></section>';
  }
  function renderQuestionContextSuggestions({caseId,cases,sources}={}){
    const suggestions=window.DOSIJE_REVIEWED_QUESTION_CONTEXT_SUGGESTIONS;
    if(!Array.isArray(suggestions)||!suggestions.length)return '';
    let m;try{m=window.DOSIJE_QUESTION_CONTEXT_SUGGESTIONS?.select({caseId,cases,sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,suggestions});}catch{}
    if(m?.status!=='AVAILABLE_REVIEWED_SUGGESTION'||m.automaticGraphFacts!==0||m.closedGaps!==0||!Array.isArray(m.suggestions)||m.suggestions.length!==1)return '';
    const r=m.suggestions[0];if(r.gapClosed!==false||r.conditionSatisfied!==false)return '';
    if(r.kind==='SUGGESTED_INSTITUTIONAL_CONTEXT_TO_REVIEW'){
      if(caseId!=='novi-sad'||r.questionId!=='mechanism-institutional-conduct:novi-sad'||r.dateKind!=='report-document-date'||r.automaticGraphFacts!==0||!Array.isArray(r.locatorPages)||r.locatorPages.length!==2)return '';
      const pages=r.locatorPages.map(x=>'PDF '+escape(x.physicalPage)+' (штампана '+escape(x.printedPage)+')').join(', ');
      return '<section class="question-new-context" aria-label="Нови предлог за читање, не сачувана референца"><h3>Нови предлог за читање, не сачувана референца</h3><p><strong>'+escape(r.label)+'</strong></p><p>Датум извештаја: <time datetime="'+escape(r.sourceDate)+'">'+escape(r.sourceDate)+'</time></p><p>'+escape(r.meaning)+'</p><p><strong>Границе тумачења:</strong> '+escape(r.limitation)+'</p><p>'+escape(r.sourceCountercontext)+'</p><p>Прегледане стране: '+pages+'. Предлог не мења сачувано питање или референце и не затвара питање.</p><a href="'+escape(r.sourceRoute)+'">Отвори засебно прегледани извор</a> · <button type="button" data-anchor="saved-question-'+escape(encodeURIComponent(caseId))+'-'+escape(encodeURIComponent(r.questionId))+'">Врати се на услове провере питања</button><details><summary>Права и временски обухват</summary><p>'+escape(r.sourceRights)+'</p></details></section>';
    }
    return '<section class="question-new-context" aria-label="Нови предлог за проверу питања"><style>.question-new-context{margin:24px 0;padding:22px;border:2px dashed #9a6a29;background:#fff8e9;border-radius:12px;overflow-wrap:anywhere}.question-new-context a,.question-new-context button{display:inline-block;min-height:44px;padding:10px 12px;margin:6px 8px 0 0;box-sizing:border-box}.question-new-context button{font:inherit;color:#214e39;background:white;border:1px solid #789383;cursor:pointer}.question-new-context :is(a,button):focus-visible{outline:3px solid #92551e;outline-offset:3px}@media(max-width:720px){.question-new-context{padding:16px}.question-new-context a,.question-new-context button{display:block;width:100%;text-align:left}}</style><h3>Нови предлог за читање, не сачувана референца</h3><p>'+escape(r.label)+'</p><p><strong>Датирани институционални контекст: '+escape(r.sourceDate)+'</strong> · датум видљиве објаве саопштења, не независно потврђен датум акта или догађаја.</p><p>'+escape(r.meaning)+'</p><p><strong>Граница тумачења:</strong> '+escape(r.limitation)+'</p><p>'+escape(r.sourceCountercontext)+'</p><p>Прегледани пасуси: '+r.locatorParagraphs.map(x=>escape(x)).join(', ')+'. Предлог не мења сачувано питање, његове референце или бројеве у плану провере. Не утврђује да је питање решено.</p><a href="'+escape(r.sourceRoute)+'">Отвори засебно прегледани извор</a><button type="button" data-anchor="saved-question-'+escape(encodeURIComponent(caseId))+'-'+escape(encodeURIComponent(r.questionId))+'">Врати се на услове провере питања</button><details><summary>Права и временски обухват</summary><p>'+escape(r.sourceRights)+'</p><p>Датум снимка питања: '+escape(r.questionSnapshotDate||'није утврђен')+'. Актуелност питања и каснији исход проверавају се засебно.</p></details></section>';
  }
  function renderCaseChecklist({caseId,cases,sources}={}){
    let m;try{m=window.DOSIJE_CASE_CHECKLIST?.select({caseId,cases,sources});}catch{}
    if(m?.status!=='AVAILABLE_CURATED_SNAPSHOT')return '';
    let reading;try{reading=window.DOSIJE_QUESTION_SOURCE_MAP?.select({caseId,cases,sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA});}catch{}
    const readingLabels={QUALIFIED_BOUNDED_REVIEW:'Квалификован преглед наведених делова',QUALIFIED_BIBLIOGRAPHY_ONLY:'Само квалификовани библиографски подаци',NO_CURRENT_QUALIFIED_PROJECTION:'Нема квалификованог приказа у достављеном скупу',UNRESOLVED_REFERENCE:'Референца није разрешена',QUALIFICATION_UNAVAILABLE:'Провера квалификованог приказа није доступна'};
    const readingLabel=(qid,sid)=>{if(reading?.status!=='AVAILABLE_SAVED_REFERENCE_MAP'||reading.automaticGraphFacts!==0)return readingLabels.QUALIFICATION_UNAVAILABLE;const qs=reading.questions.filter(q=>q.questionId===qid);const refs=qs.length===1?qs[0].references.filter(r=>r.sourceId===sid):[];return refs.length===1&&Object.hasOwn(readingLabels,refs[0].status)?readingLabels[refs[0].status]:readingLabels.QUALIFICATION_UNAVAILABLE;};
    const questionAnchor=q=>'saved-question-'+encodeURIComponent(m.caseId)+'-'+encodeURIComponent(q.questionId);
    const plan='<nav class="desk-verification-plan" aria-label="План провере сачуваних питања"><style>.desk-verification-plan{margin:20px 0;padding:20px;background:#173d32;color:#fff;border-radius:12px}.desk-verification-plan ol{padding:0;list-style:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.desk-verification-plan li{border:1px solid #799e8b;border-radius:8px;padding:14px;min-width:0}.desk-verification-plan button{background:transparent;border:0;text-align:left;width:100%;font:inherit;cursor:pointer;color:#fff;display:block;padding:8px 0;font-weight:700}.desk-verification-plan button:focus-visible{outline:3px solid #f0c771;outline-offset:3px}.desk-question-card:target,.desk-question-card:focus{outline:3px solid #a85e22;outline-offset:5px}.desk-question-card:focus{background:#fff9e9}.desk-question-card{scroll-margin-top:90px}@media(max-width:720px){.desk-verification-plan ol{grid-template-columns:1fr}.desk-verification-plan{padding:14px}}</style><h3>План провере</h3><p>Изаберите питање и отворите услове провере, могућа другачија тумачења и изричито наведене изворе. Бројеви описују сачувани снимак, не количину недостајућих докумената, снагу доказа или степен решености.</p><ol>'+m.questions.map((q,i)=>'<li><span>Питање '+(i+1)+'</span><button type="button" data-anchor="'+escape(questionAnchor(q))+'">'+escape(q.label)+'</button><p>'+q.requiredEvidence.length+' ставки за проверу · '+q.disconfirmers.length+' могућих промена тумачења</p><p>'+q.sourceReferences.length+' изричитих референци · '+new Set(q.sourceReferences.map(s=>s.sourceId)).size+' различитих ID-јева извора</p></li>').join('')+'</ol><p>Метаподаци и доступан преглед извора не значе да је услов провере испуњен. Актуелни исход проверава се засебно.</p></nav>';
    const statusLabel={EXPLICIT_REFERENCE_RESOLVED_NOT_EVIDENCE_QUALIFICATION:'Метаподаци разрешени; прочитаност и доказна улога нису проверени',UNRESOLVED_IN_SUPPLIED_REGISTRY:'Референца није једнозначно разрешена у учитаном регистру'};
    return '<section class="desk-case-questions" aria-label="Сачувана истраживачка питања"><style>.desk-case-questions{margin:24px 0;padding:24px;background:#f1f4ec;border:1px solid #a8b5a3;border-radius:16px;color:#193c30}.desk-question-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.desk-question-card{background:#fff;border:1px solid #b9c9bd;border-radius:10px;padding:18px;min-width:0;overflow-wrap:anywhere}.desk-question-card h4{font-size:1.1rem}.desk-question-card li{margin:10px 0}.desk-question-card summary{cursor:pointer;font-weight:700}.desk-question-card a:focus-visible,.desk-question-card summary:focus-visible{outline:3px solid #b45c20;outline-offset:4px}@media(max-width:720px){.desk-question-grid{grid-template-columns:1fr}.desk-case-questions{padding:16px}.desk-question-card a{display:inline-block;padding:8px 0}}</style><h2>Сачувана истраживачка питања</h2><p>'+escape(m.caseTitle)+'</p><p>Питања и тражени докази из курираног снимка, не потврда данашњег стања. „Потребан доказ” значи шта треба проверити, не да документ доказано недостаје. Хипотеза није налаз; нови чланак не затвара питање аутоматски.</p><p>Проверена веза са снимком: '+escape(m.provenance?.checkedAtDay||'није познато')+'. Датум самог снимка питања: '+escape(m.provenance?.sourceSnapshotDate||'није утврђен')+'. Ови датуми нису датум садашњег исхода предмета.</p>'+plan+renderCaseReadingMap({caseId,cases,sources})+renderQuestionContextSuggestions({caseId,cases,sources})+'<div class="desk-question-grid">'+m.questions.map(q=>'<article id="'+escape(questionAnchor(q))+'" tabindex="-1" class="desk-question-card"><h3>'+escape(q.label)+'</h3><p>'+escape(q.why||'')+'</p><p>Верзија питања: '+escape(q.version)+' · класификација снимка: '+escape(q.classification)+'</p><h4>Који доказ треба проверити?</h4><ul>'+q.requiredEvidence.map(t=>'<li>'+escape(t)+'</li>').join('')+'</ul><details><summary>Шта би могло да промени тумачење?</summary><ul>'+q.disconfirmers.map(t=>'<li>'+escape(t)+'</li>').join('')+'</ul></details><details><summary>Отвори доказне референце и њихов доступни обухват</summary><p>Доступан преглед није испуњен доказни услов нити потврда целог извора. Одсуство квалификованог приказа у учитаном снимку није доказ да извор није прочитан или да документ не постоји.</p><ul>'+q.sourceReferences.map(s=>'<li>'+(s.status==='EXPLICIT_REFERENCE_RESOLVED_NOT_EVIDENCE_QUALIFICATION'&&s.title?'<a href="#/izvori?source='+escape(encodeURIComponent(s.sourceId))+'">'+escape(s.title)+'</a>':escape(s.sourceId))+'<p><strong>'+escape(readingLabel(q.questionId,s.sourceId))+'</strong></p><p>'+escape(statusLabel[s.status]||'Статус метаподатака: '+s.status)+' — није потврда садржаја или квалификованог прегледа.</p></li>').join('')+'</ul></details><p><strong>Питање није аутоматски затворено.</strong> Наведени извори не значе да су сви услови провере испуњени. Актуелност питања и исход проверите засебно.</p></article>').join('')+'</div>'+(m.heldQuestions?'<p role="status">Нека питања нису приказана јер се учитани запис не подудара са квалификованим снимком.</p>':'')+'</section>';
  }
  function renderScopedCaseChecklist(options){
    const query=(window.location?.hash||'').split('?')[1]||'',scope=sourceScope(query);if(!scope.valid||!scope.case)return '';
    const cases=Array.isArray(window.DOSIJE_DATA?.cases)?window.DOSIJE_DATA.cases:(options.records||[]).filter(r=>r.type==='case');
    return renderCaseChecklist({caseId:scope.case,cases,sources:options.allSources||options.sources||[]});
  }

  function renderResultParts(options, exactDetail=false) {
    const sources = options.sources || [], total = Number.isFinite(options.totalSources) ? options.totalSources : sources.length;
    const {pages, current, shown} = selection({sources, page:options.page});
    const allSources=options.allSources||sources,counts=new Map(),byReferenceId=new Map(),referenceUrlCounts=new Map();
    for(const source of allSources){
      if(typeof source?.id==='string'){
        counts.set(source.id,(counts.get(source.id)||0)+1);
        byReferenceId.set(source.id,source);
      }
      const renderedUrl=safeUrl(source?.url);
      if(renderedUrl)referenceUrlCounts.set(renderedUrl,(referenceUrlCounts.get(renderedUrl)||0)+1);
    }
    const validReferenceRows=new Set(shown.filter(source=>{
      const renderedUrl=safeUrl(source?.url);
      return typeof source?.id==='string'&&source.id&&counts.get(source.id)===1&&renderedUrl&&
        referenceUrlCounts.get(renderedUrl)===1&&byReferenceId.get(source.id)?.url===source.url;
    }));
    const referenceMap=referenceIndex(options.records,new Set([...validReferenceRows].map(source=>source.id)));
    const reviews=reviewAvailability(shown,allSources);
    const picker={eligible:new Set([...counts].filter(([,count])=>count===1).map(([id])=>id)),selected:new Set(comparisonSelection(options.compareSelected||[],allSources).map(source=>source.id))};

    const comparisonHtml=renderComparisonSelection(options.compareSelected||[],allSources,options.compareNotice||'');
    const start = sources.length ? current * PAGE_SIZE + 1 : 0, end = current * PAGE_SIZE + shown.length;
    return {generalBefore:`${renderScopedCaseChecklist(options)}${renderInvestigationDesk(options)}${renderWorkspaceNavigation(allSources)}`,bibliographyHtml:`${renderEvidenceAvailability({sources,allSources,bibliographyVisibleIds:options.bibliographyVisibleIds})}${renderBibliographicDirectory(allSources,options.bibliographyVisibleIds)}${renderRestrictedBibliography(allSources,options.bibliographyVisibleIds)}${renderScopedArchiveBibliography(allSources,options.bibliographyVisibleIds)}${renderEventBibliography(allSources,options.bibliographyVisibleIds)}${renderProjectBibliography(allSources,options.bibliographyVisibleIds)}${renderResearchProjectBibliography(allSources,options.bibliographyVisibleIds)}${renderBriefingBibliography(allSources,options.bibliographyVisibleIds)}${renderStatementBibliography(allSources,options.bibliographyVisibleIds)}${renderInstitutionalBibliography(allSources,options.bibliographyVisibleIds)}${renderScientificBibliography(allSources,options.bibliographyVisibleIds)}`,generalAfter:`${window.DOSIJE_SOURCE_REVIEWS_SCENE?.renderReadingGuide({sources:allSources,context:window.DOSIJE_SOURCE_REVIEW_DATA})||''}<div id="source-workspace-sepa" tabindex="-1">${window.DOSIJE_SEPA_SCENE?.render({data:window.DOSIJE_SEPA_DATA})||''}</div><div id="source-workspace-rzs" tabindex="-1">${window.DOSIJE_RZS_SCENE?.render({data:window.DOSIJE_RZS_DATA})||''}</div><div id="source-workspace-procurement" tabindex="-1">${renderOfficialProcurementResources(allSources)}</div>`,selectedHtml:`<section id="source-workspace-library" tabindex="-1" class="source-scene" aria-label="Библиотека извора">${exactDetail?'':comparisonHtml}<div class="source-scene-summary" aria-live="polite"><div><span>ИЗАБРАНИ ИЗВОРИ</span><strong>${sources.length.toLocaleString('sr-RS')}</strong><small>од ${total.toLocaleString('sr-RS')} унетих извора</small></div><p>Приказ ${start.toLocaleString('sr-RS')} до ${end.toLocaleString('sr-RS')} · страна ${current + 1} / ${pages}</p></div>
      <p class="source-review-scope">Ознака „Прегледани делови“ води до одобрених јавних сажетака, наведених места, права и противконтекста. Не значи да је цео чланак обрађен или доступан. Одсуство ознаке није доказ да преглед не постоји.</p>${reviews.unknown?'<p role="status">Доступност неких прегледа није могла бити проверена; број није познат. Записи извора остају доступни.</p>':''}
      <p class="source-scene-scope">Покривеност је делимична. Врста извора није оцена истинитости сваке тврдње. Преношење исте вести не представља ново независно сазнање.</p>
      ${shown.length ? `<div class="source-scene-grid">${shown.map((source, i) => card(source, current * PAGE_SIZE + i, validReferenceRows.has(source)?referenceMap:null, options.referencePage, picker, reviews, !exactDetail&&options.recordScopedFacetLinks===true)).join('')}</div>` : '<div class="source-scene-empty"><strong>Нема извора у овом избору.</strong><p>Промените врсту извора или појам за претрагу.</p></div>'}
      ${exactDetail?comparisonHtml:''}<nav class="source-scene-pagination" aria-label="Странице извора"><button type="button" data-action="source-page" data-page="1" ${current === 0 ? 'disabled' : ''}>Прва</button><button type="button" data-action="directory-prev" ${current === 0 ? 'disabled' : ''}>Претходна страна</button><label class="source-page-jump" for="source-page-input">Страна <input id="source-page-input" type="number" min="1" max="${pages}" step="1" value="${current + 1}" ${pages === 1 ? 'disabled' : ''}> / ${pages}</label><button type="button" data-action="directory-next" ${current >= pages - 1 ? 'disabled' : ''}>Следећа страна</button><button type="button" data-action="source-page" data-page="${pages}" ${current >= pages - 1 ? 'disabled' : ''}>Последња</button></nav></section>`};
  }
  function renderResults(options){const p=renderResultParts(options);return p.generalBefore+p.bibliographyHtml+p.generalAfter+p.selectedHtml;}
  function renderInformatorVersionComparison(source,sources){
    const march='source-6adea5e305ed0bd170d1',jan='source-6b80a1cf6bc7e31a6b82';
    if(source?.id!==march)return '';
    const expected=[
      [jan,'https://www.srbijagas.com/wp-content/uploads/2026/02/Informator-januar-2026.pdf','2026-01'],
      [march,'https://www.srbijagas.com/wp-content/uploads/2026/03/Informator-mart-2026.pdf','2026-03']
    ];
    const alias=(raw,canonical)=>{try{
      const u=new URL(raw),v=new URL(canonical);
      return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&u.hostname.replace(/[.]$/,'').replace(/^www[.]/,'')==='srbijagas.com'&&
        decodeURIComponent(u.pathname).replace(/\/{2,}/g,'/').replace(/\/$/,'').toLowerCase()===v.pathname.toLowerCase();
    }catch{return false;}};
    try{
      const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA;
      if(!Array.isArray(metadata)||!Array.isArray(sources))return '';
      for(const [id,url,month] of expected){
        const matches=sources.filter(x=>x?.id===id||x?.url===url||alias(x?.url,url));
        const rows=metadata.filter(x=>x?.sourceId===id||x?.sourceUrl===url||alias(x?.sourceUrl,url));
        if(matches.length!==1||rows.length!==1||matches[0].id!==id||matches[0].url!==url||'publishedAt' in matches[0]||
           rows[0].sourceId!==id||rows[0].sourceUrl!==url||matches[0].publisher!=='Јавно предузеће „Србијагас“, Нови Сад')return '';
        const r=comparisonBibliography(matches[0],sources);
        if(issuerUpdatedMonth(r)!==month||r.publisher!==matches[0].publisher||r.title!==matches[0].title)return '';
      }
      const href=comparisonHref([jan,march]);if(!href)return '';
      return '<section class="case-reading-map" aria-label="Два записа Информатора" data-informator-version-comparison><h2>Два записа Информатора</h2><p>Два засебна записа истог издавача, са јануарском и мартовском ознаком ажурирања. Ознаке не потврђују датуме објаве, разлике у садржају или садашњу верзију.</p><p><a href="'+escape(href)+'">Упореди јануарски и мартовски запис</a></p></section>';
    }catch{return '';}
  }
  function renderExactSourceParts(options){
    const rows=options?.sources,all=options?.allSources;
    if(!Array.isArray(rows)||rows.length!==1||!Array.isArray(all))return null;
    const s=rows[0];
    if(!s||typeof s.id!=='string'||!s.id||!safeUrl(s.url)||!all.includes(s))return null;
    if(all.filter(x=>x?.id===s.id).length!==1||all.filter(x=>x?.url===s.url).length!==1)return null;
    const p=renderResultParts({...options,bibliographyVisibleIds:new Set([s.id])},true);
    return {selectedHtml:p.selectedHtml,bibliographyHtml:p.bibliographyHtml+renderInformatorVersionComparison(s,all),generalWorkspaceHtml:p.generalBefore+p.generalAfter};
  }
  function comparisonHref(ids) {
    if (!Array.isArray(ids) || ids.length !== 2 || ids.some(id => typeof id !== 'string' || !id) || ids[0] === ids[1]) return '';
    try { return '#/izvori?compare=' + encodeURIComponent(ids[0]) + '&compare=' + encodeURIComponent(ids[1]); }
    catch { return ''; }
  }
  function renderEvidenceBetween(sources,ids){
    if(!Array.isArray(ids)||ids.length!==2||ids.some(id=>typeof id!=='string'))return '';
    let m;try{m=window.DOSIJE_EVIDENCE_BETWEEN?.findBetween({fromSourceId:ids[0],toSourceId:ids[1],sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,maxDepth:3});}catch{}
    const shell=body=>'<section class="source-comparison" aria-label="Квалификовани пут између два извора"><h2>Да ли ова два извора имају документарну путању?</h2>'+body+'<p>Претрага обухвата већ квалификоване парове и највише три корака, у оба навигациона смера. Путања није оцена истинитости, независности, одговорности или исхода. Долазни корак није обрнути цитат.</p></section>';
    if(!m||m.status==='UNAVAILABLE')return shell('<p role="status">Путања није могла бити проверена: оба краја морају имати једнозначан квалификовани преглед са потребним контекстом. Метаподаци или непроверени наслови нису довољни.</p>');
    if(m.status==='SAME_SOURCE')return shell('<p>За ову проверу изаберите два различита извора.</p>');
    if(m.status==='NO_ADMITTED_PATH')return shell('<p role="status">У провереном обухвату није пронађена квалификована путања до три корака. То није доказ да документи нису повезани.</p>'+(m.searchCompleteWithinLimit===false?'<p>Достигнута је граница од 100 путања; претрага унутар три корака није потпуна.</p>':''));
    if(m.status!=='FOUND'||!Array.isArray(m.paths)||!Array.isArray(m.links)||!Array.isArray(m.nodes))return shell('<p role="status">Структура резултата није доступна; није изведена нова веза.</p>');
    const labels={article:'Чланак цитира извор',baseline:'Плански документ цитира ранији план',footnote:'Изворна фуснота','native-document':'Саопштење упућује на акт','common-act':'Заједнички наведени процесни акт, не директан цитат'};
    return shell('<p><strong>Пронађено путања у овом обухвату: '+m.paths.length+'.</strong> Најкраћа има '+escape(m.shortestNavigationSteps)+' навигационих корака, што није мера доказне снаге.</p>'+(m.searchCompleteWithinLimit===false?'<p>Достигнута је граница од 100 путања; пронађене путање нису потпун попис унутар три корака.</p>':'')+'<ol>'+m.paths.map(p=>'<li><ol>'+p.sourceIds.map((sid,i)=>{const n=m.nodes.find(n=>n.sourceId===sid),step=i?p.steps[i-1]:null,l=step?m.links.find(l=>l.id===step.linkId):null;return '<li>'+(l?'<p><strong>'+escape(labels[l.kind]||'Квалификовани пар')+'</strong> · '+escape(step.direction==='incoming-navigation'?'долазна навигација':'полазни пар')+'</p>':'')+'<a href="#/izvori?source='+escape(encodeURIComponent(sid))+'">'+escape(n?.title||sid)+'</a>'+(l?.kind==='common-act'?'<p>Заједнички акт није прегледан. Овај пар не доказује судску оцену његовог садржаја.</p>':'')+'<p>Отворите извор за тачна места, права, противконтекст и каснији статус.</p></li>';}).join('')+'</ol></li>').join('')+'</ol>');
  }

  // Resolve each selected source independently. This does not compare events or infer links.
  function comparisonBibliography(source,sources) {
    try {
      const metadata=window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA, select=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;
      if(typeof select!=='function'||!Array.isArray(metadata)||!safeUrl(source.url)||
         sources.filter(s=>s?.id===source.id||s?.url===source.url).length!==1||
         metadata.filter(r=>r?.sourceId===source.id||r?.sourceUrl===source.url).length!==1)return null;
      const result=select({sourceId:source.id,sources,metadata}), r=result?.records?.[0];
      if(result?.records?.length!==1||result.unresolvedCount!==0||result.automaticGraphFacts!==0||
         r?.sourceId!==source.id||r.sourceUrl!==source.url||r.metadataOnly!==true||r.publicNarrative!==false||
         r.publicRaw!==false||r.publicSummary!==null)return null;
      return r;
    }catch{return null;}
  }
  function comparisonDateRoles(r){
    const rows=[];
    if(!r)return rows;
    const audit=['audit-report-bibliography','post-audit-report-bibliography','performance-audit-report-bibliography'].includes(r.kind)||(r.kind==='financial-statement-audit-report-bibliography'&&r.documentStage==='FINANCIAL_STATEMENT_AUDIT_REPORT_NOT_JUDGMENT');
    const known=exactPublicationDate(r.sourceDate);
    const add=(label,date)=>rows.push([label,date]);
    if(known&&audit&&r.dateKind==='cover-document-date-not-publication')
      add('Датум на документу, не потврђена објава',r.sourceDate);
    if(audit&&r.issuerListedDateKind==='issuer-report-label-date-not-publication'&&exactPublicationDate(r.issuerListedDate))
      add('Датум извештаја у списку издавача, не потврђена објава',r.issuerListedDate);
    if(known&&r.kind==='official-act-bibliography'&&['act-date-not-verified-publication','act-date-not-gazette-publication'].includes(r.dateKind))
      add('Датум акта, не потврђена објава',r.sourceDate);
    if(known&&r.kind==='commission-proposal-bibliography'&&r.documentStage==='PROPOSAL_NOT_ADOPTED'&&r.dateKind==='document-date-not-verified-publication')
      add('Датум документа предлога, не потврђена објава или усвајање',r.sourceDate);
    if(known&&r.kind==='official-procurement-notice-bibliography'&&r.dateKind==='notice-dispatch-date-not-verified-publication')
      add('Датум отпремања обавештења, не потврђена објава',r.sourceDate);
    if(known&&r.kind==='publisher-report-webpage-bibliography'&&r.dateKind==='publisher-webpage-displayed-date-not-verified-publication')
      add('Датум приказан на страници издавача, не потврђена објава или датум извештаја',r.sourceDate);
    if(known&&['environmental-procedure-bibliography','consultation-document-bibliography'].includes(r.kind)&&r.dateKind==='website-notice-date-not-appeal-start')
      add('Датум обавештења на веб-страници, не утврђен почетак жалбеног рока',r.sourceDate);
    if(known&&r.kind==='institutional-statement'&&r.dateKind==='committee-meeting-date-not-publication-or-adoption')
      add('Датум седнице одбора, не датум објаве или усвајања акта',r.sourceDate);
    const updateMonth=issuerUpdatedMonth(r);
    if(updateMonth)add('Месец последњег ажурирања према издавачу, не датум објаве',updateMonth);
    const coverMonth=coverBibliographyMonth(r);
    if(coverMonth)add('Месец на насловној страни, не датум објаве',coverMonth);
    const statementDate=institutionalStatementDateRole(r);
    if(statementDate)add(statementDate[0]+(r.dateKind==='website-notice-date'?', не утврђен датум објаве или догађаја':''),statementDate[1]);
    return rows;
  }
  function renderComparisonDateRoles(roles){
    if(!roles.length)return 'Квалификована ознака није доступна у овом приказу.';
    return '<dl data-comparison-date-roles>'+roles.map(([label,date])=>'<dt>'+escape(label)+'</dt><dd><time datetime="'+escape(date)+'">'+escape(date)+'</time></dd>').join('')+'</dl>';
  }
  function renderTamnavaComparisonPage(sources, ids) {
    const from='source-f457e731c389284266aa', to='source-0beb0311302ee132482e';
    if (!ids.includes(from) || !ids.includes(to)) return '';
    // The source-review selector pins the relation and both source records, including
    // the page/report digests, and rejects duplicate registry records and URLs.
    const selected=window.DOSIJE_SOURCE_REVIEWS?.selectSourceReferenceContexts?.({
      sourceId:from,sources,context:window.DOSIJE_SOURCE_REVIEW_DATA
    });
    const links=selected?.links?.filter(link=>link.fromSourceId===from&&link.toSourceId===to);
    if (selected?.automaticGraphFacts!==0 || links?.length!==1) return '';
    const link=links[0], event=link.reportedEvent;
    const url=safeUrl(event?.reportSourceUrl);
    if (link.reference!=='4-00-2125/2014' ||
        link.relation!=='related-later-judicial-context-not-same-decision' ||
        event?.physicalPage!==523 || event.originalDecisionInspected!==false ||
        !url || url!==sources.find(source=>source?.id===to)?.url) return '';
    return '<p data-tamnava-comparison-page><a href="'+escape(url+'#page='+event.physicalPage)+
      '" target="_blank" rel="noopener noreferrer">Годишњи извештај, PDF стр. 523</a>. '+
      'Ово је место у годишњем извештају; изворна судска одлука није прегледана.</p>';
  }
  function renderComparison(sources, ids) {
    if (!comparisonHref(ids)) return '<p>За поређење су потребна два различита, тачна ID-ја.</p>';
    const selected = ids.map(id => sources.filter(source => source && source.id === id));
    if (selected.some(matches => matches.length !== 1)) return '<p>Један од записа није пронађен или ID није једнозначан у учитаној бази. То не значи да документ не постоји.</p>';
    const pair = selected.map(matches => matches[0]);
    const qualifications=new Map(pair.map(source=>[source,comparisonBibliography(source,sources)]));
    const dates=new Map(pair.map(source=>[source,comparisonDateRoles(qualifications.get(source))]));
    const hostedCopy=source=>{const r=qualifications.get(source);return r?.kind==='official-act-bibliography'&&r.sourceRepresentation==='editorial-hosted-act-copy';};
    const qualifiedLink=source=>{
      switch(qualifications.get(source)?.kind){
        case 'official-catalogue-bibliography': return ['Званични каталог','Отвори званични каталог'];
        case 'registry-entry-bibliography': return ['Запис у службеном регистру','Отвори запис у службеном регистру'];
        case 'publisher-report-webpage-bibliography': return ['Страница издавача','Отвори страницу издавача'];
        case 'publisher-report-document-bibliography': return ['PDF који је повезао издавач','Отвори PDF који је повезао издавач'];
        default: return null;
      }
    };
    const neutralDocument=source=>{
      const role=qualifications.get(source);
      return (source.kind==='document'&&!role)||(role?.kind==='official-act-bibliography'&&!hostedCopy(source)&&!issuerRedactedAct(role));
    };
    const needsNeutralDocumentLabel=pair.some(source=>hostedCopy(source)||issuerRedactedAct(qualifications.get(source))||neutralDocument(source)||qualifiedLink(source));
    const urls = pair.map(source => safeUrl(source.url));
    const sharedAddress = urls[0] && urls[0] === urls[1] ? '<p role="note">Оба записа воде на исту адресу извора. Два ID-ја сама по себи не доказују независност извора. Једнакост адресе не доказује да је садржај остао непромењен.</p>' : '';
    const value = input => typeof input === 'string' && input ? escape(input) : 'Није наведено';
    const rows = [
      ['ID записа', source => '<span class="source-scene-record-id" data-exact-source-id><a href="#/izvori?source=' + escape(encodeURIComponent(source.id)) + '">' + value(source.id) + '</a></span>'],
      ['Издавач', source => value(source.publisher)],
      [needsNeutralDocumentLabel?'Домен везе ка извору':'Домен адресе оригинала', source => { const url = safeUrl(source.url); return url ? '<span dir="ltr">' + escape(new URL(url).host) + '</span>' : 'Линк није доступан'; }],
      ['Декларисана врста', source => value(source.kind)],
      ['Датум објаве', source => value(source.publishedAt)],
      ...([...dates.values()].some(rows=>rows.length)?[['Библиографске ознаке датума',source=>renderComparisonDateRoles(dates.get(source))]]:[]),
      ['Датум провере', source => value(source.checkedAt)],
      ['Датум ажурирања', () => 'Није доступан у овом приказу'],
      ['Права преношења', () => 'Нису утврђена овим приказом'],
      [needsNeutralDocumentLabel?'Веза ка документу':'Оригинал', source => {
        const url=safeUrl(source.url), copy=hostedCopy(source), redacted=issuerRedactedAct(qualifications.get(source)), unknown=neutralDocument(source), link=qualifiedLink(source);
        return url?'<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+
         (copy?'Копија документа: ':redacted?'Јавна редигована верзија акта: ':link?link[0]+': ':unknown?'Веза ка документу: ':'Оригинал: ')+escape(source.title||source.id)+' (нова картица)">'+
         (copy?'Отвори копију документа':redacted?'Отвори јавну редиговану верзију акта':link?link[1]:unknown?'Отвори везу ка документу':'Отвори оригинал')+'</a>':'Линк није доступан';
      }]
    ];
    const tamnavaPage=renderTamnavaComparisonPage(sources,ids);
    // Supplemental document statements, not new graph facts or registry rows.
    const tamnavaTiming=tamnavaPage?(window.DOSIJE_TAMNAVA_CHRONOLOGY_PANEL?.renderComparison({pairIds:ids,registrySources:sources})||''):'';
    return renderEvidenceBetween(sources,ids)+'<section class="source-comparison" aria-label="Поређење два записа извора"><p>Поређење метаподатака, не оцена истинитости или независности. Датум провере није датум ажурирања, објаве или догађаја. Линк не даје дозволу за преношење садржаја.</p>' + sharedAddress + tamnavaPage + '<div class="source-comparison-scroll" tabindex="0" role="region" aria-label="Табела поређења извора"><table><caption>Два тачно изабрана записа; изворни датуми без прерачунавања временске зоне</caption><thead><tr><th scope="col">Поље</th>' + pair.map(source => '<th scope="col">' + value(source.title || source.id) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(([label, read]) => '<tr><th scope="row">' + escape(label) + '</th>' + pair.map(source => '<td>' + read(source) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></section>' + tamnavaTiming;
  }
  // Both exact IDs must occur on the same record; merging duplicate records first
  // would invent a shared reference that neither record actually declares.
  function comparisonPageHref(ids, panel, page, siblings = {}) {
    const keys=['shared','contrast0','contrast1'];
    const base=comparisonHref(ids);
    if(!base||!keys.includes(panel)||!Number.isSafeInteger(page)||page<1)return '';
    return base+keys.map(key=>{
      if(key===panel)return '&'+key+'='+page;
      const value=Object.hasOwn(siblings||{},key)?siblings[key]:null;
      return typeof value==='string'&&/^[1-9][0-9]*$/.test(value)&&Number.isSafeInteger(Number(value))?'&'+key+'='+value:'';
    }).join('');
  }
  function renderSharedRecords(sources, ids, records = [], page = null, siblings = {}) {
    const base = comparisonHref(ids);
    if (!base || ids.some(id => sources.filter(source => source && source.id === id).length !== 1)) return '';
    const shared = records.filter(record => record && Array.isArray(record.sourceIds) && ids.every(id => record.sourceIds.includes(id)));
    const entries = referenceIndex(shared, new Set([ids[0]]), records).get(ids[0]) || new Map();
    const pages = Math.max(1, Math.ceil(entries.size / 20));
    const requested = typeof page === 'string' && /^[1-9][0-9]*$/.test(page) ? Number(page) : 1;
    const current = Number.isSafeInteger(requested) ? Math.min(requested, pages) : 1;
    const shown = [];
    let offset = 0;
    for (const entry of entries.values()) {
      if (offset++ < (current - 1) * 20) continue;
      shown.push(entry);
      if (shown.length === 20) break;
    }
    const link = (number, label) => '<a href="' + escape(comparisonPageHref(ids, 'shared', number, siblings)) + '">' + label + '</a>';
    const nav = pages > 1 ? '<nav aria-label="Странице заједничких записа">' + (current > 2 ? link(1, 'Први записи') : '') + (current > 1 ? link(current - 1, 'Претходни записи') : '') + '<span>Страна ' + current + ' / ' + pages + '</span>' + (current < pages ? link(current + 1, 'Следећи записи') : '') + (current < pages - 1 ? link(pages, 'Последњи записи') : '') + '</nav>' : '';
    return '<section class="source-scene-references" aria-label="Записи који наводе оба извора"><h2>Записи који наводе оба извора (' + entries.size + ')</h2><p>Оба тачна ID-ја су наведена у истом запису учитане базе. Ово није доказ сагласности, независности извора, истинитости тврдње или одговорности учесника. Покривеност базе је делимична.</p>' + (shown.length ? '<ul>' + shown.map(item => '<li>' + (item.href ? '<a href="' + escape(item.href) + '">' + escape(item.label) + '</a>' : '<span>' + escape(item.label) + '</span>') + '</li>').join('') + '</ul><p>Приказано ' + ((current - 1) * 20 + 1) + '–' + ((current - 1) * 20 + shown.length) + ' од ' + entries.size + ' записа.</p>' : '<p>Нема заједничког записа у учитаној бази. То не доказује одсуство везе ван ње.</p>') + nav + '</section>';
  }
  function renderReferenceContrast(sources, ids, records = [], pageValues = [], siblings = {}) {
    if (!comparisonHref(ids) || ids.some(id => sources.filter(source => source && source.id === id).length !== 1)) return '';
    const groups = ids.map((id, side) => {
      const matching = records.filter(record => record && Array.isArray(record.sourceIds) && record.sourceIds.includes(id) && !record.sourceIds.includes(ids[1 - side]));
      return referenceIndex(matching, new Set([id]), records).get(id) || new Map();
    });
    const sections = groups.map((entries, side) => {
      const pages = Math.max(1, Math.ceil(entries.size / 20));
      const requested = typeof pageValues[side] === 'string' && /^[1-9][0-9]*$/.test(pageValues[side]) ? Number(pageValues[side]) : 1;
      const current = Number.isSafeInteger(requested) ? Math.min(requested, pages) : 1;
      const shown = [];
      let offset = 0;
      for (const entry of entries.values()) {
        if (offset++ < (current - 1) * 20) continue;
        shown.push(entry);
        if (shown.length === 20) break;
      }
      const link = (page, label) => '<a href="' + escape(comparisonPageHref(ids, 'contrast'+side, page, siblings)) + '">' + label + '</a>';
      const navigation = pages > 1 ? '<nav aria-label="Странице разлика за ' + (side === 0 ? 'први' : 'други') + ' извор">' + (current > 2 ? link(1, 'Први записи') : '') + (current > 1 ? link(current - 1, 'Претходни записи') : '') + '<span>Страна ' + current + ' / ' + pages + '</span>' + (current < pages ? link(current + 1, 'Следећи записи') : '') + (current < pages - 1 ? link(pages, 'Последњи записи') : '') + '</nav>' : '';
      const href = '#/izvori?source=' + encodeURIComponent(ids[side]) + '&references=1';
      return '<section><h3>Само ' + (side === 0 ? 'први' : 'други') + ' ID у списку извора (' + entries.size + ')</h3><p class="source-scene-record-id" data-exact-source-id>' + escape(ids[side]) + '</p>' + (shown.length ? '<ul>' + shown.map(item => '<li>' + (item.href ? '<a href="' + escape(item.href) + '">' + escape(item.label) + '</a>' : '<span>' + escape(item.label) + '</span>') + '</li>').join('') + '</ul><p>Приказано ' + shown.length + ' од ' + entries.size + ' записа у овом избору.</p>' : '<p>Нема таквих записа у учитаној бази.</p>') + navigation + '<a href="' + escape(href) + '">Сви записи који наводе ' + (side === 0 ? 'први' : 'други') + ' извор</a></section>';
    });
    return '<section class="source-scene-references" aria-label="Разлике у навођењу извора"><h2>Разлике у навођењу извора</h2><p>Сваки приказани запис наводи један изабрани ID, али не и други. Одсуство ID-ја није доказ да извор не подржава тврдњу. Ово није поређење текстова. Дупликати истог записа са различитим списковима извора могу се појавити у оба избора; бројеве не сабирати као јединствене записе.</p>' + sections.join('') + '</section>';
  }
  // Explicit co-citation navigation, never inferred corroboration.
  function sourceNeighbors(sources = [], sourceId, records = []) {
    const identities = new Map(), urls = new Map();
    for (const source of sources) {
      if (!source || typeof source.id !== 'string' || !source.id) continue;
      if (!identities.has(source.id)) identities.set(source.id, []);
      identities.get(source.id).push(source);
      if (typeof source.url === 'string' && source.url) urls.set(source.url, (urls.get(source.url) || 0) + 1);
    }
    const eligible = id => identities.get(id)?.length === 1 && (!identities.get(id)[0].url || urls.get(identities.get(id)[0].url) === 1);
    if (!eligible(sourceId) || !comparisonHref([sourceId, sourceId+'-probe'])) return null;
    const validRecords = referenceIndex(records, new Set([sourceId])).get(sourceId);
    if (!validRecords) return [];
    const counts = new Map();
    for (const record of records) {
      if (!record || !Array.isArray(record.sourceIds) || !record.sourceIds.includes(sourceId)) continue;
      const route = record.type === 'case' ? 'slucaj' : record.type === 'person' ? 'osoba' : 'subjekt';
      if (!validRecords.has(route + '/' + record.id)) continue;
      for (const id of new Set(record.sourceIds)) {
        if (id === sourceId || !eligible(id) || !comparisonHref([sourceId, id])) continue;
        counts.set(id, (counts.get(id) || 0) + 1);
      }
    }
    return [...counts].map(([id, count]) => ({source:identities.get(id)[0], count})).sort((a,b) => b.count-a.count || (a.source.id < b.source.id ? -1 : 1));
  }
  function renderSourceNeighbors(sources, sourceId, records = [], page = null) {
    const neighbors = sourceNeighbors(sources, sourceId, records);
    if (neighbors === null) return '';
    const {pages, current, shown} = selection({sources:neighbors, page:requestedPage(page) ?? 0});
    const link = (number, label) => '<a href="' + escape('#/izvori?source=' + encodeURIComponent(sourceId) + '&neighbors=' + number) + '">' + label + '</a>';
    const nav = pages > 1 ? '<nav aria-label="Странице заједнички наведених извора">' + (current ? link(current,'Претходни извори') : '') + '<span>Страна ' + (current+1) + ' / ' + pages + '</span>' + (current+1 < pages ? link(current+2,'Следећи извори') : '') + '</nav>' : '';
    return '<section class="source-scene-references" aria-label="Истражи заједнички наведене изворе"><h2>Истражи заједнички наведене изворе (' + neighbors.length + ')</h2><p>Пређите са овог извора на друге изворе које исти записи изричито наводе. Редослед је по броју заједничких записа, не по поузданости. Заједничко навођење није потврда тврдње, независности извора, међусобне везе или одговорности актера. Двосмислени ID-јеви и поновљене адресе су изостављени; покривеност је делимична.</p>' + (shown.length ? '<ol start="' + (current*PAGE_SIZE+1) + '">' + shown.map(({source,count}) => '<li><h3><a href="' + escape('#/izvori?source='+encodeURIComponent(source.id)) + '">' + escape(source.title || source.id) + '</a></h3><p>' + escape(source.publisher || 'Издавач није наведен') + ' · ' + escape(date(source.publishedAt)) + '</p><p>Заједничких записа: ' + count + '. <a href="' + escape(comparisonHref([sourceId,source.id])) + '">Упореди изворе и отвори заједничке записе</a></p></li>').join('') + '</ol>' : '<p>Нема једнозначних других извора у истим записима учитане базе. То није доказ да додатни извори не постоје.</p>') + nav + '</section>';
  }
  function comparisonSelection(ids = [], sources = []) {
    if(!Array.isArray(ids)||ids.length>2||new Set(ids).size!==ids.length)return [];
    return ids.flatMap(id=>{
      if(typeof id!=='string'||!id)return [];
      try{encodeURIComponent(id);}catch{return [];}
      const matches=sources.filter(source=>source?.id===id);
      return matches.length===1?matches:[];
    });
  }
  function renderComparisonSelection(ids, sources, notice = '') {
    const chosen=comparisonSelection(ids,sources),href=chosen.length===2?comparisonHref(chosen.map(source=>source.id)):'';
    return '<section class="source-comparison-selection" aria-label="Избор извора за поређење"><h2 tabindex="-1">Изабери два извора за поређење</h2><p>Користите дугмад на картицама, без преписивања ID-јева. Избор остаје док прелазите странице и филтере у овом отвореном сајту; не чува се после поновног учитавања.</p><p role="status" aria-live="polite">'+chosen.length+' / 2 извора изабрано.'+(notice?' '+escape(notice):'')+(Array.isArray(ids)&&ids.length>chosen.length?' Неки раније изабрани записи више нису једнозначни и нису укључени.':'')+'</p>'+
      (chosen.length?'<ol>'+chosen.map(source=>'<li>'+escape(source.title||source.id)+' <button type="button" data-action="source-compare-pick" data-source-id="'+escape(source.id)+'" aria-label="Уклони из поређења: '+escape(source.title||source.id)+'">Уклони</button></li>').join('')+'</ol>':'')+
      (href?'<p><a class="text-link" href="'+escape(href)+'">Упореди изабране изворе, прегледе и изричите везе</a></p>':'<p>Потребна су два различита једнозначна записа.</p>')+
      (chosen.length?'<button type="button" data-action="source-compare-clear">Очисти избор</button>':'')+
      '<p>Избор је навигација, не потврда сагласности, независности извора или одговорности.</p></section>';
  }
  function renderComparisonForm(ids = []) {
    return '<details class="source-comparison-form"' + (ids.length ? ' open' : '') + '><summary>Упореди два извора</summary><form id="source-compare-form"><p id="source-compare-help">Копирајте тачне ID-јеве са картица извора. Размаци су део ID-ја.</p><label for="source-compare-first">ID првог записа</label><input id="source-compare-first" name="first" required aria-describedby="source-compare-help source-compare-error" value="' + escape(ids[0] || '') + '"><label for="source-compare-second">ID другог записа</label><input id="source-compare-second" name="second" required aria-describedby="source-compare-help source-compare-error" value="' + escape(ids[1] || '') + '"><button type="submit">Упореди записе</button><p id="source-compare-error" role="status" aria-live="polite"></p></form></details>';
  }
  // Negative publication markers override route identity and permissive legacy flags.
  function isPublicDocumentPanelRow(row) {
    return row && typeof row === 'object' && !Array.isArray(row) &&
      ![row.private,row.isPrivate,row.withheld,row.suppressed,row.draft,row.hidden].includes(true) &&
      ![row.public,row.isPublic,row.published,row.publicAllowed,row.publicationApproved,row.eligibleForPublication].includes(false) &&
      ![row.visibility,row.reviewState,row.reviewStatus,row.publicationStatus,row.verificationStatus,row.status].some(value =>
        typeof value === 'string' &&
        /(?:^|_)(?:private|not_public|internal|draft|hidden|unpublished|unreviewed|pending|withheld|blocked|suppressed|failed|rejected|hold|lead)(?:_|$)/u.test(value.trim().toLowerCase().replace(/[ -]+/g,'_')));
  }
  function hasExactPublicDocumentCase(cases, caseKey) {
    const matches = cases.filter(row => row?.id === caseKey);
    return matches.length === 1 && isPublicDocumentPanelRow(matches[0]) &&
      (matches[0].kind == null || matches[0].kind === 'case');
  }
  function renderJadarScopeSupplementClosure(){
  const caseKey = 'jadar-environmental-assessment-scope';
  const sourceId = 'source-eda29e7efc3d72f4ae34';
  const pdf21 = 'https://www.ekologija.gov.rs/sites/default/files/inline-files/resenje%20za%20obim%20i%20sadrzaj%20jadar_0.pdf';
  const pdf24 = 'https://www.ekologija.gov.rs/sites/default/files/inline-files/Resenje%20obim%20i%20sadrzaj%20Rio%20Sava.pdf';
  const bern = 'https://rm.coe.int/files17-2023-lithium-mine-jadar-river-valley-serbia-gvt-report/1680aa9068';

  // A fragment locates a page, not a separate source. Fold transport and
  // encoding aliases when deciding whether the existing records are unique.
  function documentKey(value) {
    if (typeof value !== 'string') return null;
    try {
      const u = new URL(value);
      if (!['http:', 'https:'].includes(u.protocol)) return null;
      const port = u.port === '443' || u.port === '80' ? '' : u.port;
      return u.hostname.replace(/^www\./, '') + (port ? ':' + port : '') + '/' +
        decodeURIComponent(u.pathname).replace(/^\/+/, '').normalize('NFC');
    } catch { return null; }
  }
  function renderJadarScopeSupplement({caseId, cases, sources} = {}) {
    if (caseId !== caseKey || !Array.isArray(cases) || !Array.isArray(sources) ||
        !hasExactPublicDocumentCase(cases, caseKey) ||
        cases.some(c => c?.id === sourceId) || sources.some(s => s?.id === caseKey)) return '';
    const anchors = sources.filter(s => s?.id === sourceId);
    if (anchors.length !== 1 || !isPublicDocumentPanelRow(anchors[0]) || anchors[0].url !== pdf24) return '';
    const keys = [pdf21, pdf24, bern].map(documentKey);
    const seen = new Set(), ids = new Map();
    for (const row of sources) {
      if (typeof row?.id === 'string') ids.set(row.id, (ids.get(row.id) || 0) + 1);
    }
    for (const row of sources) {
      const key = documentKey(row?.url);
      if (!keys.includes(key)) continue;
      if (!isPublicDocumentPanelRow(row) || seen.has(key) || (row?.id && ids.get(row.id) !== 1)) return '';
      seen.add(key);
    }
    return '<section class="case-reading-map" aria-label="Јадар: поређење обима студије 2021. и 2024.">' +
      '<h3>Јадар: шта је наведено у тачки 1 два решења</h3>' +
      '<p>Оба решења Министарства наводе истог носиоца пројекта, Rio Sava Exploration. Овде се пореди шта је у тачки 1 наведено као предмет студије.</p>' +
      '<ul><li><time datetime="2021-08-18">18.8.2021.</time> · Решење 353-02-1163/2021-03. Тачка 1 наводи подземну експлоатацију, постројење за обогаћивање руде и одлагање рударске јаловине. <a href="' + pdf21 +
      '#page=1">Решење из 2021, PDF стр. 1</a>.</li>' +
      '<li><time datetime="2024-11-15">15.11.2024.</time> · Решење 002541265 2024. Тачка 1 као предмет студије одређује подземну експлоатацију. У истој тачки прерада је поменута у називу Просторног плана; назив плана није исто што и наведени предмет студије. <a href="' + pdf24 +
      '#page=1">Решење из 2024, PDF стр. 1</a>.</li></ul>' +
      '<p>У извештају достављеном Бернској конвенцији, Влада Србије преноси навод Министарства рударства и енергетике од 23.11.2022. да је Административна комисија Владе Србије <time datetime="2022-01-25">25.1.2022.</time> поништила решење из 2021. Ово је опис раније радње у извештају, а не примарни акт о поништавању. <a href="' + bern +
      '#page=39">Владин извештај, PDF стр. 39</a>.</p>' +
      '<p>Ово поређење тачке 1 не утврђује укупан обухват процене утицаја, законитост разлике, важење аката, сагласност на студију ни дозволу за експлоатацију.</p></section>';
  }
    return renderJadarScopeSupplement;
  }
  const renderJadarScopeSupplement=renderJadarScopeSupplementClosure();
  function renderNSWorksNoticeSupplementClosure(){
  const caseKey = 'novi-sad';
  const inspectedId = 'source-8c623b732eb95e5464af';
  const inspectionKey = 'media.srbija.gov.rs/medsrp/dokumenti/75 Nadstrešnica_08.011.2024.pdf';
  const march = 'https://media.srbija.gov.rs/medsrp/dokumenti/22Projekat_25.03.2022.pdf';
  const october = 'https://media.srbija.gov.rs/medsrp/dokumenti/47%20Projekat_16.10.2024.pdf';

  function documentKey(value) {
    if (typeof value !== 'string') return null;
    try {
      const raw = new URL(value);
      if (!['http:', 'https:'].includes(raw.protocol)) return null;
      const port = raw.port === '80' || raw.port === '443' ? '' : raw.port;
      return raw.hostname.replace(/^www\./, '') + (port ? ':' + port : '') + '/' +
        decodeURIComponent(raw.pathname).replace(/^\/+/, '').normalize('NFC');
    } catch { return null; }
  }
  function renderNSWorksNoticeSupplement({caseId, cases, sources, context} = {}) {
    if (caseId !== caseKey || !Array.isArray(cases) || !Array.isArray(sources) || !Array.isArray(context?.records) ||
        !hasExactPublicDocumentCase(cases, caseKey) || sources.some(s => s?.id === caseKey) ||
        cases.some(c => c?.id === inspectedId)) return '';
    // Confirm the existing sanitized inspection context without exposing the
    // carrier URL, content, or claiming these two notices are catalog-linked.
    const inspection = sources.filter(s => s?.id === inspectedId);
    const reviewed = context.records.filter(row => row?.sourceId === inspectedId);
    if (inspection.length !== 1 || reviewed.length !== 1 || !isPublicDocumentPanelRow(inspection[0]) ||
        !isPublicDocumentPanelRow(reviewed[0]) || documentKey(inspection[0].url) !== inspectionKey ||
        !inspection[0].url.startsWith('https://media.srbija.gov.rs/') || /[?#]/.test(inspection[0].url) ||
        reviewed[0].sourceUrl !== inspection[0].url || reviewed[0].sourceType !== 'construction-inspection-record' ||
        reviewed[0].automaticGraphFacts !== 0 || JSON.stringify(reviewed[0].visualReviewedPages) !== '[1,8,9]') return '';
    const locked = [march, october, inspection[0].url].map(documentKey);
    const byId = new Map(), seen = new Set();
    for (const row of sources) {
      if (typeof row?.id === 'string') byId.set(row.id, (byId.get(row.id) || 0) + 1);
    }
    for (const row of sources) {
      const key = documentKey(row?.url);
      if (!locked.includes(key)) continue;
      if (!isPublicDocumentPanelRow(row) || seen.has(key) || (row?.id && byId.get(row.id) !== 1)) return '';
      seen.add(key);
    }
    return '<section class="case-reading-map" data-procedural-track="construction-works-notice-scope" aria-label="Нови Сад: поређење потврда о пријави радова"><h2>Нови Сад: шта наводе две потврде о пријави радова</h2>' +
      '<p>Два засебна документа Министарства грађевинарства, саобраћаја и инфраструктуре из исте серије бројева предмета. Овде су упоређени само описи радова у пријавама.</p>' +
      '<ol><li><h3><time datetime="2022-03-25">25.3.2022.</time> · ROP-MSGI-27315-WA-3/2022</h3>' +
      '<p>Датум на потврди. Према индексу докумената Владе Србије, ова потврда односи се на радове на земљишту.</p><a href="' + march + '#page=1">Отвори званичну потврду из 2022, PDF стр. 1</a></li>' +
      '<li><h3><time datetime="2024-10-16">16.10.2024.</time> · ROP-MSGI-27315-WA-257/2024</h3>' +
      '<p>Датум на потврди. Опис радова изричито обухвата реконструкцију, адаптацију и доградњу станичне зграде у Новом Саду, поред засебних радова на другим деловима железничког пројекта.</p><a href="' + october + '#page=1">Отвори званичну потврду из 2024, PDF стр. 1</a></li></ol>' +
      '<p><strong>Потврда о пријави радова није употребна дозвола нити записник о примопредаји. Ови документи не утврђују стварни почетак или завршетак радова, исход поступка или одговорност.</strong></p></section>';
  }
    return renderNSWorksNoticeSupplement;
  }
  const renderNSWorksNoticeSupplement=renderNSWorksNoticeSupplementClosure();
function renderJadarProcedureDates({caseId,cases,sources}={}){
 const caseKey='jadar-environmental-assessment-scope', sourceId='source-eda29e7efc3d72f4ae34';
 const pdf='https://www.ekologija.gov.rs/sites/default/files/inline-files/Resenje%20obim%20i%20sadrzaj%20Rio%20Sava.pdf';
 const notice='https://old.ekologija.gov.rs/lat/obavestenja/procena-uticaja-na-zivotnu-sredinu/doneta-resenja-i-zakljucci/resenje-o-odredjivanje-obima-i-sadrzaja/resenje-kojim-se-nosiocu-projekta-rio-sava-exploratlon-doo-beograd-odreduje-obim-i-sadrzaj-studije-o-proceni-uticaja-na-zivotnu-sredinu';
 if(caseId!==caseKey||!Array.isArray(cases)||!Array.isArray(sources)||cases.filter(c=>c?.id===caseId).length!==1||cases.some(c=>c?.id===sourceId)||sources.some(s=>s?.id===caseId))return '';
 if(sources.filter(s=>s?.id===sourceId).length!==1||sources.filter(s=>s?.url===pdf).length!==1||sources.find(s=>s?.id===sourceId)?.url!==pdf)return '';
 const current='<section class="case-reading-map" aria-label="Јадар: датуми решења и објаве"><h3>Јадар: датуми решења и објаве</h3><ul>'
 +'<li><time datetime="2024-11-15">15.11.2024.</time> · Датум решења бр. 002541265 2024. Министарство је одредило обим и садржај будуће студије утицаја за подземну експлоатацију. <a href="'+pdf+'#page=1">Решење, стр. 1</a></li>'
 +'<li><time datetime="2024-11-21">21.11.2024.</time> · Датум објављивања <a href="'+notice+'">обавештења Министарства</a> о донетом решењу.</li></ul>'
 +'<p>У образложењу је описан ранији <a href="'+pdf+'#page=9">јавни увид у захтев за одређивање обима</a>, не јавни увид у завршену студију.</p>'
 +'<p>Одређивање обима није сагласност на студију нити дозвола за експлоатацију. Датум објаве није датум коначности решења.</p></section>';
 return current+renderJadarScopeSupplement({caseId,cases,sources});
}
function renderVectorEditorialNavigation({caseId,cases,sources,metadata}={}){
 const expectedCase='jadar-environmental-assessment-scope';
 if(caseId!==expectedCase||!Array.isArray(cases)||!Array.isArray(sources)||cases.filter(c=>c?.id===caseId).length!==1||sources.some(s=>s?.id===caseId))return '';
 const bibliography=window.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource;
 if(typeof bibliography!=='function'||!Array.isArray(metadata))return '';
 const entries=[['source-e3605f7aef57da5a2714','https://cordis.europa.eu/project/id/101058483','CORDIS / VECTOR: само библиографски запис'],['source-1561a4fc3cc4f98006ad','https://vectorproject.eu/about-the-project/work-package-2/','VECTOR WP2: само библиографски запис'],['source-0b5739f712271670b200','https://vectorproject.eu/wp-content/uploads/2025/10/Deliverable-4.5-3D-visualisation-engine.pdf','VECTOR D4.5: само библиографски запис']];
 const links=[];let held=0;
 for(const [id,url,defaultLabel] of entries){
 if(sources.filter(s=>s?.id===id).length!==1||sources.filter(s=>s?.url===url).length!==1||sources.find(s=>s?.id===id)?.url!==url||cases.some(c=>c?.id===id)){held++;continue;}
 let m;try{m=bibliography({sourceId:id,sources,metadata});}catch{held++;continue;}
 const r=m?.records?.[0];
 if(m?.automaticGraphFacts!==0||m.unresolvedCount!==0||m.records?.length!==1||r?.sourceId!==id||r.sourceUrl!==url||r.kind!=='research-project-bibliography'||r.metadataOnly!==true||r.publicNarrative!==false||r.publicRaw!==false||!['caseIds','actorIds','questionIds'].every(k=>Array.isArray(r[k])&&r[k].length===0)){held++;continue;}
 let label=defaultLabel;
 if(id===entries[0][0]){let factual;try{factual=window.DOSIJE_SOURCE_REVIEWS?.selectCordisRegisterObservations?.({sourceId:id,sources,metadata});}catch{}const f=factual?.records?.[0];if(factual?.automaticGraphFacts===0&&factual.unresolvedCount===0&&factual.records?.length===1&&f?.sourceId===id&&f.sourceUrl===url&&f.kind==='ATTRIBUTED_OFFICIAL_REGISTER_FIELDS'&&f.publicRaw===false&&f.automaticGraphFacts===0)label='VECTOR: одабрана регистарска поља (није евиденција исплата)';}
 links.push('<li><a href="#/izvori?source='+escape(encodeURIComponent(id))+'">'+escape(label)+'</a></li>');
 }
 if(!links.length)return '<section aria-label="Додатни извори за читање: VECTOR"><h3>Додатни извори за читање: VECTOR</h3><p role="status">Предложени записи нису једнозначно доступни у учитаном пакету. То не значи да извори не постоје.</p></section>';
 return '<section class="case-reading-map" aria-label="Додатни извори за читање: VECTOR"><h3>Додатни извори за читање: VECTOR</h3><p>Уреднички избор за даље читање, не сачувана референца питања нити потврда финансирања рудника, дозволе или испуњености доказног захтева.</p><ul>'+links.join('')+'</ul>'+(held?'<p role="status">Део предложених записа није једнозначно доступан; није замењен другим изворима.</p>':'')+'<p>Избор не мења референце, бројеве и статусе питања, припадност извора предмету или везе са актерима.</p></section>';
}
  function renderNSCitedActs(options){
    let r;
    try{r=window.DOSIJE_NS_KZZ_DEVELOPMENT?.selectReferences?.(options);}catch{return '';}
    if(r?.status!=='AVAILABLE_CITATION_ONLY'||r.automaticGraphFacts!==0||
       r.sourceId!=='source-c0ff79651e5526892284'||r.sourceRoute!=='#/izvori?source='+r.sourceId||
       r.locatorPage!==1||typeof r.copy!=='string'||!Array.isArray(r.citedActs)||
       r.citedActs.length!==2||r.citedActs.some(a=>a?.primary!=='NOT_INDEPENDENTLY_REVIEWED'))return '';
    return `<details class="source-review" data-procedural-references="CITATION_ONLY" data-cited-primary-status="NOT_INDEPENDENTLY_REVIEWED"><summary>Који су ранији акти наведени у саопштењу?</summary><p lang="sr-Latn">${escape(r.copy)}</p></details>`;
  }
  function renderNSProceduralNotice({caseId,cases,sources,context}={}){
    if(caseId!=='novi-sad')return '';
    let m;try{m=window.DOSIJE_NS_KZZ_DEVELOPMENT?.select({caseId,cases,sources,context});}catch{return '';}
    const labels={
      HIGHER_COURT_FILES_DELIVERED_AS_REPORTED:'Достављање списа Вишег суда, према саопштењу',
      APPEAL_COURT_FILES_DELIVERED_AS_REPORTED:'Достављање списа Апелационог суда, према саопштењу',
      DATED_COURT_NOTICE:'Датум на саопштењу суда'
    };
    if(m?.status!=='AVAILABLE_REVIEWED_PROCEDURAL_NOTICE'||m.caseId!==caseId||
       m.scope!=='SUPREME_COURT_KZZ_1262_26_DATED_PROCEDURAL_NOTICE_ONLY'||
       m.automaticGraphFacts!==0||m.ruling!=='NOT_ESTABLISHED_BY_REVIEWED_NOTICE'||
       m.currentStatus!=='NOT_ESTABLISHED'||m.sourceId!=='source-c0ff79651e5526892284'||
       m.sourceRoute!=='#/izvori?source='+encodeURIComponent(m.sourceId)||
       m.noticeDateKind!=='DATE_ON_COURT_NOTICE'||JSON.stringify(m.locatorPages)!=='[1]'||
       !Array.isArray(m.observations)||m.observations.map(o=>o.phase).join()!==Object.keys(labels).join())return '';
    return `<section class="case-reading-map" data-procedural-track="supreme-court-kzz-1262-26" aria-label="Саопштење Врховног суда"><h2>Кзз 1262/26: шта је саопштио Врховни суд</h2><ol>${m.observations.map(o=>`<li><h3>${escape(labels[o.phase])}</h3><p><time datetime="${escape(o.date)}">${escape(o.date)}</time> · ${escape(o.summary)}</p></li>`).join('')}</ol><p><strong>Прегледано саопштење није одлука о захтевима, не утврђује кривицу и не потврђује стање после 2. новембра 2026.</strong></p><a href="${escape(m.sourceRoute)}">Отвори преглед извора · физичка страна 1</a>${renderNSCitedActs({caseId,cases,sources,context})}</section>`;
  }
  function renderNSWorksNoticeComparison({caseId,cases,sources,context}={}){
    if(caseId!=='novi-sad')return '';
    return renderNSWorksNoticeSupplement({caseId,cases,sources,context});
  }
  function renderNSAdministrativeDevelopments(options={}){
    return renderNSAdministrativeSequence(options)+renderNSWorksNoticeComparison(options);
  }
  function renderNSAdministrativeSequence({caseId,cases,sources,context}={}){
    if(caseId!=='novi-sad')return '';
    let m;try{m=window.DOSIJE_NS_ADMIN_DEVELOPMENTS?.select({caseId,cases,sources,context});}catch{return '';}
    const labels={WRITTEN_INSPECTION_CLOSURE_DECISION:'Датум писаног решења',APPEAL_DOCUMENT:'Датум на документу жалбе'};
    if(m?.status!=='AVAILABLE_REVIEWED_ADMINISTRATIVE_SEQUENCE'||m.caseId!==caseId||
       m.scope!=='ADMINISTRATIVE_CONSTRUCTION_SITE_CLOSURE_ONLY'||m.automaticGraphFacts!==0||
       m.appealOutcome!=='UNKNOWN'||m.currentStatus!=='NOT_ESTABLISHED'||
       !Array.isArray(m.events)||m.events.map(e=>e.phase).join()!==Object.keys(labels).join()||
       m.events.some(e=>e.sourceRoute!=='#/izvori?source='+encodeURIComponent(e.sourceId)))return '';
    return `<section class="case-reading-map" data-procedural-track="administrative-site-closure" aria-label="Управни документи о затварању градилишта"><h2>Решење о затварању градилишта → документ жалбе</h2><p><strong>Засебан управни поступак, не затварање кривичног предмета.</strong></p><p>${escape(m.proceeding.authorityLabel)} · ознака акта: ${escape(m.proceeding.actReference)}</p><ol>${m.events.map(e=>`<li><h3>${escape(e.label)}</h3><p>${escape(labels[e.phase])}: <time datetime="${escape(e.date)}">${escape(e.date)}</time>.</p><p>${escape(e.summary)}</p><a href="${escape(e.sourceRoute)}">Отвори преглед извора · физичке стране ${e.locatorPages.map(p=>escape(p)).join(', ')}</a></li>`).join('')}</ol><p><strong>У ова два прегледана документа није утврђена одлука о жалби.</strong></p></section>`;
  }
  function renderAzotaraAppealNotice({caseId,cases,sources}={}){
    if(caseId!=='azotara-fertilizer-sales')return '';
    let r;try{r=window.DOSIJE_AZOTARA_APPEAL_NOTICE?.select({caseId,cases,sources});}catch{return '';}
    if(r?.status!=='AVAILABLE_ATTRIBUTED_PARTIAL_DISPOSITION'||r.scope!=='ATTRIBUTED_PARTIAL_APPELLATE_DISPOSITION_NOTICE_ONLY'||
       r.automaticGraphFacts!==0||r.closedGaps!==0||r.currentStatus!=='NOT_ESTABLISHED'||
       r.sourceId!=='s-b26b63014'||r.sourceRoute!=='#/izvori?source='+r.sourceId||
       r.noticeDateKind!=='NOTICE_HEADING_DATE'||r.earlierReference?.review!=='NOT_INDEPENDENTLY_REVIEWED'||
       !Array.isArray(r.parts)||r.parts.length!==3||typeof r.summary!=='string')return '';
    return `<section class="case-reading-map" data-procedural-track="azotara-partial-appeal" data-source-role="ATTRIBUTED_COURT_NOTICE_NOT_JUDGMENT_ORIGINAL" aria-label="Шта је потврђено, а шта враћено на поновно суђење"><h2>Азотара: шта је потврђено, а шта враћено на поновно суђење</h2><p>${escape(r.summary)}</p><p>Објава упућује на првостепену пресуду ${escape(r.earlierReference.number)} од <time datetime="${escape(r.earlierReference.decisionDate)}">${escape(r.earlierReference.decisionDate)}</time>. Прегледана је објава суда, не изворни текст пресуде.</p><p><strong>Историјски наслов, сажетак или ознака исхода нису потврда садашњег стања целог предмета. Каснији исход поновног суђења није утврђен овим прегледом.</strong></p><a href="${escape(r.sourceRoute)}">Отвори извор · објава од 6. маја 2026, одељак „Другостепена одлука“</a></section>`;
  }
  function renderJovanovicEditorialReading({caseId,cases,sources,metadata}={}){
    if(caseId!=='attack-milan-jovanovic')return '';
    let m, prior;
    const selector=window.DOSIJE_JOVANOVIC_EDITORIAL_READING, options={caseId,cases,sources,metadata};
    try{m=selector?.select(options);}catch{return '';}
    if(m?.status!=='AVAILABLE_QUALIFIED_EXTRAORDINARY_REMEDY_JUDGMENT'||m.association!=='EDITORIAL_READING_SUGGESTION_NOT_CANONICAL_MEMBERSHIP'||
       m.caseId!==caseId||m.sourceId!=='source-a0ea21d2a5a8edf974bf'||m.sourceRoute!=='#/izvori?source='+m.sourceId||
       m.docket!=='Кзз 1043/2024'||m.decisionDate!=='2025-01-28'||m.websitePublicationDate!==null||
       m.locatorPage!==1||m.automaticGraphFacts!==0||m.finality!=='NOT_INFERRED'||m.execution!=='NOT_ESTABLISHED'||
       m.currentStatus!=='NOT_ESTABLISHED'||typeof m.summary!=='string'||
       !Array.isArray(m.observations)||m.observations.map(o=>o.kind).join()!=='SPECIFIED_GROUNDS_REJECTED_AS_UNFOUNDED,REMAINDER_DISMISSED')return '';
    try{prior=selector?.selectHistoricalNotice(options);}catch{}
    const related=prior?.status==='AVAILABLE_ISSUING_COURT_NOTICE_FOR_CITED_ACT'&&prior.scope==='ADDITIONAL_NOTICE_NOT_EARLIER_JUDGMENT'&&
       prior.automaticGraphFacts===0&&prior.originalIndependentlyReviewed===false&&prior.sourceId==='s-e5899b0f4'&&prior.sourceRoute==='#/izvori?source=s-e5899b0f4'?
       `<p data-editorial-history="NOTICE_NOT_JUDGMENT"><a href="${escape(prior.sourceRoute)}">Ранија објава Апелационог суда од 26. априла 2024.</a> Наводи исти акт Кж1 1178/23 од 9. априла 2024. Није изворни текст те пресуде.</p>`:'';
    return `<section class="case-reading-map" data-procedural-track="jovanovic-kzz-1043-2024" data-association="EDITORIAL_READING_SUGGESTION_NOT_CANONICAL_MEMBERSHIP" aria-label="Уреднички предлог за читање одлуке"><h2>Предлог за читање: Кзз 1043/2024</h2><p>Уреднички предлог заснован на тачним историјским референцама. Не мења сачуване изворе или статус предмета.</p><p>Датум одлуке: <time datetime="2025-01-28">28. јануар 2025.</time> Датум објаве није потврђен.</p><p>${escape(m.summary)}</p><p>Ово није нова осуда или нова казна и не утврђује садашње стање. Раније пресуде наведене у одлуци нису засебно прегледане.</p><a href="${escape(m.sourceRoute)}">Отвори запис пресуде · физичка страна 1 званичног PDF-а, изрека</a>${related}</section>`;
  }
  function caseEventReferenceHref(caseId,eventIndex,datasetRevision){
    const pin=typeof datasetRevision==='string'&&/^[a-f0-9]{64}$/.test(datasetRevision)?'&event-revision='+datasetRevision:'';
    return '#/slucaj/'+encodeURIComponent(caseId)+'?source-reference=encoded&dogadjaj='+eventIndex+pin;
  }
  function versionedCaseEventReferenceHref(caseId,eventIndex,datasetRevision){
    if(typeof caseId!=='string'||!caseId||caseId.trim()!==caseId||!Number.isSafeInteger(eventIndex)||eventIndex<0||
       typeof datasetRevision!=='string'||!/^[a-f0-9]{64}$/.test(datasetRevision))return '';
    try{return caseEventReferenceHref(caseId,eventIndex,datasetRevision);}catch{return '';}
  }
  function sourceEventReferences({sourceId,sources,cases,caseIndex,datasetRevision}={}){
    const out={available:false,entries:[],partial:false};
    const usable=id=>{try{return typeof id==='string'&&!!id&&id.trim()===id&&!!encodeURIComponent(id);}catch{return false;}};
    if(!usable(sourceId)||!Array.isArray(sources)||!Array.isArray(cases)||typeof caseIndex?.get!=='function')return out;
    const matches=sources.filter(s=>s?.id===sourceId);if(matches.length!==1)return out;
    const url=safeUrl(matches[0].url);if(!url||sources.filter(s=>safeUrl(s?.url)===url).length!==1)return out;
    out.available=true;
    const caseIds=new Map();for(const c of cases)if(usable(c?.id))caseIds.set(c.id,(caseIds.get(c.id)||0)+1);
    for(const c of cases){
      if(!usable(c?.id)||caseIds.get(c.id)!==1||caseIndex.get(c.id)!==c||!Array.isArray(c.events)){out.partial=true;continue;}
      for(let eventIndex=0;eventIndex<c.events.length;eventIndex++){
        const event=c.events[eventIndex];
        if(!Array.isArray(event?.sourceIds)){out.partial=true;continue;}
        if(event.sourceIds.some(id=>!usable(id)))out.partial=true;
        if(!event.sourceIds.includes(sourceId))continue;
        out.entries.push({caseId:c.id,caseTitle:typeof c.title==='string'&&c.title.trim()?c.title:c.id,eventIndex,
          recordedDate:exactPublicationDate(event.date)?event.date:null,href:caseEventReferenceHref(c.id,eventIndex,datasetRevision)});
      }
    }
    return out;
  }
  function renderSourceEventReferences(options){
    const m=sourceEventReferences(options);if(!m.available||!m.entries.length)return '';
    const rows=m.entries.map(e=>'<li><strong>'+escape(e.caseTitle)+'</strong><p>Запис '+(e.eventIndex+1)+' · '+(e.recordedDate?'Датум у запису: <time datetime="'+escape(e.recordedDate)+'">'+escape(e.recordedDate)+'</time>':'Тачан датум у запису није утврђен')+'</p><a href="'+escape(e.href)+'" aria-label="'+escape('Отвори запис '+(e.eventIndex+1)+' у временској линији: '+e.caseTitle)+'">Отвори запис у временској линији</a></li>').join('');
    return '<details class="source-scene-event-references"><summary>Записи временске линије који изричито наводе овај извор ('+(m.partial?'приказано: '+m.entries.length+'; обухват непотпун':m.entries.length)+')</summary><p>Приказана су разрешена навођења у учитаним записима, не потврда њихових тврдњи, исхода или одговорности. Датум је преузет из записа, не независно утврђен датум догађаја или објаве.</p>'+(m.partial?'<p>Део записа није могао бити проверен; потпун број навођења није утврђен.</p>':'')+'<ul>'+rows+'</ul></details>';
  }
  function compareSourceEventReferences({sourceIds,sources,cases,caseIndex,datasetRevision}={}){
    const out={available:false,partial:false,heldSelectedOccurrence:false,groups:[{count:0,entries:[]},{count:0,entries:[]},{count:0,entries:[]}]};
    const usable=id=>{try{return typeof id==='string'&&!!id&&id.trim()===id&&!!encodeURIComponent(id);}catch{return false;}};
    if(!comparisonHref(sourceIds)||!sourceIds.every(usable)||!Array.isArray(sources)||!Array.isArray(cases)||typeof caseIndex?.get!=='function')return out;
    const [a,b]=sourceIds,rows=[[],[]];
    for(const row of sources){if(row?.id===a)rows[0].push(row);else if(row?.id===b)rows[1].push(row);}
    if(rows.some(group=>group.length!==1))return out;
    const urls=rows.map(group=>safeUrl(group[0].url));
    if(!urls[0]||!urls[1]||urls[0]===urls[1])return out;
    const counts=[0,0];
    for(const row of sources){const address=safeUrl(row?.url);if(address===urls[0])counts[0]++;else if(address===urls[1])counts[1]++;}
    if(counts.some(n=>n!==1))return out;
    out.available=true;
    const caseIds=new Map();
    for(const c of cases)if(usable(c?.id))caseIds.set(c.id,(caseIds.get(c.id)||0)+1);
    for(const c of cases){
      if(!usable(c?.id)||caseIds.get(c.id)!==1||caseIndex.get(c.id)!==c||!Array.isArray(c.events)){
        out.partial=true;
        if(Array.isArray(c?.events)&&c.events.some(event=>Array.isArray(event?.sourceIds)&&event.sourceIds.some(id=>id===a||id===b)))out.heldSelectedOccurrence=true;
        continue;
      }
      for(let eventIndex=0;eventIndex<c.events.length;eventIndex++){
        const event=c.events[eventIndex],refs=event?.sourceIds;
        if(!Array.isArray(refs)){out.partial=true;continue;}
        let first=false,second=false,malformed=false;
        for(const id of refs){if(!usable(id)){malformed=true;continue;}if(id===a)first=true;else if(id===b)second=true;}
        if(malformed){out.partial=true;if(first||second)out.heldSelectedOccurrence=true;continue;}
        if(!first&&!second)continue;
        const group=out.groups[first&&second?0:first?1:2];group.count++;
        if(group.entries.length>=20)continue;
        group.entries.push({
          caseTitle:typeof c.title==='string'&&c.title.trim()?c.title:c.id,
          eventIndex,recordedDate:exactPublicationDate(event.date)?event.date:null,
          href:caseEventReferenceHref(c.id,eventIndex,datasetRevision)
        });
      }
    }
    return out;
  }
  function renderComparisonEventReferences(options){
    const model=compareSourceEventReferences(options);
    if(!model.available)return '';
    if(!model.groups.some(group=>group.count))return model.heldSelectedOccurrence
      ? '<details class="source-comparison-event-references"><summary>Навођења у записима временске линије: провера није потпуна</summary><p>Најмање једно изричито навођење изабраног извора није могло бити приказано због неусклађеног записа. Потпун број навођења није утврђен.</p></details>'
      : '';
    const labels=['Оба ID-ја у овом запису','Само први ID у овом запису','Само други ID у овом запису'];
    const groups=model.groups.map(({count,entries},index)=>'<section><h3>'+labels[index]+' ('+count+')</h3>'+(count?'<ul>'+entries.map(e=>'<li><strong>'+escape(e.caseTitle)+'</strong><p>Запис '+(e.eventIndex+1)+(e.recordedDate?' · Датум у запису: <time datetime="'+escape(e.recordedDate)+'">'+escape(e.recordedDate)+'</time>':' · Тачан датум у запису није утврђен')+'</p><a href="'+escape(e.href)+'" aria-label="'+escape('Отвори запис '+(e.eventIndex+1)+' у временској линији: '+e.caseTitle)+'">Отвори запис у временској линији</a></li>').join('')+'</ul>'+(entries.length<count?'<p>Приказано '+entries.length+' од '+count+' разрешених навођења у овој групи.</p>':''):'')+'</section>').join('');
    return '<details class="source-comparison-event-references"><summary>Навођења у записима временске линије</summary><p>Ово су само изричито наведени ID-јеви у појединачним записима, не потврда тврдњи, исхода или независности извора. Датум у запису није независно утврђен датум догађаја или објаве.</p>'+(model.partial?'<p>Део записа није могао бити проверен; потпун број навођења није утврђен.</p>':'')+groups+'</details>';
  }
  window.DOSIJE_SOURCES_SCENE = Object.freeze({versionedCaseEventReferenceHref,sourceEventReferences,renderSourceEventReferences,compareSourceEventReferences,renderComparisonEventReferences,renderExactSourceParts,renderJovanovicEditorialReading,renderAzotaraAppealNotice,renderNSProceduralNotice,renderNSAdministrativeDevelopments,renderNSWorksNoticeComparison,renderJadarProcedureDates,renderVectorEditorialNavigation,renderQuestionContextSuggestions,renderCaseReadingMap,renderSourceSavedQuestions,renderCaseChecklist,renderScopedCaseChecklist,renderEvidenceBetween,renderDeskDateLanes,renderInvestigationDesk,renderScopedArchiveBibliography,renderScientificBibliography,renderInstitutionalBibliography,renderStatementBibliography,renderBriefingBibliography,renderResearchProjectBibliography,renderProjectBibliography,renderEventBibliography,evidenceAvailability,renderEvidenceAvailability,renderRestrictedBibliography,renderBibliographicDirectory,comparisonSelection, renderComparisonSelection, orderSources, sourceOrderHref,sourceSearchHref,sourceBibliographyHref,renderSourceBibliographyControl, renderPublicationOrder, sourceNeighbors, renderSourceNeighbors, renderResults, selection, referenceIndex, filterSources, requestedPage, comparisonHref, renderComparison, renderComparisonForm, renderSharedRecords, renderReferenceContrast, sourceScope, scopeSources, renderSourceScope, selectOfficialActBibliographyScope, publicationRangeHref, renderPublicationRange, exactPublicationDate});
})();





