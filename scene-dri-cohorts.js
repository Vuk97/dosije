/* DRI aggregate-only comparison; independent cohorts and publisher reporting surfaces. */
((root)=>{
'use strict';
const payload={"older":{"cutoff":null,"status":[["Делимично поступљено",389],["Задат рок за реализацију",104],["Није поступљено по препоруци",211],["Није применљива",36],["Поступљено по препоруци",2305],["У току",298]],"types":[["правилности и сврсисходности пословања",151],["правилности пословања",894],["сврсисходности пословања",267],["финансијских извештаја",977],["финансијских извештаја и правилности пословања",1054]],"portal":"https://data.gov.rs/sr/datasets/r/376e223f-5334-447d-bf6e-bb9ab5b2fcdc","csv":"https://www.dri.rs/storage/dokumenta/Registar%20preporuka%202023.csv","sha256":"f7ec81a5625b78ee607e7327a52a947ec026637713c894da3c5650b382ad2424"},"current":{"cutoff":"2026-04-30","status":[["Поступљено по препоруци",2859],["Делимично поступљено",457],["У току",227],["Није поступљено по препоруци",175],["Није применљива",18]],"dri":"https://dri.rs/storage/Izvestaji/Registar%20preporuka%202024.csv","portal":"https://data.gov.rs/s/resources/registar-preporuka/20260505-095234/registar-preporuka-2024.csv","sha256":"80b4cdaa0f53b0d29ceefe7ac62fcc475776290db9ddffb21f9f331a77cdbedb"},"news":{"published":"2026-05-04","status":[["Поступљено по препоруци",2887],["Делимично поступљено",478],["У току",164],["Није поступљено по препоруци",189],["Препорука више није применљива",18]],"url":"https://dri.rs/aktuelnost/dri-objavila-registra-preporuka-za-2024-godinu"},"terms":"https://data.gov.rs/sr/terms/"};
const route='#/revizija?view=korpusi';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const count=(list,n)=>Array.isArray(list)&&list.length>0&&list.every(([k,v])=>typeof k==='string'&&Number.isSafeInteger(v)&&v>=0)&&list.reduce((s,[,v])=>s+v,0)===n;
const list=(rows)=>'<dl>'+rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+v+'</dd>').join('')+'</dl>';
const link=(url,label)=>'<a class="text-link" href="'+esc(url)+'" rel="noopener noreferrer">'+label+'</a>';
const hold='<p role="status">Поређење корпуса није доступно. Ово не значи да записа нема.</p>';
function render(hash=route){
 if(hash!==route)return hold;
 const {older,current,news,terms}=payload;
 if(older.cutoff!==null||current.cutoff!=='2026-04-30'||news.published!=='2026-05-04'||
   !count(older.status,3343)||older.status.length!==6||!count(older.types,3343)||older.types.length!==5||
   !count(current.status,3736)||current.status.length!==5||!count(news.status,3736)||news.status.length!==5)return hold;
 return '<section class="directory-shell" aria-labelledby="dri-corpora-title"><div class="directory-shell-body">'+
 '<p><a class="text-link" href="#/revizija">Назад на регистар препорука из 2024.</a></p>'+
 '<h1 id="dri-corpora-title">Корпуси препорука ДРИ</h1>'+
 '<p>Два одвојена објављена регистра. Приказујемо бројеве према дословним статусима сваког CSV-а. Не упарујемо редове, препоруке или организације и не рачунамо промену кроз време.</p>'+
 '<section class="audit-dataset-source" aria-labelledby="dri-corpora-2024"><h2 id="dri-corpora-2024">Препоруке из 2024. године</h2>'+
 '<p><strong>3736 садржинских редова.</strong> Статуси су наведени за пресек на дан 30.4.2026.</p>'+
 list(current.status)+'<p>'+link(current.portal,'CSV ДРИ на Порталу отворених података')+'</p></section>'+
 '<section class="audit-dataset-source" aria-labelledby="dri-corpora-2023"><h2 id="dri-corpora-2023">Препоруке из 2023. године</h2>'+
 '<p><strong>3343 реда са бројчаним редним бројем.</strong> Датум пресека статуса није наведен у CSV-у. Ознака „2023“ именује регистар, не датум статуса.</p>'+
 list(older.status)+'<details><summary>Подела по врсти ревизије у регистру за 2023.</summary>'+list(older.types)+'</details>'+
 '<p>'+link(older.portal,'Каталошки запис за 2023.')+' · '+link(older.csv,'Изворни CSV ДРИ за 2023.')+'</p><details><summary>Порекло и контролни збир извора за 2023.</summary><p>Датотека је преузета 19.11.2026. по UTC-у. Датум преузимања није датум пресека статуса.</p><p>SHA256: <code>'+esc(older.sha256)+'</code></p></details></section>'+
 '<details class="audit-dataset-source"><summary>Различите расподеле које је ДРИ објавила за 2024.</summary>'+
 '<p>CSV на сајту ДРИ и CSV на Порталу преузети 19.11.2026. по UTC-у, бајтно су исте копије, не два независна извора. У збиру CSV-а није рачунат један празан ред.</p>'+
 '<p>'+link(current.dri,'CSV на сајту ДРИ')+' · '+link(current.portal,'Иста датотека на Порталу')+'</p><p>SHA256: <code>'+esc(current.sha256)+'</code></p>'+
 '<p>Публиковано саопштење од 4.5.2026. наводи засебну расподелу. И оно има збир 3736, али не исти број у свакој групи. Саопштење нема исту изричиту ознаку датума пресека као CSV.</p>'+
 list(news.status)+'<p>'+link(news.url,'Саопштење ДРИ од 4.5.2026.')+'</p>'+
 '<p>Разлог разлике није утврђен. Бројеви не показују прелаз између статуса, замену или исправку појединачних редова.</p></details>'+
 '<p>Издавач: Државна ревизорска институција. Ово су пријављени статуси препорука, не независне потврде спровођења или кривичне одговорности. Приказ групише редове по категоријама; не преноси појединачне редове. '+link(terms,'Лиценца Портала отворених података (SODL)')+'.</p></div></section>';
}
const api=Object.freeze({route,render});
if(typeof module==='object'&&module.exports)module.exports=api;else root.DOSIJE_DRI_COHORTS=api;
})(typeof window==='undefined'?globalThis:window);
