(function(w){'use strict';
// Offline selection mechanism; no payload auto-admitted, no graph or finality effects.
const allowedParts=new Set(['ACQUITTING_PART','CONVICTING_PART']);
const allowedDispositions=new Set(['AFFIRMED','VACATED_AND_REMANDED']);
const keys=(x,y)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===y.slice().sort().join('|');
const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().startsWith(x+'T');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ref=x=>keys(x,['authority','number','decisionDate'])&&typeof x.authority==='string'&&typeof x.number==='string'&&date(x.decisionDate);
const locator=(x,role)=>keys(x,['role','xpath','textSha256'])&&x.role===role&&typeof x.xpath==='string'&&/^\/html\/body\/(?:[a-z]+(?:\[\d+\])?\/)*p\[\d+\]$/.test(x.xpath)&&sha(x.textSha256);
const audience=['SHORT_ATTRIBUTED_ORIGINAL_SUMMARY_ONLY','NO_NATIVE_BODY_PROJECTION'];
const identity=(x)=>keys(x,['id','url'])&&typeof x.id==='string'&&typeof x.url==='string'&&/^https:\/\/(?:www\.)?bg\.ap\.sud\.rs\/tekst\/433\/donete-odluke\.php$/.test(x.url);
function valid(d){
 if(!keys(d,['scope','caseId','source','knownAlias','proof','noticeDate','noticeDateKind','appellateAct','earlierReference','parts','locators','limits','automaticGraphFacts','closedGaps','publicRaw','rights'])||
    d.scope!=='ATTRIBUTED_PARTIAL_APPELLATE_DISPOSITION_NOTICE_ONLY'||d.caseId!=='azotara-fertilizer-sales'||!identity(d.source)||!identity(d.knownAlias)||
    d.source.id===d.knownAlias.id||d.source.url===d.knownAlias.url||
    !keys(d.proof,['nativeSha256','candidateSha256','exactQualificationSha256'])||!Object.values(d.proof).every(sha)||
    !date(d.noticeDate)||d.noticeDateKind!=='NOTICE_HEADING_DATE'||
    !ref(d.appellateAct)||!ref(d.earlierReference)||d.earlierReference.decisionDate>=d.appellateAct.decisionDate||d.appellateAct.decisionDate>d.noticeDate||
    d.automaticGraphFacts!==0||d.closedGaps!==0||d.publicRaw!==false||!same(d.rights,audience)||
    !Array.isArray(d.locators)||d.locators.length!==3||!['NOTICE_HEADING','EARLIER_ACT_REFERENCE','DISPOSITION_PARAGRAPH'].every((r,i)=>locator(d.locators[i],r))||
    !Array.isArray(d.parts)||d.parts.length!==3||!same(d.limits,['NOT_UNDERLYING_JUDGMENT','NO_WHOLE_CASE_FINALITY','LATER_OUTCOME_NOT_ESTABLISHED']))return false;
 if(!d.parts.every(x=>keys(x,['part','disposition','peopleCount','locatorRole'])&&allowedParts.has(x.part)&&allowedDispositions.has(x.disposition)&&
    (x.peopleCount===null||Number.isSafeInteger(x.peopleCount)&&x.peopleCount>0)&&x.locatorRole==='DISPOSITION_PARAGRAPH'))return false;
 return same(d.parts.map(x=>[x.part,x.disposition,x.peopleCount]),[
  ['ACQUITTING_PART','AFFIRMED',2],['CONVICTING_PART','VACATED_AND_REMANDED',null],['ACQUITTING_PART','VACATED_AND_REMANDED',4]
 ]);
}
function createSelector(approvedDefinition,exactGate){
 if(!valid(approvedDefinition)||exactGate?.pass!==true||exactGate?.scope!=='EXACT_TYPED_ATTRIBUTED_NOTICE_PROJECTION'||
    exactGate.exactQualificationSha256!==approvedDefinition.proof.exactQualificationSha256||
    exactGate.nativeSha256!==approvedDefinition.proof.nativeSha256||
    exactGate.candidateSha256!==approvedDefinition.proof.candidateSha256)throw TypeError('exact approved definition required');
 const d=JSON.parse(JSON.stringify(approvedDefinition));
 return function select(o){
  const no={status:'UNAVAILABLE',parts:[],automaticGraphFacts:0,closedGaps:0,currentStatus:'NOT_ESTABLISHED'};
  if(!o||o.caseId!==d.caseId||!Array.isArray(o.cases)||!Array.isArray(o.sources)||o.cases.filter(x=>x?.id===d.caseId).length!==1||o.sources.some(x=>x?.id===d.caseId))return no;
  const aliases=o.sources.filter(x=>{try{const u=new URL(x.url);return u.hostname.replace(/^www\./,'')==='bg.ap.sud.rs'&&u.pathname==='/tekst/433/donete-odluke.php';}catch{return false;}});
  if(aliases.length!==2||o.cases.some(x=>x?.id===d.source.id||x?.id===d.knownAlias.id))return no;
  if([d.source,d.knownAlias].some(e=>aliases.filter(x=>x?.id===e.id&&x?.url===e.url).length!==1||o.sources.filter(x=>x?.id===e.id).length!==1))return no;
  if(Object.hasOwn(o,'definition')&&!same(o.definition,d))return no;
  return {...no,status:'AVAILABLE_ATTRIBUTED_PARTIAL_DISPOSITION',scope:d.scope,caseId:d.caseId,sourceId:d.source.id,
   sourceRoute:'#/izvori?source='+encodeURIComponent(d.source.id),noticeDate:d.noticeDate,noticeDateKind:d.noticeDateKind,
   appellateAct:{...d.appellateAct},earlierReference:{...d.earlierReference,review:'NOT_INDEPENDENTLY_REVIEWED'},
   parts:d.parts.map(x=>({...x})),locatorRoles:d.locators.map(x=>x.role),limits:[...d.limits]};
 };
}

const select=createSelector({
  "scope": "ATTRIBUTED_PARTIAL_APPELLATE_DISPOSITION_NOTICE_ONLY",
  "caseId": "azotara-fertilizer-sales",
  "source": {
    "id": "s-b26b63014",
    "url": "https://www.bg.ap.sud.rs/tekst/433/donete-odluke.php"
  },
  "knownAlias": {
    "id": "s-be1b83b03",
    "url": "https://bg.ap.sud.rs/tekst/433/donete-odluke.php"
  },
  "proof": {
    "nativeSha256": "95676ffc809d78dc4b707de97988cd76e56fc8e9054bb102c303e1539b55e98c",
    "candidateSha256": "54d21e1affe13ae00fc53fd84eb0376cd2114792c53e6feac9ff1f4ee3283b45",
    "exactQualificationSha256": "c69f476d9545e66abf6821a3cfefe97ea1584610892b139c4a44f820b3b41271"
  },
  "noticeDate": "2026-05-06",
  "noticeDateKind": "NOTICE_HEADING_DATE",
  "appellateAct": {
    "authority": "Апелациони суд у Београду",
    "number": "Кж1 По1 20/25",
    "decisionDate": "2026-03-06"
  },
  "earlierReference": {
    "authority": "Виши суд у Београду",
    "number": "К По1 61/13",
    "decisionDate": "2025-01-23"
  },
  "parts": [
    {
      "part": "ACQUITTING_PART",
      "disposition": "AFFIRMED",
      "peopleCount": 2,
      "locatorRole": "DISPOSITION_PARAGRAPH"
    },
    {
      "part": "CONVICTING_PART",
      "disposition": "VACATED_AND_REMANDED",
      "peopleCount": null,
      "locatorRole": "DISPOSITION_PARAGRAPH"
    },
    {
      "part": "ACQUITTING_PART",
      "disposition": "VACATED_AND_REMANDED",
      "peopleCount": 4,
      "locatorRole": "DISPOSITION_PARAGRAPH"
    }
  ],
  "locators": [
    {
      "role": "NOTICE_HEADING",
      "xpath": "/html/body/div[1]/div/div/div[3]/div/div[1]/p[139]",
      "textSha256": "901af9144f498062ab0d2d62e7e4f68bfa47f357b16c7e90f0e016b3a8d10197"
    },
    {
      "role": "EARLIER_ACT_REFERENCE",
      "xpath": "/html/body/div[1]/div/div/div[3]/div/div[1]/p[141]",
      "textSha256": "e21bbbae14e8007242bf57de664912f65dfe7120a5377aee7902de8786b2b248"
    },
    {
      "role": "DISPOSITION_PARAGRAPH",
      "xpath": "/html/body/div[1]/div/div/div[3]/div/div[1]/p[152]",
      "textSha256": "1dfcbd1f4f3af026508a3b2c92d9a0b7e172d9d5bda8257c4f72530d3c32e219"
    }
  ],
  "limits": [
    "NOT_UNDERLYING_JUDGMENT",
    "NO_WHOLE_CASE_FINALITY",
    "LATER_OUTCOME_NOT_ESTABLISHED"
  ],
  "automaticGraphFacts": 0,
  "closedGaps": 0,
  "publicRaw": false,
  "rights": [
    "SHORT_ATTRIBUTED_ORIGINAL_SUMMARY_ONLY",
    "NO_NATIVE_BODY_PROJECTION"
  ]
},{"pass":true,"scope":"EXACT_TYPED_ATTRIBUTED_NOTICE_PROJECTION","nativeSha256":"95676ffc809d78dc4b707de97988cd76e56fc8e9054bb102c303e1539b55e98c","candidateSha256":"54d21e1affe13ae00fc53fd84eb0376cd2114792c53e6feac9ff1f4ee3283b45","exactQualificationSha256":"c69f476d9545e66abf6821a3cfefe97ea1584610892b139c4a44f820b3b41271"});
w.DOSIJE_AZOTARA_APPEAL_NOTICE=Object.freeze({select(options){
 const m=select(options);
 return m.status==='AVAILABLE_ATTRIBUTED_PARTIAL_DISPOSITION'?{...m,summary:"Према објави Апелационог суда у Београду од 6. маја 2026, одлуком од 6. марта 2026. у предмету Кж1 По1 20/25 потврђена су ослобађања двоје оптужених. Осуђујући део првостепене пресуде и ослобађајући део за још четворо оптужених укинути су и у том обиму предмет је враћен на поновно суђење."}:m;
}});
})(window);
