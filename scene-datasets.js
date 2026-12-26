(function(root){
  'use strict';
  // Podaci (#/podaci): the public metadata datasets of the edition, read from podaci/izdanje.json.
  const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const NAME=/^[a-z0-9][a-z0-9.-]{0,60}\.(?:jsonl|json|txt)$/;
  const SHA=/^[0-9a-f]{64}$/;
  const count=x=>Number.isInteger(x)&&x>=0;
  function validate(m){
    if(!m||typeof m!=='object'||Array.isArray(m))throw Error('manifest');
    if(m.izdanje!==null&&!/^[0-9a-f]{7,40}$/.test(String(m.izdanje)))throw Error('edition');
    if(m.baseSha!==null&&!/^[0-9a-f]{40}$/.test(String(m.baseSha)))throw Error('sha');
    const files=m.fajlovi;if(!files||typeof files!=='object')throw Error('files');
    const rows=Object.keys(files).sort().map(name=>{
      const f=files[name];
      if(!NAME.test(name)||!f||!SHA.test(f.sha256)||!count(f.bajtova)||(f.redova!==null&&!count(f.redova))||typeof f.opis!=='string')throw Error('file '+name);
      return {name,description:f.opis,rows:f.redova,bytes:f.bajtova,sha256:f.sha256};
    });
    if(!rows.length)throw Error('empty');
    const counts={};for(const [k,v] of Object.entries(m.brojevi||{}))if(count(v))counts[k]=v;
    return {edition:m.izdanje,sha:m.baseSha,previous:typeof m.prethodnoIzdanje==='string'?m.prethodnoIzdanje:null,license:String(m.licenca||''),counts,rows};
  }
  const size=b=>b>=1e6?(b/1e6).toFixed(1).replace('.',',')+' MB':b>=1e3?Math.round(b/1e3)+' kB':b+' B';
  const number=n=>Number(n).toLocaleString('sr-RS');
  function citation(data,siteUrl,date){
    const base=String(siteUrl||'').replace(/\/?$/,'/');
    return `Досије, издање ${data.edition||'без ознаке'}${date?', '+date:''}, ${base}podaci/`;
  }
  function render(data,siteUrl,date){
    const labels={predmeti:['предмет','предмета','предмета'],tackePredmeta:['тачка у предметима','тачке у предметима','тачака у предметима'],veze:['веза са извором','везе са извором','веза са извором'],
      signali:['сигнал заједничког помињања','сигнала заједничког помињања','сигнала заједничког помињања'],akteri:['актер','актера','актера'],izvori:['извор','извора','извора']};
    const form=(n,[one,few,many])=>n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many;
    const stats=Object.entries(labels).filter(([k])=>k in data.counts).map(([k,l])=>`<li><strong>${number(data.counts[k])}</strong> ${form(data.counts[k],l)}</li>`).join('');
    const archiveReady=data.rows.some(r=>r.name==='arhiva-meta.json'&&r.rows===null)&&root.document?.querySelector?.('meta[name="dosije-archive"]')?.content==='1';
    const table=`<table class="datasets-table"><thead><tr><th scope="col">Фајл</th><th scope="col">Шта садржи</th><th scope="col">Редова</th><th scope="col">Величина</th><th scope="col">SHA-256</th></tr></thead><tbody>${
      data.rows.map(r=>`<tr><td><a href="podaci/${esc(r.name)}" download>${esc(r.name)}</a></td><td>${esc(r.description)}${archiveReady&&r.name==='arhiva-meta.json'&&r.rows===null?' <a href="#/arhiva">Отвори јавну архиву</a>':''}</td><td>${r.rows===null?'':number(r.rows)}</td><td>${esc(size(r.bytes))}</td><td><details class="datasets-hash"><summary aria-label="Пун SHA-256 за ${esc(r.name)}">Пун SHA-256 <code title="${esc(r.sha256)}">${esc(r.sha256.slice(0,12))}…</code></summary><code class="datasets-hash-value">${esc(r.sha256)}</code></details></td></tr>`).join('')}</tbody></table>`;
    const edition=esc(data.edition||'без ознаке');
    const machineData=root.document?.querySelector?.('meta[name="dosije-machine-data-v1"]')?.content==='1'
      ? '<section class="saved-section" aria-label="Машински читљиви подаци"><h2>Машински читљиви подаци (v1).</h2><p>Записи јавног издања са изворима, статусом и ограничењима. <a href="podaci/v1/catalog.html">Нађи и прочитај запис</a> · <a href="podaci/v1/README.html">Упутство и шема</a> · <a href="podaci/v1/indeks.json">Индекс (JSON)</a>.</p></section>' : '';
    return machineData+`<section class="datasets"><p class="datasets-edition">Издање ${edition}${data.previous?` · претходно ${esc(data.previous)}`:''}</p>${stats?`<ul class="datasets-stats">${stats}</ul>`:''}
      <p class="datasets-note">Без текста чланака и без личних података приватних лица. Особа се јавља само као учесник са улогом у предмету; записи само из регистара не улазе.</p>
      ${table}
      <h3>Провера и шема</h3><p>Сваки ред прати <a href="podaci/sema.json">шему</a>. Хешеви свих фајлова су у <a href="podaci/SHA256SUMS">SHA256SUMS</a>, а бројеви и хешеви у <a href="podaci/izdanje.json">манифесту издања</a>. Провера: <code>sha256sum -c SHA256SUMS</code>.</p>
      <h3>Како цитирати</h3><p class="datasets-cite">${esc(citation(data,siteUrl,date))}</p>
      <h3>Лиценца</h3><p>${esc(data.license)} Цео текст је у <a href="podaci/LICENSE.txt">LICENSE.txt</a>. Исправке: <a href="#/doprinesi">допринеси</a>.</p></section>`;
  }
  const api=Object.freeze({validate,render,citation});
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.DOSIJE_DATASETS_VIEW=api;
})(typeof window!=='undefined'?window:globalThis);
