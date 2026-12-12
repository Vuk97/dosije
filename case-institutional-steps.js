/* Source-bound institutional milestones; absence is not inactivity. */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_INSTITUTIONAL_STEPS = api;
})(globalThis, () => {
  'use strict';
  const kinds = Object.freeze({complaint:'Пријава', investigation:'Истражна радња',
    indictment:'Радња у вези с оптужницом', hearing:'Судска процесна радња', ruling:'Судска одлука', closure:'Обустава или одбацивање'});
  const iso = d => d.toISOString().slice(0,10);
  function bounds(value) {
    if (typeof value !== 'string' || !/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value)) return null;
    const [y,m=1,d=1] = value.split('-').map(Number);
    if (y<1000 || m<1 || m>12 || d<1 || d>31) return null;
    const low = new Date(Date.UTC(y,m-1,d));
    if (low.getUTCMonth()!==m-1 || low.getUTCDate()!==d) return null;
    if (value.length===10) return [iso(low),iso(low)];
    return [iso(low),iso(value.length===7 ? new Date(Date.UTC(y,m,0)) : new Date(Date.UTC(y,11,31)))];
  }
  function yearBefore(asOf) {
    const [y,m,d]=asOf.split('-').map(Number);
    return iso(new Date(Date.UTC(y-1,m-1,Math.min(d,new Date(Date.UTC(y-1,m,0)).getUTCDate()))));
  }
  function matches(event, review) {
    return event && event.scheduled!==true && event.eventType!=='scheduled' && event.eventKind==='institution'
      && (!event.dateKind || event.dateKind==='event' || event.dateKind==='registration' || event.dateKind==='response')
      && !event.dateNote && !event.publishedAt && event.date===review.date
      && event.eventTextSha256===review.eventTextSha256 && Array.isArray(event.sourceIds)
      && review.sourceIds.every(id=>event.sourceIds.includes(id));
  }
  function classify(c, sources, data) {
    const asOf=data?.asOf, freeze=bounds(asOf);
    if (!freeze || asOf.length!==10) return {status:'UNKNOWN',steps:[]};
    const reviewed=data.reviews?.[c.id];
    if (!Array.isArray(reviewed) || !reviewed.length) return {status:'UNKNOWN',steps:[]};
    const steps=[];
    for (const review of reviewed) {
      const event=c.events?.[review.event], period=bounds(review.date);
      if (!matches(event,review)||!Object.prototype.hasOwnProperty.call(kinds,review.kind)||!period||period[1]>asOf) {
        return {status:'UNKNOWN',steps:[]};
      }
      const refs=review.sourceIds.map(id=>sources.get(id)).filter(source=>{
        try {const url=new URL(source?.url);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password;}
        catch {return false;}
      });
      if (!refs.length) return {status:'UNKNOWN',steps:[]};
      steps.push({date:review.date, kind:review.kind, period, refs});
    }
    const latest=steps.filter(a=>!steps.some(b=>b.period[0]>a.period[1]));
    const cutoff=yearBefore(asOf);
    const status=latest.every(s=>s.period[1]<cutoff)?'OLDER':
      latest.every(s=>s.period[0]>=cutoff)?'RECENT':'UNKNOWN';
    const days=value=>Math.floor((Date.parse(asOf)-Date.parse(value))/86400000);
    return {status,steps:latest,days:[Math.min(...latest.map(s=>days(s.period[1]))),
      Math.max(...latest.map(s=>days(s.period[0])))]};
  }
  return {bounds,yearBefore,classify,kinds};
});
