/* Accessible presentation of explicit two-record comparisons in the investigation workspace. */
(function (host,factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else host.DOSSIER_INVESTIGATION_COMPARE_PANEL=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const useLabels={node_reference:'Запис досијеа',edge_reference:'Извор наведен уз везу',timeline_reference:'Хронологија',case_context:'Контекст предмета'};
  const claimLabels={source_fact:'Чињеница по извору',attributed_claim:'Приписани навод',disputed_claim:'Оспорени навод',inference:'Закључак за проверу',hypothesis:'Хипотеза',context:'Контекст предмета'};
  function render(host,comparison,{id,focus=true,recordHref}={}){
    if(!host?.ownerDocument||!comparison||typeof id!=='string'||!/^[-\w]+$/.test(id))return false;
    const make=(tag,text,cls)=>{const n=host.ownerDocument.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
    const addLink=(p,text,href,isRecord=false)=>{
      let safe='';
      if(isRecord){
        if(/^#\/(slucaj|osoba|subjekt)\/[\w%.+-]+(?:\?trag=[\w%.-]+)?$/u.test(href)&&!/%(?:0[0-9a-f]|1[0-9a-f]|2f|5c|7f)/i.test(href))safe=href;
      }else{
        try{const u=new URL(href);if(u.protocol==='https:'&&!u.username&&!u.password)safe=u.href;}catch{}
      }
      const a=make(safe?'a':'span',text);
      if(safe)a.href=safe;
      p.append(a);
    };
    const region=(title,key)=>{
      const s=make('section',null,'ic__group');const h=make('h3',title);h.id=id+'-'+key;s.setAttribute('aria-labelledby',h.id);s.append(h);return s;
    };
    const notice=(parent,text)=>parent.append(make('p',text,'ic__note'));
    const identity=(parent,node,side,key)=>{
      const pane=region(side,key);
      const name=make('p',null,'ic__name');addLink(name,node.title,recordHref?.(node.href)||node.href,true);
      pane.append(name);
      if(node.description)notice(pane,node.description);
      parent.append(pane);
      return pane;
    };
    const title=make('h2','Поређење два досијеа');title.id=id+'-title';title.tabIndex=-1;
    host.setAttribute('aria-labelledby',title.id);
    const columns=make('div',null,'ic__columns');
    const left=identity(columns,comparison.left,'Први досије','left');
    const right=identity(columns,comparison.right,'Други досије','right');
    function cite(parent,href,side){
      const titles=[...new Set(side.records.map(s=>s.title))];
      addLink(parent,titles.join(' / '),href);
      for(const s of side.records){
        const date=s.date&&s.dateKind==='publication'?'Објављено: '+s.date:'';
        if(s.publisher||date)notice(parent,[s.publisher,date].filter(Boolean).join(' · '));
      }
      return side.uses.map(k=>useLabels[k]).filter(Boolean).join(' · ')||'Улога цитата није означена';
    }
    function exclusive(parent,rows,which){
      parent.append(make('h4','Извори цитирани само овде'));
      if(!rows.length){notice(parent,'Нема засебног цитата у приказаном избору.');return;}
      const items=make('ul');
      for(const x of rows){const li=make('li');notice(li,cite(li,x.href,x[which]));items.append(li);}
      parent.append(items);
    }
    exclusive(left,comparison.leftOnlyCitations,'left');exclusive(right,comparison.rightOnlyCitations,'right');
    const shared=region('Исти цитирани извори','shared');
    notice(shared,comparison.notes.sharedCitations);
    if(comparison.sharedCitations.length){
      const list=make('ul');
      for(const x of comparison.sharedCitations){
        const li=make('li');
        notice(li,comparison.left.title+': '+cite(li,x.href,x.left));
        notice(li,comparison.right.title+': '+x.right.uses.map(k=>useLabels[k]).filter(Boolean).join(' · '));
        list.append(li);
      }
      shared.append(list);
    }else notice(shared,'Нема истог цитата у приказаном избору.');
    const byId=new Map();
    for(const x of [...comparison.sharedCitations,...comparison.leftOnlyCitations,...comparison.rightOnlyCitations]){
      for(const y of [...(x.left?.records||[]),...(x.right?.records||[])])if(!byId.has(y.id))byId.set(y.id,{...y,href:x.href});
    }
    function edges(rows,title,key,note,empty){
      const section=region(title,key);notice(section,note);
      if(!rows.length){notice(section,empty);return section;}
      const list=make('ul');
      const names=new Map([[comparison.left.id,comparison.left.title],[comparison.right.id,comparison.right.title]]);
      for(const x of rows){
        const li=make('li');li.append(make('strong',names.get(x.from)+' → '+names.get(x.to)),make('p',x.label||'Унета веза'));
        notice(li,(claimLabels[x.role]||'Врста тврдње није означена')+' · '+(x.period||'Период није утврђен'));
        if(x.evidenceLocator)notice(li,'Место у извору: '+x.evidenceLocator);
        const sources=make('ul');
        for(const sid of x.sourceIds){
          const item=byId.get(sid);
          if(item){const n=make('li');addLink(n,item.title,item.href);sources.append(n);}
        }
        li.append(sources);list.append(li);
      }
      section.append(list);return section;
    }
    host.replaceChildren(title,columns,
      edges(comparison.sourceDocumentedRelations,'Засебно документоване директне везе','direct',comparison.notes.sourceDocumentedRelations,'У овом избору нема засебно документоване директне везе.'),
      shared,
      edges(comparison.otherRegisteredClaims,'Наводи и друга тумачења у записима','claims','Задржан је статус навода из записа; извор није независно проверен.','Нема других унетих тврдњи за ова два досијеа.'),
      edges(comparison.participantOrCaseContext,'Контекст предмета','context',comparison.notes.participantOrCaseContext,'Нема приказаног контекста предмета за ова два досијеа.'));
    if(focus)title.focus();
    return true;
  }
  return Object.freeze({render});
});
