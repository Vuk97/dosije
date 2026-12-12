(() => {
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const valid=v=>{if(typeof v!=='string'||!v.trim())return false;try{encodeURIComponent(v);return true;}catch{return false;}};
  function select({query='',sources=[],cases=[],entities=[],caution=()=>false}={}) {
    const p=new URLSearchParams(query),keys=['case','actor'].filter(k=>p.has(k));
    if(!keys.length)return {active:false,valid:true,sources};
    const fail=()=>({active:true,valid:false,sources:[]});
    if(keys.length!==1)return fail();
    const kind=keys[0],values=p.getAll(kind);
    if(values.length!==1||!valid(values[0]))return fail();
    const id=values[0],records=kind==='case'?cases:entities;
    if(!Array.isArray(records)||!Array.isArray(sources))return fail();
    // The profile router's registry can be shadowed by a case with the same
    // literal ID. Do not issue an actor evidence view/return link in that case.
    // The explicit case route uses a separate case registry and stays valid.
    if(kind==='actor'&&(!Array.isArray(cases)||cases.some(record=>record?.id===id)))return fail();
    const matches=records.filter(r=>r?.id===id);
    if(matches.length!==1)return fail();
    const record=matches[0],hasList=Array.isArray(record.sourceIds),refs=new Set(hasList?record.sourceIds:[]);
    const counts=new Map(),urls=new Map();
    for(const source of sources){if(valid(source?.id))counts.set(source.id,(counts.get(source.id)||0)+1);if(typeof source?.url==='string')urls.set(source.url,(urls.get(source.url)||0)+1);}
    const selected=[];
    for(const source of sources){
      if(!source||!refs.has(source.id)||!valid(source.id)||counts.get(source.id)!==1||urls.get(source.url)!==1)continue;
      try{const url=new URL(source.url);if(!['http:','https:'].includes(url.protocol)||url.username||url.password||caution(source,id))continue;}catch{continue;}
      selected.push(source);
    }
    return {active:true,valid:true,kind,id,record,hasList,sources:selected,held:refs.size-selected.length};
  }
  function render(model){
    if(!model?.active)return '';
    if(!model.valid)return '<p role="alert">Предмет или актер није једнозначно изабран. Библиотека није проширена на све изворе. <a href="#/izvori">Отвори целу библиотеку</a></p>';
    const route=model.kind==='case'?'slucaj':model.record.type==='person'?'osoba':'subjekt';
    return '<section aria-label="Библиотека изричитих извора записа"><h2>Извори '+(model.kind==='case'?'предмета':'профила')+': '+esc(model.record.title||model.record.name||model.id)+'</h2><p>'+model.sources.length+' једнозначно разрешених извора из поља sourceIds овог записа, пре претраге и филтера. Нису додавани извори повезаних актера, предмета или питања.</p><p>Претражују се метаподаци, ID и адреса оригинала, не цео текст. Број није број преузетих или обрађених чланака, нити потврда тврдње или одговорности.</p>'+(!model.hasList?'<p role="status">Списак извора није доступан; празан приказ није доказ одсуства извора.</p>':model.held?'<p role="status">'+model.held+' референци је неразрешено, двосмислено или задржано због обухвата.</p>':'')+'<p><a href="#/'+route+'/'+esc(encodeURIComponent(model.id))+'?source-reference=encoded">Назад на '+(model.kind==='case'?'предмет':'профил')+'</a> · <a href="#/izvori">Цела библиотека без ограничења записа</a></p></section>';
  }
  window.DOSIJE_SOURCE_RECORD_SCOPE=Object.freeze({select,render});
})();
