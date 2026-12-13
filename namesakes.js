(() => {
  'use strict';
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const routeKey = href => {
    const match = /^#\/(?:osoba|subjekt)\/([^/?#]+)(?:\?|$)/.exec(href || '');
    if (!match) return null;
    try { return decodeURIComponent(match[1]); } catch { return null; }
  };
  const remaining = n => 'Још ' + n + ' записа са истим именом';
  const yearLabels = {role:'функција забележена',filing:'пријава',timeline:'догађај у профилу'};
  function descriptor(row) {
    const [, , role, year, kind] = row;
    return (role || 'Функција није наведена') +
      (year && Object.hasOwn(yearLabels,kind) ? ' · ' + yearLabels[kind] + ' ' + year : ' · година није утврђена');
  }
  function groupIndex(data, revision) {
    if (!data || data.version !== 1 || data.revision !== revision || !Array.isArray(data.groups)) return new Map();
    const out = new Map(), ambiguous = new Set();
    const goodRow = row => Array.isArray(row) && row.length === 5 &&
      row.every(x=>typeof x==='string') && /^[A-Za-z0-9._-]{1,180}$/.test(row[0]) && row[1].trim();
    for (const group of data.groups) {
      if (!Array.isArray(group) || group.length < 2 || !group.every(goodRow) ||
          new Set(group.map(row=>row[0])).size!==group.length) continue;
      for (const row of group) {
        if (out.has(row[0])) ambiguous.add(row[0]);
        out.set(row[0], {row,group});
      }
    }
    for (const item of out.values()) if (item.group.some(row=>ambiguous.has(row[0]))) {
      for (const row of item.group) out.delete(row[0]);
    }
    return out;
  }
  function profile(item) {
    if (!item) return '';
    const {row, group}=item, other=group.filter(record=>record[0]!==row[0]);
    return '<details data-namesakes-profile><summary>'+remaining(other.length)+'</summary>'+
      '<p>Записи са истим именом могу се односити на различите особе. Не спајамо их.</p><ul>'+
      other.map(r=>'<li><a href="#/osoba/'+encodeURIComponent(r[0])+'?source-reference=encoded">'+esc(r[1])+
        '</a> · '+esc(descriptor(r))+'</li>').join('')+'</ul></details>';
  }

  const payloadPrefix='window.DOSIJE_NAMESAKE_DATA = ';
  function createLoader(fetcher, onReady) {
    let revision, generation=0, index=null, pending=false;
    return nextRevision=>{
      if (nextRevision===revision && (index || pending)) return index;
      revision=nextRevision; index=null; pending=false;
      const ticket=++generation;
      if (!/^[0-9a-f]{64}$/.test(nextRevision || '')) return index;
      // Retry failed or stale data only when the next profile/search render asks.
      pending=true;
      Promise.resolve().then(()=>fetcher('namesakes-data.js?revision='+nextRevision)).then(response=>{
        if (!response.ok) throw new Error('namesake asset unavailable');
        return response.text();
      }).then(raw=>{
        const body=raw.trim();
        if (ticket!==generation || body.length>=1_000_000 ||
            !body.startsWith(payloadPrefix) || !body.endsWith(';')) return;
        const data=JSON.parse(body.slice(payloadPrefix.length,-1));
        if (data?.version!==1 || data.revision!==nextRevision || !Array.isArray(data.groups)) return;
        index=groupIndex(data,nextRevision);
        onReady();
      }).catch(()=>{}).finally(()=>{if(ticket===generation)pending=false;});
      return index;
    };
  }
  function install({ revision, localize } = {}) {
    if (typeof revision !== 'function' || !document.body || !window.MutationObserver) return;
    const available=()=>document.querySelector('meta[name="dosije-namesakes"]')?.content==='1';
    if (!available()) return;
    let pending=false;
    function schedule() {
      if (!pending) { pending=true; requestAnimationFrame(refresh); }
    }
    const getIndex=createLoader(url=>window.fetch(url,{cache:'no-cache'}),schedule);
    function refresh() {
      pending=false;
      const host=document.querySelector('main .profile-identity');
      const actor=host && routeKey(window.location.hash);
      const results=document.querySelectorAll('#search-results a.search-result[href]');
      if (!actor && !results.length) return;
      const index=getIndex(revision());
      if (!index) {
        document.querySelectorAll('[data-namesakes-profile], [data-namesakes-search]').forEach(node=>node.remove());
        return;
      }
      if (actor && index.has(actor) && !host.querySelector('[data-namesakes-profile]')) {
        host.insertAdjacentHTML('beforeend',profile(index.get(actor)));
        localize?.(host.querySelector('[data-namesakes-profile]'));
      }
      for (const link of results) {
        const id=routeKey(link.getAttribute('href')), item=index.get(id);
        // Ranked search already groups same-name records and says how they differ.
        if (!item || link.hasAttribute?.('data-namesake-grouped') || link.querySelector('[data-namesakes-search]')) continue;
        const identity=link.querySelector('strong'), label=document.createElement('small');
        if (!identity) continue;
        label.dataset.namesakesSearch='';
        label.textContent=remaining(item.group.length-1)+' · '+descriptor(item.row);
        identity.after(label);
        localize?.(label);
      }
    }
    const observer=new MutationObserver(changes=>{
      const affects=element=>element?.nodeType===1 && (element.matches?.('.profile-identity, #search-results') ||
        element.closest?.('#search-results') || element.querySelector?.('.profile-identity, #search-results'));
      if (changes.some(change =>
        change.target.id==='search-results' || Array.from(change.addedNodes).some(affects))) schedule();
    });
    observer.observe(document.body,{subtree:true,childList:true});
    schedule();
  }

  window.DOSIJE_NAMESAKES={install,groupIndex,profile,descriptor,routeKey,remaining,createLoader};
})();
