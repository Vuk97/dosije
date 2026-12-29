/* English comparison of the existing Serbian Vlast board: no second term engine or data copy. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root.location.pathname.endsWith('/en/power.html')) api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const OCT24 = '2026-10-24';
  const GROUPS = {
    vrh:'Highest public offices',vlada:'Government portfolios',bezbednost:'Prosecution and security',
    nezavisna:'Independent bodies',preduzeca:'State-owned enterprises',gradovi:'City mayors'
  };
  const POSTS = {
    'predsednik-republike':'President of the Republic',
    'predsednik-vlade':'Prime Minister',
    'potpredsednik-vlade':'Deputy Prime Ministers',
    'predsednik-skupstine':'Speaker of the National Assembly',
    'm:finansije':'Minister of Finance','m:mup':'Minister of the Interior',
    'm:spoljni':'Minister of Foreign Affairs','m:odbrana':'Minister of Defence',
    'm:pravda':'Minister of Justice','m:privreda':'Minister of Economy',
    'm:gradjevina':'Minister of Construction and Transport','m:energetika':'Minister of Mining and Energy',
    'm:trgovina':'Minister of Trade','m:poljoprivreda':'Minister of Agriculture',
    'm:ekologija':'Minister of Environmental Protection','m:zdravlje':'Minister of Health',
    'm:prosveta':'Minister of Education','m:rad':'Minister of Labour, Veterans and Social Affairs',
    'm:uprava':'Minister of Public Administration and Local Self-Government','m:kultura':'Minister of Culture',
    'm:informisanje':'Minister of Information and Telecommunications','m:nauka':'Minister of Science, Technological Development and Innovation',
    'm:sport':'Minister of Sport','m:turizam':'Minister of Tourism and Youth',
    'm:evropa':'Minister for European Integration','m:manjine':'Minister for Human and Minority Rights',
    'm:porodica':'Minister for Family Welfare and Demography','m:selo':'Minister for Rural Welfare',
    'm:ulaganja':'Minister for Public Investment','m:bezportfelja':'Ministers without Portfolio',
    'm:ostali':'Earlier portfolios and ministers with no portfolio recorded',
    vjt:'Supreme (formerly Republic) Public Prosecutor',tok:'Chief Public Prosecutor for Organised Crime',
    bia:'Director of the Security Information Agency (BIA)',policija:'Director of Police',
    guverner:'Governor of the National Bank of Serbia',ask:'Director of the Agency for Prevention of Corruption',
    poverenik:'Commissioner for Information of Public Importance',dri:'President of the State Audit Institution',
    rem:'Chair of the Regulatory Authority for Electronic Media Council (formerly RRA)',
    ombudsman:'Protector of Citizens (Ombudsman)',ravnopravnost:'Commissioner for Protection of Equality',
    eps:'Director of Electric Power Industry of Serbia (EPS)',srbijagas:'Director of Srbijagas',
    telekom:'General Director of Telekom Srbija',zeleznice:'Director of Serbian Railways',
    infrastruktura:'Director of Serbian Railway Infrastructure',posta:'Director of Post of Serbia',
    aerodromi:'Director of Airports of Serbia',ant:'Director of Nikola Tesla Airport',
    'grad:beograd':'Mayor of Belgrade','grad:novi-sad':'Mayor of Novi Sad',
    'grad:nis':'Mayor of Niš','grad:kragujevac':'Mayor of Kragujevac'
  };
  const KINDS={r:'Register of offices',d:'Office named in an asset declaration',p:'Dosije profile'};
  const LEVELS={c:'Fact according to the source',n:'Attributed statement',s:'Disputed',z:'Conclusion',h:'Suspicion',u:'Level not recorded'};
  const ACTING={vd:'Acting officeholder',po:'Chair of temporary authority'};
  const TAGS={recorded:'Recorded for this date',open:'No end recorded',last:'Last recorded',uncertain:'Uncertain',conflict:'Conflicting records',handover:'Handover on this date',vacancy:'Explicit cessation or temporary authority',missing:'No record'};
  const CYR=Object.fromEntries([...Array.from('абвгдђежзијклмнопрстћуфхцчшљњџ').map((c,i)=>[c,'a b v g d đ e ž z i j k l m n o p r s t ć u f h c č š lj nj dž'.split(' ')[i]])]);
  for (const k of Object.keys(CYR)) CYR[k.toUpperCase()]=CYR[k][0].toUpperCase()+CYR[k].slice(1);
  const latin=x=>Array.from(String(x||'')).map(c=>CYR[c]||c).join('');
  const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const isText=x=>typeof x==='string';
  const id=x=>isText(x)&&/^[a-z0-9][a-z0-9-]{0,120}$/.test(x);
  const own=(x,k)=>Object.hasOwn(x,k);
  const need=(v,msg)=>{if(!v)throw Error(msg);};
  const lookup=(m,key,fallback)=>own(m,key)?m[key]:fallback;
  function dateText(value){
    const m=/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(String(value||''));
    if(!m)return String(value||'');
    if(!m[2])return m[1];
    if(!MONTHS[+m[2]-1])return value;
    return (m[3]?+m[3]+' ':'')+MONTHS[+m[2]-1]+' '+m[1];
  }
  function windowText(E,w,differs=false){
    if(w[0]===w[1])return dateText(w[0]);
    if(differs)return dateText(w[0])+' or '+dateText(w[1])+' (records disagree)';
    for(const v of [w[0].slice(0,7),w[0].slice(0,4)]){
      const a=E.spanOf(v);if(a[0]===w[0]&&a[1]===w[1])return dateText(v);
    }
    return 'between '+dateText(w[0])+' and '+dateText(w[1]);
  }
  function period(E,t){
    if(t.seen)return 'Recorded only: '+t.seen.map(w=>windowText(E,w)).join('; ');
    return 'From '+windowText(E,t.a,!!t.ad)+(t.b?' to '+windowText(E,t.b,!!t.bd):'; no end recorded');
  }
  const last=h=>h.why==='posle-snimka'||h.why==='posle-vlade';
  const holderState=h=>last(h)?'last':({c:'recorded',o:'open',u:'uncertain'}[h.s]||'uncertain');
  function rowState(row){
    if(row.state==='nema')return 'missing';
    if(row.state==='prazno')return 'vacancy';
    if(row.state==='sukob')return 'conflict';
    if(row.state==='smena')return 'handover';
    if(row.holders.some(h=>h.s==='c'))return 'recorded';
    if(row.holders.some(h=>h.s==='o'))return 'open';
    return row.holders.some(last)?'last':'uncertain';
  }
  function counts(rows){const n=Object.fromEntries(Object.keys(TAGS).map(k=>[k,0]));for(const row of rows)n[rowState(row)]++;return n;}
  function reason(E,b,h){
    const t=h.t;
    switch(h.why){
      case 'pocetak':return 'The start is recorded only as '+windowText(E,t.a)+'. It is not known whether the term had begun on this date.';
      case 'pocetak-razlika':return 'The recorded start dates disagree: '+windowText(E,t.a,true)+'.';
      case 'kraj':return 'The end is recorded only as '+windowText(E,t.b)+'. It is not known whether the term continued on this date.';
      case 'kraj-razlika':return 'The recorded end dates disagree: '+windowText(E,t.b,true)+'.';
      case 'sledeci':return 'No end is recorded; the next record begins somewhere in this period.';
      case 'izmedju':return 'Recorded before and after this date, but not on the date itself.';
      case 'star-upis':return 'The entry has no end and is too old to establish the holder for this date.';
      case 'posle-snimka':return 'The register was read on '+dateText(b.snapshot)+'. Changes after that reading have not been verified.';
      case 'posle-vlade':return 'The most recent cabinet check was '+dateText(b.cabinetSeen[0])+'. Changes after that check have not been verified.';
      case 'samo-godina':return 'The source records only '+windowText(E,h.at)+', not a specific day.';
      case 'dan':return 'The source records the office on this exact day.';
      case 'vlada':return 'Register read on '+dateText(b.snapshot)+'; cabinet observation on '+dateText(b.cabinetSeen[0])+'.';
      default:return '';
    }
  }
  function safeURL(x){
    if(!isText(x)||!/^https?:\/\/[^\s<>"\x00-\x1f\x7f]+$/.test(x)||x.includes('\\'))return '';
    try{const u=new URL(x);return !u.username&&!u.password&&!!u.hostname?x:'';}catch(_){return '';}
  }
  function person(b,p){
    const x=b.people[p];need(x&&id(x[0])&&isText(x[1]),'person identity');
    return {id:x[0],name:latin(x[1]),original:x[1],href:'../index.html#/osoba/'+encodeURIComponent(x[0])};
  }
  // A recorded date preserves its literal precision. Empty means no date was supplied;
  // non-date strings are not admissible evidence or quiet-mode presentation text.
  function recordedDate(E,value){
    if(value==='')return true;
    if(!isText(value)||!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value)||value.slice(0,4)==='0000')return false;
    return E.isDay(value+(value.length===4?'-01-01':value.length===7?'-01':''));
  }
  // The stock engine consumes the existing board. These checks reject malformed identities, not valid roles.
  function prepare(E,raw){
    need(raw&&raw.v===1&&E.isDay(raw.edition)&&E.isDay(raw.snapshot)&&Array.isArray(raw.groups)&&Array.isArray(raw.posts)&&Array.isArray(raw.people)&&Array.isArray(raw.terms)&&Array.isArray(raw.vacant)&&Array.isArray(raw.cabinets)&&raw.sources&&typeof raw.sources==='object'&&!Array.isArray(raw.sources),'board shape');
    const unique=(rows,valid,msg)=>{const keys=new Set();for(const x of rows){need(valid(x)&&!keys.has(x[0]),msg);keys.add(x[0]);}return keys;};
    const groups=unique(raw.groups,x=>Array.isArray(x)&&x.length===2&&id(x[0])&&isText(x[1]),'group');
    const posts=unique(raw.posts,x=>Array.isArray(x)&&x.length===5&&isText(x[0])&&/^[a-z0-9:-]+$/.test(x[0])&&groups.has(x[1])&&isText(x[2])&&(x[3]===0||x[3]===1)&&isText(x[4]),'office');
    unique(raw.people,x=>Array.isArray(x)&&x.length===2&&id(x[0])&&isText(x[1])&&!!x[1],'person');
    const window=w=>Array.isArray(w)&&w.length===2&&w.every(E.isDay)&&w[0]<=w[1];
    const personIndex=n=>Number.isInteger(n)&&n>=0&&n<raw.people.length;
    const sources=a=>Array.isArray(a)&&a.every(i=>isText(i)&&own(raw.sources,i));
    for(const [k,s] of Object.entries(raw.sources))need(k&&Array.isArray(s)&&s.length===4&&s.every(isText)&&recordedDate(E,s[2]),'source');
    for(const t of raw.terms){
      need(t&&posts.has(t.o)&&personIndex(t.p)&&(!t.v||own(ACTING,t.v))&&Array.isArray(t.r)&&t.r.length>0&&(t.seen?Array.isArray(t.seen)&&t.seen.length&&t.seen.every(window):window(t.a)&&(!t.b||window(t.b))),'term');
      for(const r of t.r)need(Array.isArray(r)&&r.length===11&&r.slice(0,7).every(isText)&&recordedDate(E,r[3])&&recordedDate(E,r[4])&&sources(r[7])&&isText(r[8])&&(r[9]===0||Array.isArray(r[9])&&r[9].length>0&&r[9].every(value=>value!==''&&recordedDate(E,value)))&&(!r[10]||Array.isArray(r[10])&&isText(r[10][0])&&sources(r[10][1])),'record');
    }
    for(const v of raw.vacant)need(v&&posts.has(v.o)&&personIndex(v.p)&&E.isDay(v.d)&&isText(v.t)&&sources(v.s),'cessation');
    need(raw.cabinets.every(window)&&(!raw.cabinetSeen||Array.isArray(raw.cabinetSeen)&&raw.cabinetSeen.length===3&&E.isDay(raw.cabinetSeen[0])&&isText(raw.cabinetSeen[1])&&sources(raw.cabinetSeen[2])),'cabinet');
    return E.prepare(raw);
  }
  function readDates(E,search,today){
    const q=new URLSearchParams(search),pick=(key,def)=>{const v=q.getAll(key);return v.length===0?def:v.length===1&&E.isDay(v[0])&&v[0]>=E.MIN&&v[0]<=today?v[0]:null;};
    return {date:pick('date',today),compare:pick('compare',OCT24<=today?OCT24:today)};
  }
  function civilToday(win,edition){
    try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Belgrade',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new win.Date());const get=x=>parts.find(p=>p.type===x).value;return get('year')+'-'+get('month')+'-'+get('day');}
    catch(_){return edition;}
  }
  function start(win){
    const E=win.VlastEngine,T=win.DOSIJE_TISINA,doc=win.document,$=i=>doc.getElementById(i),host=$('power-board'),status=$('power-status');
    const form=$('power-form'),date=$('power-date'),compare=$('power-compare'),submit=$('power-submit');
    const href=win.location.href, still=()=>win.location.href===href;
    const clear=n=>{n.textContent='';};
    const hide=msg=>{clear(host);host.hidden=true;status.textContent=msg;};
    const el=(tag,text,klass)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=text;if(klass)x.className=klass;return x;};
    const add=(p,tag,text,klass)=>{const x=el(tag,text,klass);p.append(x);return x;};
    const guarded=values=>T.quiet()&&T.hits(values.filter(isText).join(' '));
    function link(parent,label,url,lang){
      const a=add(parent,'a',label);a.href=url;a.rel='noopener noreferrer';if(lang)a.lang=lang;return a;
    }
    let sourceAnchors=[];
    const officeDay=(b,row,day)=>lookup(POSTS,row.key,latin(b.post[row.key][2]))+' · Compared on '+dateText(day);
    function qualifySourceNames(){
      // Only already-visible, safe anchors participate. Distinct destinations
      // sharing the same visible label get a derived ordinal, not a raw ID.
      const groups=new Map();
      for(const {label,url} of sourceAnchors){
        if(!groups.has(label))groups.set(label,new Set());
        groups.get(label).add(url);
      }
      const ranks=new Map([...groups].map(([label,urls])=>[label,[...urls].sort()]));
      for(const {anchor,label,url,parts} of sourceAnchors){
        const group=ranks.get(label);
        const suffix=group.length>1?'Source link '+(group.indexOf(url)+1)+' of '+group.length+' with this label':'';
        anchor.setAttribute('aria-label',[label,...parts,suffix].filter(Boolean).join(' · '));
      }
    }
    function sourceList(parent,b,ids,context,meaning){
      const list=add(parent,'ul');
      for(const sid of [...new Set(ids)]){
        const item=add(list,'li'),s=b.sources[sid];
        if(!s){add(item,'span','Source record unavailable: '+sid);continue;}
        const [title,publisher,published,url]=s;
        if(guarded([context,sid,title,publisher,url])){add(item,'span','Source details held during election silence.');continue;}
        const label=(publisher?publisher+': ':'')+title;
        if(safeURL(url)){
          const anchor=link(item,label,url,'sr-Cyrl');
          const parts=[...meaning,context?'Person named in the record: '+latin(context):'',published?'Source dated '+dateText(published):'Source date not recorded']
            .filter(part=>part&&!guarded([part]));
          sourceAnchors.push({anchor,label,url,parts});
        }else add(item,'span',label+' (no safe source link)');
        if(published)add(item,'span',' · '+dateText(published));
      }
    }
    function personName(parent,b,p){
      const who=person(b,p);
      if(guarded([who.original,who.href])){add(parent,'span','Name held during election silence.');return '';}
      link(parent,who.name,who.href);if(who.name!==who.original){const o=add(parent,'small',' · '+who.original,'muted');o.lang='sr-Cyrl';}
      return who.original;
    }
    function sourceRecord(parent,b,r,context,office){
      const item=add(parent,'li');
      if(guarded([context,...r.slice(0,7),r[8],r[10]&&r[10][0]])){add(item,'p','Source record details held during election silence.');return;}
      const kindLevel=lookup(KINDS,r[0],'Record kind not recorded')+' · '+lookup(LEVELS,r[6],LEVELS.u);
      add(item,'p',kindLevel);
      const sr=add(item,'p',[r[1],r[2],r[8]].filter(Boolean).join(' · '));sr.lang='sr-Cyrl';
      const timing=r[9]?'Observed: '+r[9].map(dateText).join(', '):'Recorded period: '+dateText(r[3])+(r[4]?' to '+dateText(r[4]):'; no end recorded');
      add(item,'p',timing);
      if(r[5]){const by=add(item,'p','Appointing authority in the record: '+r[5]);by.lang='sr-Cyrl';}
      else if(r[0]!=='p')add(item,'p','Appointing authority not recorded.','muted');
      sourceList(item,b,r[7],context,[office,kindLevel,timing]);
      if(r[10]){const end=add(item,'p','Recorded cessation: '+r[10][0]);end.lang='sr-Cyrl';sourceList(item,b,r[10][1],context,[office,'Recorded cessation']);}
    }
    function holder(parent,b,row,h,day){
      const box=add(parent,'div',undefined,'person'),name=add(box,'p'),context=personName(name,b,h.p);
      add(box,'p',period(E,h.t));
      add(box,'span',TAGS[holderState(h)],'status-tag '+holderState(h));
      if(h.t.v)add(box,'span',ACTING[h.t.v],'status-tag');
      if(row.state==='smena')add(box,'span',h.out?'Outgoing on this date':'Incoming on this date','status-tag');
      const why=reason(E,b,h);if(why)add(box,'p',why,'muted');
      const details=add(box,'details');add(details,'summary','Records and sources ('+h.t.r.length+')');
      const list=add(details,'ul');for(const r of h.t.r)sourceRecord(list,b,r,context,officeDay(b,row,day));
      if((h.why==='vlada'||h.why==='posle-vlade')&&b.cabinetSeen){add(details,'p','Source for cabinet observation:');sourceList(details,b,b.cabinetSeen[2],context,[officeDay(b,row,day),'Source for cabinet observation: '+dateText(b.cabinetSeen[0])]);}
    }
    function side(parent,b,row,day){
      const box=add(parent,'section',undefined,'day');add(box,'h4',dateText(day));const state=rowState(row);
      add(box,'span',TAGS[state],'status-tag '+state);
      if(state==='missing')add(box,'p','No record for this date. That does not establish that the office was vacant.');
      if(state==='conflict')add(box,'p','The recorded holders disagree. Both records are shown.');
      if(state==='vacancy'){
        const v=row.vacant;add(box,'p',v.k==='t'?'Temporary authority is recorded; no holder is established for this date.':'The source records cessation of a term; no holder is established for this date.');
        const note=add(box,'p');const context=personName(note,b,v.p);
        if(!guarded([context,v.t])){const raw=add(box,'p',v.t);raw.lang='sr-Cyrl';}
        else add(box,'p','Record detail held during election silence.');
        sourceList(box,b,v.s,context,[officeDay(b,row,day),v.k==='t'?'Temporary authority is recorded; no holder is established for this date.':'The source records cessation of a term; no holder is established for this date.']);
      }
      for(const h of row.holders)holder(box,b,row,h,day);
      if(row.maybe.length){add(box,'p','Other possible recorded holders:','muted');for(const h of row.maybe)holder(box,b,row,h,day);}
      if(!b.post[row.key][3]&&row.holders.length)add(box,'p','The record may be incomplete for this multiple-holder office.','muted');
      for(const [label,t] of [['Previous recorded holder',row.prev],['Next recorded holder',row.next]]){
        if(!t)continue;const around=add(box,'p',label+': ','muted');personName(around,b,t.p);
        if(t.v)add(around,'span',' · '+ACTING[t.v]);add(around,'span',' · '+period(E,t));
      }
    }
    function draw(b,a,c){
      if(!still())return hide('The address changed. Reload to read its records.');
      const A=E.board(b,a),B=E.board(b,c);
      need(A.length===b.posts.length&&B.length===b.posts.length&&A.every((r,i)=>r.key===B[i].key&&r.key===b.posts[i][0]),'board order');
      sourceAnchors=[];
      const fragment=doc.createDocumentFragment();
      add(fragment,'h2','Recorded office comparison');
      add(fragment,'p','Source edition: '+dateText(b.edition)+' · register snapshot: '+dateText(b.snapshot)+(b.cabinetSeen?' · cabinet observation: '+dateText(b.cabinetSeen[0]):'' )+'.','note');
      if(a>b.edition||c>b.edition)add(fragment,'p','At least one selected date is later than the edition. No later changes have been added to this record.','muted');
      const sum=add(fragment,'div',undefined,'counts');
      for(const [d,rows] of [[a,A],[c,B]]){
        const box=add(sum,'div');add(box,'h3',dateText(d));add(box,'p',rows.length+' offices, not a count of people.');
        const l=add(box,'ul'),n=counts(rows);for(const k of Object.keys(TAGS))add(l,'li',TAGS[k]+': '+n[k]);
      }
      const nav=add(fragment,'nav',undefined,'group-jump');nav.setAttribute('aria-label','Office groups');
      for(const [key,label] of b.groups){const x=add(nav,'a',lookup(GROUPS,key,latin(label)));x.href='#power-'+key;}
      for(const [key,label] of b.groups){
        const section=add(fragment,'section');const h=add(section,'h2',lookup(GROUPS,key,latin(label)));h.id='power-'+key;
        for(let i=0;i<A.length;i++){
          const [post,group,sr]=b.posts[i];if(group!==key)continue;
          const card=add(section,'article',undefined,'card');add(card,'h3',lookup(POSTS,post,latin(sr)));
          if(!own(POSTS,post))add(card,'p','Original office label: '+sr,'muted');
          const both=add(card,'div',undefined,'compare');side(both,b,A[i],a);side(both,b,B[i],c);
        }
      }
      // Nothing from a malformed or superseded response is committed to the live DOM.
      if(!still())return hide('The address changed. Reload to read its records.');
      qualifySourceNames();
      clear(host);host.append(fragment);host.hidden=false;status.textContent=A.length+' offices compared.';
    }
    async function open(){
      if(!E||!T||typeof T.ready!=='function'||typeof T.quiet!=='function'||typeof T.hits!=='function')return hide('The authority record is unavailable. Reload, or open the Serbian authority board.');
      await T.ready();if(!still())return hide('The address changed. Reload to read its records.');
      const url=new URL('../vlast-data/osnova.json',href);
      const response=await win.fetch(url.href,{credentials:'same-origin',redirect:'error'});
      if(!still()||!response||response.ok!==true||response.redirected!==false||response.url!==url.href)throw Error('source response');
      const b=prepare(E,await response.json());if(!still())throw Error('address changed');
      const today=civilToday(win,b.edition),sel=readDates(E,new URL(href).search,today);
      date.max=compare.max=today;date.disabled=compare.disabled=submit.disabled=false;
      date.value=sel.date||'';compare.value=sel.compare||'';
      form.addEventListener('submit',event=>{
        event.preventDefault();if(!E.isDay(date.value)||!E.isDay(compare.value)||date.value<E.MIN||compare.value<E.MIN||date.value>today||compare.value>today){hide('Select two valid dates no later than today.');return;}
        // Native navigation makes the exact two dates shareable; no stale response can replace them.
        win.location.assign('power.html?date='+date.value+'&compare='+compare.value);
      });
      if(!sel.date||!sel.compare)return hide('Select two valid dates no later than today.');
      draw(b,sel.date,sel.compare);
    }
    return open().catch(()=>hide('The authority record could not be read. No officeholders are being shown. Retry or open the Serbian authority board.'));
  }
  return Object.freeze({OCT24,GROUPS,POSTS,TAGS,latin,dateText,windowText,period,rowState,holderState,counts,reason,person,safeURL,prepare,readDates,civilToday,start});
});
