(() => {
  'use strict';
  const scope = 'REVIEWED_MEDIA_GRANTS_AND_CENSUS_CASE_LINKS';
  const key = v => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/.test(v);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const n = v => Number.isSafeInteger(v) && v >= 0;
  const fmt = v => new Intl.NumberFormat('sr-RS').format(v);
  const month = v => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  function safeLink(value, label, sourceId=null) {
    try {
      const u = new URL(value);
      if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return '';
      const text=key(sourceId)?'<span translate="no" data-exact-source-id="'+esc(sourceId)+'">'+esc(label)+'</span>':esc(label);
      return '<a href="' + esc(u.href) + '" target="_blank" rel="noopener noreferrer">' + text + '</a>';
    } catch { return ''; }
  }
  const roles = {applicant:'Подносилац пројекта (прегледан матични број)',
                 outlet:'Медиј наведен у пројекту (прегледана веза)',
                 both:'Подносилац и медиј (један архивски ред)'};
  // Reviewed grant authority labels; retain the source spelling separately.
  const authorityLabels = {"Aleksandrovac":"Александровац","Alibunar":"Алибунар","Aranđelovac":"Аранђеловац","Bačka Topola":"Бачка Топола","Bački Petrovac":"Бачки Петровац","Beograd":"Београд","Bečej":"Бечеј","Bogatić":"Богатић","Boljevac":"Бољевац","Bor":"Бор","Brus":"Брус","Bujanovac":"Бујановац","Despotovac":"Деспотовац","Dimitrovgrad":"Димитровград","Gornji Milanovac":"Горњи Милановац","Inđija":"Инђија","Kikinda":"Кикинда","Kladovo":"Кладово","Kovačica":"Ковачица","Kraljevo":"Краљево","Kula":"Кула","Lazarevac":"Лазаревац","Loznica":"Лозница","Majdanpek":"Мајданпек","Malo Crniće":"Мало Црниће","Ministarstvo kulture":"Министарство културе","Niš":"Ниш","Nova Varoš":"Нова Варош","Novi Pazar":"Нови Пазар","Novi Sad":"Нови Сад","Obrenovac":"Обреновац","Pančevo":"Панчево","Paraćin":"Параћин","Petrovac na Mlavi":"Петровац на Млави","Pirot":"Пирот","Pokrajinski sekretarijat za kulturu i javno informisanje":"Покрајински секретаријат за културу и јавно информисање","Požarevac":"Пожаревац","Priboj":"Прибој","Raška":"Рашка","Rekovac":"Рековац","Ruma":"Рума","Smederevo":"Смедерево","Smederevska Palanka":"Смедеревска Паланка","Sokobanja":"Сокобања","Sombor":"Сомбор","Srbobran":"Србобран","Sremska Mitrovica":"Сремска Митровица","Stara Pazova":"Стара Пазова","Subotica":"Суботица","Surdulica":"Сурдулица","Svilajnac":"Свилајнац","Temerin":"Темерин","Titel":"Тител","Trstenik":"Трстеник","Tutin":"Тутин","Užice":"Ужице","Veliko Gradište":"Велико Градиште","Vladičin Han":"Владичин Хан","Vranje":"Врање","Vrbas":"Врбас","Vrnjačka Banja":"Врњачка Бања","Vršac":"Вршац","Zaječar":"Зајечар","Čajetina":"Чајетина","Čačak":"Чачак","Šabac":"Шабац","Šid":"Шид","Žabalj":"Жабаљ"};
  function authorityLabel(name) {
    return Object.hasOwn(authorityLabels,name)?authorityLabels[name]:name;
  }
  const revisionKey = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
  function render(id,{data,cases,sources,revision}={}) {
    if (!key(id) || !revisionKey(revision) || data?.scope !== scope || data.version !== 1 || data.revision !== revision ||
        !Object.prototype.hasOwnProperty.call(data.publishers||{}, id)) return '';
    const row = data.publishers[id];
    if (!row || !Array.isArray(row.awardsByAuthorityYearRole) || !Array.isArray(row.cases)) return '';
    const grant = safeLink(data.grantSourceUrl,'Портал отворених података – извор додела');
    const awards = row.awardsByAuthorityYearRole.filter(x => Array.isArray(x) && x.length === 6 &&
      Number.isInteger(x[0]) && x[0]>=2015 && x[0]<=2022 && typeof x[1]==='string' &&
      typeof x[2]==='string' && Object.hasOwn(roles,x[3]) && n(x[4]) && x[4]>0 && n(x[5]));
    const awardHtml = awards.map(x => '<tr><td>'+esc(x[0])+'</td><td><span data-source-authority="'+esc(x[2])+'" title="'+esc(x[2])+'">'+esc(authorityLabel(x[2]))+'</span>'+
      (x[1]?' · '+esc(x[1]):' · шифра општине није дата')+'</td><td>'+esc(roles[x[3]])+
      '</td><td>'+fmt(x[4])+'</td><td><span data-currency="RSD" title="RSD">'+fmt(x[5])+' дин.</span></td></tr>').join('');
    const positives=[], absence=[];
    for (const c of row.cases) {
      if (!key(c.caseId)||!cases?.get(c.caseId)?.title||!n(c.analyzed)||!n(c.matchedInPeriod)||
          !n(c.observedMonths)||c.matchedInPeriod>c.analyzed||!Array.isArray(c.publicSourceGroups)) continue;
      const title='<a href="#/slucaj/'+encodeURIComponent(c.caseId)+'">'+esc(cases.get(c.caseId).title)+'</a>';
      const period=Array.isArray(c.period)&&c.period.length===2&&c.period.every(month)&&c.period[0]<=c.period[1]&&
        n(c.periodMonths)&&c.periodMonths>0&&c.observedMonths<=c.periodMonths;
      const denom=period&&c.analyzed>0&&c.observedMonths>0
        ?esc(c.period[0])+' – '+esc(c.period[1])+': '+fmt(c.analyzed)+' чланака у нашем обрађеном корпусу ('+
             fmt(c.observedMonths)+' од '+fmt(c.periodMonths)+' месеци са датираним записима).'
        :'Именилац за документовани период предмета није доступан.';
      const articles=[];
      for (const group of c.publicSourceGroups) {
        if (!Array.isArray(group)||group.length!==2||!(group[0]===null||month(group[0]))||!Array.isArray(group[1])) continue;
        const links=group[1].filter(key).map(sid=>{
          const src=sources?.get(sid);
          return safeLink(src?.url,src?.title||src?.publisher||'Јавни извор предмета',src?.title||src?.publisher?sid:null);
        }).filter(Boolean);
        if (links.length) articles.push('<li>'+esc(group[0]||'датум непознат')+' · '+[...new Set(links)].join(' · ')+'</li>');
      }
      const linkedCount=period&&c.analyzed>0&&c.observedMonths>0&&c.matchedInPeriod>0
        ?'<p class="media-lens-match-count">У наведеном периоду: '+fmt(c.matchedInPeriod)+' од '+fmt(c.analyzed)+' различитих записа корпуса повезано је са јавним изворима предмета.</p>':'';
      if (articles.length) positives.push('<li>'+title+' <p>'+denom+'</p>'+linkedCount+'<ul>'+articles.join('')+'</ul></li>');
      // Zero numerator is displayed only with a positive exact denominator.
      // It is an absence of linked citations in this sample, never an absence of reporting.
      if (period && c.analyzed>0 && c.observedMonths>0 && c.matchedInPeriod===0)
        absence.push('<li>'+title+' · нема повезаног јавног извора предмета у нашем обрађеном корпусу за ове календарске месеце. '+denom+'</li>');
    }
    return '<section class="media-lens-reviewed" aria-label="Доделе и покривеност предмета"><h2>Конкурси за медијске пројекте 2015–2022.</h2>'+
      '<p>Номинални износи додела су навод историјске датотеке са Портала отворених података. Датотека није независно проверена према појединачним решењима о додели. Архивски редови могу да се преклапају; њихов број није број јединствених додела. Не потврђују исплату, неправилност или уреднички утицај. Медиј наведен у пројекту није нужно прималац новца. Није збир приватних примања.</p>'+
      (grant?'<p>'+grant+'</p>':'')+
      (awardHtml&&grant?'<table><thead><tr><th>Година</th><th>Орган / шифра општине</th><th>Основа везе</th><th>Архивски редови</th><th>Номинални износ</th></tr></thead><tbody>'+awardHtml+'</tbody></table>':'<p>Нема доступних архивских редова са прегледаном везом.</p>')+
      '<h2>Предмети и повезане вести</h2><p>Само везе са већ јавним изворима предмета, по тачном идентификатору медија и адреси чланка. Ово не доказује преузимање или синдикацију текста. Именилац обухвата целе календарске месеце од месеца првог до месеца последњег датираног догађаја који није означен као планиран, укључујући оба крајња месеца.</p>'+
      (positives.length?'<ul>'+positives.join('')+'</ul>':'<p>Нема повезаних јавних извора предмета у доступном узорку.</p>')+
      '<h2>Границе покривености</h2><p>Одсуство повезаног извора није доказ да медиј није извештавао. Месеци без обрађених чланака су непознати.</p>'+
      (absence.length?'<details><summary>Предмети без повезаног јавног извора у обрађеном корпусу за наведене месеце ('+absence.length+')</summary><ul>'+absence.join('')+'</ul></details>':
       '<p>Нема основе за појединачне тврдње о одсуству уз позитиван именилац.</p>')+'</section>';
  }
  window.DOSIJE_MEDIA_LENS = {render};
})();
