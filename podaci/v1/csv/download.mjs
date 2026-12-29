// Plain CSV download from the exact staged gzip member; no source URL is opened.
const KINDS = Object.freeze(["osoba","predmet","subjekt","opstina"]);
const SHA = /^[0-9a-f]{64}$/;
const MAX_COMPRESSED = 25_000_000;
const MAX_PLAIN = 64_000_000;
const utf8 = new TextDecoder("utf-8",{fatal:true});
const require = (test, message) => {if(!test) throw new Error(message);};
const size = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;
const object = v => v !== null && typeof v === "object" && !Array.isArray(v);
const sameKeys = (obj, keys) => object(obj) && Object.keys(obj).sort().join("|") === [...keys].sort().join("|");
async function digest(bytes){
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    value=>value.toString(16).padStart(2,"0")).join("");
}
function parse(bytes){return JSON.parse(utf8.decode(bytes));}
async function bounded(stream, limit){
  const reader=stream.getReader(); const chunks=[]; let length=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      require(value instanceof Uint8Array,"Invalid transport chunk");
      length+=value.byteLength;
      require(length<=limit,"CSV transport exceeds declared length");
      chunks.push(value);
    }
  }catch(error){await reader.cancel().catch(()=>{});throw error;}
  finally{reader.releaseLock();}
  const out=new Uint8Array(length); let pos=0;
  for(const chunk of chunks){out.set(chunk,pos);pos+=chunk.byteLength;}
  return out;
}
export async function validateIndexBinding(csvBytes, jsonBytes){
  const csv=parse(csvBytes), json=parse(jsonBytes);
  require(object(csv)&&csv.format==="dosije-v1-typed-csv-1"&&csv.schemaVersion===1&&
    csv.edition===json.edition&&csv.editionDate===json.editionDate&&json.schemaVersion===1&&
    SHA.test(csv.jsonIndexSHA256)&&await digest(jsonBytes)===csv.jsonIndexSHA256&&
    sameKeys(csv.datasets,KINDS)&&sameKeys(json.counts,KINDS)&&sameKeys(json.records,KINDS),"CSV edition mismatch");
  for(const kind of KINDS){
    const row=csv.datasets[kind];
    require(object(row)&&row.path===kind+".csv.gz"&&row.downloadName===kind+".csv"&&
      Number.isSafeInteger(row.records)&&row.records>=0&&row.records===json.counts[kind]&&
      Array.isArray(json.records[kind])&&json.records[kind].length===row.records&&
      size(row.bytes,MAX_COMPRESSED)&&size(row.plainBytes,MAX_PLAIN)&&
      SHA.test(row.sha256)&&SHA.test(row.plainSHA256)&&Array.isArray(row.columns)&&row.columns.length>0&&
      row.columns.every(c=>object(c)&&typeof c.name==="string"&&/^[A-Za-z][A-Za-z0-9]*$/.test(c.name)&&
        typeof c.sr==="string"&&c.sr.length>0&&typeof c.en==="string"&&c.en.length>0)&&
      new Set(row.columns.map(c=>c.name)).size===row.columns.length,"CSV dataset metadata mismatch");
  }
  return csv;
}
export async function decodeCSV(compressed,row){
  require(compressed instanceof Uint8Array&&size(row.bytes,MAX_COMPRESSED)&&
    size(row.plainBytes,MAX_PLAIN)&&compressed.byteLength===row.bytes&&
    SHA.test(row.sha256)&&SHA.test(row.plainSHA256)&&await digest(compressed)===row.sha256,
    "CSV gzip checksum or size mismatch");
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  const plain=await bounded(stream,row.plainBytes);
  require(plain.byteLength===row.plainBytes&&await digest(plain)===row.plainSHA256,
    "Plain CSV checksum or size mismatch");
  return plain;
}
async function fetchExact(relative,base,limit){
  const url=new URL(relative,base);
  require(url.origin===base.origin,"CSV URL outside site");
  const response=await fetch(url,{mode:"same-origin",credentials:"omit",redirect:"error",cache:"no-cache"});
  require(response.ok===true&&response.redirected===false&&response.url===url.href&&response.body,
    "CSV request failed or redirected");
  return bounded(response.body,limit);
}
async function mount(){
  const status=document.getElementById("csv-status");
  const buttons=[...document.querySelectorAll("button[data-csv-kind]")];
  if(!status||typeof DecompressionStream!=="function"||!globalThis.crypto?.subtle||
     typeof URL.createObjectURL!=="function"){
    if(status)status.textContent="CSV.gz: raspakujte lokalno / decompress locally.";
    return;
  }
  const base=new URL(".",location.href);
  try{
    const [csvBytes,jsonBytes]=await Promise.all([
      fetchExact("indeks.json",base,1_000_000),fetchExact("../indeks.json",base,MAX_COMPRESSED)]);
    const manifest=await validateIndexBinding(csvBytes,jsonBytes);
    for(const button of buttons){
      const kind=button.dataset.csvKind;
      if(!KINDS.includes(kind))continue;
      button.disabled=false;
      button.addEventListener("click",async()=>{
        button.disabled=true;
        status.textContent="Provera / Verifying…";
        try{
          const row=manifest.datasets[kind];
          const compressed=await fetchExact(row.path,base,row.bytes);
          const plain=await decodeCSV(compressed,row);
          const objectURL=URL.createObjectURL(new Blob([plain],{type:"text/csv;charset=utf-8"}));
          const a=document.createElement("a");
          a.href=objectURL;a.download=row.downloadName;
          document.body.append(a);a.click();a.remove();
          setTimeout(()=>URL.revokeObjectURL(objectURL),30_000);
          status.textContent="CSV proveren / CSV verified.";
        }catch{
          status.textContent="CSV nije proveren; probajte ponovo / CSV verification failed; retry.";
        }finally{button.disabled=false;}
      });
    }
  }catch{
    status.textContent="Izdanje nije provereno; osvežite stranicu / Edition not verified; reload.";
  }
}
if(typeof document!=="undefined")void mount();
