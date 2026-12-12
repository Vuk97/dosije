// Exact scope: existing Novi Sad case, distinct administrative act and appeal document. No automatic graph effects.
(function(w){'use strict';
const pins=[
  {
    "id": "source-9b996675626b0fc56644",
    "url": "https://media.srbija.gov.rs/medsrp/dokumenti/73%20Nadstre%C5%A1nica_02.11.2024.pdf",
    "publisher": "Ministarstvo građevinarstva, saobraćaja i infrastrukture",
    "title": "Novi Sad: inspekcijsko rešenje o zatvaranju gradilišta",
    "kind": "document",
    "sourceType": "construction-inspection-decision",
    "sourceDate": "2024-11-02",
    "dateKind": "decision",
    "locators": [
      {
        "page": 1,
        "section": "Dispozitiv, neposredno izvršenje i odnos usmene/pisane mere"
      },
      {
        "page": 2,
        "section": "Obrazloženje rizika i navodi o prethodnim aktima"
      },
      {
        "page": 3,
        "section": "Pouka o pravnom sredstvu"
      }
    ],
    "visualReviewedPages": [
      1,
      2,
      3
    ]
  },
  {
    "id": "source-41a8ee727ab9f724bd0c",
    "url": "https://media.srbija.gov.rs/medsrp/dokumenti/76%20Nadstre%C5%A1nica_14.11.2024.pdf",
    "publisher": "Infrastruktura železnice Srbije",
    "title": "Novi Sad: žalba IŽS na rešenje o zatvaranju gradilišta",
    "kind": "document",
    "sourceType": "administrative-appeal-filing",
    "sourceDate": "2024-11-14",
    "dateKind": "filing",
    "locators": [
      {
        "page": 1,
        "section": "Identitet žalbe, datum i osporeno rešenje"
      },
      {
        "page": 2,
        "section": "Navodi o ranijoj prijavi radova i prihvatanje potrebe za proverom konstrukcije"
      },
      {
        "page": 3,
        "section": "Predlog poništavanja i popis priloga"
      }
    ],
    "visualReviewedPages": [
      1,
      2,
      3
    ]
  }
];
const expected={
 caseId:'novi-sad',
 scope:'ADMINISTRATIVE_CONSTRUCTION_SITE_CLOSURE_ONLY',
 proceeding:{authorityLabel:'Republička građevinska inspekcija Ministarstva građevinarstva, saobraćaja i infrastrukture',actReference:'003110061 2024 14810 009 012 000 001'},
 events:[
  {phase:'WRITTEN_INSPECTION_CLOSURE_DECISION',date:'2024-11-02',dateKind:'WRITTEN_DECISION_DATE',sourceId:pins[0].id,locatorPage:1,locatorPages:[1],relationToAct:'IS_WRITTEN_DECISION',label:'Pisano rešenje o zatvaranju gradilišta',summary:'Rešenje nalaže trenutno zatvaranje gradilišta. U obrazloženju navodi usmenu meru od 1. novembra 2024. i da žalba ne odlaže izvršenje.'},
  {phase:'APPEAL_DOCUMENT',date:'2024-11-14',dateKind:'DATE_ON_APPEAL_DOCUMENT',sourceId:pins[1].id,locatorPage:1,locatorPages:[1,3],relationToAct:'EXPLICITLY_CONTESTS_SAME_WRITTEN_DECISION',label:'Žalba protiv istog pisanog rešenja',summary:'Žalba Infrastrukture železnice Srbije izričito navodi broj i datum osporenog rešenja (str. 1) i traži njegovo poništavanje (str. 3). Datum je datum na podnesku, ne potvrda prijema ili blagovremenosti.'}
 ],
 appealOutcome:'UNKNOWN',currentStatus:'NOT_ESTABLISHED',automaticGraphFacts:0
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const unavailable=()=>({status:'UNAVAILABLE',caseId:null,events:[],appealOutcome:'UNKNOWN',currentStatus:'NOT_ESTABLISHED',automaticGraphFacts:0});
function select(options){
 const out=unavailable();
 if(!options||typeof options!=='object'||options.caseId!==expected.caseId||!Array.isArray(options.cases)||!Array.isArray(options.sources))return out;
 const {cases,sources,context}=options;
 if(cases.filter(x=>x?.id===expected.caseId).length!==1||sources.some(x=>x?.id===expected.caseId)||cases.some(x=>pins.some(p=>p.id===x?.id)))return out;
 if(Object.hasOwn(options,'sequence')&&!same(options.sequence,expected))return out;
 if(context?.automaticGraphFacts!==0||!Array.isArray(context.records)||typeof w.DOSIJE_SOURCE_REVIEWS?.selectForSource!=='function')return out;
 for(const pin of pins){
  const linked=sources.filter(s=>s?.id===pin.id||s?.url===pin.url);
  if(linked.length!==1||['id','url','title','kind','publisher'].some(k=>linked[0][k]!==pin[k]))return out;
  const scoped=context.records.filter(r=>r?.sourceId===pin.id||r?.sourceUrl===pin.url);
  if(scoped.length!==1||!['caseIds','questionIds'].every(k=>Array.isArray(scoped[0][k])&&scoped[0][k].length===0))return out;
  let m;try{m=w.DOSIJE_SOURCE_REVIEWS.selectForSource({sourceId:pin.id,sources,context});}catch{return out;}
  if(m?.automaticGraphFacts!==0||!Array.isArray(m.records)||m.records.length!==1)return out;
  const r=m.records[0];
  if(r.sourceId!==pin.id||r.sourceUrl!==pin.url||r.automaticGraphFacts!==0||
   !['sourceType','sourceDate','dateKind','locators','visualReviewedPages'].every(k=>same(r[k],pin[k])))return out;
 }
 return {status:'AVAILABLE_REVIEWED_ADMINISTRATIVE_SEQUENCE',...JSON.parse(JSON.stringify(expected)),events:expected.events.map(e=>({...e,sourceRoute:'#/izvori?source='+encodeURIComponent(e.sourceId)}))};
}
w.DOSIJE_NS_ADMIN_DEVELOPMENTS=Object.freeze({select});
})(window);
