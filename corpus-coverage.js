(function(root){
'use strict';
const processed=new Set(['EXTRACTED_TEXT','PDF_TEXT_NOT_VISUAL','HTML_DOCUMENT_TEXT_UNSCOPED','HTML_SOURCE_CONTAINER_TEXT_UNREVIEWED','OOXML_BODY_PARAGRAPHS']);
function publicURL(value){try{if(typeof value!=='string'||/[\s\x00-\x1f]/.test(value))return false;const u=new URL(value);const host=u.hostname.toLowerCase();if(!host.includes('.')||/^[\d.]+$/.test(host)||host.includes(':')||/\.(?:local|internal|localhost)$/.test(host))return false;return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&!u.hash&&!/(?:[?&;/])(?:token|secret|session|password|api[_-]?key|signature|access_token|auth|authorization)[=:/]/i.test(decodeURIComponent(value));}catch{return false;}}
function build(discovery){
 const unknown={available:false,automaticGraphFacts:0,hosts:[],versions:[],documentCount:null};
 if(discovery?.automaticGraphFacts!==0||discovery?.mode!=='PUBLIC_METADATA_ONLY'||!Array.isArray(discovery.items))return unknown;
 const rows=discovery.items,idCounts=new Map();for(const row of rows)idCounts.set(row?.documentId,(idCounts.get(row?.documentId)||0)+1);
 const hostMap=new Map(),urlMap=new Map(),accepted=new Set(),statusCounts=new Map();let held=0;
 for(const row of rows){
  if(row?.automaticGraphFacts!==0||row?.availability==='PRIVACY_RESTRICTED_NO_INDEX'||!/^doc:[a-f0-9]{64}$/.test(row?.documentId)||row.documentId!=='doc:'+row.bodyHash||idCounts.get(row.documentId)!==1||!Array.isArray(row.urls)){held++;continue;}
  const urls=new Map();for(const raw of row.urls){try{const u=new URL(raw);if(publicURL(raw))urls.set(raw,u.hostname);}catch{}}
  if(!urls.size){held++;continue;}accepted.add(row.documentId);const status=typeof row.availability==='string'?row.availability:'UNKNOWN';statusCounts.set(status,(statusCounts.get(status)||0)+1);
  const rowHosts=new Set();for(const [url,host]of urls){if(!urlMap.has(url))urlMap.set(url,{url,hostname:host,documentIds:new Set()});urlMap.get(url).documentIds.add(row.documentId);rowHosts.add(host);}
  for(const host of rowHosts){if(!hostMap.has(host))hostMap.set(host,{hostname:host,documentIds:new Set(),statusCounts:new Map(),current:0,legacy:0,mechanical:0});const h=hostMap.get(host);h.documentIds.add(row.documentId);h.statusCounts.set(status,(h.statusCounts.get(status)||0)+1);if(row.custody==='CURRENT_BODY_HASH_VERIFIED')h.current++;else if(row.custody==='LEGACY_INDEX_ONLY')h.legacy++;if(processed.has(status))h.mechanical++;}
 }
 const hosts=[...hostMap.values()].map(h=>({hostname:h.hostname,documentCount:h.documentIds.size,documentIds:[...h.documentIds],current:h.current,legacy:h.legacy,mechanical:h.mechanical,statusCounts:Object.fromEntries(h.statusCounts)})).sort((a,b)=>b.documentCount-a.documentCount||a.hostname.localeCompare(b.hostname));
 const versions=[...urlMap.values()].filter(v=>v.documentIds.size>1).map(v=>({url:v.url,hostname:v.hostname,documentIds:[...v.documentIds],versionCount:v.documentIds.size})).sort((a,b)=>b.versionCount-a.versionCount||a.url.localeCompare(b.url));
 return {available:true,automaticGraphFacts:0,documentCount:accepted.size,heldRows:held,hostCount:hosts.length,exactUrlCount:urlMap.size,hostMembershipCount:hosts.reduce((n,h)=>n+h.documentCount,0),statusCounts:Object.fromEntries(statusCounts),hosts,versions,scope:'PUBLIC_METADATA_COVERAGE_NOT_ARTICLE_COMPLETENESS_OR_CORROBORATION'};
}
const api=Object.freeze({build});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DOSIJE_CORPUS_COVERAGE=api;
})(typeof window!=='undefined'?window:globalThis);
