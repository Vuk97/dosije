/* Actor type is an identity property. Affiliations remain individual sourced edges. */
(() => {
  'use strict';
  const ORDER=['people','parties','institutions','companies','media','platforms'];
  const META={
    people:{label:'Људи',short:'ЉУДИ',color:'#78829b',hint:'Јавне личности. Функције и афилијације приказују се као засебне везе.'},
    parties:{label:'Странке, групе и листе',short:'СТРАНКЕ И ЛИСТЕ',color:'#876aa1',hint:'Странке, посланичке групе и изборне листе су одвојени од својих чланова и функционера.'},
    institutions:{label:'Институције и организације',short:'ИНСТИТУЦИЈЕ',color:'#54644a',hint:'Институционални актери. Функција особе или њена страначка веза не мења идентитет институције.'},
    companies:{label:'Фирме',short:'ФИРМЕ',color:'#9b764d',hint:'Јавни и приватни пословни субјекти. Власништво, директори и уговори имају своје изворе и периоде.'},
    media:{label:'Медији',short:'МЕДИЈИ',color:'#538875',hint:'Актери заведени као медији. Фирме које поседују медије остају фирме, повезане власничким односом.'},
    platforms:{label:'Платформе',short:'ПЛАТФОРМЕ',color:'#8e805e',hint:'Дигиталне платформе. Коришћење платформе не доказује власништво или управљање.'},
    other:{label:'Неразврстани актери',short:'НЕРАЗВРСТАНО',color:'#777',hint:'Врста актера није разрешена у подацима.'}
  };
  const typeGroup={person:'people',party:'parties',parliamentary_group:'parties',electoral_list:'parties',institution:'institutions',organization:'institutions',company:'companies',media:'media',platform:'platforms'};
  const unresolvedName=new Set(['UNRESOLVED_PAYER_NAME','UNRESOLVED_ISSUER_NAME']);
  function actorGroup(entity){
    if(entity.type==='organization'&&unresolvedName.has(entity.classificationBasis))return 'other';
    return typeGroup[entity.type]||'other';
  }
  function compute(data){
    const entities=data.entities||[],byId=new Map(entities.map(e=>[e.id,e]));
    const degree=new Map(),affiliations=new Map(entities.map(e=>[e.id,[]])),cross=new Map();
    /* Примери се бирају по различитим повезаним актерима, не по броју
       регистарских пријава нити као оцена утицаја. */
    const HUB_RANK_EXCLUDED=new Set(['DECLARED_INCOME','DECLARED_SECURITIES']);
    const hubDegree=new Map();
    const byEntity=Object.fromEntries(entities.map(e=>[e.id,actorGroup(e)]));
    const order=entities.some(e=>byEntity[e.id]==='other')?[...ORDER,'other']:ORDER;
    for(const r of data.relations||[]){
      if(!byId.has(r.from)||!byId.has(r.to))continue;
      const rankable=!HUB_RANK_EXCLUDED.has((r.metadata||{}).relationshipType);
      for(const id of [r.from,r.to]){
        degree.set(id,(degree.get(id)||0)+1);
        affiliations.get(id).push(r.id);
        if(rankable&&r.from!==r.to){if(!hubDegree.has(id))hubDegree.set(id,new Set());hubDegree.get(id).add(id===r.from?r.to:r.from);}
      }
      const a=byEntity[r.from],b=byEntity[r.to];
      if(a!==b){const key=[a,b].sort().join('|');cross.set(key,(cross.get(key)||0)+1);}
    }
    const sort=(a,b)=>(hubDegree.get(b)?.size||0)-(hubDegree.get(a)?.size||0)||String(byId.get(a).name).localeCompare(String(byId.get(b).name),'sr');
    const identityGroups=order.map(id=>{
      const memberIds=entities.filter(e=>byEntity[e.id]===id).map(e=>e.id).sort(sort);
      const orgIds=memberIds.filter(id=>byId.get(id).type!=='person'),peopleIds=memberIds.filter(id=>byId.get(id).type==='person');
      return {id,...META[id],groupKind:'ACTOR_TYPE',rule:'Врста актера из записа; односи не мењају његову врсту.',memberIds,orgIds,peopleIds,
        faceIds:memberIds.slice(0,4),hubIds:orgIds.slice(0,4),orgCount:orgIds.length,peopleCount:peopleIds.length,count:memberIds.length};
    });
    const mediaRecords=(data.mediaActors||[]).filter(r=>byId.has(r.id)&&byId.get(r.id).type!=='person');
    const outletRoles=new Set(['Медиј или редакција','Медиј','Емитер']);
    const outletIds=new Set(mediaRecords.filter(r=>outletRoles.has(r.role)).map(r=>r.id));
    const mediaIds=[...new Set(mediaRecords.map(r=>r.id))].sort((a,b)=>Number(outletIds.has(b))-Number(outletIds.has(a))||sort(a,b));
    const outletCount=outletIds.size;
    const mediaSector={id:'media-sector',label:'Медији и издавачи',short:'МЕДИЈСКА ОБЛАСТ',color:'#538875',groupKind:'ACTIVITY',
      hint:outletCount+' медија, редакција и емитера у корпусу; '+(mediaIds.length-outletCount)+' издавачких, власничких и дистрибутивних актера. Област се преклапа са врстом фирме или организације.',
      memberIds:mediaIds,orgIds:mediaIds,peopleIds:[],faceIds:mediaIds.slice(0,4),hubIds:[],orgCount:mediaIds.length,peopleCount:0,count:mediaIds.length};
    const territories=mediaIds.length?[...identityGroups.filter(t=>t.id!=='media'),mediaSector]:identityGroups;
    return {version:3,revision:data.meta?.revision||null,order:territories.map(t=>t.id),territories,identityGroups,byEntity,
      activityRoles:Object.fromEntries(mediaRecords.map(r=>[r.id,r.role])),
      affiliationsByEntity:Object.fromEntries(affiliations),crossTerritory:Object.fromEntries(cross),
      connectedIds:entities.filter(e=>(degree.get(e.id)||0)>0).map(e=>e.id)};
  }
  window.DOSIJE_TERRITORIES={compute,ORDER,META};
})();
