(() => {
  'use strict';
  const CODE = /^[789][0-9]{4}$/;
  const SECTIONS = [
    ['election','Избори 2026.'],['grants','Медијски конкурси'],['offices','Јавне функције'],
    ['cases','Предмети'],['procurement','Јавне набавке'],['articles','Чланци']
  ];
  const UNKNOWN = 'немамо податак';
  const ABSENCE_REASON = 'NO_SOURCE_ROWS_IN_STAGED_SECTIONS';
  const EMPTY_COVERAGE = 'У овом издању немамо доступне изворне записе за ову шифру. То не значи да извори или подаци не постоје.';
  const ABSENT_SECTION = Object.freeze({
    election:'о изборима за народне посланике 2026. године',
    grants:'о медијским конкурсима',
    offices:'о јавним функцијама',
    cases:'о предметима повезаним са општином',
    procurement:'о јавним набавкама',
    articles:'о чланцима повезаним са општином'
  });
  const STYLE = 'display:block;box-sizing:border-box;max-width:100%;min-width:0;overflow-wrap:anywhere;word-break:break-word;';
  const esc = value => String(value ?? UNKNOWN).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeURL = value => {
    if (typeof value !== 'string' || /\s|\\/.test(value)) return null;
    try {
      const u = new URL(value);
      return ['http:','https:'].includes(u.protocol) && !u.username && !u.password ? value : null;
    } catch { return null; }
  };
  const codeOK = value => typeof value === 'string' && CODE.test(value);
  const idOK = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/.test(value);
  const KINDS = Object.freeze({'archive capture':'снимљено','archive capture of list names':'снимљено','checked':'прочитано','publication':'објављено',
    'article date in geo index':'објављено','article date in retained exact URL and publisher metadata':'објављено','case status date':'стање на дан',
    'observed register':'прочитано','registry last modification':'последња измена'});
  const day = v => /^\d{4}-\d{2}-\d{2}$/.test(v||'') ? v.split('-').reverse().map(Number).join('. ')+'.' : /^\d{4}$/.test(v||'') ? v+'.' : String(v||'');
  const num = v => typeof v==='number' && Number.isFinite(v) ? v.toLocaleString('sr-RS') : UNKNOWN;
  const cite = ref => {
    const url = safeURL(ref?.url);
    if (!url || typeof ref.publisher !== 'string' || typeof ref.date !== 'string') return '';
    return `<a href="${esc(url)}" rel="noopener noreferrer">${esc(ref.publisher)}</a> <small>(${esc(KINDS[ref.dateKind]?KINDS[ref.dateKind]+' ':'')}${esc(day(ref.date))})</small>`;
  };
  const citations = rows => [...new Set((Array.isArray(rows) ? rows : []).map(cite).filter(Boolean))].join('; ');
  // A row without a public source and a date is never shown.
  const usable = rows => (Array.isArray(rows) ? rows : []).filter(r => r && typeof r==='object' && typeof r.date==='string' && citations(r.sources));
  // Grant row dates identify the award year, not a payment or the archive date.
  // Keep the existing three columns: the row's own citation sits below its year.
  const validGrantDate = value => {
    if (typeof value!=='string' || !/^\d{4}(?:-\d{2}-\d{2})?$/.test(value) || value.slice(0,4)==='0000') return false;
    if (value.length===4) return true;
    const date=new Date(value+'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value;
  };
  const datedRefs = refs => (Array.isArray(refs)?refs:[]).filter(ref=>
    ref && typeof ref.url==='string' && /^https?:\/\//i.test(ref.url) && !/[\x00-\x20\x7f]/.test(ref.url) &&
    typeof ref.publisher==='string' && ref.publisher.trim() && validGrantDate(ref.date));
  const grantCitations = refs => citations(datedRefs(refs));
  const grantUsable = rows => usable(rows).filter(r=>validGrantDate(r.date) && grantCitations(r.sources));
  const grantYear = r => esc(r.year ?? r.date)+
    `<br><small>${r.dateKind==='award year, day unknown'?'Година доделе (дан није наведен): ': 'Датум записа: '}${esc(day(r.date))}<br>Извор: ${grantCitations(r.sources)}</small>`;
  const electionCitations = refs => [...new Set(datedRefs(refs).map(ref=>{
    const link=cite(ref);
    if(!link)return '';
    const role=ref.dateKind==='archive capture'?'Архивирани извоз резултата: ':
      ref.dateKind==='archive capture of list names'?'Архивирани запис назива листа: ':'';
    return role+link;
  }).filter(Boolean))].join('; ');
  const electionUsable = rows => usable(rows).filter(r=>validGrantDate(r.date) && electionCitations(r.sources));
  const electionLabel = r => esc(r.label ?? UNKNOWN)+
    `<br><small>${r.dateKind==='archive capture'?'Датум архивског снимка: ':'Датум записа: '}${esc(day(r.date))}<br>Извор: ${electionCitations(r.sources)}</small>`;
  const allSources = rows => `<p><small>Извор: ${citations(datedRefs(rows.flatMap(r=>r.sources)))}</small></p>`;
  const CELL = 'padding:.4rem .5rem;border-top:1px solid rgba(160,190,170,.4);text-align:left;vertical-align:top;overflow-wrap:break-word;';
  const table = (heads, rows) => `<table style="width:100%;border-collapse:collapse;margin:.5rem 0"><thead><tr>${heads.map(h=>`<th scope="col" style="${CELL}white-space:nowrap">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td style="${CELL}${/^[\d.,]+%?$/.test(String(c))?'white-space:nowrap':''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const more = (label, all, shown, draw) => draw(all.slice(0,shown)) + (all.length>shown ? `<details><summary style="cursor:pointer;padding:.6rem 0;min-height:24px">${label} (још ${num(all.length-shown)})</summary>${draw(all.slice(shown))}</details>` : '');
  const caseHref = id => idOK(id) ? `#/slucaj/${esc(id)}` : '';
  const period = r => `${r.from ? day(r.from) : 'почетак није уписан'} – ${r.to ? day(r.to) : 'крај није уписан'}`;
  const DRAW = {
    election(rows, s) {
      const valid = s.totals?.valid, t = s.totals || {};
      const sorted = [...rows].sort((a,b)=>(b.votes||0)-(a.votes||0));
      const line = t.registered ? `<p>Уписано ${num(t.registered)} бирача, гласало ${num(t.appeared)} (${(100*t.appeared/t.registered).toFixed(1).replace('.',',')}%), на ${num(t.stations)} бирачких места. Неважећих листића: ${num(t.invalid)}.</p>` : '';
      return line + more('Прикажи све листе', sorted, 5, part => table(['Листа','Гласови','Удео'], part.map(r=>[electionLabel(r), num(r.votes), valid ? (100*r.votes/valid).toFixed(1).replace('.',',')+'%' : UNKNOWN]))) + allSources(rows);
    },
    grants(rows) { return table(['Година','Архивски редови','Номинални износ, РСД'], rows.map(r=>[grantYear(r), num(r.count), num(r.rsd)])) + '<p><small>Архивски редови могу да се преклапају. Број редова није број јединствених додела, а номинални збир није потврда исплате.</small></p>'; },
    offices(rows) {
      const sorted = [...rows].sort((a,b)=>Number(Boolean(a.to))-Number(Boolean(b.to)) || String(b.from||'').localeCompare(String(a.from||'')));
      return more('Прикажи све уписе', sorted, 8, part => table(['Функционер','Функција и период','Извор'], part.map(r=>[esc(r.officeholder ?? UNKNOWN),
        `${esc(String(r.publicFunction ?? UNKNOWN).replace(/^функција према регистру:\s*/u,''))}${r.institution?`, ${esc(r.institution)}`:''}<br><small>${esc(period(r))}</small>`, citations(r.sources)])));
    },
    cases(rows) { return `<ul style="padding-left:1.2rem">${rows.map(r=>`<li style="margin:.5rem 0"><a href="${caseHref(r.caseId)||'#/slucajevi'}">${esc(r.title || 'Отвори предмет')}</a>${r.category?` · ${esc(r.category)}`:''}<br><small>${r.localityRole&&r.dateKind==='reviewed source event date'?'Датум/период из записа':'Стање на дан'} ${esc(day(r.date))} ${r.localityRole&&r.qualification?esc(r.qualification)+' ':''}Извор: ${citations(r.sources)}</small></li>`).join('')}</ul>`; },
    procurement(rows) { return `<ul style="padding-left:1.2rem">${rows.map(r=>`<li style="margin:.5rem 0">${r.procurementId?`Набавка ${esc(r.procurementId)}`:`<a href="${caseHref(r.caseId)||'#/slucajevi'}">Отвори предмет</a>`} · ${esc(day(r.date))}<br><small>${r.qualification?esc(r.qualification)+' ':''}Извор: ${citations(r.sources)}</small></li>`).join('')}</ul>`; },
    articles(rows) { return more('Прикажи све чланке', rows, 6, part => `<ul style="padding-left:1.2rem">${part.map(r=>`<li style="margin:.3rem 0">${citations(r.sources)}${['reviewed-city-authority','reviewed-local-project','reviewed-municipal-authority'].includes(r.localityRole)&&r.qualification?' <small>'+esc(r.qualification)+'</small>':''}</li>`).join('')}</ul>`); },
  };
  const COVERAGE_NOTES = Object.freeze({
    TYPED_REGISTER_ROWS:Object.freeze({
      NO_TYPED_ROW:'У прегледаном обиму задржаног регистра нема уписа са овом званичном шифром.',
      TYPED_ROW_NO_QUALIFIED_ROWS:'Задржани регистар садржи упис за ову шифру, али ниједан ред није квалификован за приказ уз извор и датум.'
    }),
    REVIEWED_PLACE_GRAPH:Object.freeze({
      NO_REVIEWED_PLACE_LINK:'У прегледаним записима графа нема потврђене везе са овом званичном шифром.',
      NO_QUALIFIED_ROWS:'У прегледаним записима графа ниједан повезани запис за ову шифру није квалификован за приказ уз извор и датум.'
    })
  });
  function coverageNote(key, coverage) {
    if (!coverage || typeof coverage!=='object' || Array.isArray(coverage) || !Array.isArray(coverage.sources) ||
        typeof coverage.basis!=='string' || typeof coverage.result!=='string' || !Object.hasOwn(COVERAGE_NOTES,coverage.basis)) return '';
    const expectedBasis=['election','grants'].includes(key)?'TYPED_REGISTER_ROWS':
      ['offices','cases'].includes(key)?'REVIEWED_PLACE_GRAPH':null;
    if (coverage.basis!==expectedBasis || !Object.hasOwn(COVERAGE_NOTES[coverage.basis],coverage.result)) return '';
    const refs=key==='election'
      ? [...new Set(coverage.sources.map(ref=>{
          const link=cite(ref);
          if (!link) return '';
          const role=ref.dateKind==='archive capture'?'Архивирани извоз резултата: ':
            ref.dateKind==='archive capture of list names'?'Архивирани запис назива листа: ':'';
          return role+link;
        }).filter(Boolean))].join('; ')
      : citations(coverage.sources);
    const explanation=key==='election'&&coverage.result==='NO_TYPED_ROW'
      ? 'У задржаном изводу РИК-а нема реда за ову званичну шифру. То није податак о нула бирача или гласова.'
      : key==='election'&&coverage.result==='TYPED_ROW_NO_QUALIFIED_ROWS'
        ? 'У овом приказу нема квалификованих изборних редова са извором и датумом. Резултат није утврђен.'
        : COVERAGE_NOTES[coverage.basis][coverage.result];
    return `<p><small>${explanation} То се односи само на овај преглед, не на све могуће изворе.${refs?` Прегледани извор: ${refs}`:''}</small></p>`;
  }
  function summary(sections, qualified) {
    const e = qualified.election, g = qualified.grants, o = qualified.offices, t = e.length ? sections.election.totals || {} : {}, out = [];
    if (e.length) { const top = [...e].sort((a,b)=>(b.votes||0)-(a.votes||0))[0]; out.push(`Највише гласова 25. октобра 2026: ${esc(top.label)} (${num(top.votes)})`); }
    if (t.registered) out.push(`излазност ${(100*t.appeared/t.registered).toFixed(1).replace('.',',')}%`);
    if (g.length) out.push(`${num(g.reduce((n,r)=>n+(r.rsd||0),0))} РСД — номинални збир архивских редова о медијским конкурсима ${esc(g[0].year)}–${esc(g[g.length-1].year)}`);
    if (o.length) out.push(`${num(o.length)} уписа јавних функција`);
    return out.length ? `<ul style="padding-left:1.2rem">${out.map(x=>`<li>${x[0].toLocaleUpperCase('sr-RS')+x.slice(1)}</li>`).join('')}</ul>` : '';
  }
  function qualifiedSections(data, code) {
    if (!codeOK(code) || !data || data.version!==1 || data.code!==code || typeof data.name!=='string' ||
        !data.sections || Object.keys(data.sections).length!==SECTIONS.length ||
        SECTIONS.some(([key]) => !Object.hasOwn(data.sections,key))) throw new Error('Invalid municipal dossier identity');
    const qualified = {};
    for (const [key] of SECTIONS) {
      const s = data.sections[key];
      if (!s || !['DATA','UNKNOWN'].includes(s.status) || !Array.isArray(s.rows)) throw new Error('Invalid municipal dossier section');
      qualified[key] = s.status==='DATA' ? (key==='grants'?grantUsable(s.rows):key==='election'?electionUsable(s.rows):usable(s.rows)) : [];
    }
    return qualified;
  }
  function render(data, code) {
    const qualified=qualifiedSections(data,code);
    const empty = SECTIONS.every(([key])=>!qualified[key].length);
    let html=`<section style="${STYLE}" aria-label="Досије општине"><h2 style="${STYLE}">${esc(data.name)}</h2>${empty?`<p><strong>0/6 одељака са доступним изворним записима.</strong> ${EMPTY_COVERAGE}</p>`:''}${summary(data.sections,qualified)}`;
    html+='<p><button type="button" data-opstina-share-card>Преузми картицу за дељење (PNG)</button> <span role="status" data-opstina-share-status></span></p><p><small>Слика садржи само број доступних одељака, приказаних редова и изворних URL-ова; нема изборних резултата или личних података.</small></p>';
    for (const [key,label] of SECTIONS) {
      const s = data.sections[key], rows = qualified[key];
      const heading=key==='election'&&!rows.length?'Избори за народне посланике 2026.':label;
      html += `<section style="${STYLE}margin:2rem 0" data-opstina-section="${key}"><h3>${heading}</h3>`;
      if (rows.length) {
        html += DRAW[key](rows, s);
        const recipients = key==='grants' ? grantUsable(s.recipients) : [];
        if (recipients.length) html += `<h4>Прегледани примаоци</h4>${more('Прикажи све примаоце', recipients, 5, part => table(['Година','Прималац','Износ, РСД'], part.map(r=>[grantYear(r), esc(r.recipient ?? UNKNOWN), num(r.rsd)])))}${s.recipientNote?`<p><small>${esc(s.recipientNote)}</small></p>`:''}`;
        if (s.note) html += `<p style="${STYLE}"><small>${esc(s.note)}</small></p>`;
      } else {
        const held=s.status==='DATA'&&s.rows.length;
        html += held
          ? `<p>У овом издању ${UNKNOWN} ${ABSENT_SECTION[key]} који може да се прикаже уз употребљив извор и датум.</p>`
          : `<p>У овом издању ${UNKNOWN} ${ABSENT_SECTION[key]} са наведеним извором и датумом.</p>`;
        if (s.status==='UNKNOWN') html += coverageNote(key,s.coverage);
      }
      html += '</section>';
    }
    return html+`<p><small>Званична шифра: ${esc(code)}</small></p></section>`;
  }
  function renderDirectory(data) {
    if (!data || data.version!==1 || !Array.isArray(data.municipalities)) throw new Error('Invalid municipality directory');
    const seen=new Set();
    const keys=new Map(SECTIONS.map(([key,label])=>[key,key==='election'?'Избори за народне посланике 2026.':label]));
    const coreKeys=['election','grants','offices','cases'];
    const groups={twoOrMore:0,one:0,none:0};
    const rows=data.municipalities.map(row=>{
      if (!row || !codeOK(row.code) || seen.has(row.code) || typeof row.name!=='string' || !row.name.trim() ||
          !Array.isArray(row.knownSections) || row.knownSections.some(k=>!keys.has(k)) ||
          new Set(row.knownSections).size!==row.knownSections.length) throw new Error('Invalid municipality directory row');
      const empty = !row.knownSections.length;
      if ((Object.hasOwn(row,'status') || Object.hasOwn(row,'absenceReason')) &&
          (!empty || row.status!=='UNKNOWN' || row.absenceReason!==ABSENCE_REASON)) throw new Error('Invalid municipality directory row');
      seen.add(row.code);
      const coreCount=coreKeys.filter(key=>row.knownSections.includes(key)).length;
      groups[coreCount>=2?'twoOrMore':coreCount===1?'one':'none']++;
      const coverage=empty
        ? `<strong>${EMPTY_COVERAGE}</strong><div>Без доступних изворних записа: ${SECTIONS.map(([key,label])=>esc(key==='election'?'Избори за народне посланике 2026.':label)).join(' · ')}</div>`
        : `Доступни изворни записи: ${row.knownSections.map(k=>esc(keys.get(k))).join(' · ')}${row.knownSections.length<SECTIONS.length?`<div>У овом издању без доступних изворних записа: ${SECTIONS.filter(([key])=>!row.knownSections.includes(key)).map(([key])=>esc(keys.get(key))).join(' · ')}</div>`:''}`;
      return `<li style="${STYLE}padding:.5rem 0;border-top:1px solid #aaa"><a href="#/opstina/${esc(row.code)}">${esc(row.name)}</a> · ${esc(row.code)} · ${row.knownSections.length}/6 одељака са подацима<div>${coverage}</div></li>`;
    });
    return `<section style="${STYLE}" aria-label="Досијеи општина"><h2>Досијеи општина</h2><p>${rows.length} досијеа по званичним шифрама. Број одељака показује доступне изворне записе, не потпуност података.</p><p>Покривеност четири основна одељка у задржаном пресеку (избори за народне посланике, медијски конкурси, јавне функције, предмети): најмање два: <strong>${groups.twoOrMore}</strong>; један: <strong>${groups.one}</strong>; ниједан: <strong>${groups.none}</strong>. Ово није потпуна претрага свих могућих извора.</p><ul style="${STYLE}list-style:none;padding-left:0">${rows.join('')}</ul></section>`;
  }
  const targetOK=value=>value==='index'||codeOK(value);
  const exactHash=value=>value==='index'?'#/opstina':`#/opstina/${value}`;
  function shell(code) {
    return targetOK(code) ? `<div style="${STYLE}" data-opstina-dosije="${esc(code)}"><p role="status">Учитавање досијеа…</p></div>` : `<p role="status">${UNKNOWN}</p>`;
  }

  // A share card is a locally generated image of the currently qualified
  // evidence projection. Its three counts are not counts of world events,
  // people, payments or independent corroboration. No election rows, names,
  // candidate identities or voting results are painted.
  function shareCardData(data, code, locationImpl=typeof location!=='undefined'?location:null) {
    const q=qualifiedSections(data,code);
    if (!data.name.trim() || data.name.length>180) throw new Error('Invalid municipal card title');
    const dated = {};
    for (const [key] of SECTIONS) {
      dated[key]=q[key].filter(row=>row.date && datedRefs(row.sources).some(ref=>safeURL(ref.url)));
    }
    const nonElection=SECTIONS.filter(([key])=>key!=='election').flatMap(([key])=>dated[key]);
    const urls=new Set(nonElection.flatMap(row=>datedRefs(row.sources).map(ref=>safeURL(ref.url)).filter(Boolean)));
    return {
      title:data.name, code,
      metrics:[
        {label:'Одељци са доступним записима',value:SECTIONS.filter(([key])=>dated[key].length).length+'/6'},
        {label:'Приказани изворни редови (без избора)',value:num(nonElection.length)},
        {label:'Различити URL-ови извора (без избора)',value:num(urls.size)}
      ],
      source:'Извор: Досије · '+(locationImpl?.origin==='https://vuk97.github.io'&&
        locationImpl?.pathname==='/dosije/'?'vuk97.github.io/dosije/':'')+'#/opstina/'+code,
      note:'Бројеви су за основне редове, без изведених прималаца, не за све догађаје, лица или исплате. Различити URL-ови нису нужно независни извори.'
    };
  }
  function wrapCardText(ctx, text, maxWidth) {
    const chunks=[];
    for (const word of text.trim().split(/\s+/u)) {
      if(ctx.measureText(word).width<=maxWidth) { chunks.push(word); continue; }
      let part='';
      for (const char of word) {
        if(part && ctx.measureText(part+char).width>maxWidth){chunks.push(part);part='';}
        part+=char;
      }
      if(part)chunks.push(part);
    }
    const lines=[];
    let line='';
    for(const chunk of chunks) {
      const next=line?line+' '+chunk:chunk;
      if(line && ctx.measureText(next).width>maxWidth){lines.push(line);line=chunk;}
      else line=next;
    }
    if(line)lines.push(line);
    return lines;
  }
  function drawShareCard(canvas, card) {
    canvas.width=1080;canvas.height=1080;
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('Municipality card canvas unavailable');
    ctx.textBaseline='top';ctx.textAlign='left';
    ctx.fillStyle='#11251e';ctx.fillRect(0,0,1080,1080);
    ctx.fillStyle='#8fdda5';ctx.font='600 27px Arial, sans-serif';ctx.fillText('ДОСИЈЕ / ОПШТИНА',64,56);
    ctx.fillStyle='#f1f7ed';let titleLines=[],titleSize=56;
    for (;titleSize>=30;titleSize-=2) {
      ctx.font='700 '+titleSize+'px Arial, sans-serif';
      titleLines=wrapCardText(ctx,card.title,952);
      if(titleLines.length<=3)break;
    }
    if(titleLines.length>3)throw new Error('Municipality card title cannot fit');
    titleLines.forEach((line,i)=>ctx.fillText(line,64,105+i*(titleSize+7)));
    for (const [i,metric] of card.metrics.entries()) {
      const y=310+i*155;
      ctx.fillStyle='#20382c';ctx.fillRect(64,y,952,139);
      ctx.fillStyle='#b5d9b8';ctx.font='500 27px Arial, sans-serif';
      ctx.fillText(metric.label,88,y+20,904);
      ctx.fillStyle='#f1f7ed';ctx.font='700 65px Arial, sans-serif';ctx.fillText(metric.value,88,y+57,904);
    }
    ctx.fillStyle='#8fdda5';ctx.font='600 27px Arial, sans-serif';
    wrapCardText(ctx,card.source,952).forEach((line,i)=>ctx.fillText(line,64,800+i*31));
    ctx.fillStyle='#d0ded1';ctx.font='400 25px Arial, sans-serif';
    wrapCardText(ctx,card.note,952).forEach((line,i)=>ctx.fillText(line,64,870+i*35));
    return canvas;
  }
  async function downloadShareCard(data, code, {
    active=()=>true, documentImpl=typeof document!=='undefined'?document:null,
    URLImpl=typeof URL!=='undefined'?URL:null,
    defer=typeof setTimeout==='function'?setTimeout:(fn=>fn())
  }={}) {
    if(!active()||!documentImpl?.createElement||!documentImpl.body||!URLImpl?.createObjectURL)return false;
    let objectURL=null,anchor=null;
    try {
      const card=shareCardData(data,code);
      const canvas=drawShareCard(documentImpl.createElement('canvas'),card);
      if(!active()||typeof canvas.toBlob!=='function')return false;
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!active()||!blob||blob.type!=='image/png'||!Number.isFinite(blob.size)||blob.size<=0)return false;
      objectURL=URLImpl.createObjectURL(blob);
      if(!active())return false;
      anchor=documentImpl.createElement('a');
      anchor.href=objectURL;anchor.download='dosije-opstina-'+code+'.png';anchor.style.display='none';
      documentImpl.body.appendChild(anchor);
      if(!active())return false;
      anchor.click();
      return true;
    } catch {
      return false;
    } finally {
      if(anchor)anchor.remove();
      if(objectURL) {
        const owned=objectURL;
        try { defer(()=>URLImpl.revokeObjectURL(owned),1000); }
        catch { URLImpl.revokeObjectURL(owned); }
      }
    }
  }
  function bindShareCard(node,data,code,active) {
    if(code==='index'||typeof node.querySelector!=='function')return;
    const button=node.querySelector('[data-opstina-share-card]');
    const status=node.querySelector('[data-opstina-share-status]');
    if(!button||!status||typeof button.addEventListener!=='function')return;
    const current=()=>active()&&button.isConnected!==false&&node.querySelector('[data-opstina-share-card]')===button;
    button.addEventListener('click',async()=>{
      if(!current()||button.disabled)return;
      button.disabled=true;status.textContent='Припрема слике…';
      const ok=await downloadShareCard(data,code,{active:current});
      if(!current())return;
      button.disabled=false;
      status.textContent=ok?'PNG картица је преузета.':'Слика није доступна у овом прегледачу.';
    });
  }

  const requests = new WeakMap();
  async function load(node, code, {fetchImpl = (...args)=>fetch(...args), current = c => typeof location!=='undefined' && location.hash===exactHash(c)}={}) {
    if (!node || !targetOK(code) || node.dataset?.opstinaDosije !== code) return false;
    const token = {};
    requests.set(node,token);
    const active = () => node.isConnected!==false && node.dataset?.opstinaDosije===code && requests.get(node)===token && current(code);
    if (!active()) return false;
    try {
      const response = await fetchImpl(`opstina-dosije/${code}.json`,{credentials:'same-origin'});
      if (!response.ok) throw new Error('Unknown municipal dossier');
      const data = await response.json();
      if (!active()) return false;
      const html=code==='index'?renderDirectory(data):render(data,code);
      if (!active()) return false;
      node.innerHTML=html;
      bindShareCard(node,data,code,active);
      return true;
    } catch {
      if (active()) node.innerHTML=`<p role="status">${UNKNOWN}</p>`;
      return false;
    }
  }
  const api=Object.freeze({shell,render,renderDirectory,load,shareCardData,drawShareCard,downloadShareCard});
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  if (typeof window!=='undefined') window.DOSIJE_OPSTINA_DOSIJE=api;
})();
