/* Independent aggregate RZS charts. All resources and route IDs are fixed. */
(function (root) {
  'use strict';
  const IDS = ['net-earnings','gross-earnings','registered-employment','completed-dwellings',
    'poverty-risk','outside-labour-force','material-per-capita','freshwater-abstraction',
    'cereal-price','wheat-price','agricultural-input-price','industrial-price',
    'research-investment','unemployment-rate','employment-rate','natural-increase','population'];
  const SERIES = 'dosije.public.brojke-series.v1', INDEX = 'dosije.public.brojke-index.v1';
  const NUMBER = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/;
  const MODIFICATION = 'Издвојене су изабране агрегатне серије према дословним шифрама извора; вредности нису прерачунате нити сабиране. Обрада: Досије.';
  const runs = new WeakMap();
  const esc = x => String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const need=(ok,msg='Неисправан извор серије.')=>{if(!ok)throw Error(msg);};
  const text=x=>typeof x==='string' && x.length>0 && x.length<=1000;
  const sourceUrl=(x,dataset)=>typeof x==='string' && /^\d{6,12}IND\d{2}$/.test(dataset) &&
    new RegExp('^https://opendata\\.stat\\.gov\\.rs/data/WcfJsonRestService\\.Service1\\.svc/(?:dataset|datasetsdg)/'+dataset+'/[13]/json$').test(x);
  const markerUrl=e=>typeof e.source==='string' && (e.source==='vlast.html?dan='+e.date ||
    e.source.startsWith('https://www.parlament.gov.rs/') && !/[\s"'<>\\]/.test(e.source));
  function periodBounds(p,kind) {
    need(typeof p==='string');
    if(kind==='year'){need(/^\d{4}$/.test(p));return [Date.UTC(+p,0,1),Date.UTC(+p+1,0,1)];}
    if(kind==='month'){need(/^\d{4}-(0[1-9]|1[0-2])$/.test(p));let y=+p.slice(0,4),m=+p.slice(-2)-1;return [Date.UTC(y,m,1),Date.UTC(y,m+1,1)];}
    need(kind==='quarter'&&/^\d{4}-K[1-4]$/.test(p));let y=+p.slice(0,4),m=(+p.slice(-1)-1)*3;return [Date.UTC(y,m,1),Date.UTC(y,m+3,1)];
  }
  function validateIndex(x) {
    need(x&&x.schema===INDEX&&Array.isArray(x.series)&&x.series.length===IDS.length);
    for(let i=0;i<IDS.length;i++){
      const d=x.series[i];need(d&&d.id===IDS[i]&&d.file===IDS[i]+'.json'&&text(d.title));
    }
    need(text(x.attribution)&&text(x.license)&&x.rights==='https://opendata.stat.gov.rs/odata/?id=en-us'&&text(x.modification)&&text(x.notice)&&text(x.missing));
    need(Array.isArray(x.markers)&&x.markers.length<=20);
    for(const e of x.markers){
      need(e&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&Number.isFinite(Date.parse(e.date))&&text(e.title)&&
        ['cabinet-election','cabinet-turning','presidency-turning','parliamentary-election','assembly-constitution','assembly-leadership'].includes(e.kind)&&markerUrl(e));
    }
    return x;
  }
  function validateSeries(x,id) {
    need(x&&x.schema===SERIES&&x.id===id&&IDS.includes(id)&&text(x.title));
    need(['year','month','quarter'].includes(x.periodKind)&&x.unit&&text(x.unit.display)&&
      (x.unit.code===null||text(x.unit.code))&&(x.unit.literal===null||text(x.unit.literal)));
    need(x.modification===undefined||x.modification===MODIFICATION);
    const s=x.source;
    need(s&&sourceUrl(s.url,s.datasetId)&&text(s.retrievedUtc)&&Number.isFinite(Date.parse(s.retrievedUtc))&&
      text(s.attribution)&&text(s.license)&&s.rights==='https://opendata.stat.gov.rs/odata/?id=en-us'&&text(s.literalTitle)&&Array.isArray(s.selector));
    need(s.selector.length>=1&&s.selector.length<=8&&new Set(s.selector.map(k=>k.field)).size===s.selector.length);
    for(const k of s.selector)need(k&&/^[A-Za-z0-9]+$/.test(k.field)&&
      (k.type==='int'&&Number.isSafeInteger(k.value)||k.type==='str'&&text(k.value))&&(k.label===null||text(k.label)));
    need(Array.isArray(x.points)&&x.points.length>=3&&x.points.length<=600);
    let previous=null,numeric=0;
    for(const p of x.points){
      const [start,end]=periodBounds(p.period,x.periodKind);
      need(Number.isFinite(start)&&Number.isFinite(end)&&(previous===null||start===previous));previous=end;
      if(p.state==='number'){
        need(typeof p.value==='string'&&NUMBER.test(p.value)&&Number.isFinite(Number(p.value))&&text(p.statusCode)&&text(p.statusLabel));numeric++;
      }else if(p.state==='source-null'){
        need(p.value===null&&text(p.statusCode)&&text(p.statusLabel));
      }else{
        need(p.state==='absent'&&p.value===null&&p.statusCode===null&&p.statusLabel===null);
      }
    }
    need(numeric>=3);return x;
  }
  function chartGeometry(s,events) {
    validateSeries(s,s.id);
    const start=periodBounds(s.points[0].period,s.periodKind)[0],end=periodBounds(s.points.at(-1).period,s.periodKind)[1];
    const values=s.points.filter(p=>p.state==='number').map(p=>Number(p.value));
    let lo=Math.min(...values),hi=Math.max(...values);
    if(lo===hi){const margin=Math.max(1,Math.abs(lo)*0.01);lo-=margin;hi+=margin;}
    const X=t=>40+ (t-start)/(end-start)*276,Y=v=>142-(v-lo)/(hi-lo)*124;
    let segments=[],current=[],dots=[];
    for(const p of s.points){
      if(p.state!=='number'||p.statusCode==='B'){if(current.length)segments.push(current);current=[];}
      if(p.state!=='number')continue;
      const [a,b]=periodBounds(p.period,s.periodKind),xy=[X((a+b)/2),Y(Number(p.value))];
      current.push(xy);dots.push(xy);
    }
    if(current.length)segments.push(current);
    return {lo,hi,segments,dots,markers:events.filter(e=>{const t=Date.parse(e.date);return t>=start&&t<end;}).map(e=>({x:X(Date.parse(e.date)),event:e}))};
  }
  // Maximum per-glyph advance at the 9-unit SVG y-label size, rounded up
  // to hundredths: bundled Manrope Regular font-0.ttf (85945692) and
  // Arial-compatible Liberation Sans Regular. The y gutter is 38 units.
  // Unknown characters conservatively take the exact wrapping HTML path.
  const AXIS_ADVANCE_100=Object.freeze({'0':549,'1':501,'2':513,'3':501,'4':531,
    '5':520,'6':559,'7':501,'8':523,'9':559,'.':251,'e':527,'+':526,'-':378});
  const axisNeedsHtml=value=>[...String(value)].reduce((width,c)=>width+(AXIS_ADVANCE_100[c]??Infinity),0)>=3800;
  const f=v=>Number(v).toFixed(3);
  function chartMarkup(s,events) {
    return chartMarkupGeometry(s,chartGeometry(s,events));
  }
  function chartMarkupGeometry(s,g) {
    const paths=g.segments.map(points=>'<path d="'+points.map((p,i)=>(i?'L':'M')+f(p[0])+' '+f(p[1])).join(' ')+'" fill="none" stroke="currentColor" stroke-width="1.8"/>').join('');
    const markers=g.markers.map(m=>'<line x1="'+f(m.x)+'" x2="'+f(m.x)+'" y1="12" y2="145" stroke="#ad6711" stroke-dasharray="3 3"><title>'+esc(m.event.date+' — '+m.event.title)+'</title></line>').join('');
    const numericPoints=s.points.filter(p=>p.state==='number');
    const dots=g.dots.map((p,i)=>'<circle cx="'+f(p[0])+'" cy="'+f(p[1])+'" r="1.45" fill="currentColor"><title>'+
      esc(numericPoints[i].period+' — '+numericPoints[i].value+' '+s.unit.display+' — '+readerStatus(numericPoints[i]))+'</title></circle>').join('');
    return '<svg class="brojke-chart" role="img" aria-label="'+esc(s.title+' — '+s.unit.display)+'" viewBox="0 0 340 174" width="100%" style="max-width:100%;height:auto">'+
      '<title>'+esc(s.title)+'</title><path d="M40 12V145H316" stroke="currentColor" opacity=".35" fill="none"/>'+
      '<text x="38" y="17" font-size="9" text-anchor="end" fill="currentColor">'+esc(String(g.hi))+'</text>'+
      '<text x="38" y="145" font-size="9" text-anchor="end" fill="currentColor">'+esc(String(g.lo))+'</text>'+
      '<text x="40" y="164" font-size="10" fill="currentColor">'+esc(s.points[0].period)+'</text>'+
      '<text x="316" y="164" font-size="10" fill="currentColor" text-anchor="end">'+esc(s.points.at(-1).period)+'</text>'+
      markers+paths+dots+'</svg>'+
      '<p class="brojke-period-note">Тачке су приказане у средини периода, не на датум мерења. Линија се прекида када вредност недостаје или извор означава прекид временске серије. Вертикалне ознаке су календарски контекст, не доказ узрока.</p>'+
      '<dl class="brojke-axis-mobile" aria-label="Границе скале и периоди графикона">'+
      [['max','Горња граница скале',String(g.hi)],['min','Доња граница скале',String(g.lo)],['start','Почетни период',s.points[0].period],['end','Завршни период',s.points.at(-1).period]].map(([key,label,value])=>
        '<div data-brojke-axis="'+esc(key)+'"><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>'+
      (g.markers.length?'<ul class="brojke-markers">'+g.markers.map(m=>'<li>'+esc(m.event.date)+' — <a href="'+esc(m.event.source)+'">'+esc(m.event.title)+'</a></li>').join('')+'</ul>':'');
  }
  function csvCell(v,rawNumber=false){
    let t=v===null?'':String(v);
    if(!rawNumber&&/^[=+\-@\t\r]/.test(t))t="'"+t;
    return '"'+t.replace(/"/g,'""')+'"';
  }
  function csv(s){
    validateSeries(s,s.id);
    const head=['Период','Вредност (изворни запис)','Стање','Шифра статуса','Ознака статуса','Јединица','Извор','Преузето (UTC)','Лиценца','Серија','Временска грануларност','Шифра скупа','Типизирана селекција (JSON)','Изворна шифра јединице','Изворна ознака јединице','Атрибуција','Услови лиценце','Изворни назив скупа','Опис обраде'];
    const lines=[head.map(x=>csvCell(x)).join(',')];
    for(const p of s.points)lines.push([csvCell(p.period),csvCell(p.value,p.state==='number'),csvCell(p.state),
      csvCell(p.statusCode),csvCell(p.statusLabel),csvCell(s.unit.display),csvCell(s.source.url),csvCell(s.source.retrievedUtc),csvCell(s.source.license),csvCell(s.id),csvCell(s.periodKind),csvCell(s.source.datasetId),
      csvCell(JSON.stringify(s.source.selector)),csvCell(s.unit.code),csvCell(s.unit.literal),csvCell(s.source.attribution),csvCell(s.source.rights),csvCell(s.source.literalTitle),csvCell(s.modification||MODIFICATION)].join(','));
    return '\ufeff'+lines.join('\r\n')+'\r\n';
  }
  const state=p=>p.state==='source-null'?'Недостаје вредност у извору':p.state==='absent'?'Период није објављен':p.value;
  // Reader-facing display only; exact source labels stay in data and CSV.
  const statusTranslations=Object.freeze({
    'A:Normal value':'Редовна вредност',
    'R:Revised value':'Ревидиран податак',
    'B:Time series break':'Прекид временске серије',
    'P:Provisional value':'Привремен податак',
    'K:Corrected value':'Исправљен податак'
  });
  const readerStatus=p=>!p.statusLabel?'—':statusTranslations[p.statusCode+':'+p.statusLabel]||
    (/[A-Za-z]/.test(p.statusLabel)?'Изворна ознака није преведена; погледајте ЦСВ.':p.statusLabel);
  const exactSource=value=>'<span translate="no" data-exact-source-id>'+esc(value)+'</span>';
  function renderSeries(s,events) {
    validateSeries(s,s.id);
    const literal=s.unit.literal===null?'није задата у пољу јединице; приказ према ознаци мере':exactSource(s.unit.literal+' ('+s.unit.code+')');
    const coords=s.source.selector.map(k=>exactSource(k.field+'='+String(k.value)+(k.label!==null?' — '+k.label:''))).join('; ');
    const domain={'year':'година','month':'месец','quarter':'квартал'}[s.periodKind];
    const geometry=chartGeometry(s,events);
    // The SVG y-axis has a 38-unit gutter. Long exact numeric labels use
    // the existing wrapping HTML axis at any viewport; never round values.
    const longAxis=[geometry.lo,geometry.hi].some(axisNeedsHtml);
    return '<article class="brojke-card" data-brojke-series="'+esc(s.id)+'"'+(longAxis?' data-brojke-long-axis':'')+'><h2>'+esc(s.title)+'</h2><p>'+esc(s.unit.display)+' · '+domain+'</p>'+
      chartMarkupGeometry(s,geometry)+'<p class="brojke-source">Извор: <a href="'+esc(s.source.url)+'">'+exactSource(s.source.attribution)+'</a>; преузето '+exactSource(s.source.retrievedUtc)+
      '. Лиценца: <a href="'+esc(s.source.rights)+'">'+exactSource(s.source.license)+'</a>. '+esc(s.modification||MODIFICATION)+'</p>'+
      '<details><summary>Изворна шифра, јединица и селекција</summary><p>'+exactSource(s.source.datasetId+' — '+s.source.literalTitle)+'</p><p>Изворна јединица: '+literal+'</p><p>'+coords+'</p></details>'+
      '<button type="button" class="brojke-csv">Преузми CSV</button>'+
      '<details><summary>Табела вредности и изворних статуса</summary><div class="brojke-table"><table><thead><tr><th>Период</th><th>Вредност</th><th>Статус</th></tr></thead><tbody>'+
      s.points.map(p=>'<tr><td>'+esc(p.period)+'</td><td>'+esc(state(p))+'</td><td>'+esc(readerStatus(p))+'</td></tr>').join('')+
      '</tbody></table></div></details></article>';
  }
  function render() {
    return '<section class="brojke-view" data-brojke-root lang="sr-Cyrl"><style>'+
      '.brojke-view{max-width:100%;min-width:0}.brojke-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));gap:1rem}'+
      '.brojke-card{min-width:0;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 25%,transparent);padding:.75rem;border-radius:.375rem;overflow-wrap:anywhere}'+
      '.brojke-card h2{font-size:1rem;line-height:1.4}.brojke-chart{display:block;width:100%;height:auto}.brojke-table{overflow-x:auto;max-width:100%}'+
      '.brojke-table table{width:100%;text-align:left}.brojke-table td,.brojke-table th{padding:.25rem}.brojke-csv{min-height:44px;margin:.5rem 0}'+
      '.brojke-source,.brojke-markers,.brojke-card details{font-size:.85rem}.brojke-status{min-height:1.5em}'+
      '.brojke-axis-mobile{display:none;font-size:14px;overflow-wrap:anywhere;min-width:0;margin:.5rem 0}.brojke-axis-mobile div,.brojke-axis-mobile dt,.brojke-axis-mobile dd{min-width:0;margin:0;font-size:inherit;overflow-wrap:anywhere}'+
      '.brojke-card[data-brojke-long-axis] .brojke-chart text{display:none}.brojke-card[data-brojke-long-axis] .brojke-axis-mobile{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem 1rem}'+
      '@media(max-width:560px){.brojke-chart text{display:none}.brojke-axis-mobile{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem 1rem}}'+
      '</style><h1>Бројке</h1><p>Званичне статистичке серије, независно приказане.</p><div class="brojke-status" role="status">Учитавање података…</div><div class="brojke-context"></div><div class="brojke-grid"></div></section>';
  }
  async function read(path){
    const response=await root.fetch(path,{credentials:'same-origin',redirect:'error'});
    need(response.ok);
    const raw=await response.text();need(raw.length<=100000);return JSON.parse(raw);
  }
  async function mount(container,{current=()=>true}={}) {
    const el=container&&container.matches&&container.matches('[data-brojke-root]')?container:container&&container.querySelector&&container.querySelector('[data-brojke-root]');
    if(!el)return;
    const token={};runs.set(el,token);
    const active=()=>runs.get(el)===token&&el.isConnected&&current();
    if(!active())return;
    const status=el.querySelector('.brojke-status'),grid=el.querySelector('.brojke-grid'),context=el.querySelector('.brojke-context');
    function download(s) {
      const url=root.URL.createObjectURL(new root.Blob([csv(s)],{type:'text/csv;charset=utf-8'}));
      const a=root.document.createElement('a');a.href=url;a.download=s.id+'.csv';a.click();root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);
    }
    try {
      const index=validateIndex(await read('brojke-data/index.json'));if(!active())return;
      context.textContent=index.notice+' '+index.modification+' '+index.missing;
      const results=await Promise.allSettled(IDS.map(async id=>validateSeries(await read('brojke-data/'+id+'.json'),id)));
      if(!active())return;
      grid.innerHTML='';let success=0;
      for(let i=0;i<results.length;i++){
        const r=results[i],wrap=root.document.createElement('div');
        if(r.status==='fulfilled'){
          wrap.innerHTML=renderSeries(r.value,index.markers);
          wrap.querySelector('.brojke-csv').addEventListener('click',()=>download(r.value));success++;
        }else{
          const p=root.document.createElement('p');p.textContent=index.series[i].title+' — подаци тренутно нису доступни.';wrap.appendChild(p);
        }
        grid.appendChild(wrap);
      }
      status.textContent=success+' од '+IDS.length+' серија доступно.';
    }catch(_){if(active())status.textContent='Статистички подаци тренутно нису доступни.';}
  }
  const api={render,mount,csv,chartGeometry,chartMarkup,renderSeries,validateIndex,validateSeries};
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.DOSIJE_BROJKE=api;
})(typeof window==='undefined'?globalThis:window);
