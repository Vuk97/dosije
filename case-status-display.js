/* Case-specific reader wording. Match the exact current status; never change case data. */
(() => {
  const rows = {
    "veterinarski-zavod-privatization":{"hash":"7d154b3ffd1aea2f5a75bc9e9f0bf61b60076f3bf9209c307650526344679cf4","sr":"Суд је прихватио споразум о признању кривице. Извор не наводи да ли је одлука правноснажна.","en":"The court accepted a plea agreement. The source does not say whether the decision is final."},
    "doljevac-crash":{"hash":"46ce53349320ae44930f83cd5d6212139f623710337e6b1ba7ba8f3342689fc8","sr":"Возач је правноснажно осуђен. Спор о два минута снимка који недостају није разјашњен у наведеним изворима.","en":"The driver’s conviction is final. The dispute over two missing minutes of footage is not settled in the cited sources."},
    "zrenjanin-land-case":{"hash":"fe6b344fd825bca08436ec51beb9cec258716d5edbcdc1df5946e00faedea671","sr":"Кнежевић и сарадници су правноснажно ослобођени. Осуда Халаса је укинута 2013. ради поновног суђења, чији исход овде није утврђен.","en":"Knežević and his associates were acquitted in a final ruling. Halas’s conviction was overturned in 2013 for a retrial, whose outcome is not established here."},
    "subotic-cigarette-smuggling":{"hash":"baae48b2ae6657ada9081311623457794ce5efb01c17a748bc958982e94a1618","sr":"Апелациони суд је 2016. правноснажно ослободио окривљене дела оптужби, а остатак одбио због застарелости.","en":"In 2016 the appeal court acquitted the defendants of some charges in a final ruling and rejected the rest as time-barred."},
    "galenika1-procurement":{"hash":"eec56cbf079578576c15f7d27e84a6c3d41036dc4e5bc2d431ef6a1b0427259b","sr":"Огњеновић и Вучићевић су правноснажно осуђени 2022. Оптужба против Павловића за прање новца је одбијена. Галеника 2 је посебан предмет.","en":"Ognjenović and Vučićević were convicted in a final ruling in 2022. The money-laundering charge against Pavlović was rejected. Galenika 2 is a separate case."},
    "hotel-jugoslavija-site-construction-without-permit-2026":{"hash":"1d3bef7a7440ffb3b431539838dcab08483700b4e818e889469ab51e207c7bc7","stage":"Pre-investigation; no indictment"},
    "sapic-trieste-villa-asset-report":{"hash":"49fab1ba30eb215d7f9ce4329a67db96d72781dd1179396dbc38af75701b45b3","stage":"Pre-investigation; no indictment confirmed"},
    "vjt-beograd-supreme-prosecutor-commission-2026":{"hash":"cfb710abe3b4c6e77efec3cf900d9641f7bf844a7b249ce7ed56b238d7144abd","stage":"Chief prosecutor questioned; disciplinary proceedings proposed"},
    "savamala-police-response":{"hash":"2aaba4ee8310d14bc2d89d01ae0b22d1f06353efad45a581a6f5aef515b3f19f","stage":"Ombudsman’s finding; one police officer sanctioned separately"},
    "hrkalovic-influence-trial-appeal":{"hash":"cce231f42ed51eef16b202bad9d9f6269b85408658bcff68ecc55b236868b65f","stage":"Proceedings split after a pardon; co-defendant convicted at first instance"}
  };
  // Synchronous SHA-256 of the small, canonical status object: rendering is synchronous.
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function hash(text) {
    const bytes = new TextEncoder().encode(text), data = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
    data.set(bytes); data[bytes.length] = 128;
    const view = new DataView(data.buffer); view.setUint32(data.length - 4, bytes.length * 8);
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const w = new Uint32Array(64), r = (x,n) => (x>>>n)|(x<<(32-n));
    for (let off=0; off<data.length; off+=64) {
      for (let i=0;i<16;i++) w[i]=view.getUint32(off+i*4);
      for (let i=16;i<64;i++) { const a=w[i-15],b=w[i-2]; w[i]=(w[i-16]+(r(a,7)^r(a,18)^(a>>>3))+w[i-7]+(r(b,17)^r(b,19)^(b>>>10)))>>>0; }
      let [a,b,c,d,e,f,g,h]=H;
      for (let i=0;i<64;i++) {
        const t1=(h+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+K[i]+w[i])>>>0;
        const t2=((r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
        [a,b,c,d,e,f,g,h]=[(t1+t2)>>>0,a,b,c,(d+t1)>>>0,e,f,g];
      }
      [a,b,c,d,e,f,g,h].forEach((v,i)=>H[i]=(H[i]+v)>>>0);
    }
    return H.map(v=>v.toString(16).padStart(8,'0')).join('');
  }
  window.DOSIJE_CASE_STATUS_DISPLAY = c => {
    const row = c && Object.hasOwn(rows,c.id) ? rows[c.id] : null, s=c?.status;
    if (!row || !s || Object.keys(s).sort().join(',') !== 'asOf,kind,label' || Object.values(s).some(v=>typeof v!=='string')) return null;
    return hash(JSON.stringify(s,Object.keys(s).sort())) === row.hash ? row : null;
  };
})();
