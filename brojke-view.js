/* Independent aggregate RZS charts. All resources and route IDs are fixed. */
(function (root) {
  'use strict';
  const LEGACY_IDS = ['net-earnings','gross-earnings','registered-employment','completed-dwellings',
    'poverty-risk','outside-labour-force','material-per-capita','freshwater-abstraction',
    'cereal-price','wheat-price','agricultural-input-price','industrial-price',
    'research-investment','unemployment-rate','employment-rate','natural-increase','population'];
  // Existing LEGACY_SPECS producer roles; exact national typed coordinates for mounted cards.
  const LEGACY_WITNESS = Object.freeze({
    'agricultural-input-price':["03020201IND02","quarter","индекс","INX","index",{"IDIndeksVrsta":"83","IDProizvod":"00"}],
    'cereal-price':["03020203IND01","month","индекс","INX","index",{"IDIndeksVrsta":"3","IDProizvod":"01"}],
    'completed-dwellings':["050502IND01","year","број станова",null,null,{"IDVrPod":1}],
    'employment-rate':["240003020205IND01","year","%","PC","%",{"IDPol":0,"IDStarGrupa":"15"}],
    'freshwater-abstraction':["25010100IND01","year","милиона m³","MIO_M3","Million cubic metres",{"IDZahVode":12}],
    'gross-earnings':["2403040403IND02","year","динара","RSD","RSD",{}],
    'industrial-price':["030201010101IND01","month","индекс","INX","индекс",{"IDIndeksVrsta":"3","IDKD08":"0"}],
    'material-per-capita':["09020302IND07","year","тона по становнику","T","tonne",{}],
    'natural-increase':["180304IND06","year","број","NR","број",{}],
    'net-earnings':["2403040403IND01","year","динара","RSD","RSD",{}],
    'outside-labour-force':["240003020501IND01","year","хиљада","THS","thousand",{"IDPol":0,"IDStarGrupa":"15"}],
    'population':["180107IND03","year","број становника",null,null,{"IDPol":0,"IDStarGrupa":"0","IDVrPod":1}],
    'poverty-risk':["01020513IND01","year","%","PC","%",{"IDPol":0,"IDStarGrupa":"0"}],
    'registered-employment':["24021105IND01","year","број","NR","number",{"IDPol":0}],
    'research-investment':["09050101IND01","year","%","PC","%",{"IDSektorNaucOrg":0}],
    'unemployment-rate':["240003020102IND03","year","%","PC","%",{"IDPol":0,"IDStarGrupa":"15"}],
    'wheat-price':["03020203IND01","month","индекс","INX","index",{"IDIndeksVrsta":"3","IDProizvod":"01000"}]
  });
  const ADDED = Object.freeze({
    'household-consumption':'010201IND01','household-income':'010101IND01','renewable-capacity':'070501IND01',
    'researcher-workforce-share':'100109IND14','wheat-area':'130102IND01','wheat-output':'130102IND01','wheat-yield':'130102IND01',
    'prenatal-care':'03080101IND01','gini-coefficient':'01020511IND01','education-parity':'04050101IND01',
    'education-parity-girls-boys-primary-2':'04050101IND01','education-parity-girls-boys-secondary':'04050101IND01',
    'education-parity-poorest-richest-primary-1':'04050101IND01','education-parity-poorest-richest-primary-2':'04050101IND01',
    'education-parity-poorest-richest-secondary':'04050101IND01','education-parity-other-urban-primary-1':'04050101IND01',
    'education-parity-other-urban-primary-2':'04050101IND01','education-parity-other-urban-secondary':'04050101IND01',
    'primary-completion':'04010201IND01',
    'electricity-access':'070101IND01','safely-managed-water':'060101IND01'
  });
  const IDS = [...LEGACY_IDS,...Object.keys(ADDED)];
  const CATEGORY_IDS = new Set(['primary-completion']);
  // The new reviewed cards bind the exact producer coordinates and unit.
  // Labels are still literal source labels; no normalization or axis merging.
  const pct=(filters={})=>['%','PC','%',filters];
  const parity=(direction,level)=>['однос','RTI','Однос',{IDVrPod:direction,IDISCED11:level}];
  const wheat=(display,measure)=>[display,null,null,{IDProizvod:'01000',IDVrPod:measure}];
  const ADDED_WITNESS=Object.freeze({
    'household-consumption':['динара месечно',null,null,{IDTipNaselja:'0',IDVrPod:1,IDCOICOP:'0000'}],
    'household-income':['динара месечно',null,null,{IDTipNaselja:'0',IDVrPod:1,IDRaspolozivaSredstva:'0'}],
    'renewable-capacity':['вати по становнику','W_PER','вати по глави становника',{IDEnergenti:'0'}],
    'researcher-workforce-share':pct(),
    'wheat-area':wheat('хектара',1),'wheat-output':wheat('тона',2),'wheat-yield':wheat('тона по хектару',3),
    'prenatal-care':pct({IDTipNaseljaMICS:'0'}),'gini-coefficient':pct(),
    'education-parity':parity(1,'10'),'education-parity-girls-boys-primary-2':parity(1,'20'),'education-parity-girls-boys-secondary':parity(1,'30'),
    'education-parity-poorest-richest-primary-1':parity(2,'10'),'education-parity-poorest-richest-primary-2':parity(2,'20'),'education-parity-poorest-richest-secondary':parity(2,'30'),
    'education-parity-other-urban-primary-1':parity(3,'10'),'education-parity-other-urban-primary-2':parity(3,'20'),'education-parity-other-urban-secondary':parity(3,'30'),
    'primary-completion':pct(),'electricity-access':pct({IDTipNaseljaMICS:'0'}),'safely-managed-water':pct({IDTipNaseljaMICS:'0'})
  });
  const UNAVAILABLE = Object.freeze({
    NO_SAFE_AGGREGATE:'У задржаном извору није потврђена агрегатна серија за безбедан приказ.',
    INSUFFICIENT_OBSERVATIONS:'Нема довољно квалификованих записа за приказ серије.',
    UNVERIFIED_SELECTOR:'Дословна селекција извора није потврђена за овај приказ.'
  });
  const RIGHTS = new Set(['https://opendata.stat.gov.rs/odata/?id=en-us','https://data.gov.rs/sr/terms/']);
  const SERIES = 'dosije.public.brojke-series.v1', INDEX = 'dosije.public.brojke-index.v1';
  const NUMBER = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/;
  const MODIFICATION = 'Издвојене су изабране агрегатне серије према дословним шифрама извора; вредности нису прерачунате нити сабиране. Обрада: Досије.';
  const runs = new WeakMap();
  const esc = x => String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const need=(ok,msg='Неисправан извор серије.')=>{if(!ok)throw Error(msg);};
  const text=x=>typeof x==='string' && x.length>0 && x.length<=1000;
  const sourceUrl=(x,dataset)=>typeof x==='string' && /^\d{6,12}IND\d{2}$/.test(dataset) &&
    new RegExp('^https://opendata\\.stat\\.gov\\.rs/data/WcfJsonRestService\\.Service1\\.svc/(?:dataset|datasetsdg)/'+dataset+'/[13]/json$').test(x);
  const methodologyUrl=value=>{
    if(!text(value)||/[\s\\\x00-\x1f\x7f-\x9f]/.test(value)||
        !/^https:\/\/(?:data|opendata)\.stat\.gov\.rs(?::443)?(?:[/?#]|$)/i.test(value))return false;
    try{const u=new URL(value);return u.protocol==='https:'&&['data.stat.gov.rs','opendata.stat.gov.rs'].includes(u.hostname)&&!u.username&&!u.password&&!u.port;}
    catch{return false;}
  };
  const markerUrl=e=>typeof e.source==='string' && (e.source==='vlast.html?dan='+e.date ||
    e.source.startsWith('https://www.parlament.gov.rs/') && !/[\s"'<>\\]/.test(e.source));
  function periodBounds(p,kind) {
    need(typeof p==='string');
    if(kind==='year'){need(/^\d{4}$/.test(p));return [Date.UTC(+p,0,1),Date.UTC(+p+1,0,1)];}
    if(kind==='month'){need(/^\d{4}-(0[1-9]|1[0-2])$/.test(p));let y=+p.slice(0,4),m=+p.slice(-2)-1;return [Date.UTC(y,m,1),Date.UTC(y,m+1,1)];}
    need(kind==='quarter'&&/^\d{4}-K[1-4]$/.test(p));let y=+p.slice(0,4),m=(+p.slice(-1)-1)*3;return [Date.UTC(y,m,1),Date.UTC(y,m+3,1)];
  }
  function validateIndex(x) {
    need(x&&x.schema===INDEX&&Array.isArray(x.series)&&(x.series.length===IDS.length||x.series.length===LEGACY_IDS.length));
    const roster=x.series.length===LEGACY_IDS.length?LEGACY_IDS:IDS;
    for(let i=0;i<roster.length;i++){
      const d=x.series[i],id=roster[i],added=Object.hasOwn(ADDED,id);
      need(d&&d.id===id&&text(d.title));
      if(d.file===null)need(added&&d.availability==='unavailable'&&d.datasetId===ADDED[id]&&typeof d.reason==='string'&&Object.hasOwn(UNAVAILABLE,d.reason));
      else {
        need(d.file===id+'.json'&&d.availability===undefined&&d.reason===undefined);
        if(added&&d.datasetId!==undefined)need(d.datasetId===ADDED[id]);
      }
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
    const category=x.periodKind==='category';
    need((category?CATEGORY_IDS.has(id):['year','month','quarter'].includes(x.periodKind)&&!CATEGORY_IDS.has(id))&&x.unit&&text(x.unit.display)&&
      (x.unit.code===null||text(x.unit.code))&&(x.unit.literal===null||text(x.unit.literal)));
    need(x.modification===undefined||x.modification===MODIFICATION);
    const s=x.source;
    need(s&&sourceUrl(s.url,s.datasetId)&&text(s.retrievedUtc)&&Number.isFinite(Date.parse(s.retrievedUtc))&&
      text(s.attribution)&&text(s.license)&&RIGHTS.has(s.rights)&&text(s.literalTitle)&&Array.isArray(s.selector));
    if(Object.hasOwn(ADDED,id)){
      need(s.datasetId===ADDED[id]);
      need(x.caveat===undefined||text(x.caveat));
      need(s.literalAttribution===undefined||text(s.literalAttribution));
      need(s.methodology===undefined||methodologyUrl(s.methodology));
      const [display,code,literal,filters]=ADDED_WITNESS[id],expected={IDTer:'RS',...filters};
      need(x.periodKind===(CATEGORY_IDS.has(id)?'category':'year')&&
        x.unit.display===display&&x.unit.code===code&&x.unit.literal===literal);
      need(s.selector.length===Object.keys(expected).length&&s.selector.every(k=>k&&typeof k.field==='string'&&
        Object.hasOwn(expected,k.field)&&k.value===expected[k.field]&&k.type===(typeof expected[k.field]==='number'?'int':'str')));
    }
    need(s.selector.length>=1&&s.selector.length<=8&&new Set(s.selector.map(k=>k.field)).size===s.selector.length);
    for(const k of s.selector)need(k&&/^[A-Za-z0-9]+$/.test(k.field)&&
      (k.type==='int'&&Number.isSafeInteger(k.value)||k.type==='str'&&text(k.value))&&(k.label===null||text(k.label)));
    need(Array.isArray(x.points)&&x.points.length>=(category?1:3)&&x.points.length<=600);
    if(category){
      need(x.wave==='2019'&&x.points.length===3);
      let axis=null,axisType=null,numeric=0;const seen=new Set();
      for(const [ordinal,p] of x.points.entries()){
        const k=p?.category;
        need(k&&typeof k==='object'&&!Array.isArray(k)&&typeof k.field==='string'&&/^[A-Za-z0-9]+$/.test(k.field)&&
          (k.type==='int'&&Number.isSafeInteger(k.value)||k.type==='str'&&text(k.value))&&text(k.label));
        need(k.field==='IDPol'&&k.type==='int'&&k.value===ordinal);
        const identity=JSON.stringify([k.field,k.type,k.value]);
        need((axis===null||axis===k.field&&axisType===k.type)&&!seen.has(identity)&&!s.selector.some(c=>c.field===k.field));
        axis=k.field;axisType=k.type;seen.add(identity);
        if(p.state==='number'){
          need(typeof p.value==='string'&&NUMBER.test(p.value)&&Number.isFinite(Number(p.value))&&text(p.statusCode)&&text(p.statusLabel));numeric++;
        }else need(p.state==='source-null'&&p.value===null&&text(p.statusCode)&&text(p.statusLabel));
      }
      need(numeric>=1);return x;
    }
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
    if(s.periodKind==='category')return categoryGeometry(s);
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
  function categoryGeometry(s) {
    const rows=s.points.map(p=>{
      const raw=p.state==='number'?Number(p.value):null;
      const unplottable=raw===0&&p.state==='number'&&/[1-9]/.test(p.value.split(/[eE]/)[0]);
      return {point:p,value:unplottable?null:raw,unplottable};
    });
    const values=rows.filter(r=>r.value!==null).map(r=>r.value);
    const max=Math.max(0,...values.map(Math.abs))||1;
    const negative=values.some(v=>v<0),positive=values.some(v=>v>0);
    const zero=negative?(positive?170:336):4;
    for(const r of rows){
      const span=r.value===null?0:r.value/max*(negative&&positive?166:332);
      r.x=Math.min(zero,zero+span);r.width=Math.abs(span);
    }
    return {kind:'category',zero,rows,markers:[]};
  }
  function categoryMarkup(s,g) {
    return '<figure class="brojke-category-chart" aria-label="'+esc(s.title+' — '+s.wave)+'"><figcaption>Анкетни снимак: '+esc(s.wave)+'. година. Категорије су засебни изворни записи, не временска серија. Траке полазе од нуле; скала важи само за овај снимак.</figcaption><ul>'+
      g.rows.map(({point:p,x,width,unplottable})=>'<li><span>'+exactSource(p.category.label+' ('+p.category.field+'='+String(p.category.value)+')')+'</span><strong>'+esc(state(p))+(p.state==='number'?' '+esc(s.unit.display):'')+'</strong>'+
        (p.state==='number'&&!unplottable?'<svg aria-hidden="true" viewBox="0 0 340 18" width="100%" style="max-width:100%;height:auto"><line x1="'+f(g.zero)+'" x2="'+f(g.zero)+'" y1="1" y2="17" stroke="currentColor"/><rect x="'+f(x)+'" y="4" width="'+f(width)+'" height="10" fill="currentColor"/></svg>':
          unplottable?'<small>Вредност је изван распона графичког приказа; изворни запис је наведен изнад.</small>':'')+'</li>').join('')+'</ul></figure>';
  }
  function chartMarkup(s,events) {
    const g=chartGeometry(s,events);
    return s.periodKind==='category'?categoryMarkup(s,g):chartMarkupGeometry(s,g);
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
    const added=Object.hasOwn(ADDED,s.id),category=s.periodKind==='category',caveat=added&&s.caveat!==undefined,
      attribution=added&&s.source.literalAttribution!==undefined,methodology=added&&s.source.methodology!==undefined;
    if(category)head.push('Категорија (изворна типизирана координата JSON)');
    if(caveat)head.push('Напомена о тумачењу');
    if(attribution)head.push('Изворна атрибуција');
    if(methodology)head.push('Методологија извора');
    const lines=[head.map(x=>csvCell(x)).join(',')];
    for(const p of s.points)lines.push([csvCell(category?s.wave:p.period),csvCell(p.value,p.state==='number'),csvCell(p.state),
      csvCell(p.statusCode),csvCell(p.statusLabel),csvCell(s.unit.display),csvCell(s.source.url),csvCell(s.source.retrievedUtc),csvCell(s.source.license),csvCell(s.id),csvCell(s.periodKind),csvCell(s.source.datasetId),
      csvCell(JSON.stringify(s.source.selector)),csvCell(s.unit.code),csvCell(s.unit.literal),csvCell(s.source.attribution),csvCell(s.source.rights),csvCell(s.source.literalTitle),csvCell(s.modification||MODIFICATION),
      ...(category?[csvCell(JSON.stringify(p.category))]:[]),...(caveat?[csvCell(s.caveat)]:[]),
      ...(attribution?[csvCell(s.source.literalAttribution)]:[]),...(methodology?[csvCell(s.source.methodology)]:[])].join(','));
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
    const category=s.periodKind==='category';
    const domain={'year':'година','month':'месец','quarter':'квартал','category':'анкетни снимак '+s.wave}[s.periodKind];
    const geometry=chartGeometry(s,events);
    // The SVG y-axis has a 38-unit gutter. Long exact numeric labels use
    // the existing wrapping HTML axis at any viewport; never round values.
    const longAxis=!category&&[geometry.lo,geometry.hi].some(axisNeedsHtml);
    return '<article class="brojke-card" data-brojke-series="'+esc(s.id)+'"'+(longAxis?' data-brojke-long-axis':'')+'><h2>'+esc(s.title)+'</h2><p>'+esc(s.unit.display)+' · '+domain+'</p>'+
      (category?categoryMarkup(s,geometry):chartMarkupGeometry(s,geometry))+'<p class="brojke-source">Извор: <a href="'+esc(s.source.url)+'">'+exactSource(s.source.attribution)+'</a>; преузето '+exactSource(s.source.retrievedUtc)+
      '. Лиценца: <a href="'+esc(s.source.rights)+'">'+exactSource(s.source.license)+'</a>. '+esc(s.modification||MODIFICATION)+'</p>'+
      (Object.hasOwn(ADDED,s.id)&&s.source.literalAttribution!==undefined?'<p class="brojke-source">Изворна атрибуција: '+exactSource(s.source.literalAttribution)+'</p>':'')+
      (Object.hasOwn(ADDED,s.id)&&s.source.methodology!==undefined?'<p class="brojke-source"><a href="'+esc(s.source.methodology)+'">Методологија извора</a></p>':'')+
      (Object.hasOwn(ADDED,s.id)&&s.caveat!==undefined?'<p class="brojke-source brojke-caveat">'+esc(s.caveat)+'</p>':'')+
      '<details><summary>Изворна шифра, јединица и селекција</summary><p>'+exactSource(s.source.datasetId+' — '+s.source.literalTitle)+'</p><p>Изворна јединица: '+literal+'</p><p>'+coords+'</p></details>'+
      '<button type="button" class="brojke-csv">Преузми CSV</button>'+
      '<details><summary>Табела вредности и изворних статуса</summary><div class="brojke-table" tabindex="0" role="region" aria-label="Табела вредности и изворних статуса — '+esc(s.title)+'"><table><thead><tr><th>'+(category?'Категорија (изворна ознака)':'Период')+'</th><th>Вредност</th><th>Статус</th></tr></thead><tbody>'+
      s.points.map(p=>'<tr><td>'+(category?exactSource(p.category.label+' ('+p.category.field+'='+String(p.category.value)+')'):esc(p.period))+'</td><td>'+esc(state(p))+'</td><td>'+esc(readerStatus(p))+'</td></tr>').join('')+
      '</tbody></table></div></details></article>';
  }
  function render() {
    return '<section class="brojke-view" data-brojke-root lang="sr-Cyrl"><style>'+
      '.brojke-view{max-width:100%;min-width:0}.brojke-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));gap:1rem}'+
      '.brojke-card{min-width:0;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 25%,transparent);padding:.75rem;border-radius:.375rem;overflow-wrap:anywhere}'+
      '.brojke-card h2{font-size:1rem;line-height:1.4}.brojke-chart{display:block;width:100%;height:auto}.brojke-table{overflow-x:auto;max-width:100%}.brojke-table:focus-visible{outline:2px solid currentColor;outline-offset:2px}'+
      '.brojke-table table{width:100%;text-align:left}.brojke-table td,.brojke-table th{padding:.25rem}.brojke-csv{min-height:44px;margin:.5rem 0}'+
      '.brojke-source,.brojke-markers,.brojke-card details{font-size:.85rem}.brojke-status{min-height:1.5em}'+
      '.brojke-category-chart{margin:.5rem 0;min-width:0;overflow-wrap:anywhere}.brojke-category-chart ul{list-style:none;padding:0;margin:.5rem 0}.brojke-category-chart li{display:grid;grid-template-columns:minmax(0,1fr);gap:.2rem;margin:.6rem 0}.brojke-category-chart svg{display:block;width:100%;height:auto}.brojke-category-chart span,.brojke-category-chart strong{min-width:0;overflow-wrap:anywhere;font-size:14px}'+
      '.brojke-axis-mobile{display:none;font-size:14px;overflow-wrap:anywhere;min-width:0;margin:.5rem 0}.brojke-axis-mobile div,.brojke-axis-mobile dt,.brojke-axis-mobile dd{min-width:0;margin:0;font-size:inherit;overflow-wrap:anywhere}'+
      '.brojke-card[data-brojke-long-axis] .brojke-chart text{display:none}.brojke-card[data-brojke-long-axis] .brojke-axis-mobile{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem 1rem}'+
      '@media(max-width:560px){.brojke-chart text{display:none}.brojke-axis-mobile{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem 1rem}}'+
      '</style><h1>Бројке</h1><p>Званичне статистичке серије, независно приказане.</p><div class="brojke-status" role="status">Учитавање података…</div><div class="brojke-context"></div><div class="brojke-grid"></div></section>';
  }
  // A public card and its CSV must retain the same reviewed measure as its
  // directory entry, especially when different series share a source URI.
  function mountedSeries(raw, entry) {
    const s=validateSeries(raw,entry.id);
    need(s.title===entry.title);
    if(Object.hasOwn(LEGACY_WITNESS,entry.id)){
      const [dataset,period,display,code,literal,filters]=LEGACY_WITNESS[entry.id],expected={IDTer:'RS',...filters};
      need(s.source.datasetId===dataset&&s.periodKind===period&&s.unit.display===display&&s.unit.code===code&&s.unit.literal===literal);
      need(s.source.selector.length===Object.keys(expected).length&&s.source.selector.every(k=>Object.hasOwn(expected,k.field)&&k.value===expected[k.field]&&k.type===(typeof expected[k.field]==='number'?'int':'str')));
    }
    return s;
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
      const results=await Promise.allSettled(index.series.map(async d=>d.file===null?null:mountedSeries(await read('brojke-data/'+d.file),d)));
      if(!active())return;
      grid.innerHTML='';let success=0;
      for(let i=0;i<results.length;i++){
        const r=results[i],wrap=root.document.createElement('div');
        const d=index.series[i];
        if(d.file===null){
          wrap.innerHTML='<article class="brojke-card"><h2>'+esc(d.title)+'</h2><p>'+exactSource(d.datasetId)+'</p><p role="status">'+esc(UNAVAILABLE[d.reason])+' То није податак о нултој вредности.</p></article>';
        }else if(r.status==='fulfilled'){
          wrap.innerHTML=renderSeries(r.value,index.markers);
          wrap.querySelector('.brojke-csv').addEventListener('click',()=>download(r.value));success++;
        }else{
          const p=root.document.createElement('p');p.textContent=index.series[i].title+' — подаци тренутно нису доступни.';wrap.appendChild(p);
        }
        grid.appendChild(wrap);
      }
      status.textContent=success+' од '+index.series.length+' серија доступно.';
    }catch(_){if(active())status.textContent='Статистички подаци тренутно нису доступни.';}
  }
  const api={render,mount,csv,chartGeometry,chartMarkup,renderSeries,validateIndex,validateSeries};
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.DOSIJE_BROJKE=api;
})(typeof window==='undefined'?globalThis:window);
