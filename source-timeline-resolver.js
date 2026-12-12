/* Exact bibliographic joins only. Neither names nor timeline statuses create graph facts. */
(() => {
  'use strict';
  const safeUrl = value => {
    try { const url=new URL(value); return typeof value==='string' && /^https?:\/\//i.test(value) && ['http:','https:'].includes(url.protocol) && !url.username && !url.password; }
    catch { return false; }
  };
  function resolve(candidate, sources = [], records = []) {
    const allowed=new Set(Array.isArray(candidate?.sourceUrls)?candidate.sourceUrls:[]);
    if (!allowed.size || [...allowed].some(url=>!safeUrl(url)) || !Array.isArray(candidate.timeline)) throw new TypeError('Invalid source timeline');
    const seen=new Set();
    for (const event of candidate.timeline) {
      if (!event || typeof event.id!=='string' || !event.id || seen.has(event.id) || !allowed.has(event.sourceUrl)) throw new TypeError('Invalid timeline source identity');
      if (!['date','dateKind','status','title','summary','locator'].every(key=>typeof event[key]==='string' && event[key].trim())) throw new TypeError('Missing source-scoped context');
      seen.add(event.id);
    }
    const byUrl=new Map(), byId=new Map();
    for(const source of sources){
      if(!source || typeof source.id!=='string' || !source.id || typeof source.url!=='string')continue;
      if(!byId.has(source.id))byId.set(source.id,new Set());byId.get(source.id).add(source.url);
      if(!allowed.has(source.url))continue;
      if(!byUrl.has(source.url))byUrl.set(source.url,new Set());byUrl.get(source.url).add(source.id);
    }
    // Duplicate source IDs pointing to different URLs are ambiguous: do not attach them.
    const ambiguousIds=new Set([...byId].filter(([,urls])=>urls.size!==1).map(([id])=>id));
    for(const ids of byUrl.values())for(const id of ambiguousIds)ids.delete(id);
    const events=candidate.timeline.map(event=>({...event,sourceIds:[...(byUrl.get(event.sourceUrl)||[])],linkScope:'EXACT_SOURCE_URL_REFERENCE_NOT_CLAIM_VERIFICATION'}));
    const recordLinks=[];
    for(const record of records){
      if(!record || typeof record.id!=='string' || !Array.isArray(record.sourceIds))continue;
      const explicit=new Set(record.sourceIds);const eventIds=events.filter(event=>event.sourceIds.some(id=>explicit.has(id))).map(event=>event.id);
      if(eventIds.length)recordLinks.push({recordId:record.id,eventIds,joinBasis:'EXPLICIT_SOURCE_IDS_WITH_EXACT_SOURCE_URL'});
    }
    return {events,recordLinks,unmatchedSourceUrls:[...allowed].filter(url=>!byUrl.get(url)?.size),ambiguousSourceIds:[...ambiguousIds],graphFactsAdded:0};
  }
  function forSource(candidate,source,sources){
    if(!source || !sources.some(row=>row.id===source.id && row.url===source.url))return [];
    return resolve(candidate,sources).events.filter(event=>event.sourceUrl===source.url && event.sourceIds.includes(source.id));
  }
  function forRecord(candidate,record,sources){
    if(!record || !Array.isArray(record.sourceIds))return [];
    const resolved=resolve(candidate,sources,[record]);const link=resolved.recordLinks.find(row=>row.recordId===record.id);
    return link?resolved.events.filter(event=>link.eventIds.includes(event.id)):[];
  }
  function selectForSource(candidate, selectedId, sources = []) {
    const matching = sources.filter(source => source && source.id === selectedId);
    if (matching.length !== 1) return {entries:[], unresolvedCount:0, unresolvedSourceCount:0, ambiguousSelection:matching.length>1, graphFactsAdded:0};
    const source=matching[0], resolved=resolve(candidate,sources);
    const fields=['id','date','dateKind','status','title','summary','sourceUrl','locator'];
    const entries=resolved.events.filter(event=>event.sourceUrl===source.url && event.sourceIds.includes(selectedId)).map(event=>({
      ...Object.fromEntries(fields.map(key=>[key,event[key]])),
      matchedSource:{id:source.id,url:source.url,title:source.title||'',publisher:source.publisher||''}
    }));
    return {entries, unresolvedCount:resolved.events.filter(event=>!event.sourceIds.length).length, unresolvedSourceCount:resolved.unmatchedSourceUrls.length, ambiguousSelection:false, graphFactsAdded:0};
  }
  window.DOSIJE_SOURCE_TIMELINE_RESOLVER=Object.freeze({resolve,forSource,forRecord,selectForSource});
})();
