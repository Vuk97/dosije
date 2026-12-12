// Explicitly scoped documentary follow-up. Not a matter status, chronology or graph primitive.
((w)=>{
 'use strict';
 const pairs=Object.freeze({
  B92:Object.freeze({historyId:'s-245f6e3ce',laterId:'source-3e32632b01a50618f54c',historyRole:'ECHR_JUDGMENT',laterRole:'EXECUTION_SUPERVISION_RESOLUTION'}),
  DRI:Object.freeze({historyId:'source-e4523545da96c579c2b2',laterId:'source-b96c8a3c5a33ab7384e0',historyRole:'PERFORMANCE_AUDIT_REPORT',laterRole:'POST_AUDIT_REPORT'}),
  AERS:Object.freeze({historyId:'source-e2e2f47278a0b29f26ba',laterId:'source-e0f36702ef27e0e76fcb',historyRole:'SECRETARIAT_OPINION',laterRole:'REGULATOR_DECISION'})
 });
 const href=id=>'#/izvori?source='+encodeURIComponent(id);
 const own=(x,key)=>Object.getOwnPropertyDescriptor(x??{},key)?.value;
 const one=(sources,id)=>sources.filter(row=>own(row,'id')===id).length===1;
 function verify(key,p,sources,metadata,context){
  const common={sourceId:p.laterId,sources,metadata};
  let result;
  if(key==='B92'){
   const owner=w.DOSIJE_B92_EXECUTION_RESOLUTION_SOURCE;
   result=owner?.selectJudgmentReference?.(common);
   const target=own(result,'target');
   if(own(result,'status')!=='AVAILABLE_OUTGOING_EXACT_ACT_REFERENCE'||own(result,'kind')!=='EXECUTION_SUPERVISION_RESOLUTION_REFERENCES_EXACT_ECHR_JUDGMENT'||own(result,'sourceId')!==p.laterId||
     own(target,'sourceId')!==p.historyId||own(target,'sourceRoute')!==href(p.historyId)||own(target,'role')!==p.historyRole||
     own(result,'application')!=='67369/16'||own(result,'closedGaps')!==0||own(result,'automaticGraphFacts')!==0)return null;
   let outcome;try{outcome=owner?.selectForExactSource?.(common);}catch{}
   if(own(outcome,'sourceId')!==p.laterId||own(outcome,'status')!=='AVAILABLE_EXECUTION_SUPERVISION_CLOSURE_ONLY'||
     own(outcome,'scope')!=='COMMITTEE_OF_MINISTERS_EXECUTION_SUPERVISION_ONLY'||own(outcome,'instrument')!=='CM/ResDH(2024)399'||
     own(outcome,'application')!=='67369/16'||own(outcome,'legalBasis')!=='ARTICLE_46_2'||
     own(outcome,'executionExamination')!=='CLOSED_BY_THIS_RESOLUTION'||own(outcome,'closedGaps')!==0||own(outcome,'automaticGraphFacts')!==0){
    return 'DOCUMENTED_REFERENCE_ONLY_OUTCOME_NOT_ESTABLISHED';
   }
   return 'EXECUTION_SUPERVISION_CLOSED_BY_RESOLUTION_ONLY';
  }
  if(key==='DRI'){
   result=w.DOSIJE_DRI_POST_AUDIT_CITATION?.selectForExactSource?.(common);
   if(own(result,'status')!=='AVAILABLE_OUTGOING_DRI_POST_AUDIT_REFERENCE'||own(result,'kind')!=='DRI_POST_AUDIT_CITES_BELGRADE_PERFORMANCE_AUDIT'||
      own(result,'relationScope')!=='OUTGOING_SOURCE_NAVIGATION_ONLY'||own(own(result,'sourceLocator'),'physicalPdfPage')!==4||
      own(own(result,'targetLocator'),'physicalPdfPage')!==1||own(own(result,'referenceMatch'),'documentIdentifier')!=='400-488/2023-07/43')return null;
  }else{
   result=w.DOSIJE_AERS_OPINION_REFERENCE?.selectForExactSource?.({...common,context});
   if(own(result,'status')!=='AVAILABLE_SOURCE_REFERENCE'||own(result,'kind')!=='AERS_DECISION_CITES_SECRETARIAT_OPINION_READING_ONLY'||
      own(result,'opinionIdentifier')!=='3/24'||own(result,'ownershipOrCurrentStatusEstablished')!==false)return null;
   const loc=own(result,'decisionLocators');
   if(!Array.isArray(loc)||loc.length!==2||own(loc[0],'physicalPdfPage')!==12||own(loc[1],'physicalPdfPage')!==22)return null;
  }
  if(own(result,'sourceId')!==p.laterId||own(result,'targetId')!==p.historyId||own(result,'targetRoute')!==href(p.historyId)||own(result,'automaticGraphFacts')!==0)return null;
  return 'DOCUMENTED_REFERENCE_ONLY_OUTCOME_NOT_ESTABLISHED';
 }
 function select({requested=false,sources,metadata,context}={}){
  if(requested!==true)return null;
  const rows=[];
  for(const [lane,p] of Object.entries(pairs)){
   let outcome=null;
   try{if(Array.isArray(sources)&&Array.isArray(metadata)&&one(sources,p.historyId)&&one(sources,p.laterId))outcome=verify(lane,p,sources,metadata,context);}catch{}
   if(!outcome){rows.push(Object.freeze({lane,status:'QUALIFICATION_UNRESOLVED'}));continue;}
   rows.push(Object.freeze({lane,status:'QUALIFIED_READING_PAIR',historyRole:p.historyRole,laterRole:p.laterRole,historyHref:href(p.historyId),laterHref:href(p.laterId),outcome}));
  }
  return Object.freeze({scope:'SELECTED_QUALIFIED_DOCUMENTARY_FOLLOWUP_ONLY',rows:Object.freeze(rows),automaticGraphFacts:0});
 }
 const labels=Object.freeze({B92:'Пресуда ЕСЉП и надзор над извршењем',DRI:'Ревизија информационог система градског превоза и послеревизиони извештај ДРИ',AERS:'Мишљење Секретаријата и одлука АЕРС-а'});
 const locators=Object.freeze({B92:'Представка 67369/16, резолуција CM/ResDH(2024)399.',DRI:'Упућивање: физичка страна 4 послеревизионог извештаја; насловна страна ранијег извештаја.',AERS:'Упућивање: физичке стране 12 и 22 одлуке; мишљење 3/24.'});
 const roles=Object.freeze({
  ECHR_JUDGMENT:'Пресуда ЕСЉП',EXECUTION_SUPERVISION_RESOLUTION:'Резолуција Комитета министара',
  PERFORMANCE_AUDIT_REPORT:'Извештај о ревизији',POST_AUDIT_REPORT:'Послеревизиони извештај',
  SECRETARIAT_OPINION:'Мишљење Секретаријата',REGULATOR_DECISION:'Одлука АЕРС-а'
 });
 const noSources=Object.freeze([]);
 const step=(label,state,limit,sources=noSources)=>Object.freeze({label,state,limit,sources});
 const endpoint=(label,href,locator)=>Object.freeze([Object.freeze({label,href,locator})]);
 const card=(id,title,steps)=>Object.freeze({id,title,steps:Object.freeze(steps)});
 const pending='Изабрани извор или његов обухват није једнозначно потврђен.';
 const unknown='Ово није доказ да документ или исход не постоји.';
 function make(id,title,valid,rows,gap,next){
  return card(id,title,[...rows.map(([label,state,limit,sources])=>valid?step(label,state,limit,sources):step(label,'held',pending)),
   valid?step(gap[0],'open',gap[1]):step(gap[0],'held',unknown),step('Шта проверити даље','next',next)]);
 }
 const internal=(id,label,locator)=>endpoint(label,href(id),locator);
 const permit=Object.freeze({amendment:'source-a10b82db1f3d72396346',original:'source-279c96e869c6ad8291fd'});
 function permitChain({sources,context,metadata}){
  let ok=false;
  try{
   const m=w.DOSIJE_SOURCE_REVIEWS?.selectNSAmendmentReferences?.({sourceId:permit.amendment,sources,context,metadata,relations:w.DOSIJE_NS_AMENDMENT_REFERENCES});
   const l=m?.links?.[0],a=l?.sourceReference,b=l?.targetReference;
   ok=m?.automaticGraphFacts===0&&m.links.length===1&&l.automaticGraphFacts===0&&l.direction==='outgoing-reference'&&l.kind==='AMENDMENT_EXPLICITLY_IDENTIFIES_ORIGINAL_PERMIT'&&l.sourceId===permit.amendment&&l.targetSourceId===permit.original&&l.targetScope==='BIBLIOGRAPHIC_IDENTIFICATION_ONLY'&&
    a.actNumber==='351-02-03509/2022-07'&&a.rop==='ROP-MSGI-27315-CPAH-13/2022'&&a.physicalPage===1&&b.actNumber==='351-02-03590/2021-07'&&b.rop==='ROP-MSGI-27315-CPI-2/2021'&&b.physicalPage===1;
  }catch{}
  return make('NS_PERMIT_AMENDMENT','Нови Сад–Суботица: измена дозволе за седам надвожњака',ok,[
   ['Ранија дозвола','reported','Само библиографска идентификација, не јавни преглед тела акта.',internal(permit.original,'Библиографски запис','351-02-03590/2021-07 · ROP-MSGI-27315-CPI-2/2021')],
   ['Измена наводи ранији акт','verified','Референца је утврђена. Измена обухвата седам надвожњака, не станичну надстрешницу.',internal(permit.amendment,'Преглед измене','Физичка страна PDF-а 1')]
  ],['Изведени радови и исход','Грађевинска дозвола не потврђује извођење, технички пријем, употребну дозволу или безбедност.'],'Тражити документацију о изведеним радовима и записник о прегледу за тачан надвожњак.');
 }
 const jadarId='source-45914b1a34dd9b7237f6',jadarUrl='https://www.ombudsman.europa.eu/en/recommendation/en/236378';
 function jadarChain({sources,context}){
  let ok=false;
  try{
   const s=sources.filter(x=>x.id===jadarId||x.url===jadarUrl),owner=w.DOSIJE_SOURCE_REVIEWS,caution=w.DOSIJE_SOURCE_SCOPE_CAUTION;
   if(s.length===1&&s[0].id===jadarId&&s[0].url===jadarUrl&&typeof caution?.lookup==='function'&&!caution.lookup(s[0])){
    const m=owner?.selectForSource?.({sourceId:jadarId,sources,context}),r=m?.records?.[0];
    ok=m?.automaticGraphFacts===0&&m.unresolvedCount===0&&m.records.length===1&&r.automaticGraphFacts===0&&r.sourceId===jadarId&&r.sourceUrl===jadarUrl&&r.matchedSource.id===jadarId&&r.matchedSource.url===jadarUrl&&r.sourceType==='ombudsman-recommendation-review'&&r.sourceFormat==='official-markdown'&&r.rawSha256==='80fcc5f5d69e84cbb55ba9ed244ca6638d0785a6f16bb318573adf24b2a1eccb'&&r.sourceDate==='2026-11-05'&&r.dateKind==='recommendation'&&
    [[5,'51fda267b380765a008778c6676425fd7315ee116be084de9880df843f725a89'],[63,'fc380e7c525ccee1af939ccc9c46986fdefae2c7faabebb33fc717c9618772fb']].every(([n,h])=>r.reviewedParagraphs.includes(n)&&r.locators.filter(l=>l.paragraph===n&&l.paragraphSha256===h).length===1);
   }
  }catch{}
  return make('JADAR_ACCESS_RECOMMENDATION','Јадар: приступ пријави и пратећим документима',ok,[
   ['Претходно одбијање приступа','reported','По препоруци; засебни акт Комисије није овде проверен.',internal(jadarId,'Препорука Европског омбудсмана','Прегледани пасус 5 · контекст')],
   ['Препорука да се приступ поново размотри','verified','Издавање препоруке није одобрени приступ. Јулски поступак за један документ је засебан.',internal(jadarId,'Препорука Европског омбудсмана','Прегледани пасус 63')]
  ],['Одговор и приступ','Рок за мишљење 5. фебруар 2027. није доказ одговора, приступа или исхода рударског поступка.'],'Тражити мишљење Комисије које се позива на ову препоруку и посебан запис о стварно одобреном приступу.');
 }
 const finance=Object.freeze({committee:'source-eaaee6a53c83468134ab',adopted:'source-581c506d0c13fc8a75b5',old:'source-4a92b4249c15d1848e6e'});
 function financeChain({sources,metadata}){
  let ok=false;
  try{
   const o=w.DOSIJE_TIRSOVA_AGREEMENT_REFERENCE;
   const a=o?.selectCommitteeToAdoptedLaw?.({sourceId:finance.committee,sources,metadata}),b=o?.selectForExactSource?.({sourceId:finance.adopted,sources,metadata});
   ok=a?.status==='AVAILABLE_COMMITTEE_TO_ADOPTED_LAW_READING'&&a.kind==='COMMITTEE_TO_ADOPTED_LAW_SAME_NAMED_AGREEMENT_ONLY'&&a.agreementLabel==='LD 2009 ADD 1 (2025)'&&a.committeeItem===41&&a.committeeMeetingDate==='2025-11-24'&&a.lawAdoptionDate==='2025-12-03'&&a.sourceId===finance.committee&&a.targetId===finance.adopted&&a.targetRoute===href(finance.adopted)&&a.proposalTextIdentityVerified===false&&a.directCitationEstablished===false&&a.automaticGraphFacts===0&&
    b?.status==='AVAILABLE_EXACT_AGREEMENT_REFERENCE'&&b.kind==='RECITAL_NAMES_AGREEMENT_IDENTIFIED_IN_EARLIER_RATIFICATION_LAW'&&b.relationScope==='OUTGOING_SOURCE_READING_ONLY'&&b.sourceId===finance.adopted&&b.targetId===finance.old&&b.targetRoute===href(finance.old)&&b.citationLocator.physicalPage===5&&b.citationLocator.section==='Preambula, tačka A'&&b.targetLocator.physicalPage===1&&b.citedDateRole==='AGREEMENT_DATE_AS_STATED_IN_ADDENDUM_PREAMBLE'&&b.lawDateRole==='PARLIAMENT_REGISTRY_ADOPTION_NOT_PUBLICATION'&&b.automaticGraphFacts===0;
  }catch{}
  return make('TIRSOVA_FINANCING_ADOPTION','Тиршова 2: од обавештења одбора до усвојеног закона',ok,[
   ['Обавештење о седници одбора','reported','Тачка 41 наводи LD 2009 ADD 1 (2025); истоветност текста није утврђена.',internal(finance.committee,'Обавештење Народне скупштине','Тачка 41 · 24.11.2025.')],
   ['Усвајање у регистру','verified','Датум усвајања, не објаве. Додатак наводи ранији споразум.',Object.freeze([...internal(finance.adopted,'Библиографски запис усвојеног закона','Регистар · 3.12.2025.'),...internal(finance.old,'Ранији закон','Библиографски запис · члан 1')])]
  ],['Повлачење и појединачна исплата','Усвајање не потврђује повлачење средстава, исплату или завршетак радова.'],'Тражити запис о повлачењу средстава са тачном ознаком аранжмана и засебан запис о појединачној исплати.');
 }
 const sale=Object.freeze({call:'source-217c7e408a4ded018ff2',notice:'source-03e62e4c29d550f97694',code:'Р-260713-3438'});
 function saleChain({sources,metadata}){
  let ok=false;
  try{
   const r=w.DOSIJE_VRSAC_SALE_NOTICE?.selectForExactSource?.({sourceId:sale.notice,saleCode:sale.code,sources,metadata}),[a,b]=r?.events||[],c=r?.reportedCancellation;
   ok=r?.status==='AVAILABLE_TWO_ISSUER_DOCUMENTS_EXACT_SALE_CODE'&&r.scope==='SAME_EXACT_SALE_PROCEDURE_INVITATION_AND_ISSUER_NOTICE_ONLY'&&r.sourceId===sale.notice&&r.saleCode===sale.code&&r.publicRaw===false&&r.automaticGraphFacts===0&&r.events.length===2&&
    c.decisionId==='10-2725/13-115/01'&&c.decisionDate==='2013-12-06'&&c.dateRole==='ACT_DATE_RECOUNTED_IN_NOTICE'&&c.signedOriginalIndependentlyReviewed===false&&
    a.sourceId===sale.call&&a.sourceRoute===href(sale.call)&&a.stage==='PUBLIC_AUCTION_CALL'&&a.publicationDate==='2013-07-08'&&b.sourceId===sale.notice&&b.sourceRoute===href(sale.notice)&&b.stage==='AUCTION_CANCELLATION_NOTICE_NOT_SIGNED_DECISION'&&b.publicationDate==='2013-12-20'&&
    [r.completedTransfer,r.payment,r.currentProcedureStatus].every(x=>x==='NOT_ESTABLISHED');
  }catch{}
  return make('VRSAC_SALE_CANCELLATION','Вршачки виногради: надметање и обавештење о поништењу',ok,[
   ['Јавни позив','verified','Утврђено је објављивање позива, не одржано надметање.',internal(sale.call,'Библиографски запис позива',sale.code+' · 8.7.2013.')],
   ['Издавалац наводи поништење','reported','Обавештење од 20.12.2013. наводи акт од 6.12.2013; није потписани акт.',internal(sale.notice,'Библиографски запис обавештења',sale.code+' · 10-2725/13-115/01')]
  ],['Потписани акт и исход','Не утврђује пренос, плаћање или садашње стање.'],'Тражити потписани акт 10-2725/13-115/01 за шифру '+sale.code+'.');
 }
 const nextByLane=Object.freeze({
  B92:'Тражити тачан акт домаћег поступка или засебан документ о спровођењу конкретне мере.',
  DRI:'Тражити доказ спровођења тачно наведене препоруке.',
  AERS:'Тражити одговарајући запис надлежног регистра о промени или садашњем стању.'
 });
 const kzkPins=[
 {
  "sourceId": "source-d07b97efb37e447083a1",
  "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2014/09/OBAVESTENJE-MARKET-TEST-obaveze-drustva-Telekom-Srbija.pdf",
  "sourceDate": "2014-09-04",
  "dateKind": "native-act-date",
  "rawSha256": "5141cf970ec605a7046e74eb5474bef95b1fe04e21642ad9bf0c1224c56331ce",
  "nativeActNumber": "5/0-02-50/2014-33",
  "sourceFormat": "kzk-native-pdf",
  "documentStage": "commitments-market-test",
  "mandatoryLaterContext": {
   "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2017/11/Zakljucak-o-obustavi-postupka-Telekom-Srbija.pdf",
   "sourceSha256": "8eab50a2406c354261ff6938cec1a7a11e5473a5d3a0af3716e3e7bccb71dec6",
   "pages": [
    1,
    4
   ],
   "rule": "2014proposal/interruption must retain2017discontinuation; neither is final violation finding."
  },
  "locators": [
   {
    "page": 1,
    "textSha256": "0695a87906be5dc06717ba4daf57f131d6adecfd82a7b0599a37ea82e5fcbfb5",
    "nativeCharacters": 2943,
    "reviewImageSha256": "27368d60c3174356a44ad49f8cc17727b58577275fdff4202af00f50ad63e3ac",
    "hashMethod": "SHA256 UTF8 exact pdftotext-layout formfeed physical page; reviewImageSha256 exact PNG bytes",
    "section": "Pregledani deo regulatornog dokumenta"
   }
  ]
 },
 {
  "sourceId": "source-72058d26fed0a2bd8e00",
  "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2014/11/Zakljucak-o-prekidu-postupka-pokrenutog-protiv-Preduzeca-za-telekomunikacije-Telekom-Srbija-ad-Beograd.pdf",
  "sourceDate": "2014-11-14",
  "dateKind": "native-act-date",
  "rawSha256": "1afe36623b9944a8fc1bdedd0371aecb8f14affece0f7ea6e006110106a469fd",
  "nativeActNumber": "5/0-02-50/2014-38",
  "sourceFormat": "kzk-native-pdf",
  "documentStage": "proceeding-interruption-with-commitments",
  "mandatoryLaterContext": {
   "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2017/11/Zakljucak-o-obustavi-postupka-Telekom-Srbija.pdf",
   "sourceSha256": "8eab50a2406c354261ff6938cec1a7a11e5473a5d3a0af3716e3e7bccb71dec6",
   "pages": [
    1,
    4
   ],
   "rule": "2014proposal/interruption must retain2017discontinuation; neither is final violation finding."
  },
  "locators": [
   {
    "page": 1,
    "textSha256": "026fa8e8505fb5eb0086a4cd53f97123006e1da1de9ce1e38543c9ef8d725c3c",
    "nativeCharacters": 2039,
    "reviewImageSha256": "25ea23e5d8889a9e2322ba809ac808a0887d985205597d534bcaad72a646ff91",
    "hashMethod": "SHA256 UTF8 exact pdftotext-layout formfeed physical page; reviewImageSha256 exact PNG bytes",
    "section": "Pregledani deo regulatornog dokumenta"
   }
  ]
 },
 {
  "sourceId": "source-7f9e0a0bb8cf655ad497",
  "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2017/11/Zakljucak-o-obustavi-postupka-Telekom-Srbija.pdf",
  "sourceDate": "2017-02-27",
  "dateKind": "native-act-date",
  "rawSha256": "8eab50a2406c354261ff6938cec1a7a11e5473a5d3a0af3716e3e7bccb71dec6",
  "nativeActNumber": "5/0-02-62/2017-3",
  "sourceFormat": "kzk-native-pdf",
  "documentStage": "proceeding-discontinuation",
  "locators": [
   {
    "page": 1,
    "textSha256": "b9084974228599436caeaef150283648388e2db4dd32b8dd1bab3f93fb0fde67",
    "nativeCharacters": 3121,
    "reviewImageSha256": "c1fcf16bd0dd85fe81613918ff250f683b5315573772bd06d07405d91b76e330",
    "hashMethod": "SHA256 UTF8 exact pdftotext-layout formfeed physical page; reviewImageSha256 exact PNG bytes",
    "section": "Pregledani deo regulatornog dokumenta"
   },
   {
    "page": 4,
    "textSha256": "ee3eb58845d6c71c5e053ee10a6c9034af375e8118f005364e1d6920308cd0e9",
    "nativeCharacters": 3470,
    "reviewImageSha256": "7850d8444c507ca38e6514daaacf415efde7410ef110097fdf56952257fdb698",
    "hashMethod": "SHA256 UTF8 exact pdftotext-layout formfeed physical page; reviewImageSha256 exact PNG bytes",
    "section": "Pregledani deo regulatornog dokumenta"
   }
  ]
 },
 {
  "sourceId": "source-7e27b9b35c3663eecd12",
  "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2020/10/02-07-2019-600-Zaklju%C4%8Dak-o-pokretanju-ispitnog-postupka.pdf",
  "sourceDate": "2019-07-02",
  "dateKind": "native-act-date",
  "rawSha256": "e51f08860c553f10eb6e51b4c4547d54d0cbbed23e354bf549ae873301ba0468",
  "nativeActNumber": "6/0-03-600/2019-1",
  "sourceFormat": "kzk-native-pdf",
  "documentStage": "CONCENTRATION_EXAMINATION_CONTINUATION",
  "laterJudicialStatus": "UNKNOWN_NOT_ESTABLISHED_BY_THIS_REVIEW",
  "mandatoryLaterContext": {
   "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2020/02/17-10-2019-Roaming-Electronics-WINWIN-Shop-Emmi-House-WINWIN-Retail.pdf",
   "sourceSha256": "668cec0981b020f2843475fe547379ae144a032bd94115f2b3c0c4f317fbb246",
   "pages": [
    1,
    2,
    3,
    61
   ],
   "rule": "The July examination continuation must be accompanied by the October conditional approval; conditions are not evidence of subsequent performance."
  },
  "locators": [
   {
    "page": 1,
    "textSha256": "1ade8472fcf0e28c116c146cafcd92d57991d9575c2cdef82f161f2df0fea138",
    "characters": 2984,
    "section": "Pregledani izvorni PDF deo"
   },
   {
    "page": 3,
    "textSha256": "9d5c1b2e4d20c3170983e4bd9ab76a2e6a3cb7c64b35f2934fee82d8e291953d",
    "characters": 3416,
    "section": "Pregledani izvorni PDF deo"
   },
   {
    "page": 5,
    "textSha256": "fd34b1135db7764aaf9d8a9564e5f3d3d24496b4b8eadf08d08af0319beac7af",
    "characters": 1421,
    "section": "Pregledani izvorni PDF deo"
   }
  ]
 },
 {
  "sourceId": "source-6eae679e95aedb2f20d6",
  "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2020/02/17-10-2019-Roaming-Electronics-WINWIN-Shop-Emmi-House-WINWIN-Retail.pdf",
  "sourceDate": "2019-10-17",
  "dateKind": "native-act-date",
  "rawSha256": "668cec0981b020f2843475fe547379ae144a032bd94115f2b3c0c4f317fbb246",
  "nativeActNumber": "6/0-03-600/2019-162",
  "sourceFormat": "kzk-native-pdf",
  "documentStage": "CONDITIONAL_APPROVAL",
  "laterJudicialStatus": "UNKNOWN_NOT_ESTABLISHED_BY_THIS_REVIEW",
  "locators": [
   {
    "page": 1,
    "textSha256": "11567592c012c6d1cc63c78cfec1a94585eb4fc081a0b65ed8a88a5941eab0cc",
    "characters": 3251,
    "section": "Pregledani izvorni PDF deo"
   },
   {
    "page": 2,
    "textSha256": "d552ef966b2c62def68b739f9cbb91628c633aa5b876a9fdd4e6d8b6cf7249a4",
    "characters": 3488,
    "section": "Pregledani izvorni PDF deo"
   },
   {
    "page": 3,
    "textSha256": "5f88d9156be7ed38e9ef42c9341b10d11711bfdf16c110a6e15dff3c9b3a07b5",
    "characters": 4002,
    "section": "Pregledani izvorni PDF deo"
   },
   {
    "page": 5,
    "textSha256": "31ee2e805cb427f027ea284be78006b6863a9cff8310fe26ea31e2f0d4d076f5",
    "characters": 3794,
    "section": "Pregledani izvorni PDF deo"
   },
   {
    "page": 61,
    "textSha256": "b071f543ce44fefe46f318ee3a6e8916b0c814e3d2f00e10e04e49c25aa6e710",
    "characters": 2434,
    "section": "Pregledani izvorni PDF deo"
   },
   {
    "page": 57,
    "textSha256": "33ffb7a549c6cac1bebbd1655bce13cf19f85a0673bf94f10a6fe744d4b03a38",
    "characters": 3535,
    "section": "Nezavisno pregledana izričita referenca na procesni akt",
    "hashMethod": "SHA256 UTF8 exact native extracted page"
   }
  ]
 }
];
 function exactKzk(options,indices,requiredPages){
  try{
   const {sources,context}=options, owner=w.DOSIJE_SOURCE_REVIEWS;
   if(!Array.isArray(sources)||typeof owner?.selectForSource!=='function')return null;
   const pins=indices.map(i=>kzkPins[i]),last=pins.at(-1);
   if(last.mandatoryLaterContext||!requiredPages.every(p=>last.locators.filter(x=>x.page===p).length===1)||
    !pins.slice(0,-1).every(p=>p.mandatoryLaterContext?.sourceUrl===last.sourceUrl&&p.mandatoryLaterContext.sourceSha256===last.rawSha256&&JSON.stringify(p.mandatoryLaterContext.pages)===JSON.stringify(requiredPages)))return null;
   for(const pin of pins){
    const s=sources.filter(x=>own(x,'id')===pin.sourceId||own(x,'url')===pin.sourceUrl);
    if(s.length!==1||own(s[0],'id')!==pin.sourceId||own(s[0],'url')!==pin.sourceUrl)return null;
    const m=owner.selectForSource({sourceId:pin.sourceId,sources,context}),r=m?.records?.[0];
    if(m?.automaticGraphFacts!==0||m.unresolvedCount!==0||m.records.length!==1||r?.automaticGraphFacts!==0||
      !Object.entries(pin).every(([k,v])=>JSON.stringify(r[k])===JSON.stringify(v))||
      ['caseIds','questionIds','actorIds'].some(k=>r[k]!==undefined&&(!Array.isArray(r[k])||r[k].length!==0)))return null;
    if(pin===last&&r.mandatoryLaterContext!==undefined)return null;
   }
   return pins;
  }catch{return null;}
 }
 const kzkOriginals=new WeakMap();
 const actLinks=(pin,pages=pin.locators.map(x=>x.page))=>{
  const rows=internal(pin.sourceId,pin.nativeActNumber,'Физичке стране PDF-а: '+pages.join(', '));
  if(/^https:\/\/kzk\.gov\.rs\/kzk\/wp-content\/uploads\/[A-Za-z0-9_%./-]+\.pdf$/.test(pin.sourceUrl)&&
   pages.length&&new Set(pages).size===pages.length&&pages.every(page=>Number.isSafeInteger(page)&&page>0&&
     pin.locators.filter(row=>row.page===page).length===1)){
   kzkOriginals.set(rows[0],Object.freeze({sourceId:pin.sourceId,originalUrl:pin.sourceUrl,pages:Object.freeze([...pages])}));
  }
  return rows;
 };
 const originalForKzkReceipt=receipt=>kzkOriginals.get(receipt)||null;
 function kzkTelekom(options){
  const id='kzk-telekom-2014-2017',t='КЗК: поступак за обавезе Телекома Србија',l=['Предлог обавеза','Прекид поступка уз обавезе','Обустава поступка 2017.','Шта проверити даље'];
  const ps=exactKzk(options,[0,1,2],[1,4]);
  if(!ps)return card(id,t,l.map(x=>step(x,'held',pending)));
  return card(id,t,[
   step(l[0],'verified','Објављивање предлога за испитивање није утврђивање повреде.',actLinks(ps[0])),
   step(l[1],'verified','Прекид уз обавезе није коначни налаз или независна провера спровођења.',actLinks(ps[1])),
   step(l[2],'verified','Обустава овог поступка не утврђује данашњи судски статус нити исход другог поступка.',actLinks(ps[2])),
   step(l[3],'next','За каснији судски статус тражити акт који изричито наводи закључак 5/0-02-62/2017-3.')
  ]);
 }
 function kzkRoaming(options){
  const id='kzk-roaming-winwin-conditional-approval',t='КЗК: условно одобрење концентрације Roaming–WinWin',l=['Наставак испитивања','Условно одобрење','Извршење мера и каснији судски статус','Шта проверити даље'];
  const ps=exactKzk(options,[3,4],[1,2,3,61]);
  if(!ps)return card(id,t,l.map(x=>step(x,'held',pending)));
  return card(id,t,[
   step(l[0],'verified','Наставак испитивања није одобрење или санкција.',actLinks(ps[0])),
   step(l[1],'verified','Условно одобрење одређује мере дезинвестирања, али не потврђује спровођење.',actLinks(ps[1],[1,2,3,61])),
   step(l[2],'open','Ови акти не потврђују извршење мера, пренос или каснији судски исход.'),
   step(l[3],'next','Тражити запис о спровођењу мера дезинвестирања или каснији судски акт који изричито наводи одлуку 6/0-03-600/2019-162.')
  ]);
 }
 function selectChains(options){
  const old=select(options);if(!old)return null;
  const chains=old.rows.map(r=>{
   const id=r.lane,ok=r.status==='QUALIFIED_READING_PAIR',close=r.outcome==='EXECUTION_SUPERVISION_CLOSED_BY_RESOLUTION_ONLY';
   return card(id,labels[id],[
    ok?step('Ранији документ','verified','Идентификован је тачан документ.',endpoint(roles[r.historyRole],r.historyHref,locators[id])):step('Ранији документ','held',pending),
    ok?step('Каснији документ','verified','Документарно упућивање само по себи не утврђује исход.',endpoint(roles[r.laterRole],r.laterHref,locators[id])):step('Каснији документ','held',pending),
    close?step('Исход у прегледаним изворима','verified','Комитет министара је закључио надзор над извршењем пресуде. То није исход домаћег поступка.',endpoint(roles[r.laterRole],r.laterHref,locators[id])):step('Исход у прегледаним изворима',ok?'open':'held',unknown),
    step('Шта проверити даље','next',nextByLane[id])
   ]);
  });
  let expo;
  try{expo=w.DOSIJE_EXPO_NOTICE_CHAIN?.chain?.(options);}catch{}
  if(expo?.id!=='EXPO_JN49')expo=make('EXPO_JN49','ЕКСПО: надзор · ЈН 49/2025',false,[
   ['Обавештење о оквирном споразуму','reported'],['Збирно обавештење','reported']
  ],['Потписани уговори и извршење',''],'Прво разрешити оба тачна обавештења.');
  chains.push(expo);
  chains.push(permitChain(options),jadarChain(options),financeChain(options),saleChain(options),kzkTelekom(options),kzkRoaming(options));
  return Object.freeze({scope:'Само тачно прегледани ланци; празнине не утврђују одсуство документа или одговорности.',chains:Object.freeze(chains),automaticGraphFacts:0});
 }
 function render(options){
  const model=select(options);if(!model)return '';
  return '<section aria-label="Документи и ограничени исходи" data-evidence-history-outcome><h2>Од ранијег документа до каснијег записа</h2><p>Изабрани проверени документарни парови, не преглед свих случајева. Новији документ сам по себи не утврђује исход или садашње стање.</p><ul>'+
   model.rows.map(r=>'<li><h3>'+labels[r.lane]+'</h3>'+(r.status==='QUALIFICATION_UNRESOLVED'?'<p>Повезани записи нису једнозначно разрешени у учитаним подацима. То није доказ да веза не постоји.</p>':
    '<p><a href="'+r.historyHref+'">'+roles[r.historyRole]+'</a> · <a href="'+r.laterHref+'">'+roles[r.laterRole]+'</a></p><p>'+locators[r.lane]+'</p>'+
    (r.outcome==='EXECUTION_SUPERVISION_CLOSED_BY_RESOLUTION_ONLY'?'<p>Комитет министара је овом резолуцијом закључио надзор над извршењем пресуде. Приказ не утврђује исход било ког домаћег поступка или садашње стање.</p>':'<p>Каснији документ наводи ранији. Овим повезивањем није утврђен исход.</p>'))+'</li>').join('')+'</ul></section>';
 }
 // Opt-in exact native-act-number inventory: no source-review work for other modes.
 function hasNativeNumberKzk(number){return kzkPins.some(pin=>pin.nativeActNumber===number);}
 function nativeNumbersForKzk(options){
  const requested=options?.number;
  const groups=[[[0,1,2],[1,4]],[[3,4],[1,2,3,61]]].filter(([indices])=>indices.some(i=>kzkPins[i].nativeActNumber===requested));
  if(!groups.length)return Object.freeze({state:'no-match-in-reviewed-index',automaticGraphFacts:0});
  if(groups.length!==1)return Object.freeze({state:'ambiguous-or-held',automaticGraphFacts:0});
  const [indices,pages]=groups[0];
  // One current full-registry scan. Retain every ID OR URL match, including ambiguous aliases.
  // These KZK pins refer only to the same group’s mandatory later context; leave review context whole.
  const sources=options?.sources, context=options?.context;
  if(!Array.isArray(sources)||!Array.isArray(context?.sources))return Object.freeze({state:'ambiguous-or-held',automaticGraphFacts:0});
  const ids=new Set(indices.map(i=>kzkPins[i].sourceId)),urls=new Set(indices.map(i=>kzkPins[i].sourceUrl));
  for(const definition of context.sources)if(urls.has(definition?.url))ids.add(definition.id);
  const scoped=[];
  for(const row of sources)if(ids.has(row?.id)||urls.has(row?.url))scoped.push(row);
  const qualified=exactKzk({...options,sources:scoped},indices,pages);
  const rows=qualified?.filter(pin=>pin.nativeActNumber===requested);
  if(rows?.length!==1)return Object.freeze({state:'ambiguous-or-held',automaticGraphFacts:0});
  const pin=rows[0];
  return Object.freeze({state:'exact',record:Object.freeze({nativeNumber:pin.nativeActNumber,sourceId:pin.sourceId,sourceUrl:pin.sourceUrl,role:'exact-native-document-number',automaticGraphFacts:0}),automaticGraphFacts:0});
 }
 w.DOSIJE_EVIDENCE_HISTORY_OUTCOME=Object.freeze({select,selectChains,render,originalForKzkReceipt,hasNativeNumberKzk,nativeNumbersForKzk});
})(typeof window!=='undefined'?window:globalThis);
