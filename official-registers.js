/* Страна „Избори” и панел на профилу листе: читају official-registers.json, излаз скрипте
   scripts/official_registers.py. У датотеци су само пребројани гласови из извоза РИК-а, подаци
   о извору и ИД-ови ентитета који већ постоје у графу. Све се уписује кроз textContent. */
(() => {
  'use strict';
  const identity = /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/;
  const RECORDS = 'https://rik.parlament.gov.rs/extfile/sr/election_results/';
  const SVG = 'http://www.w3.org/2000/svg';
  const number = value => new Intl.NumberFormat('sr-Cyrl-RS').format(value);
  const share = (part, whole) => whole ? (100 * part / whole).toFixed(1).replace('.', ',') + ' %' : '–';
  let cached = null;
  const parts = new Map();

  function getJson(name) {
    return fetch(name, {credentials: 'same-origin'}).then(response => {
      if (!response.ok) throw new Error('Official register request failed');
      return response.json();
    });
  }
  function load() {
    cached ||= getJson('official-registers.json').then(data => {
      if (!data || data.version !== 1 || !Array.isArray(data.elections) || !Array.isArray(data.registers) || !Array.isArray(data.grants) || !Array.isArray(data.places)) throw new Error('Invalid official registers');
      return data;
    }).catch(error => { cached = null; throw error; });
    return cached;
  }
  function loadStations(election, slug) {
    const name = `official-registers/${election.id}-${slug}.json`;
    if (!/^[a-z0-9-]+$/.test(slug) || !identity.test(election.id)) return Promise.reject(new Error('Bad region'));
    if (!parts.has(name)) parts.set(name, getJson(name).catch(error => { parts.delete(name); throw error; }));
    return parts.get(name);
  }
  function append(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }
  function link(parent, text, href, external) {
    const node = append(parent, 'a', text);
    node.href = href;
    if (external) { node.rel = 'noopener noreferrer'; node.target = '_blank'; }
    return node;
  }
  const captured = stamp => `${Number(stamp.slice(6, 8))}. ${Number(stamp.slice(4, 6))}. ${stamp.slice(0, 4)}.`;
  const place = name => name.replace(/^Градска општина\s+/, '');
  function electoralGroup(row) {
    if (row[0] === '33000' && row[1] === 'Иностранство' && row[2] === '/33000') return 'abroad';
    if (row[0] === '55001' && row[1] === 'Заводи за извршење кривичних санкција' && row[2] === '/55001') return 'institutions';
    return null;
  }
  /* Rows of one list, best share first. Row: [code,name,region,map,stations,registered,voted,valid,invalid,votes]. */
  function ranking(election, listNo, query) {
    const needle = (query || '').trim().normalize('NFC').toLowerCase();
    const latinQuery = /[a-zčćđšž]/.test(needle);
    const asciiQuery = latinQuery && /^[\x00-\x7f]+$/.test(needle);
    return election.municipalities
      .filter(row => placeMatches(row[1], needle, latinQuery, asciiQuery))
      .map(row => ({row, votes: row[9][listNo - 1], valid: row[7], share: row[7] ? row[9][listNo - 1] / row[7] : 0}))
      .sort((a, b) => b.share - a.share || b.votes - a.votes);
  }
  /* Map shapes join several municipalities (Belgrade, Niš); votes are added before the share. */
  function mapShares(election, listNo) {
    const sums = new Map();
    for (const row of election.municipalities) {
      if (!row[3]) continue;
      const sum = sums.get(row[3]) || {votes: 0, valid: 0};
      sum.votes += row[9][listNo - 1]; sum.valid += row[7];
      sums.set(row[3], sum);
    }
    return sums;
  }
  function leader(votes) {
    let best = 0;
    votes.forEach((value, at) => { if (value > votes[best]) best = at; });
    return votes[best] ? best + 1 : 0;
  }

  // RIK, 75th sitting and aggregate report of 5 November 2026.
  // This compares national figures only; it does not validate individual station records.
  const FINAL_RIK_2026 = Object.freeze({
    stations:8392, registered:6451292, appeared:4444310, ballots:4441636, valid:4385065, invalid:56571,
    votes:Object.freeze([1731323,94766,2354417,20638,35461,12440,6503,39503,12570,12596,20045,2686,1187,4286,2022,3705,27683,3234]),
    url:'https://www.rik.parlament.gov.rs/extfile/sr/files/additionalDocuments/822/431/Ukupan%20izve%C5%A1taj%20o%20rezultatima%20izbora%20za%20narodne%20poslanike%20Narodne%20skup%C5%A1tine.pdf',
  });
  function finalNationalComparison(election) {
    const f = FINAL_RIK_2026, n = election.totals;
    return election.id === 'parlament-2026' && election.register === 'rik-parlament-2026-rezultati'
      && n.stations === f.stations && n.registered === f.registered && n.voted === f.appeared
      && n.valid === f.valid && n.invalid === f.invalid && n.valid + n.invalid === f.ballots
      && election.lists.length === f.votes.length
      && election.lists.every((row, i) => row.no === i + 1 && row.votes === f.votes[i]);
  }

  function sourceNote(area, data, election) {
    const box = append(area, 'div', undefined, 'official-source');
    append(box, 'p', election.status);
    if (finalNationalComparison(election)) {
      const note = append(box, 'p', 'Републички збирови и број гласова за свих 18 листа поклапају се са ');
      link(note, 'Укупним извештајем РИК-а од 5. новембра 2026.', FINAL_RIK_2026.url, true);
      note.append(' Извештај разликује 4.444.310 изашлих бирача од 4.441.636 гласача. Ово поређење не потврђује сваки појединачни записник нити право на мандат из снимка.');
    }
    append(box, 'p', election.abroadCheck);
    const list = append(box, 'ul');
    for (const id of [election.register, election.namesRegister]) {
      const register = data.registers.find(row => row.id === id);
      if (!register) continue;
      const item = append(list, 'li');
      item.append(`${register.publisher}: `);
      link(item, register.title, register.url, true);
      item.append(`. Снимак од ${captured(register.captured)} из архиве ${register.archive} (${register.crawl}). ${register.licence}`);
    }
  }

  function drawMap(host, election, listNo) {
    const geo = window.DOSIJE_MUNICIPALITY_GEO;
    host.textContent = '';
    if (!geo?.features?.length) return;
    const sums = mapShares(election, listNo);
    const top = Math.max(0.01, ...[...sums.values()].map(sum => sum.valid ? sum.votes / sum.valid : 0));
    const figure = append(host, 'figure', undefined, 'official-map');
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', geo.viewBox);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Удео листе број ${listNo} по општинама`);
    for (const feature of geo.features) {
      const sum = sums.get(feature.key);
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', feature.d);
      const value = sum?.valid ? sum.votes / sum.valid : null;
      path.setAttribute('fill-opacity', value === null ? '0' : String(Math.max(0.06, value / top).toFixed(3)));
      const title = document.createElementNS(SVG, 'title');
      title.textContent = `${geo.display?.[feature.key] || feature.key}: ${value === null ? 'нема податка' : share(sum.votes, sum.valid)}`;
      path.append(title);
      svg.append(path);
    }
    figure.append(svg);
    append(figure, 'figcaption', `Тамније значи већи удео у важећим гласовима; најтамнија општина има ${(top * 100).toFixed(1).replace('.', ',')} %. Општине на Косову и Метохији, иностранство и заводи нису на мапи, али јесу у табели. ${geo.attribution || ''}`);
  }

  // Separate signed 1 November rerun protocols, not CSV-derived locators.
  const SIGNED_RERUNS = {
    '80438': [{region:"RS12/01", no:73, tuple:JSON.stringify(["80438",73,"ОШ \"ПЕТЕФИ ШАНДОР\"",292,144,143,1,[78,0,24,0,40,0,0,0,0,0,1,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/430/6ae7a2891c33d/%40BM-73-PONOVLJENO_66d3cc11a4f37e09b809f00f03d10bd0.pdf"}],
    '70297': [{region:"RS22/23", no:10, tuple:JSON.stringify(["70297",10,"ОШ \"СТОЈАН ЉУБИЋ\"",478,248,248,0,[174,2,70,0,0,1,0,0,0,0,1,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/334/6ae79d2024bc3/%40%D0%9F%D0%9010-II_f44d040cf779b5b9916b926fb6592084.pdf"}],
    '80497': [{region:"RS12/07", no:35, tuple:JSON.stringify(["80497",35,"ГИМНАЗИЈА \"САВА ШУМАНОВИЋ\"",1108,525,518,7,[209,5,301,0,0,0,0,0,1,0,0,1,0,0,0,0,0,1],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/418/6ae7a0ea5ba19/%40%D0%9F%D0%9035_f0abf4188f62d6eb52dadcc6e0de55d6.pdf"}],
    '70416': [{region:"RS22/24", no:35, tuple:JSON.stringify(["70416",35,"ОСНОВНА ШКОЛА",67,15,15,0,[9,0,4,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/247/6ae797f4d7627/%40%D0%9F%D0%9035-%D0%9F%D0%93_ceea23aea9e18f6fb124111caa495f78.pdf"},
      {region:"RS22/24", no:40, tuple:JSON.stringify(["70416",40,"ОСНОВНА ШКОЛА",117,74,74,0,[54,0,19,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/214/6ae792dfbf195/%40%D0%9F%D0%9040-%D0%9F%D0%93_7183011c2b61c925714ae0cba3ddfb33.pdf"},
      {region:"RS22/24", no:46, tuple:JSON.stringify(["70416",46,"ОСНОВНА ШКОЛА",53,30,30,0,[22,0,7,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/340/6ae79d97add8c/%40%D0%9F%D0%9046-%D0%9F%D0%93_773afb8fc8a0d02205d42a110030999c.pdf"},
      {region:"RS22/24", no:47, tuple:JSON.stringify(["70416",47,"ОСНОВНА ШКОЛА",129,52,52,0,[45,0,5,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/466/6ae7a58c62efa/%40%D0%9F%D0%9047-%D0%9F%D0%93_ca3c080b2125757c1077a455ed5388eb.pdf"},
      {region:"RS22/24", no:17, tuple:JSON.stringify(["70416",17,"ОСНОВНА ШКОЛА",282,108,107,1,[74,1,30,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/388/6ae79f36d2e49/%40%D0%9F%D0%9017-%D0%9F%D0%93_88cb7d3f8c9a3ab0f60084b505acc3b1.pdf"}],
    '70785': [{region:"RS22/14", no:30, tuple:JSON.stringify(["70785",30,"ДОМ КУЛТУРЕ",257,134,133,1,[77,2,53,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/490/6ae7a74379121/%40%D0%97%D0%90%D0%9F%D0%98%D0%A1%D0%9D%D0%98%D0%9A%20%D0%91%D0%9C%2030_a74dd6ce81f50e14eadcf19f6f037266.pdf"},
      {region:"RS22/14", no:34, tuple:JSON.stringify(["70785",34,"ДОМ КУЛТУРЕ - ПОЉАНЧИНЕ",70,38,38,0,[26,2,10,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/517/6ae7a9fabbac2/%40%D0%97%D0%90%D0%9F%D0%98%D0%A1%D0%9D%D0%98%D0%9A%20%D0%91%D0%9C%2034_8d0f5f00a33a8f65ba66f6f506f086c3.pdf"},
      {region:"RS22/14", no:28, tuple:JSON.stringify(["70785",28,"СЕОСКА ЧИТАОНИЦА",155,77,76,1,[45,3,27,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/529/6ae7af598293c/%40%D0%97%D0%90%D0%9F%D0%98%D0%A1%D0%9D%D0%98%D0%9A%20%D0%91%D0%9C%2028_b87b0c54a689554c189a90e1defd3c04.pdf"},
      {region:"RS22/14", no:29, tuple:JSON.stringify(["70785",29,"СЕОСКА ЧИТАОНИЦА",406,199,197,2,[159,1,37,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/532/6ae7af6c2a83e/%40%D0%97%D0%90%D0%9F%D0%98%D0%A1%D0%9D%D0%98%D0%9A%20%D0%91%D0%9C%2029_d2ce506e8c3ea4f4800f9e2989251eee.pdf"},
      {region:"RS22/14", no:35, tuple:JSON.stringify(["70785",35,"ЧИТАОНИЦА",299,170,169,1,[132,0,35,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/535/6ae7b1da5b772/%40%D0%97%D0%90%D0%9F%D0%98%D0%A1%D0%9D%D0%98%D0%9A%20%D0%91%D0%9C%2035_681905a4cbd5bea1f1657d7e06739de8.pdf"}],
    '80179': [{region:"RS12/07", no:20, tuple:JSON.stringify(["80179",20,"ОШ \"ПЕТАР КОЧИЋ\"",1277,694,680,14,[295,2,376,0,1,0,1,1,0,0,3,1,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/406/6ae7a074a410d/%40%D0%9F%D0%9020_33122f129a67d9b55a1758f06398fc34.pdf"}],
    '70688': [{region:"RS22/21", no:13, tuple:JSON.stringify(["70688",13,"ОШ \"ДРИНКА ПАВЛОВИЋ\"",699,281,278,3,[92,14,168,1,0,1,0,0,0,1,1,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/286/6ae79a17cb89e/%40%D0%9F%D0%90%2013_10a5882114d142725f2b514b2a8fcdb5.pdf"},
      {region:"RS22/21", no:30, tuple:JSON.stringify(["70688",30,"ОСНОВНА ШКОЛА",222,101,100,1,[58,3,36,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/250/6ae798144b67a/%40%D0%9F%D0%90%2030_858ca2266dcdb9763e2ff8aaf3bb26f8.pdf"}],
    // NP2026 reruns observed 2026-11-01; each pair of official locators is byte-identical.
    '80195': [{region:"RS12/03", no:4, tuple:JSON.stringify(["80195",4,"ОШ \"КАРАС КАРОЛИНА\"",500,264,263,1,[134,45,41,1,39,0,1,0,1,0,0,0,0,0,0,0,1,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/361/6ae79e16c03b2/%40%D0%9F%D0%904_34c79ef136bfa7b5d4b44f6709055c23.pdf"}],
    '70912': [{region:"RS22/11", no:27, tuple:JSON.stringify(["70912",27,"ДОМ КУЛТУРЕ",330,122,120,2,[104,1,15,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/265/6ae79979931c4/%40%D0%91%D0%9C27%20%D0%BF%D0%BE%D0%BD%D0%BE%D0%B2%D1%99%D0%B5%D0%BD%D0%B8_b73d4192406aac4d99d0255230b6a2ce.pdf"}],
    // NP2026 reruns observed 2026-11-01; the archive has no per-row vote date.
    '71200': [{region:"RS21/13", no:21, tuple:JSON.stringify(["71200",21,"ОШ \"ВУК КАРАЏИЋ\"",579,153,151,2,[129,0,21,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/499/6ae7a7d2655f0/%40PA%2021%20pg_831c2a666285f7e19d81f3d9d1eee7de.pdf"},
      {region:"RS21/13", no:16, tuple:JSON.stringify(["71200",16,"МЕСНА ЗАЈЕДНИЦА",197,121,121,0,[88,1,32,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/493/6ae7a7914b970/%40PA%2016%20pg_05a1a3e332ada2a0f6e5b53075f52413.pdf"}],
    '70734': [{region:"RS21/08", no:32, tuple:JSON.stringify(["70734",32,"ОШ \"ПЕТАР ТАСИЋ\" - ХОЛ",1593,644,644,0,[279,4,333,0,0,26,1,1,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/511/6ae7a9baa5797/%40PA32_25a49f50779d2899f61f0cdcb2f67dde.pdf"}],
    '70998': [{region:"RS22/21", no:12, tuple:JSON.stringify(["70998",12,"ДОМ КУЛТУРЕ",391,132,132,0,[70,10,50,0,0,1,0,0,0,0,1,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/220/6ae794e122ba0/%40BN%2012%20-%20ponovljeno%20glasanje_c967971d6f3b8030b64d5c479b4f05d4.pdf"}],
    '70670': [{region:"RS21/19", no:111, tuple:JSON.stringify(["70670",111,"ОСНОВНА ШКОЛА",611,292,291,1,[118,31,137,0,0,2,2,1,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/439/6ae7a2ce2809d/%40%D0%9F%D0%90%20111%20%D0%A0%D0%93-2_9f6653d39aa9504dd0d55fc57d1fb8e3.pdf"}],
    // NP2026 reruns observed 2026-11-01; the archive has no per-row vote date.
    '80071': [{region:"RS12/01", no:34, tuple:JSON.stringify(["80071",34,"ЗГРАДА БИВШЕ ШКОЛЕ",118,71,69,2,[52,0,11,0,6,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/400/6ae7a047aef9e/%40%D0%9F%D0%90-34_b18bfe8e5520f2cfdf35b2b9b664dd62.pdf"},
      {region:"RS12/01", no:19, tuple:JSON.stringify(["80071",19,"ЗГРАДА ОШ \"НИКОЛА ТЕСЛА\"",617,275,272,3,[89,0,122,0,61,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/457/6ae7a503a4f9f/%40%D0%9F%D0%90-19_75622093d6821014bf1cf5ffc170ffa8.pdf"},
      {region:"RS12/01", no:40, tuple:JSON.stringify(["80071",40,"ЗГРАДА ОШ \"СТАРИ КОВАЧ ЂУЛА\"",700,262,257,5,[80,0,55,0,121,0,0,0,0,0,0,0,0,0,1,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/367/6ae79e2aab5a7/%40%D0%9F%D0%90-40_dd748974374611d0acf9bbe9f5c205a7.pdf"},
      {region:"RS12/01", no:44, tuple:JSON.stringify(["80071",44,"ЗГРАДА ОШ \"СТАРИ КОВАЧ ЂУЛА\"",597,180,178,2,[63,0,44,0,70,0,0,0,0,0,0,0,1,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/376/6ae79ed36ac73/%40%D0%9F%D0%90-44_df17609f89ee17f9a5fa8a1df84637cf.pdf"}],
    '70769': [{region:"RS21/09", no:20, tuple:JSON.stringify(["70769",20,"СШ \"ХИЉАДУ ТРИСТА КАПЛАРА\"",412,202,199,3,[37,0,157,0,0,0,1,0,0,0,1,0,0,1,1,0,0,1],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/268/6ae7998f5070e/%40%D0%9F%D0%9020-%D0%A0%D0%932%20%D0%BF%D0%BE%D0%BD%D0%BE%D0%B2%D1%99%D0%B5%D0%BD%D0%BE_7b4ae2881c32146fcc6b381b0a1f4d60.pdf"}],
    // NP2026 rerun observed 2026-11-01; archive rows carry no vote date.
    '71170': [{region:'RS21/19', no:66, tuple:JSON.stringify(["71170",66,"ОШ \"РАДЕ ДОДИЋ\" МИЛУТОВАЦ",163,59,57,2,[36,3,18,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/229/6ae79670683a8/%40%D0%9F%D0%9066%D0%9F_42e1c7ad79eb5ab112c5fd0b2bae68bd.pdf"}],
    '80233': [{region:'RS12/05', no:14, tuple:JSON.stringify(['80233',14,'МАЂАРСКИ КУЛТУРНИ ЦЕНТАР "НЕПКЕР" - ВЕЛИКА САЛА',849,484,477,7,[121,7,230,0,117,0,0,0,0,0,1,0,0,0,0,1,0,0],'']),
      url:'https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/394/6ae79f8387646/@%D0%91%D0%9C%2014%20%D0%BF%D0%BE%D0%BD%D0%BE%D0%B2%D1%99%D0%B5%D0%BD%D0%BE_6138a42ec2a4659fd125d331540eb737.pdf'}],
    '70050': [{region:'RS22/22', no:26, tuple:JSON.stringify(["70050",26,"ОСНОВНА ШКОЛА - УЧИОНИЦА БР. 1",117,44,44,0,[28,1,15,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/319/6ae79c15092c0/@%D0%9F%D0%9026%20%D0%BF%D0%BE%D0%BD%D0%BE%D0%B2%D0%BD%D0%BE%20%D0%B3%D0%BB%D0%B0%D1%81%D0%B0%D1%9A%D0%B5_037c8fb657ec3dfcc8e3389be6cc7c6f.pdf"},
      {region:'RS22/22', no:24, tuple:JSON.stringify(["70050",24,"МЕСНА ЗАЈЕДНИЦА",37,16,16,0,[6,1,8,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/262/6ae7994db5a8e/@%D0%9F%D0%9024%20%D0%BF%D0%BE%D0%BD%D0%BE%D0%B2%D0%BD%D0%BE%20%D0%B3%D0%BB%D0%B0%D1%81%D0%B0%D1%9A%D0%B5_1a06bb2d1f045798a30ef6227682d4d7.pdf"},
      {region:"RS22/22", no:36, tuple:JSON.stringify(["70050",36,"ОСНОВНА ШКОЛА - УЧИОНИЦА БР. 1",92,51,51,0,[23,0,15,0,0,10,1,0,0,1,0,0,0,1,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/235/6ae796e02ed67/%40%D0%9F%D0%9036%20%D0%BF%D0%BE%D0%BD%D0%BE%D0%B2%D0%BD%D0%BE%20%D0%B3%D0%BB%D0%B0%D1%81%D0%B0%D1%9A%D0%B5_e256fc9f0f58b578e3fe9788041b53ab.pdf"}],
    '70025': [{region:'RS22/20', no:42, tuple:JSON.stringify(["70025",42,"ОСНОВНА ШКОЛА",62,26,26,0,[18,1,6,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/382/6ae79f0cb5056/@%D0%9F%D0%9042%D0%9F_d3f3810f63595ff8ca43b3cd9314b02d.pdf"},
      {region:'RS22/20', no:46, tuple:JSON.stringify(["70025",46,"ДОМ КУЛТУРЕ",101,40,40,0,[28,0,7,0,0,5,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/355/6ae79df85ecaa/@%D0%9F%D0%9046%D0%9F_c4cdb54dc218f232e17eb66b49967d3b.pdf"},
      {region:'RS22/20', no:47, tuple:JSON.stringify(["70025",47,"ДОМ КУЛТУРЕ",108,57,57,0,[29,0,26,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/358/6ae79e07ab4ed/@%D0%9F%D0%9047%D0%9F_782de508261f55d40edc432bfa585e54.pdf"},
      {region:'RS22/20', no:74, tuple:JSON.stringify(["70025",74,"ДОМ КУЛТУРЕ",622,226,224,2,[109,1,61,0,0,53,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/364/6ae79e1770069/@%D0%9F%D0%9074%D0%9F_9dd436851cb7432f4af4606c2afcdb49.pdf"},
      {region:'RS22/20', no:3, tuple:JSON.stringify(["70025",3,"ОСНОВНА ШКОЛА",131,52,52,0,[20,7,22,1,0,2,0,0,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/346/6ae79dc6d5abc/@%D0%9F%D0%903%D0%9F_a97ee723865f430a6ec8671738e214bd.pdf"},
      {region:'RS22/20', no:13, tuple:JSON.stringify(["70025",13,"ОСНОВНА ШКОЛА",910,289,288,1,[155,2,127,0,0,3,0,1,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/433/6ae7a2b55fda0/@%D0%9F%D0%9013%D0%9F_bfed086251a01fb4164d23ce3d66ccd5.pdf"},
      {region:'RS22/20', no:16, tuple:JSON.stringify(["70025",16,"ДОМ КУЛТУРЕ",1050,347,333,14,[282,2,42,0,0,4,1,0,0,0,0,0,0,0,0,0,0,2],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/349/6ae79dd5777e5/@%D0%9F%D0%9016%D0%9F_4e8ae04ceb31539318b753b540438f2f.pdf"}],
    '70637': [{region:'RS21/08', no:10, tuple:JSON.stringify(["70637",10,"ОШ \"МИЋА СТАНОЈЛОВИЋ\" - ИЗДВОЈЕНО ОДЕЉЕЊЕ",232,162,161,1,[68,2,89,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0],""]),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/310/6ae79b6a6b121/@%D0%9F%D0%9010_eaa0b2b89918fb8c70207cb06a0e886e.pdf"},
      {region:'RS21/08', no:4, tuple:JSON.stringify(['70637',4,'ШКОЛСКИ ОБЈЕКАТ ОШ "МИЋА СТАНОЈЛОВИЋ"',111,69,67,2,[42,6,19,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],'']),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/385/6ae79f27609a4/@%D0%9F%D0%904_60849f75782d4d53fb73e4dfab971e45.pdf"},
      {region:'RS21/08', no:26, tuple:JSON.stringify(['70637',26,'ШКОЛСКИ ОБЈЕКАТ ОШ "МИЋА СТАНОЈЛОВИЋ"',183,106,105,1,[64,0,40,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0],'']),
      url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/331/6ae79cd229904/@%D0%9F%D0%9026_9609833361900f7503d4d5e23ba4a353.pdf"},
      // NP2026, 2026-11-01: both official reruns verified; the archive has no per-row vote date.
      {region:'RS21/08', no:14, tuple:JSON.stringify(["70637",14,"ОШ \"МИЋА СТАНОЈЛОВИЋ\" - ИЗДВОЈЕНО ОДЕЉЕЊЕ",145,76,76,0,[44,1,31,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
        url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/301/6ae79a8b88d2a/%40%D0%9F%D0%9014_9c546d8719a05b959ff6564e65958787.pdf"},
      {region:'RS21/08', no:32, tuple:JSON.stringify(["70637",32,"ШКОЛСКИ ОБЈЕКАТ ОШ \"МИЋА СТАНОЈЛОВИЋ\"",176,121,118,3,[60,4,54,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],""]),
        url:"https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/256/6ae7986d528ec/%40%D0%9F%D0%9032_5c720956219b92734ca3a375e9f3caab.pdf"}],
    '70947': [{region:'RS22/11', no:3, tuple:JSON.stringify(['70947',3,'ОСНОВНА ШКОЛА',449,115,115,0,
      [66,13,35,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],'']),
      url:'https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/451/6ae7a34be0a72/@zapisnik%20bm%203%20beranje%20ponovno_b31d22cb26af4cc13cc4722722fc9868.pdf'}],
    '70939': [{region:'RS22/22', no:33, tuple:JSON.stringify(['70939',33,'ОШ "СВЕТИ САВА"',1207,619,617,2,
      [290,7,299,0,0,17,1,1,0,0,1,0,0,0,0,0,0,1],'']),
      url:'https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/454/6ae7a3f999b64/@%D0%9F%D0%9033-%D0%BF%D0%BE%D0%BD%D0%BE%D0%B2%D0%BD%D0%BE%20%D0%B3%D0%BB%D0%B0%D1%81%D0%B0%D1%9A%D0%B5_7219c7bcbfd8ed3be6d2429c9a34c5cb.pdf'}],
    '70157': [
      {region:'RS11/00', no:25, tuple:JSON.stringify(['70157',25,'ОШ "РАДЕ КОНЧАР"',1675,810,808,1,
        [211,3,581,1,1,0,0,3,6,1,1,0,0,0,0,0,0,0],'']),
        url:'https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/562/6ae7be2180ddf/@%D0%9F%D0%9025_d189d27605ee2c688aa0ea91c0ddc454.pdf'},
      {region:'RS11/00', no:1, tuple:JSON.stringify(['70157',1,'ОШ "СВЕТОЗАР МИЛЕТИЋ"',1364,704,699,5,
        [130,4,558,3,0,0,0,3,0,0,1,0,0,0,0,0,0,0],'']),
        url:'https://www.rik.parlament.gov.rs/extfile/sr/election_results/838/520/6ae7aab71a0a6/@%D0%9F%D0%901_c41c1ceda12f7298232345d589b750e1.pdf'},
    ],
  };

  const VENUE_HOLDS = Object.freeze({
    '70025': {region: 'RS22/20', stations: [24]},
    '70416': {region: 'RS22/24', stations: [27, 39]},
    '70874': {region: 'RS21/18', stations: [81]},
  });

  function stationTable(host, election, row, part, listNo) {
    host.textContent = '';
    const hold = election.id === 'parlament-2026' && Object.hasOwn(VENUE_HOLDS, row[0]) ? VENUE_HOLDS[row[0]] : null;
    if (hold && (!part || !Array.isArray(part.stations) || row[2] !== hold.region || part.election !== election.id || part.version !== 1 || part.region !== hold.region)) {
      append(host, 'p', 'Бирачка места нису учитана. Покушајте поново.');
      return;
    }
    const stations = part.stations.filter(station => station[0] === row[0]);
    if (hold && (stations.some(station => !Array.isArray(station) || station.length !== 9 || !Number.isInteger(station[1]))
      || hold.stations.some(no => stations.filter(station => station[1] === no).length !== 1))) {
      append(host, 'p', 'Бирачка места нису учитана. Покушајте поново.');
      return;
    }
    const protocols = Object.hasOwn(SIGNED_RERUNS,row[0]) ? SIGNED_RERUNS[row[0]] : [];
    const confirmedReruns = new Map();
    if (election.id === 'parlament-2026' && part.election === election.id && part.version === 1 && part.region === row[2]) {
      for (const protocol of protocols) {
        const rerunRows = stations.filter(station => station[1] === protocol.no);
        if (row[2] === protocol.region && rerunRows.length === 1 && JSON.stringify(rerunRows[0]) === protocol.tuple) {
          confirmedReruns.set(protocol.no, protocol.url);
        }
      }
    }
    append(host, 'p', `${place(row[1])}: ${number(stations.length)} бирачких места. Записник је скенирани документ бирачког одбора на сајту РИК-а.`);
    append(host, 'p', 'Удео листе и листе са највише гласова рачуна се према важећим гласовима; излазност према броју уписаних бирача. Важећи гласови и неважећи листићи приказани су као одвојена поља снимка.');
    const ballotCount = value => Number.isSafeInteger(value) && value >= 0 ? number(value) : '–';
    const table = append(host, 'table');
    const head = append(append(table, 'thead'), 'tr');
    for (const label of ['Бр.', 'Бирачко место', 'Уписано', 'Изашло на биралишта', `Листа ${listNo}`, 'Удео у важећим гласовима', 'Највише гласова', 'Записник', 'Важећих гласова', 'Неважећих листића']) append(head, 'th', label);
    const body = append(table, 'tbody');
    for (const [, no, title, registered, voted, valid, invalid, votes, record] of stations) {
      const line = append(body, 'tr');
      append(line, 'td', String(no));
      const withheld = hold !== null && hold.stations.includes(no);
      append(line, 'td', withheld ? 'Бирачко место' : title);
      append(line, 'td', number(registered));
      append(line, 'td', `${number(voted)} (${share(voted, registered)})`);
      append(line, 'td', number(votes[listNo - 1]));
      append(line, 'td', share(votes[listNo - 1], valid));
      const first = leader(votes);
      const leaders = first ? votes.flatMap((value, at) => value === votes[first - 1] ? [at + 1] : []) : [];
      append(line, 'td', leaders.length > 1
        ? `изједначено: листе ${leaders.join(', ')} (${share(votes[first - 1], valid)})`
        : first ? `листа ${first} (${share(votes[first - 1], valid)})` : '–');
      const cell = append(line, 'td');
      if (withheld) cell.textContent = '–';
      else if (record) link(cell, 'PDF', RECORDS + encodeURI(record), true);
      else if (confirmedReruns.has(no)) link(cell, 'Поновљено гласање · PDF', confirmedReruns.get(no), true);
      else cell.textContent = '–';
      append(line, 'td', ballotCount(valid));
      append(line, 'td', ballotCount(invalid));
    }
  }

  function fillPage(area, data, wanted, wantedPlace) {
    area.textContent = '';
    const election = data.elections[0];
    const stationRegions = new Set(election.regions.filter(row => typeof row[2] === "string" && /^[a-z0-9-]+$/.test(row[2])).map(row => row[0]));
    const knownPlace = /^[0-9]{5}$/.test(wantedPlace) && election.municipalities.some(
      row => row[0] === wantedPlace && row[4] > 0 && stationRegions.has(row[2]));
    const state = {list: election.lists.some(item => item.no === wanted) ? wanted : election.lists.reduce((a, b) => (b.votes > a.votes ? b : a)).no, query: '', open: knownPlace ? wantedPlace : ''};
    append(area, 'h2', election.title);
    const totals = election.totals;
    const facts = append(area, 'dl', undefined, 'official-facts');
    const specialGroups = election.municipalities.filter(electoralGroup).length;
    for (const [label, value] of [
      ['Уписаних бирача', number(totals.registered)],
      ['Изашло на биралишта', `${number(totals.voted)} (${share(totals.voted, totals.registered)})`],
      ['Важећих гласова', number(totals.valid)],
      ['Неважећих листића', number(totals.invalid)],
      ['Бирачких места', number(totals.stations)],
      ['Општина и градова', number(election.municipalities.length - specialGroups)],
      ...(specialGroups ? [['Засебних изборних група', number(specialGroups)]] : []),
    ]) { const item = append(facts, 'div'); append(item, 'dt', label); append(item, 'dd', value); }

    append(area, 'h3', 'Листе');
    const lists = append(area, 'table', undefined, 'official-lists');
    const head = append(append(lists, 'thead'), 'tr');
    for (const label of ['Бр.', 'Изборна листа', 'Гласова', 'Удео у важећим', '']) append(head, 'th', label);
    const listBody = append(lists, 'tbody');
    for (const item of election.lists) {
      const line = append(listBody, 'tr');
      append(line, 'td', String(item.no));
      const name = append(line, 'td');
      if (item.entity && identity.test(item.entity)) link(name, item.name, `#/subjekt/${item.entity}`); else name.textContent = item.name;
      append(line, 'td', number(item.votes));
      const bar = append(line, 'td', share(item.votes, totals.valid));
      bar.style.setProperty('--official-share', `${(100 * item.votes / totals.valid).toFixed(2)}%`);
      bar.className = 'official-bar';
      const pick = append(append(line, 'td'), 'button', 'по општинама и групама');
      pick.type = 'button';
      pick.dataset.officialList = String(item.no);
    }

    append(area, 'h3', 'По општинама и засебним изборним групама');
    const controls = append(area, 'p', undefined, 'official-controls');
    const selectLabel = append(controls, 'label', 'Листа ');
    const select = append(selectLabel, 'select');
    for (const item of election.lists) { const option = append(select, 'option', `${item.no}. ${item.name.slice(0, 70)}`); option.value = String(item.no); }
    const searchLabel = append(controls, 'label', ' Општина или група ');
    const search = append(searchLabel, 'input');
    search.type = 'search';
    search.placeholder = 'нпр. Чачак';
    const mapHost = append(area, 'div');
    const summary = append(area, 'p');
    summary.setAttribute('role', 'status');
    const table = append(area, 'table', undefined, 'official-places');
    const placeHead = append(append(table, 'thead'), 'tr');
    for (const label of ['Општина или група', 'Округ', 'Излазност', 'Гласова за листу', 'Удео', '']) append(placeHead, 'th', label);
    const body = append(table, 'tbody');
    const stationsHost = append(area, 'div', undefined, 'official-stations');
    stationsHost.setAttribute('aria-live', 'polite');
    const regionName = Object.fromEntries(election.regions.map(row => [row[0], row[1].split('/').pop()]));
    const regionSlug = Object.fromEntries(election.regions.map(row => [row[0], row[2]]));

    function showStations() {
      const row = election.municipalities.find(item => item[0] === state.open);
      if (!row) { stationsHost.textContent = ''; return; }
      stationsHost.textContent = 'Учитавање бирачких места…';
      const wantedCode = state.open, wantedList = state.list;
      loadStations(election, regionSlug[row[2]]).then(part => {
        if (state.open === wantedCode && state.list === wantedList && stationsHost.isConnected) stationTable(stationsHost, election, row, part, state.list);
      }).catch(() => { if (stationsHost.isConnected) stationsHost.textContent = 'Бирачка места нису учитана. Покушајте поново.'; });
    }
    function draw() {
      select.value = String(state.list);
      const rows = ranking(election, state.list, state.query);
      const item = election.lists[state.list - 1];
      const groupCount = rows.filter(({row}) => electoralGroup(row)).length;
      summary.textContent = `Листа ${item.no}: ${number(item.votes)} гласова, ${share(item.votes, totals.valid)} важећих. Приказано општина и градова: ${rows.length - groupCount}; засебних изборних група: ${groupCount}.`;
      body.textContent = '';
      for (const {row, votes, valid} of rows) {
        const line = append(body, 'tr');
        append(line, 'td', place(row[1]));
        append(line, 'td', regionName[row[2]] || '');
        append(line, 'td', share(row[6], row[5]));
        append(line, 'td', number(votes));
        append(line, 'td', share(votes, valid));
        const button = append(append(line, 'td'), 'button', 'бирачка места');
        button.type = 'button';
        button.dataset.officialPlace = row[0];
      }
      drawMap(mapHost, election, state.list);
      showStations();
    }
    select.addEventListener('change', () => { state.list = Number(select.value); draw(); });
    search.addEventListener('input', () => { state.query = search.value; draw(); });
    area.addEventListener('click', event => {
      const target = event.target.closest?.('button');
      if (target?.dataset.officialList) { state.list = Number(target.dataset.officialList); draw(); select.scrollIntoView?.({block: 'center'}); }
      if (target?.dataset.officialPlace) { state.open = target.dataset.officialPlace; showStations(); stationsHost.scrollIntoView?.({block: 'start'}); }
    });
    append(area, 'h3', 'Извор и ограничења');
    sourceNote(area, data, election);
    draw();
  }

  /* --- Јавни новац за медијске пројекте ---------------------------------------------------- */
  const money = value => `${number(value)} дин.`;
  const GRANT_VALUE_NOTE = 'Износи су у номиналним динарима из одлука о додели. Не потврђују исплату и нису прилагођени инфлацији.';
  const grantKinds = Object.freeze({
    applicant: ['primalac', 'Као подносилац пројекта'],
    outlet: ['medij', 'За медиј под овим називом'],
    body: ['organ', 'Као орган који је расписао конкурс'],
  });
  function loadGrants(grants) {
    const name = `official-registers/${grants.file}`;
    if (!/^[a-z0-9-]+\.json$/.test(grants.file)) return Promise.reject(new Error('Bad file'));
    if (!parts.has(name)) parts.set(name, getJson(name).catch(error => { parts.delete(name); throw error; }));
    return parts.get(name);
  }
  // Issuer decision 06-31-2/2022-01, § I item 2 conflicts with the archived applicant.
  // Match the exact recorded award; never change the archive or infer a replacement identity.
  const CAJETINA_ACT = 'https://www.cajetina.org.rs/sites/default/files/dokumenta/05-2022/Re%C5%A1enjemedijisajt2.pdf#page=1';
  function disputedGrant(detail, row) {
    if (row[1] !== 2022 || row[5] !== 300000 || row[6] !== 'Čajetina za ponos Srbije') return false;
    const body = detail.bodies[row[0]], applicant = detail.applicants[row[2]], outlet = detail.outlets[row[3]];
    return body?.[1] === '71234' && body[0] === 'Čajetina'
      && applicant?.[1] === '17429957' && applicant[0] === 'DOO TELEVIZIJA KANAL 9 KRAGUJEVAC'
      && outlet?.[0] === 'TV Kanal 9';
  }
  function showDisputedGrants(host, detail, rows) {
    host.textContent = '';
    for (const row of rows.filter(row => disputedGrant(detail, row))) {
      const note = append(host, 'p', `${row[1]}, ${detail.bodies[row[0]][0]}, „${row[6]}”: ${money(row[5])}. Подносилац није потврђен: у одлуци општине и архивској датотеци наведена су различита правна лица. `, 'official-source');
      link(note, 'Одлука општине, одељак I, ставка 2', CAJETINA_ACT, true);
    }
    const bela = [
      ['Belocrkvanski televizijski građanski', 1200000, '08665320', 'DRUŠTVO SA OGRANIČENOM ODGOVORNOŠĆU ZA MARKETING I USLUGE RADIO LAV VRŠAC', 'TV Lav', 5,
        'Архивски наслов је краћи. У решењу је наведен „Belocrkvanski televizijski građanski glas“.'],
      ['Javni interes u Beloj Crkvi', 900000, '21443395', 'DVP DIGITAL DOO NOVI SAD', 'Dnevnik', 9,
        'У архиви је наведен DVP Digital, а у решењу DVP Produkcija. Правно лице из решења није повезано са овим редом.'],
    ];
    for (const [title, amount, registration, applicant, outlet, ordinal, disclosure] of bela) {
      const hits = rows.filter(row => row[1] === 2022 && row[5] === amount && row[6] === title
        && detail.bodies[row[0]]?.[0] === 'Bela Crkva' && detail.bodies[row[0]]?.[1] === '80098'
        && detail.applicants[row[2]]?.[0] === applicant && detail.applicants[row[2]]?.[1] === registration
        && detail.outlets[row[3]]?.[0] === outlet);
      if (hits.length !== 1 || detail.rows.filter(row => JSON.stringify(row) === JSON.stringify(hits[0])).length !== 1) continue;
      const note = append(host, 'p', `${disclosure} Ово не потврђује исплату. `, 'official-source');
      link(note, `Решење општине Бела Црква 06-24/2022-02, одељак I, ставка ${ordinal}`, 'https://belacrkva.rs/wp-content/uploads/2017/02/%D0%A0%D0%B5%D1%88%D0%B5%D1%9A%D0%B5-%D0%BE-%D1%80%D0%B0%D1%81%D0%BF%D0%BE%D0%B4%D0%B5%D0%BB%D0%B8-%D1%81%D1%80%D0%B5%D0%B4%D1%81%D1%82%D0%B0%D0%B2%D0%B0.pdf', true);
    }
    const valjevoMatch = row => row[1] === 2022 && row[5] === 500000
      && row[6] === 'Pogled sa Meljena i Povlena na valjevski narodni preporod!'
      && detail.bodies[row[0]]?.[0] === 'Valjevo' && detail.bodies[row[0]]?.[1] === '70360'
      && detail.applicants[row[2]]?.[0] === 'UDRUŽENJE ZA BORBU PROTIV DISKRIMINACIJE POSMATRAČ'
      && detail.applicants[row[2]]?.[1] === '28230389' && detail.outlets[row[3]]?.[0] === 'Embargo.rs';
    if (rows.filter(valjevoMatch).length === 1 && detail.rows.filter(valjevoMatch).length === 1) {
      const note = append(host, 'p', 'Архивски наслов садржи „Meljena“, а потписано решење у ставци 7 наводи „Маљена“. У оба записа износ је 500.000 дин. Ово не потврђује идентитет подносиоца или исплату. ', 'official-source');
      link(note, 'Решење Града Ваљева 40-646/2022-09, одељак I, ставка 7', 'https://valjevo.rs/Dokumenta/GradValjevo/Oglasi_Obavestenja/2022/resenje_dodela_sredstva_nac_manjine_novo.pdf#page=2', true);
    }
  }
  // Zrenjanin published decision 451-2-45/22-II, § I rows 10–11 and reasons pp. 8–9.
  // Use issuer amounts only when the two precise archive rows are both present once.
  const ZRENJANIN_ACT = 'https://zrenjanin.rs/wp-content/uploads/2025/10/45-Resenje-o-raspodeli-sredstava.pdf#page=2';
  // Separately published August decision 451-2-81/22-II, section I, items 1–8.
  // These disposition amounts are shown apart from the frozen April-based file.
  const ZRENJANIN_AUGUST = 'https://zrenjanin.rs/wp-content/uploads/2025/10/81-Resenje-o-raspodeli.pdf#page=1';
  const AUGUST_AMOUNTS = [240000, 200000, 400000, 1000000, 1700000, 300000, 300000, 160000];
  function showZrenjaninSupplement(host, detail) {
    host.textContent = '';
    const archived = detail.rows.filter(row => row[1] === 2022 && detail.bodies[row[0]]?.[1] === '80152');
    if (archived.length !== 17 || archived.reduce((n, row) => n+row[5], 0) !== 15900000
        || !reviewedAmounts(detail).size) return;
    const sameAmounts = archived.filter(row => AUGUST_AMOUNTS.includes(row[5]));
    // The only repeated value is a different issuer-listed project and applicant.
    if (sameAmounts.length !== 1 || sameAmounts[0][6] !== 'Kroz Zrenjanin'
        || detail.applicants[sameAmounts[0][2]]?.[1] !== '21049883') return;
    const panel = append(host, 'section', undefined, 'official-source');
    panel.dataset.grantSupplement = 'zrenjanin-2022-08';
    append(panel, 'h3', 'Засебна одлука града Зрењанина од 31. августа 2022.');
    append(panel, 'p', 'Одлука бележи 8 додела и 4.300.000 дин. без одговарајућих записа у упоређеној архивској датотеци. Ове доделе нису урачунате у архивске збирове ни рангирање. Одлука не потврђује исплату.');
    const ref = append(panel, 'p');
    link(ref, 'Одлука 451-2-81/22-II, одељак I', ZRENJANIN_AUGUST, true);
    const table = append(panel, 'table');
    const header = append(append(table, 'thead'), 'tr');
    for (const label of ['Ставка у одлуци', 'Номинални динари']) append(header, 'th', label);
    const body = append(table, 'tbody');
    AUGUST_AMOUNTS.forEach((value, index) => {
      const line = append(body, 'tr');
      append(line, 'td', String(index+1));
      append(line, 'td', number(value));
    });
  }
  function showBlaceArchiveOverlap(area, detail, rows) {
    if (detail.version !== 1 || detail.grants !== 'medijski-konkursi') return;
    const selected = new Set(rows.filter(row => row[1] === 2022));
    if (selected.size !== 12 || [...selected].reduce((sum, row) => sum + row[5], 0) !== 2800000) return;
    const approved = [400000, 270000, 50000, 80000, 300000, 300000];
    // Exact recorded one-based ordinals 2075–2080 and 16170–16175, not inferred award IDs.
    for (let i = 0; i < 6; i++) {
      const first = detail.rows[2074+i], second = detail.rows[16169+i];
      if (!selected.has(first) || !selected.has(second) || detail.bodies[first[0]]?.[0] !== 'Blace'
          || detail.bodies[first[0]]?.[1] !== '70262' || first[0] !== second[0]
          || first[5] !== approved[i] || second[5] !== approved[i]) return;
      if (i !== 2) {
        if (JSON.stringify(first) !== JSON.stringify(second)) return;
      } else if (first[2] !== second[2] || detail.applicants[first[2]]?.[1] !== '28337981'
          || first[4] !== second[4] || first[5] !== 50000 || second[5] !== 50000
          || first[6] !== 'Blace - mesto gde poljoprivreda koji budućnost'
          || second[6] !== 'Blace - mesto gde poljoporivreda koji budućnost'
          || detail.outlets[first[3]]?.[0] !== 'www.krug.rs' || detail.outlets[second[3]]?.[0] !== 'Produkcija') return;
    }
    const note = append(area, 'p', 'Архивски снимак за Блаце 2022. садржи 12 редова без уклањања преклапања (2.800.000 дин.). Пет парова редова је истоветно, а шести пар има исти износ и подносиоца, али другачији назив пројекта и медиј. Ови редови нису појединачно повезани са решењем; архивски збир није промењен и не потврђује исплату.', 'official-source');
    note.dataset.grantReview = 'blace-2022-overlap';
    const award = append(area, 'p', 'У објављеном решењу III-400-1133/22 од 24. маја 2022. одобрено је шест пројеката, укупно 1.400.000 дин. То је засебан збир из решења, не потврда појединачних исплата. ', 'official-source');
    award.dataset.grantReview = 'blace-2022-published-final';
    link(award, 'Одлука Општине Блаце — медијски конкурси 2022, одељак I', 'https://www.blace.ls.gov.rs/medi%D1%98i-konkurs/');
    const account = append(area, 'p', 'Општинско образложење завршног рачуна за 2022. (табела 3) одвојено наводи шест уговора: 1.400.000 дин. одобрено и 1.399.405,08 дин. евидентирано као пренето. То су подаци општине, не замењују изворно решење нити спајају архивске редове. ', 'official-source');
    account.dataset.grantReview = 'blace-2022-account';
    link(account, 'Извор: завршни рачун, табела 3 (PDF)', 'https://www.blace.ls.gov.rs/wp-content/uploads/2025/01/obrazlozenje_odluke_o_zavrsnom_racunu_opstine_blace_2022.pdf#page=11');
  }
  const amountCorrections = new WeakMap();
  function reviewedAmounts(detail) {
    if (!amountCorrections.has(detail)) {
      const pair = [
        ['Zrenjanin grad aktuelnosti', '08677808', 'WEB SOLUTION MEDIA OD, ZRENJANIN', 700000, 100000],
        ['Kulturno i umetničko stvaralaštvo u Zrenjinu', '21443204', 'DVP PRODUKCIJA DOO NOVI SAD', 100000, 700000],
      ].map(([project, registration, name, recorded, approved]) => [
        detail.rows.filter(row => row[1] === 2022 && row[5] === recorded && row[6] === project
          && detail.bodies[row[0]]?.[1] === '80152' && detail.bodies[row[0]][0] === 'Zrenjanin'
          && detail.applicants[row[2]]?.[1] === registration && detail.applicants[row[2]][0] === name),
        approved,
      ]);
      amountCorrections.set(detail, pair.every(([rows]) => rows.length === 1)
        ? new Map(pair.map(([rows, approved]) => [rows[0], approved])) : new Map());
    }
    return amountCorrections.get(detail);
  }
  function grantAmount(detail, row) { return reviewedAmounts(detail).get(row) ?? row[5]; }
  function showAmountReview(host, detail, rows) {
    host.textContent = '';
    if (!rows.some(row => reviewedAmounts(detail).has(row))) return;
    const note = append(host, 'p', 'Износ је наведен према одлуци града. Архивска датотека је заменила износе између два пројекта. Одлука не потврђује исплату. ', 'official-source');
    link(note, 'Одлука града, одељак I, ставке 10–11', ZRENJANIN_ACT, true);
  }
  /* filter: {q, body, year, applicant, outlet}; names are exact, q is a case-insensitive text search. */
  function grantRows(detail, filter) {
    const needle = (filter.q || '').trim().toLowerCase();
    return detail.rows.filter(row => {
      const body = detail.bodies[row[0]][0], applicant = detail.applicants[row[2]][0], outlet = detail.outlets[row[3]][0];
      if (filter.year && row[1] !== filter.year) return false;
      if (filter.body && body !== filter.body) return false;
      if (disputedGrant(detail, row)) return !filter.applicant && !filter.outlet && (!needle || row[6].toLowerCase().includes(needle));
      if (filter.applicant && applicant !== filter.applicant) return false;
      if (filter.outlet && outlet !== filter.outlet) return false;
      return !needle || applicant.toLowerCase().includes(needle) || outlet.toLowerCase().includes(needle) || row[6].toLowerCase().includes(needle);
    });
  }
  function grantRecipients(detail, rows) {
    const sums = new Map();
    for (const row of rows) {
      if (disputedGrant(detail, row)) continue;
      const sum = sums.get(row[2]) || {at: row[2], awards: 0, rsd: 0, bodies: new Set(), outlets: new Set()};
      sum.awards += 1; sum.rsd += grantAmount(detail, row); sum.bodies.add(row[0]);
      if (detail.outlets[row[3]][0] && detail.outlets[row[3]][0] !== 'Produkcija') sum.outlets.add(detail.outlets[row[3]][0]);
      sums.set(row[2], sum);
    }
    return [...sums.values()].sort((a, b) => b.rsd - a.rsd || b.awards - a.awards);
  }
  function fillGrants(area, data, detail, query) {
    area.textContent = '';
    const grants = data.grants[0];
    const registrations = new Map(), repeatedRegistrations = new Set();
    for (const [name, registration] of detail.applicants) {
      if (!registration) continue;
      if (registrations.has(registration) && registrations.get(registration) !== name) {
        repeatedRegistrations.add(registration);
      } else {
        registrations.set(registration, name);
      }
    }
    const requestedYears = query.getAll('godina');
    const selectedYear = requestedYears.length === 0 || (requestedYears.length === 1 && requestedYears[0] === '0') ? 0
      : requestedYears.length === 1 && grants.byYear.some(([year]) => String(year) === requestedYears[0]) ? Number(requestedYears[0]) : null;
    const state = {q: query.get('q') || '', body: query.get('organ') || '', year: selectedYear, applicant: query.get('primalac') || '', outlet: query.get('medij') || '', open: -1};
    append(area, 'h2', grants.title);
    append(area, 'p', grants.status.replace('ко је добио новац', 'коме је одлуком одобрен износ'));
    append(area, 'p', GRANT_VALUE_NOTE, 'official-source');
    append(area, 'p', 'Архивски редови могу да се преклапају. Број редова није број јединствених додела; номинални збир није потврда исплате.', 'official-source');
    const totals = grants.totals;
    const facts = append(area, 'dl', undefined, 'official-facts');
    for (const [label, value] of [['Редови у архивском снимку', number(totals.awards)], ['Номинални збир архивских редова', money(totals.rsd)], ['Органа у датотеци', number(totals.bodies)], ['Подносилаца у датотеци', number(totals.applicants)]]) {
      const item = append(facts, 'div'); append(item, 'dt', label); append(item, 'dd', value);
    }
    const years = append(area, 'table');
    const yearHead = append(append(years, 'thead'), 'tr');
    for (const label of ['Година', 'Архивски редови', 'Номинални динари']) append(yearHead, 'th', label);
    const yearBody = append(years, 'tbody');
    for (const [year, awards, rsd] of grants.byYear) { const line = append(yearBody, 'tr'); append(line, 'td', String(year)); append(line, 'td', number(awards)); append(line, 'td', number(rsd)); }

    append(area, 'h3', 'Подносиоци у одлукама о додели');
    const controls = append(area, 'p', undefined, 'official-controls');
    const search = append(append(controls, 'label', 'Претрага '), 'input');
    search.type = 'search'; search.placeholder = 'подносилац, медиј или пројекат'; search.value = state.q;
    const bodySelect = append(append(controls, 'label', ' Орган '), 'select');
    append(bodySelect, 'option', 'сви').value = '';
    for (const name of detail.bodies.map(row => row[0]).sort((a, b) => a.localeCompare(b, 'sr'))) append(bodySelect, 'option', name).value = name;
    bodySelect.value = state.body;
    const yearSelect = append(append(controls, 'label', ' Година '), 'select');
    append(yearSelect, 'option', 'све').value = '0';
    for (const [year] of grants.byYear) append(yearSelect, 'option', String(year)).value = String(year);
    yearSelect.value = state.year === null ? '' : String(state.year);
    const exact = append(area, 'p');
    const summary = append(area, 'p');
    summary.setAttribute('role', 'status');
    const table = append(area, 'table', undefined, 'official-places');
    const head = append(append(table, 'thead'), 'tr');
    for (const label of ['Подносилац', 'Матични број', 'Медији', 'Органа', 'Архивски редови', 'Номинални динари', '']) append(head, 'th', label);
    const body = append(table, 'tbody');
    const rowsHost = append(area, 'div', undefined, 'official-stations');
    rowsHost.setAttribute('aria-live', 'polite');
    const disputedHost = append(area, 'div');
    const amountHost = append(area, 'div');
    const supplementHost = append(area, 'div');

    const archiveOutletLabel = (value) => value === 'Produkcija'
      ? 'Ознака „Produkcija“ — продукција без наведеног медија'
      : value || 'Празно поље за медиј';

    function showRows(rows) {
      rowsHost.textContent = '';
      if (state.open < 0) return;
      const mine = rows.filter(row => row[2] === state.open && !disputedGrant(detail, row)).sort((a, b) => b[1] - a[1] || grantAmount(detail, b) - grantAmount(detail, a));
      if (!mine.length) return;
      append(rowsHost, 'h3', detail.applicants[state.open][0]);
      if (mine.length > 300) append(rowsHost, 'p', `Приказано је првих 300 од ${number(mine.length)} архивских редова; сузите претрагу за остале.`);
      const list = append(rowsHost, 'table');
      const listHead = append(append(list, 'thead'), 'tr');
      for (const label of ['Година', 'Орган', 'Медиј', 'Пројекат', 'Тема', 'Номинални динари']) append(listHead, 'th', label);
      const listBody = append(list, 'tbody');
      for (const row of mine.slice(0, 300)) {
        const line = append(listBody, 'tr');
        append(line, 'td', String(row[1])); append(line, 'td', detail.bodies[row[0]][0]); append(line, 'td', archiveOutletLabel(detail.outlets[row[3]][0]));
        append(line, 'td', row[6]); append(line, 'td', detail.themes[row[4]]); append(line, 'td', number(grantAmount(detail, row)));
      }
    }
    function draw() {
      const rows = state.year === null ? [] : grantRows(detail, state);
      const recipients = grantRecipients(detail, rows);
      exact.textContent = '';
      if (state.applicant || state.outlet) {
        exact.append(state.applicant ? `Само подносилац: ${state.applicant}. ` : state.outlet === 'Produkcija' ? 'Само ознака поља за медиј: Produkcija. ' : `Само медиј: ${state.outlet}. `);
        const clear = append(exact, 'button', 'прикажи све');
        clear.type = 'button'; clear.dataset.officialClear = '1';
      }
      summary.textContent = state.year === null ? 'Година из везе није доступна у овом архивском снимку. Изаберите једну од понуђених година.' : `Архивски редови: ${number(rows.length)}, укупно ${money(rows.reduce((sum, row) => sum + grantAmount(detail, row), 0))}, подносилаца: ${number(recipients.length)}.${recipients.length > 100 ? ' Приказано је првих 100 по износу.' : ''}`;
      body.textContent = '';
      for (const item of recipients.slice(0, 100)) {
        const [name, registration, entity] = detail.applicants[item.at];
        const line = append(body, 'tr');
        const cell = append(line, 'td');
        if (entity && identity.test(entity)) link(cell, name, `#/subjekt/${entity}`); else cell.textContent = name;
        append(line, 'td', repeatedRegistrations.has(registration) ? 'Непотврђен' : registration || '–');
        append(line, 'td', [...item.outlets].slice(0, 4).join(', ') + (item.outlets.size > 4 ? '…' : ''));
        append(line, 'td', number(item.bodies.size));
        append(line, 'td', number(item.awards));
        append(line, 'td', number(item.rsd));
        const button = append(append(line, 'td'), 'button', 'архивски редови');
        button.type = 'button'; button.dataset.officialApplicant = String(item.at);
      }
      if (recipients.length === 1) state.open = recipients[0].at;
      showRows(rows);
      showDisputedGrants(disputedHost, detail, rows);
      showAmountReview(amountHost, detail, rows);
      if (state.year !== null && state.body==='Zrenjanin' && (!state.year || state.year===2022) && !state.q.trim() && !state.applicant && !state.outlet)
        showZrenjaninSupplement(supplementHost, detail);
      else {
        supplementHost.textContent = '';
        if (state.year === 2022 && state.body === 'Svrljig' && !state.q.trim() && !state.applicant && !state.outlet)
          showSvrljigSignedAward(supplementHost, detail, rows);
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '71005')) {
          showLocalAwardSources(supplementHost, '71005', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '70408')) {
          showLocalAwardSources(supplementHost, '70408', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '79049')) {
          append(supplementHost, 'h4', 'Град Пожаревац — документа за 2022.');
          append(supplementHost, 'p', 'Предлог комисије није коначно решење о додели. Завршни рачун приказује извршење програма за цео град и не потврђује појединачне исплате за архивске редове.');
          link(append(supplementHost, 'p'), 'Предлог комисије од 31. маја (PDF)', 'https://pozarevac.rs/wp-content/uploads/2022/05/mediji_compressed.pdf', true);
          link(append(supplementHost, 'p'), 'Завршни рачун — извршење програма (PDF, стр. 133)', 'https://budzet.pozarevac.rs/wp-content/uploads/2023/07/Odluka_zavrsni_racun_2022.pdf#page=133', true);
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '79022')) {
          append(supplementHost, 'h4', 'Град Ниш — извори за 2022.');
          // Section I of the signed city decision, in order. This check never reassigns awards or amounts.
          const amounts = [250000, 180000, 200000, 1800000, 15100000, 450000, 120000, 150000, 250000, 450000,
            1200000, 450000, 1650000, 19000000, 900000, 16000000, 200000, 200000, 400000, 200000,
            150000, 13200000, 150000, 4000000, 1620000, 1200000, 200000, 800000, 800000, 800000,
            1400000, 200000, 230000, 250000, 200000, 200000, 250000, 200000];
          if (detail.version === 1 && detail.grants === 'medijski-konkursi' && rows.length === amounts.length &&
              rows.every((row, i) => row[5] === amounts[i])) {
            const note = append(supplementHost, 'p', 'Коначно потписано решење Града Ниша 665-98-1/2022-07 од 13. јуна 2022. (одељак I, стр. 1–3) одобрава 38 додела у укупном номиналном износу од 85.000.000 дин. Број и редослед износа поклапају се са архивским снимком. Ово нису додатне доделе. Решење не потврђује матичне бројеве подносилаца.');
            note.dataset.grantReview = 'nis-2022-signed-award';
          }
          append(supplementHost, 'p', 'Решење документује доделе на конкурсу. Завршни рачун приказује збирно извршење програма за цео град. Износи додела нису потврда појединачних исплата.');
          link(append(supplementHost, 'p'), 'Решење о додели од 13. јуна (PDF)', 'https://www.ni.rs/wp-content/uploads/2022/06/Resenje-o-raspodeli-sredstava-javno-informisanje-2022..pdf#page=1', true);
          link(append(supplementHost, 'p'), 'Завршни рачун — извршење програма (ZIP)', 'https://www.ni.rs/wp-content/uploads/2023/07/budzet.zip', true);
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '80314')) {
          showLocalAwardSources(supplementHost, '80314', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '70874')) {
          showLocalAwardSources(supplementHost, '70874', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '70904')) {
          showLocalAwardSources(supplementHost, '70904', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '80110')) {
          showLocalAwardSources(supplementHost, '80110', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '71200')) {
          showLocalAwardSources(supplementHost, '71200', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '70793')) {
          showLocalAwardSources(supplementHost, '70793', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '70840')) {
          showLocalAwardSources(supplementHost, '70840', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '71218')) {
          showLocalAwardSources(supplementHost, '71218', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length &&
            rows.every(row => row[1] === 2022 && detail.bodies[row[0]][1] === '80446')) {
          showLocalAwardSources(supplementHost, '80446', new Set([2022]));
        }
        if (state.year === 2022 && state.body && !state.q.trim() && !state.applicant && !state.outlet && rows.length) {
          const code = detail.bodies[rows[0][0]][1];
          const reviewed = exactReviewedSignedAwardSource(detail, rows, code);
          if (reviewed) showLocalAwardSources(supplementHost, code, new Set([2022]), reviewed);
        }
      }
    }
    search.addEventListener('input', () => { state.q = search.value; draw(); });
    bodySelect.addEventListener('change', () => { state.body = bodySelect.value; draw(); });
    yearSelect.addEventListener('change', () => { state.year = Number(yearSelect.value); draw(); });
    area.addEventListener('click', event => {
      const target = event.target.closest?.('button');
      if (target?.dataset.officialApplicant) { state.open = Number(target.dataset.officialApplicant); draw(); rowsHost.scrollIntoView?.({block: 'start'}); }
      if (target?.dataset.officialClear) { state.applicant = ''; state.outlet = ''; state.open = -1; draw(); }
    });
    append(area, 'h3', 'Извор и ограничења');
    const box = append(area, 'div', undefined, 'official-source');
    append(box, 'p', `Матични број је наведен према датотеци. Исти број уз различите називе није потврђен као идентификатор. У ${number(totals.bodyYearsWithoutAward)} случајева датотека бележи да орган те године није доделио средства. Везе ка профилима у досијеу ручно су прегледане и има их ${number(grants.links.length)}; остали подносиоци нису повезани.`);
    const register = data.registers.find(row => row.id === grants.register);
    if (register) { const source = append(box, 'p'); link(source, register.title, register.url, true); source.append(`. Снимак од ${captured(register.captured)} из архиве ${register.archive} (${register.crawl}). ${register.licence}`); }
    draw();
  }
  function grantsPanel(panel, data, entityId) {
    let shown = false;
    for (const grants of data.grants || []) {
      const links = grants.links.filter(item => item.entity === entityId && grantKinds[item.kind]);
      if (!links.length) continue;
      shown = true;
      append(panel, 'h2', 'Јавни новац за медијске пројекте');
      for (const item of links) {
        const [param, lead] = grantKinds[item.kind];
        append(panel, 'p', `${lead} („${item.query}”): ${number(item.awards)} архивских редова, номинални збир ${money(item.rsd)}, ${item.years[0]}–${item.years[1]}.`);
        const more = append(panel, 'p');
        link(more, 'Прикажи архивске редове →', `#/konkursi?${param}=${encodeURIComponent(item.query)}`);
      }
      append(panel, 'p', GRANT_VALUE_NOTE, 'official-source');
      append(panel, 'p', 'Архивски редови могу да се преклапају. Њихов број није број јединствених додела, а номинални збир није потврда исплате.', 'official-source');
      append(panel, 'p', 'Навод датотеке са Портала отворених података; веза са овим профилом је по називу или матичном броју из датотеке. Додела новца на конкурсу није знак неправилности.');
    }
    return shown;
  }

  /* --- Општине: два регистра спојена званичном шифром општине ------------------------------- */
  /* One row per municipality of the election export, with the media money its own body awarded. */
  function placeRows(data) {
    const election = data.elections[0], grants = data.grants[0];
    const byCode = new Map(grants.byBody.filter(row => row[0]).map(row => [row[0], row]));
    const linked = new Map(data.places);
    return election.municipalities.map(row => {
      const top = leader(row[9]);
      const group = electoralGroup(row);
      const abroad = group === 'abroad', institutions = group === 'institutions';
      const body = group ? null : byCode.get(row[0]);
      return {code: row[0], name: row[1], abroad, institutions, registered: row[5], voted: row[6], valid: row[7], votes: row[9], top,
        topShare: top && row[7] ? row[9][top - 1] / row[7] : 0, awards: body ? body[2] : null, rsd: body ? body[3] : null,
        years: body ? [body[4], body[5]] : null, perVoter: body && row[5] ? body[3] / row[5] : null, entities: group ? [] : linked.get(row[0]) || []};
    });
  }
  const descendingKnown = (a, b) => a === null ? (b === null ? 0 : 1) : b === null ? -1 : b - a;
  const placeSorts = Object.freeze({
    name: (a, b) => place(a.name).localeCompare(place(b.name), 'sr'),
    rsd: (a, b) => descendingKnown(a.rsd, b.rsd),
    perVoter: (a, b) => descendingKnown(a.perVoter, b.perVoter),
    turnout: (a, b) => b.voted / (b.registered || 1) - a.voted / (a.registered || 1),
    topShare: (a, b) => b.topShare - a.topShare,
  });
  // Search aliases do not change canonical municipality codes or labels.
  const placeCyrillic = 'абвгдђежзијклљмнњопрстћуфхцчџш';
  const placeLatin = 'a b v g d đ e ž z i j k l lj m n nj o p r s t ć u f h c č dž š'.split(' ');
  function placeMatches(name, needle, latinQuery, asciiQuery) {
    const label = name.normalize('NFC').toLowerCase();
    if (!needle || label.includes(needle)) return true;
    if (!latinQuery) return false;
    const latin = label.replace(/[абвгдђежзијклљмнњопрстћуфхцчџш]/g, c => placeLatin[placeCyrillic.indexOf(c)]);
    return latin.includes(needle) ||
      (asciiQuery && latin.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').includes(needle));
  }

  function appendLocalElectionStatus(host, election) {
    if (typeof election.status === 'string' && election.status.trim()) append(host, 'p', election.status, 'official-source');
  }

  function fillPlaces(area, data) {
    area.textContent = '';
    const election = data.elections[0], grants = data.grants[0];
    const rows = placeRows(data);
    const state = {sort: 'perVoter', query: ''};
    append(area, 'p', `Када обе датотеке имају запис за исту званичну шифру општине, резултат избора (${election.title.replace(/\.$/, '')}) приказан је поред архивских редова о медијима 2015–2022. Редови могу да се преклапају: њихов број није број јединствених додела, а номинални збир није потврда исплате. Када нема одговарајућег записа, износ није познат. Два податка стоје један поред другог; један не објашњава други.`);
    appendLocalElectionStatus(area, election);
    const controls = append(area, 'p', undefined, 'official-controls');
    const search = append(append(controls, 'label', 'Општина '), 'input');
    search.type = 'search';
    const select = append(append(controls, 'label', ' Поређај по '), 'select');
    for (const [value, label] of [['perVoter', 'архивском збиру по уписаном бирачу (2026)'], ['rsd', 'номиналном збиру архивских редова'], ['turnout', 'излазности'], ['topShare', 'уделу листе са највише гласова'], ['name', 'називу']]) append(select, 'option', label).value = value;
    const summary = append(area, 'p');
    summary.setAttribute('role', 'status');
    const table = append(area, 'table', undefined, 'official-places');
    const head = append(append(table, 'thead'), 'tr');
    for (const label of ['Општина', 'Излазност', 'Листа са највише гласова', 'Удео у важећим гласовима', 'Архивски редови о медијима', 'Номинални збир архивских редова', 'Архивски збир по уписаном бирачу (2026)']) append(head, 'th', label);
    const body = append(table, 'tbody');
    function draw() {
      const needle = state.query.trim().normalize('NFC').toLowerCase();
      const latinQuery = /[a-zčćđšž]/.test(needle);
      const asciiQuery = latinQuery && /^[\x00-\x7f]+$/.test(needle);
      const shown = rows.filter(row => placeMatches(row.name, needle, latinQuery, asciiQuery)).sort(placeSorts[state.sort] || placeSorts.name);
      const municipalities = shown.filter(row => !row.abroad && !row.institutions);
      summary.textContent = `Општина: ${municipalities.length}; са архивским редовима о медијима: ${municipalities.filter(row => row.awards).length}.` +
        (shown.some(row => row.abroad) ? ' Иностранство је засебна изборна група.' : '') +
        (shown.some(row => row.institutions) ? ' Заводи за извршење кривичних санкција су засебна изборна група.' : '');
      body.textContent = '';
      for (const row of shown) {
        const line = append(body, 'tr');
        link(append(line, 'td'), place(row.name), `#/opstina/${row.code}`);
        append(line, 'td', share(row.voted, row.registered));
        append(line, 'td', row.top ? `листа ${row.top}` : '–');
        append(line, 'td', row.top ? share(row.votes[row.top - 1], row.valid) : '–');
        append(line, 'td', row.abroad || row.institutions ? 'Није применљиво' : row.awards === null ? 'Нема податка' : row.code === '70262' ? `${number(row.awards)} архивских редова (без уклањања преклапања)` : number(row.awards));
        append(line, 'td', row.rsd === null ? '–' : number(row.rsd));
        append(line, 'td', row.perVoter === null ? '–' : number(Math.round(row.perVoter)));
      }
    }
    search.addEventListener('input', () => { state.query = search.value; draw(); });
    select.addEventListener('change', () => { state.sort = select.value; draw(); });
    const codes = new Set(rows.map(row => row.code));
    const apart = grants.byBody.filter(row => !codes.has(row[0]));
    append(area, 'h3', 'Органи ван списка општина');
    append(area, 'p', 'У датотеци постоје засебни архивски редови о медијима и за градове и за поједине градске општине. Органи испод немају шифру која се поклапа са изборним записом; њихови износи нису приписани градским општинама.');
    const list = append(area, 'ul');
    for (const row of apart.sort((a, b) => b[3] - a[3])) {
      const item = append(list, 'li');
      link(item, row[1], `#/konkursi?organ=${encodeURIComponent(row[1])}`);
      item.append(`: ${number(row[2])} архивских редова, ${money(row[3])}, ${row[4]}–${row[5]}.`);
    }
    append(area, 'p', GRANT_VALUE_NOTE, 'official-source');
    append(area, 'p', 'Износ по бирачу је номинални збир архивских редова за 2015–2022. подељен бројем уписаних бирача 2026; служи само за поређење величина.', 'official-source');
    for (const id of [election.register, grants.register]) {
      const source = data.registers.find(row => row.id === id);
      if (source) {
        const paragraph = append(area, 'p', 'Извор: ', 'official-source');
        link(paragraph, source.title, source.url, true);
        paragraph.append(` (архивски снимак од ${captured(source.captured)}).`);
      }
    }
    draw();
  }
  function showSvrljigSignedAward(area, detail, rows) {
    if (detail.version !== 1 || detail.grants !== 'medijski-konkursi' ||
        detail.bodies[127]?.[0] !== 'Svrljig' || detail.bodies[127]?.[1] !== '71064') return;
    const exact = rows.filter(row => row[1] === 2022);
    // Signed disposition 401-36/2022, § I. Compare only project titles and award amounts.
    const signed = [
      ['Informisani građani bolji partneri lokalnoj samoupravi', 50000],
      ['Svrljig na dlanu', 400000], ['Agromozaik', 900000], ['Svrljig nekada i danas...', 2150000],
      ['Ekologija je naša budućnost', 1300000], ['Kultura u funkciji obrazovanja i turizma', 4000000],
      ['Od Kopajkošare do Milankovićevog mosta', 200000],
    ];
    const title = value => value.normalize('NFC').toLowerCase()
      .replace(/[абвгдђежзијклљмнњопрстћуфхцчџш]/g, c => placeLatin[placeCyrillic.indexOf(c)])
      .replace(/…/g, '...').trim().replace(/\s+/g, ' ');
    if (exact.length !== signed.length || exact.some((row, i) =>
        row !== detail.rows[16474 + i] || row[0] !== 127 || row[5] !== signed[i][1] ||
        typeof row[6] !== 'string' || title(row[6]) !== title(signed[i][0]))) return;
    const note = append(area, 'p', 'Коначно потписано решење општине Сврљиг од 6. априла 2022. потврђује седам конкурсних додела у укупном номиналном износу од 9.000.000 дин. Наслови пројеката и износи поклапају се са архивским снимком. Ово нису додатне доделе нити потврда појединачних исплата или матичних бројева подносилаца. ', 'official-source');
    note.dataset.grantReview = 'svrljig-2022-signed-award';
    link(note, 'Решење 401-36/2022, одељак I (PDF, стр. 1–2)', 'https://www.svrljig.rs/uploads/2022/01/mediji-2022.pdf#page=1', true);
  }
  function showKnjazevacAggregateCheck(area, detail, rows) {
    if (detail.version !== 1 || detail.grants !== 'medijski-konkursi') return;
    const year = rows.filter(row => row[1] === 2022);
    if (year.length !== 23 || year.some(row => detail.bodies[row[0]]?.[0] !== 'Knjaževac'
        || detail.bodies[row[0]]?.[1] !== '70602') || year.reduce((sum, row) => sum + row[5], 0) !== 14250000) return;
    const box = append(area, 'div', '', 'official-source');
    box.dataset.grantReview = 'knjazevac-2022-aggregate';
    link(append(box, 'p', 'Књажевац 2022: архивски снимак има 23 реда у номиналном збиру од 14.250.000 дин. За конкурс је планирано 14.250.000 дин.; то не потврђује збир појединачних додела. '),
      'Комисија за контролу државне помоћи (PDF, стр. 2)', 'https://arhiva.kkdp.gov.rs/doc/odluke/2022/250222/knjazevac-resenje-javno-informisanje.pdf#page=2', true);
    link(append(box, 'p', 'Државна ревизорска институција засебно наводи 14.150.000 дин. извршених расхода по решењу 345-18/2022-09 од 24.5.2022. и закљученим уговорима. Извештај не повезује расходе са појединачним архивским редовима. Архивски редови и збирови нису промењени. '),
      'ДРИ, извештај о ревизији (PDF, стр. 75)', 'https://knjazevac.ls.gov.rs/Dokumenti/Izvestaj%20revizora%202022.pdf#page=75', true);
  }
  const reviewedSignedAwardSources = {
    '80462': ["Vrbas","Потписано решење о додели 06-4-174/2022-III/02 — Врбас (PDF, стр. 2)","https://vrbas.net/info/konkursi/2022-konkursi/2022-%D0%BA%D0%BE%D0%BD%D0%BA%D1%83%D1%80%D1%81-%D0%BC%D0%B5%D0%B4%D0%B8%D1%98%D0%B8/1022-20220706-resenje/file#page=2",[300000,300000,3000000,400000,1000000,350000,200000,350000,100000]],
    '70831': ["Mionica", "Потписано решење о додели 642-19/2022 — Мионица (званична страница конкурса)", "https://mionica.rs/lat/preuzimanja/javnipoziv/rhiv/2022/informisanje-2022/resenje-za-javno-informisanje/", [50000, 50000, 100000, 600000, 400000, 50000, 50000, 50000, 50000, 50000, 200000, 50000, 250000, 50000], ["Uvek rado slušani", "Put razvoja", "Srpsko kolo Mionica", "Blaga Mionice - drugi deo, voda, kamen i ljudi", "Mionička panorama", "Mionica - opština po meri građana", "Mionica danas", "Mionica bez straha", "Sprečimo bolesti zavisnosti Mionice", "Domaće iz Mionice", "Mladost u Mionici", "Sve boje mioničke kulture", "Želimo čistu Mionicu", "Zaposli se brzo i lako"]],
    '80322': ['Pećinci', 'Потписано решење о додели 40-53/2022-IV — Пећинци (званична страница конкурса)', 'https://pecinci.org/info/konkursi.135.html', [1450000,1250000,400000,2400000,1130000,800000,570000]],
    '70769': ['Ljig', 'Потписано решење о додели II 453-39/2022 — Љиг (званична страница конкурса)', 'https://ljig.rs/opstina/%D0%BA%D0%BE%D0%BD%D0%BA%D1%83%D1%80%D1%81-%D0%B7%D0%B0-%D1%81%D1%83%D1%84%D0%B8%D0%BD%D0%B0%D0%BD%D1%81%D0%B8%D1%80%D0%B0%D1%9A%D0%B5-%D0%BF%D1%80%D0%BEj%D0%B5%D0%BA%D0%B0%D1%82%D0%B0-%D0%BF%D1%80-2/', [700000,900000,500000,800000,600000]],
    '71102': ['Smederevska Palanka', 'Потписано решење о додели 400-617/2022-02/1 — Смедеревска Паланка (званична страница конкурса)', 'https://www.smederevskapalanka.rs/%D1%98%D0%B0%D0%B2%D0%BD%D0%B5-%D0%BD%D0%B0%D0%B1%D0%B0%D0%B2%D0%BA%D0%B5-%D0%B8-%D0%BA%D0%BE%D0%BD%D0%BA%D1%83%D1%80%D1%81%D0%B8-2/', [2000000,400000,400000,400000,600000,400000,400000,600000,600000,300000]],
    '80047': ['Apatin', 'Потписано решење о додели 02-19/2022-II — Апатин (страница конкурса)', 'https://www.soapatin.org/konkursi/konkurs-za-sufinansiranje-projekata-proizvodnje-medijskih-sadrzaja-iz-oblasti-javnog-informisanja-na-teritoriji-opstine-apatin-u-2022-godini_168', [600000,500000,600000,1000000,3300000,1200000,1100000,600000,1000000,500000]],
    '70866': ['Nova Varoš', 'Потписано решење о додели 653-2/7/2022-01 — Нова Варош (PDF, стр. 2–3)', 'https://www.novavaros.rs/images/M_images/novosti/resenjeoraspodelisredstavasjinf2022.pdf#page=2', [200000,1100000,1100000,400000,150000,50000,600000,800000,100000,300000]],
    '70777': ['Ljubovija', 'Потписано решење о додели 400-169/2022-04 — Љубовија (PDF, стр. 1–2)', 'https://www.ljubovija.rs/dokumenta/resenje1606.pdf#page=1', [300000,100000,450000,600000,50000,125000,400000,200000,200000,325000,100000,150000]],
    '70394': ['Veliko Gradište', 'Потписано решење о додели 401-155/8/2022-01-2 — Велико Градиште (PDF, стр. 1)', 'https://velikogradiste.rs/wp-content/uploads/2022/06/resenje-o-raspodeli-sredstava.pdf#page=1', [500000,350000,100000,100000,100000,50000]],
    '70068': ['Bajina Bašta', 'Потписано решење о додели 06-11/2022-6 — Бајина Башта (PDF, стр. 1–3)', 'https://bajinabasta.rs/wp-content/uploads/2022/05/Javno-informisanje.pdf#page=1', [250000,450000,400000,600000,100000,100000,300000,250000,720000,320000,300000,100000,400000,2500000,100000,460000,500000,500000,150000]],
  };
  function exactReviewedSignedAwardSource(detail, rows, code) {
    if (!Object.hasOwn(reviewedSignedAwardSources, code)) return null;
    const [issuer, title, url, amounts, projectTitles] = reviewedSignedAwardSources[code];
    const awards2022 = rows.filter(row => row[1] === 2022);
    return awards2022.length === amounts.length && awards2022.every((row, i) =>
      row[5] === amounts[i] && (!projectTitles || row[6] === projectTitles[i]) &&
      detail.bodies[row[0]]?.[0] === issuer &&
      detail.bodies[row[0]]?.[1] === code) ? [[title, url]] : null;
  }
  const GRANT_CHECK = {
    match: ['Износи се по редоследу слажу са архивом', 'Исплате и идентитет примаоца нису проверени.', 'Source-approved amounts match the archive in order; payment and recipient identity are not verified.'],
    mismatch: ['Званични распоред се разликује од архиве', 'Приказујемо прегледане званичне редове, не број поклапања. Исплате нису проверене.', 'The count covers official award rows inspected, not archive matches; the official schedule differs from the archive and does not verify payments.'],
    partial: ['Делимично проверено', 'Доступни докази не потврђују појединачне исплате.', 'The count covers official award rows inspected, if any, not archive matches; the available evidence does not establish individual payments.'],
    secondary: ['Само секундарни извор', 'Секундарно извештавање не потврђује коначни распоред ни појединачне исплате.', 'No official award rows were verified; secondary reporting does not establish a final award schedule or individual payments.'],
    conflict: ['Извори се не слажу', 'Неслагање извора није разрешено, а исплате нису проверене.', 'The count covers official award rows inspected, if any, not archive matches; a source discrepancy remains unresolved and payments are unverified.'],
  };
  const GRANT_CHECK_FIELDS = ['authorityCode', 'year', 'status', 'decisionNumber', 'decisionDate', 'sourceUrl', 'verifiedRowCount', 'note'];
  function grantCheckDate(value) {
    if (typeof value !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const date = new Date(value + 'T00:00:00Z');
    if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return '';
    const [year, month, day] = value.split('-');
    return `${Number(day)}. ${Number(month)}. ${year}.`;
  }
  function grantCheckUrl(value) {
    if (typeof value !== 'string' || value.length > 1000 || /\s|%(?![a-f\d]{2})/iu.test(value)) return false;
    const match = /^https:\/\/((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63})(\/[^?#]*)(?:#page=[1-9][0-9]*)?$/.exec(value);
    if (!match || /\.(?:local|internal|localhost|test|invalid)$/.test(match[1])) return false;
    try {
      const pathname = decodeURIComponent(match[2]);
      return !/[%][a-f\d]{2}|[\u0000-\u001f\u007f\\]/i.test(pathname)
        && !pathname.toLowerCase().split('/').some(part => /^\.{1,2}$|^\.(?:git|harvest)$|^(?:private|private-deliveries|working|office-change-intake)$/.test(part));
    } catch (_) { return false; }
  }
  function grantCheckIndex(text, dataCatalog, detail) {
    const data = JSON.parse(text);
    // The reviewed producer emits compact JSON plus one LF. Round-trip equality
    // rejects duplicate JSON keys at the browser boundary without last-wins.
    if (text !== JSON.stringify(data) + '\n' || !data || Object.keys(data).length !== 2
      || data.version !== 1 || !Array.isArray(data.entries)) throw new Error('Invalid grant verification');
    const authorities = new Set([
      ...dataCatalog.elections.flatMap(election => election.municipalities.map(row => row[0])),
      ...dataCatalog.grants.flatMap(grant => grant.byBody.map(row => row[0])),
    ]);
    const archiveCounts = new Map();
    for (const row of detail.rows) {
      const key = `${detail.bodies[row[0]]?.[1]}/${row[1]}`;
      archiveCounts.set(key, (archiveCounts.get(key) || 0) + 1);
    }
    const indexed = new Map();
    for (const entry of data.entries) {
      if (!entry || typeof entry !== 'object' || Object.keys(entry).length !== GRANT_CHECK_FIELDS.length
        || !GRANT_CHECK_FIELDS.every(key => Object.hasOwn(entry, key))) throw new Error('Invalid grant verification record');
      const {authorityCode, year, status, note, decisionNumber, decisionDate, sourceUrl, verifiedRowCount} = entry;
      const key = `${authorityCode}/${year}`;
      const hasDecision = decisionNumber !== null || decisionDate !== null;
      if (typeof authorityCode !== 'string' || !/^[0-9]{5}$/.test(authorityCode) || !authorities.has(authorityCode)
        || !Number.isInteger(year) || year < 1900 || year > 2099
        || typeof status !== 'string' || !Object.hasOwn(GRANT_CHECK, status) || note !== GRANT_CHECK[status][2]
        || !Number.isSafeInteger(verifiedRowCount) || verifiedRowCount < 0 || (status === 'secondary' && verifiedRowCount !== 0)
        || (status === 'match' && (verifiedRowCount === 0 || verifiedRowCount !== archiveCounts.get(key)))
        || ((status === 'match' || status === 'mismatch') && !hasDecision)
        || (hasDecision && (typeof decisionNumber !== 'string' || decisionNumber.length > 80
          || !/^(?:[IVXLCDMІВХСМ]{1,6}[ .-])?[0-9]+(?:[ .:/-](?:[0-9]+|[IVXLCDMІВХСМ]{1,6}))*$/.test(decisionNumber)
          || !grantCheckDate(decisionDate))) || !grantCheckUrl(sourceUrl) || indexed.has(key)) throw new Error('Invalid grant verification record');
      indexed.set(key, entry);
    }
    return indexed;
  }
  let grantCheck = null;
  function loadGrantCheck(data, detail) {
    grantCheck ||= fetch('official-registers/grant-verification.json', {credentials: 'same-origin'}).then(response => {
      if (!response.ok) throw new Error('Unavailable grant verification');
      return response.text();
    }).then(text => grantCheckIndex(text, data, detail)).catch(() => null);
    return grantCheck;
  }
  function showGrantCheckAction(area, code, evidenceYears, archiveYears, data, detail) {
    const route = location.hash;
    const trigger = append(area, 'button', 'Прикажи преглед извора за општину');
    trigger.type = 'button';
    trigger.dataset.grantCheckAction = '1';
    const result = append(area, 'div', undefined, 'official-source');
    result.setAttribute('aria-live', 'polite');
    trigger.addEventListener('click', () => {
      if (trigger.disabled || !result.isConnected || location.hash !== route) return;
      trigger.disabled = true;
      loadGrantCheck(data, detail).then(entries => {
        if (!result.isConnected || location.hash !== route) return;
        const items = evidenceYears.map(year => entries?.get(`${code}/${year}`)).filter(Boolean);
        if (!items.length) {
          append(result, 'p', 'Нема доступне проверене ставке за овај избор.');
          return;
        }
        for (const item of items) {
          const [label, note] = GRANT_CHECK[item.status];
          const decision = item.decisionNumber === null ? '' : ` Решење ${item.decisionNumber} од ${grantCheckDate(item.decisionDate)}`;
          const count = item.verifiedRowCount ? `Прегледаних званичних редова: ${number(item.verifiedRowCount)}.` : 'Званични редови нису прегледани.';
          const line = append(result, 'p', `${item.year}: ${label}.${decision} ${count} ${note}`);
          line.dataset.grantCheck = item.status;
          if (!archiveYears.has(item.year)) {
            append(result, 'p', `${item.year}: Нема редова у архивском снимку за ову шифру и годину. Извор прегледа је засебан; одсуство редова не значи да је износ нула.`);
          }
          if (Array.from(area.querySelectorAll('a')).some(existing => existing.getAttribute('href') === item.sourceUrl)) {
            append(result, 'p', 'Извор прегледа је већ наведен на картици.');
          } else link(append(result, 'p'), 'Извор прегледа', item.sourceUrl, true);
        }
      });
    });
  }
  let lupaPlaces = null;
  function loadLupaPlaces() {
    lupaPlaces ||= getJson('lupa-places/all.json').then(data => {
      if (!data || data.version !== 1 || !data.places || typeof data.places !== 'object') throw new Error('Invalid Lupa places');
      return data;
    }).catch(error => { lupaPlaces = null; throw error; });
    return lupaPlaces;
  }
  function showLupaPlace(host, code, index) {
    const rows = Object.hasOwn(index.places, code) && Array.isArray(index.places[code]) ? index.places[code] : [];
    const valid = rows.filter(row => Array.isArray(row) && row.length === 4 && /^[a-z0-9]+$/.test(row[0])
      && /^[a-z0-9]+-[a-f0-9]{10}$/.test(row[1]) && typeof row[2] === 'string' && typeof row[3] === 'string');
    if (!valid.length) return false;
    append(host, 'h3', 'Лупа: питања за проверу');
    append(host, 'p', 'Механички траг из исте датотеке конкурса. Питање је за уредника, не тврдња о неправилности.');
    const list = append(host, 'ul');
    for (const [tool, finding, level, text] of valid) {
      const item = append(list, 'li');
      link(item, text, `lupa.html#alat=${encodeURIComponent(tool)}&trag=${encodeURIComponent(finding)}`, false);
      append(item, 'small', ` ${Object.hasOwn(index.tools || {}, tool) ? index.tools[tool] : tool} · поузданост: ${level}`);
    }
    return true;
  }
  function showLocalAwardSources(area, code, years, reviewed = null) {
    if (!years.has(2022)) return;
    const sources = code === '71005' ? [
      ['Решење о додели 642-18/22-01 — Општина Ражањ (PDF, стр. 1–2)', 'https://razanj.ls.gov.rs/media/p0mof5yl/%D1%80%D0%B5%D1%88%D0%B5%D1%9A%D0%B5-%D0%BE-%D0%B4%D0%BE%D0%B4%D0%B5%D0%BB%D0%B8-%D1%81%D1%80%D0%B5%D0%B4%D1%81%D1%82%D0%B0%D0%B2%D0%B0-%D0%B7%D0%B0-2022-%D0%B3%D0%BE%D0%B4%D0%B8%D0%BD%D1%83.pdf#page=1'],
    ] : code === '70408' ? [
      ['Решење о додели 401-145/2022-III — Општина Владимирци (PDF)', 'https://vladimirci.org.rs/web/wp-content/uploads/2022/05/resenje-o-raspodeli-sredstava.pdf'],
    ] : code === '70726' ? [
      ['Решење о додели — Град Лесковац (PDF, стр. 1)', 'https://starisajt.gradleskovac.org/images/stories/dokumenta/projektikonkursi/Resenje_o_raspodeli_sredstava_za_sufinansiranje_projekata_u_oblasti_javnog_informisanja.pdf#page=1'],
      ['Завршни рачун — збирно извршење (PDF, стр. 102)', 'https://novi.gradleskovac.org/wp-content/uploads/2023/07/26.-%D1%81%D0%B5%D0%B4%D0%BD%D0%B8%D1%86%D0%B0-%D0%A1%D0%BA%D1%83%D0%BF%D1%88%D1%82%D0%B8%D0%BD%D0%B5-%D0%93%D1%80%D0%B0%D0%B4%D0%B0-%D0%9B%D0%B5%D1%81%D0%BA%D0%BE%D0%B2%D1%86%D0%B0-27.-%D1%98%D1%83%D0%BD-2023.-%D0%B3..pdf#page=102'],
      ['Извештај независног ревизора — узорак уговора (PDF, стр. 44)', 'https://novi.gradleskovac.org/wp-content/uploads/2023/07/%D0%98%D0%97%D0%92%D0%95%D0%A8%D0%A2%D0%90%D0%88-%D0%9D%D0%95%D0%97%D0%90%D0%92%D0%98%D0%A1%D0%9D%D0%9E%D0%93-%D0%A0%D0%95%D0%92%D0%98%D0%97%D0%9E%D0%A0%D0%90-%D0%9E-%D0%A0%D0%95%D0%92%D0%98%D0%97%D0%98%D0%88%D0%98-%D0%9A%D0%9E%D0%9D%D0%A1%D0%9E%D0%9B%D0%98%D0%94%D0%9E%D0%92%D0%90%D0%9D%D0%98%D0%A5-%D0%A4%D0%98%D0%9D%D0%90%D0%9D%D0%A1%D0%98%D0%88%D0%A1%D0%9A%D0%98%D0%A5-%D0%98%D0%97%D0%92%D0%95%D0%A8%D0%A2%D0%90%D0%88%D0%90-%D0%97%D0%90%D0%92%D0%A0%D0%A8%D0%9D%D0%9E%D0%93-%D0%A0%D0%90%D0%A7%D0%A3%D0%9D%D0%90-%D0%91%D0%A3%D0%8F%D0%95%D0%A2%D0%90-%D0%93%D0%A0%D0%90%D0%94%D0%90-%D0%9B%D0%95%D0%A1%D0%9A%D0%9E%D0%92%D0%A6%D0%90-%D0%97%D0%90-2022.-%D0%93%D0%9E%D0%94%D0%98%D0%9D%D0%A3.pdf#page=44'],
    ] : code === '80179' ? [
      ['Решење о додели — Општина Инђија (PDF, стр. 104)', 'https://www.indjija.rs/upload/2022/%D0%A1%D0%BB%D1%83%D0%B6%D0%B1%D0%B5%D0%BD%D0%B8%20%D0%BB%D0%B8%D1%81%D1%82/Sluzbeni%20list%2013%20-%202022.pdf#page=104'],
      ['Општински извештај — збирни подаци (PDF, стр. 137)', 'https://www.indjija.rs/upload/2023/%D0%A1%D0%BB%D1%83%D0%B6%D0%B1%D0%B5%D0%BD%D0%B8%20%D0%BB%D0%B8%D1%81%D1%82/Sluzbeni%20list%207%20-%202023.pdf#page=137'],
    ] : code === '80438' ? [
      ['Решење о додели — Град Суботица (PDF, стр. 2; копија на сајту НУНС-а)', 'https://nuns.rs/media/2022/05/Spisak-dobitnika.pdf#page=2'],
      ['Завршни рачун — збирно извршење (PDF, стр. 190)', 'https://subotica.ls.gov.rs/web/wp-content/uploads/2020/07/su_sl_2023_16_sr.pdf#page=190'],
      ['Државна ревизорска институција — узорак преноса и засебно појединачно давање (PDF, стр. 102)', 'https://www.dri.rs/storage/newaudits/2023-2-Grad%20Subotica.pdf#page=102'],
    ] : code === '80314' ? [
      ['Решење о додели — Град Панчево (PDF)', 'https://www.pancevo.rs/sadrzaj/uploads/2022/06/RESENJE-O-ODOBRENJU-SREDSTAVA-INFORMISANJE-2022.pdf'],
      ['Завршни рачун — збирно извршење (PDF, стр. 54)', 'https://www.pancevo.rs/?wpfb_dl=4957#page=54'],
    ] : code === '70874' ? [
      ['Решење о додели 401-1031/22 — Град Нови Пазар (PDF, стр. 1–2)', 'https://oglasi.novipazar.rs/wp-content/uploads/2022/02/resenje%20o%20dodeli%20sredstava_mediji.pdf#page=1'],
    ] : code === '70904' ? [
      ['Решење о додели 400-1394/2022-III — Општина Параћин (PDF, стр. 1–2)', 'https://paracin.rs/FilesNovi/LokalnaSamouprava/KonkursiIJavniOglasi/konkursi2022/resenje.pdf#page=1'],
    ] : code === '80110' ? [
      ['Решење о додели II 400-68/2022 — Општина Бечеј (PDF, стр. 1–2)', 'https://www.becej.rs/wp-content/uploads/2022/06/resenje-o-raspodeli-sredstava-INFORMISANJE.pdf#page=1'],
    ] : code === '71200' ? [
      ['Потписано решење о додели 06-77-4/2022-01-1 — Општина Ћуприја (PDF, стр. 6)', 'https://cuprija.rs/sr/wp-content/uploads/2022/04/RESENJE.pdf#page=6'],
      ['Изрека решења о додели — службени гласник (PDF, стр. 1)', 'https://cuprija.rs/sr/wp-content/uploads/2022/01/0010.pdf#page=1'],
    ] : code === '70793' ? [
      ['Решење о додели 06-308/2022-34 — Општина Мали Зворник (PDF, стр. 1–3)', 'https://malizvornik.ls.gov.rs/wp-content/uploads/2022/05/Resenje-Mediji-2022.pdf#page=1'],
    ] : code === '70840' ? [
      ['Решење о додели 401-262/2022-III/07 — Општина Неготин (PDF, стр. 1–2)', 'https://www.negotin.rs/resources/konkursi/2022/konkursi/mediji/Reenje_o_raspodeli-compressed.pdf#page=1'],
    ] : code === '71218' ? [
      ['Решење о додели 06-15-6/2022-01 — Општина Уб (PDF, стр. 1)', 'https://media.readycms.io/aKNp9K8i5OXkLzd/2022/04/27/5%20Re%C5%A1enje%20o%20dodeli%20sredstava%20informisanje%2018%2004%202022%20ST_1651054722.pdf#page=1'],
    ] : code === '80446' ? [
      ['Службени лист општине Темерин 11/2022 — Решење 06-1/22-58-3-01 (PDF, стр. 7–8)', 'https://temerin.rs/upload/Sluzbeni%20list/sl.%2011%20od%2001.06.2022.pdf#page=7'],
    ] : reviewed;
    if (!sources) return;
    const box = append(area, 'section', undefined, 'official-source');
    append(box, 'h4', 'Извори за доделе за медије у 2022.');
    append(box, 'p', reviewed
      ? 'Потписано решење документује доделе, али не потврђује матичне бројеве подносилаца ни појединачне исплате.'
      : code === '80446'
      ? 'У службеном листу објављено је коначно решење о додели. Оно не потврђује матичне бројеве подносилаца ни појединачне исплате.'
      : code === '71005'
      ? 'Решење документује одобрене износе. Наслови пројеката у архиви нису дословно исти као у решењу. Решење не потврђује матичне бројеве подносилаца ни појединачне исплате.'
      : code === '70408'
      ? 'Решење документује доделе. За ставку 4 изрека и образложење наводе различите називе подносиоца. Идентитет није потврђен. Решење не потврђује појединачне исплате.'
      : code === '80438'
      ? 'Решење о додели и завршни рачун не потврђују појединачне исплате. Ревизија описује узорак преноса и засебно децембарско давање, ван конкурса. Датум захтева за пренос није датум књижења у банци; узорак није потпун списак исплата.'
      : code === '70874'
        ? 'Решење документује доделе на конкурсу. У четири архивска реда идентитет или тадашњи правни облик подносиоца није потврђен. Решење не потврђује појединачне исплате.'
        : code === '80110'
          ? 'Решење документује доделе. У ставци 5 назив из изреке није прочитан исто као назив из образложења. Идентитет подносиоца није потврђен. Решење не потврђује појединачне исплате.'
          : code === '71200'
            ? 'Решење документује доделе. За ставку 7 правни облик подносиоца на дан доделе није потврђен. Решење не потврђује појединачне исплате.'
            : 'Ови извори не потврђују појединачне исплате.');
    const list = append(box, 'ul');
    for (const [label, url] of sources) link(append(list, 'li'), label, url, true);
  }
  function fillPlace(area, data, detail, code, query) {
    area.textContent = '';
    const election = data.elections[0], grants = data.grants[0];
    const placeHits = placeRows(data).filter(item => item.code === code);
    const row = placeHits[0];
    if (!row) { append(area, 'p', 'Општина са овом шифром није у извозу РИК-а.'); return; }
    append(area, 'h2', place(row.name));
    append(area, 'p', `Шифра ${row.abroad ? 'изборне групе за иностранство' : row.institutions ? 'изборне групе за заводе' : 'општине'} ${row.code}.`);
    if (row.entities.length) {
      const profiles = append(area, 'p', 'Профили у досијеу: ');
      row.entities.forEach((id, at) => { if (at) profiles.append(', '); if (identity.test(id)) link(profiles, `запис ${at + 1}`, `#/subjekt/${id}`); });
      profiles.append('. Повезани су по пуном називу општине.');
    }
    append(area, 'h3', election.title);
    append(area, 'p', `Уписано ${number(row.registered)}, изашло на биралишта ${number(row.voted)} (${share(row.voted, row.registered)}), важећих ${number(row.valid)}.`);
    appendLocalElectionStatus(area, election);
    const votes = append(area, 'table');
    const head = append(append(votes, 'thead'), 'tr');
    for (const label of ['Бр.', 'Листа', 'Гласова', 'Удео']) append(head, 'th', label);
    const body = append(votes, 'tbody');
    for (const item of [...election.lists].sort((a, b) => row.votes[b.no - 1] - row.votes[a.no - 1]).filter(item => row.votes[item.no - 1])) {
      const line = append(body, 'tr');
      append(line, 'td', String(item.no)); append(line, 'td', item.name); append(line, 'td', number(row.votes[item.no - 1])); append(line, 'td', share(row.votes[item.no - 1], row.valid));
    }
    link(append(area, 'p'), row.abroad ? 'Бирачка места у иностранству →' : row.institutions ? 'Бирачка места у заводима →' : 'Бирачка места ове општине →', `#/izbori?lista=${row.top || 1}&opstina=${encodeURIComponent(row.code)}`);
    append(area, 'h3', grants.title);
    const mine = detail.rows.filter(item => detail.bodies[item[0]][1] === code);
    const yearsWithArchiveRows = new Set(mine.map(item => item[1]));
    const catalogFiscalYears = new Set([...grants.byYear.map(([year]) => year), ...yearsWithArchiveRows]);
    if (row.abroad || row.institutions) {
      append(area, 'p', `Подаци о општинским доделама нису применљиви на изборну групу за ${row.abroad ? 'иностранство' : 'заводе'}.`);
    } else if (row.awards === null) {
      append(area, 'p', 'У датотеци нема одговарајућег записа за ову шифру општине. То не значи да је износ нула.');
    } else if (!mine.length) {
      append(area, 'p', 'Запис за ову шифру нема појединачне доделе у датотеци.');
    }
    else {
      const bodyName = detail.bodies[mine[0][0]][0];
      append(area, 'p', `Орган „${bodyName}”: ${number(mine.length)} ${code === '70262' ? 'редова у архивском снимку, без уклањања преклапања' : 'редова у архивском снимку који могу да се преклапају'}, номинални збир ${money(row.rsd)}, ${row.years[0]}–${row.years[1]}. Број редова није број јединствених додела. Збир обухвата само записе у датотеци; одсуство записа није нулти износ. Додела новца на конкурсу није знак неправилности.`);
      append(area, 'p', GRANT_VALUE_NOTE, 'official-source');
      const years = new Map();
      for (const item of mine) { const sum = years.get(item[1]) || [0, 0]; sum[0] += 1; sum[1] += grantAmount(detail, item); years.set(item[1], sum); }
      const yearTable = append(area, 'table');
      const yearHead = append(append(yearTable, 'thead'), 'tr');
      for (const label of ['Година', code === '70262' ? 'Архивски редови (без уклањања преклапања)' : 'Архивски редови', 'Номинални динари']) append(yearHead, 'th', label);
      const yearBody = append(yearTable, 'tbody');
      for (const year of [...catalogFiscalYears].sort((a, b) => a - b)) {
        const line = append(yearBody, 'tr');
        const total = years.get(year);
        append(line, 'td', String(year));
        append(line, 'td', total ? number(total[0]) : 'Нема записа');
        append(line, 'td', total ? number(total[1]) : '–');
      }
      showLocalAwardSources(area, code, years, exactReviewedSignedAwardSource(detail, mine, code));
      const lupaTrigger = append(area, 'button', 'Прикажи трагове Лупе за општину');
      lupaTrigger.type = 'button';
      lupaTrigger.dataset.lupaPlaceAction = '1';
      const lupaHost = append(area, 'div');
      lupaTrigger.addEventListener('click', () => {
        if (lupaTrigger.disabled) return;
        lupaTrigger.disabled = true;
        loadLupaPlaces().then(index => {
          lupaTrigger.hidden = true;
          if (!showLupaPlace(lupaHost, code, index)) append(lupaHost, 'p', 'Лупа у овом издању нема трагова о конкурсима ове општине.');
        }).catch(() => {
          lupaTrigger.disabled = false;
          append(lupaHost, 'p', 'Трагови Лупе тренутно нису доступни.');
        });
      });
      if (code === '70955' && detail.version === 1 && detail.grants === 'medijski-konkursi' &&
          !years.has(2022) && mine.every(item => detail.bodies[item[0]]?.[0] === 'Požega' &&
            detail.bodies[item[0]]?.[1] === code)) {
        const note = append(area, 'div', undefined, 'official-source');
        append(note, 'p', 'У архивском снимку нема редова за Пожегу за 2022. Потписано решење 01 020-138/22 од 21. априла 2022. одобрава 12 додела за укупно 8.500.000 дин. То је засебан извор; износи нису додати архивском збиру и решење не потврђује појединачне исплате.');
        link(append(note, 'p'), 'Документа Општине Пожега — Информисање, Медији 2022', 'https://www.pozega.org.rs/index.php?id_strane=41', true);
      }
      if (code === '71064') showSvrljigSignedAward(area, detail, mine);
      append(area, 'p', 'Десет подносилаца са највећим номиналним збиром у архивском снимку:');
      const top = append(area, 'ol');
      for (const item of grantRecipients(detail, mine).slice(0, 10)) append(top, 'li', `${detail.applicants[item.at][0]}: ${money(item.rsd)} (${number(item.awards)} архивских редова, ${share(item.rsd, row.rsd)} од номиналног збира архивских редова овог органа)`);
      showDisputedGrants(append(area, 'div'), detail, mine);
      showAmountReview(append(area, 'div'), detail, mine);
      if (code==='70262') showBlaceArchiveOverlap(area, detail, mine);
      if (code==='70602') showKnjazevacAggregateCheck(area, detail, mine);
      if (code==='80152') showZrenjaninSupplement(append(area, 'div'), detail);
      link(append(area, 'p'), 'Сви архивски редови овог органа →', `#/konkursi?organ=${encodeURIComponent(bodyName)}`);
    }
    const selectedYears = query.getAll('godina');
    const wholeAuthority = !query.size || (query.size === 1 && selectedYears.length === 1 && /^[0-9]{4}$/.test(selectedYears[0]));
    // Review scope uses the catalog's fiscal-year availability, not whether
    // this municipality happens to have an archive table or a row for that year.
    const evidenceYears = [...catalogFiscalYears].sort((a, b) => a - b).filter(year => Number.isInteger(year) && year >= 1900 && year <= 2099
      && (!selectedYears.length || String(year) === selectedYears[0])
      && new Set(mine.filter(item => item[1] === year).map(item => item[0])).size <= 1);
    if (placeHits.length === 1 && !row.abroad && !row.institutions && /^[0-9]{5}$/.test(code)
        && wholeAuthority && evidenceYears.length) showGrantCheckAction(area, code, evidenceYears, yearsWithArchiveRows, data, detail);
    link(append(area, 'p'), '← Све општине', '#/opstina');
  }
  function placePanel(panel, data, entityId) {
    const hit = data.places.find(row => row[1].includes(entityId));
    if (!hit) return false;
    const row = placeRows(data).find(item => item.code === hit[0]);
    if (!row || row.abroad || row.institutions) return false;
    append(panel, 'h2', 'Општина у званичним подацима');
    append(panel, 'p', `${place(row.name)}: излазност 2026. ${share(row.voted, row.registered)}${row.top ? `, највише гласова листа ${row.top} (${share(row.votes[row.top - 1], row.valid)})` : ''}.${row.awards && row.code === '70262' ? ` Архивски снимак за медије 2015–2022: ${money(row.rsd)} (номинално) у ${number(row.awards)} архивских редова, без уклањања преклапања.` : row.awards ? ` Архивски снимак за медије 2015–2022: ${money(row.rsd)} (номинално) у ${number(row.awards)} архивских редова који могу да се преклапају.` : ''}`);
    appendLocalElectionStatus(panel, data.elections[0]);
    if (row.awards) append(panel, 'p', GRANT_VALUE_NOTE, 'official-source');
    link(append(panel, 'p'), 'Избори и новац за медије у овој општини →', `#/opstina/${row.code}`);
    append(panel, 'p', 'Профил је повезан по пуном називу општине. Наводи су из извоза РИК-а и датотеке са Портала отворених података.');
    return true;
  }

  function fillPanel(panel, data, entityId) {
    const hits = [];
    for (const election of data.elections) for (const item of election.lists) if (item.entity === entityId) hits.push([election, item]);
    if (grantsPanel(panel, data, entityId)) panel.hidden = false;
    if (placePanel(panel, data, entityId)) panel.hidden = false;
    if (!hits.length) return;
    panel.hidden = false;
    append(panel, 'h2', 'Званични резултат (РИК)');
    for (const [election, item] of hits) {
      const rank = [...election.lists].sort((a, b) => b.votes - a.votes).findIndex(row => row.no === item.no) + 1;
      append(panel, 'p', `${election.title} Листа број ${item.no}, „${item.name}”: ${number(item.votes)} гласова, ${share(item.votes, election.totals.valid)} важећих, ${rank}. по броју гласова од ${election.lists.length} листа.${item.entityKind === 'party' ? ' Овај профил је странка која је носила листу.' : ''}`);
      const best = ranking(election, item.no).filter(({row, valid}) => !electoralGroup(row) && valid >= 1000).slice(0, 5);
      const list = append(panel, 'ol');
      for (const {row, votes, valid} of best) append(list, 'li', `${place(row[1])}: ${share(votes, valid)} (${number(votes)} гласова)`);
      append(panel, 'p', 'Горе је пет општина са највећим уделом, међу онима са бар 1.000 важећих гласова.');
      const more = append(panel, 'p');
      link(more, 'Све општине и бирачка места →', `#/izbori?lista=${item.no}`);
      const register = data.registers.find(row => row.id === election.register);
      if (register) { const source = append(panel, 'p', 'Извор: '); link(source, register.publisher, register.url, true); source.append(`, извоз по бирачким местима, снимак од ${captured(register.captured)}. Није коначни укупан извештај.`); }
    }
  }

  function styles() {
    if (typeof document === 'undefined' || document.querySelector('link[data-official-registers-css]')) return;
    const node = document.createElement('link');
    node.rel = 'stylesheet';
    node.href = 'official-registers.css';
    node.dataset.officialRegistersCss = '1';
    document.head.appendChild(node);
  }
  const shell = (kind, id) => { styles(); return `<section data-official-registers="${['grants', 'places', 'place'].includes(kind) ? kind : 'page'}"${kind === 'place' && /^\d{4,6}$/.test(id || '') ? ` data-official-code="${id}"` : ''} aria-live="polite"><p>Званични подаци се учитавају…</p></section>`; };
  const render = id => { if (!identity.test(id || '')) return ''; styles(); return `<section class="official-panel" data-official-registers="panel" data-official-entity="${id}" hidden></section>`; };
  function bind(root) {
    for (const host of root.querySelectorAll('[data-official-registers]')) {
      if (host.dataset.officialBound) continue;
      host.dataset.officialBound = '1';
      const kind = host.dataset.officialRegisters, page = kind !== 'panel';
      const query = new URLSearchParams(location.hash.split('?')[1] || '');
      load().then(data => {
        if (!host.isConnected) return undefined;
        if (kind === 'page') {
          const places = query.getAll('opstina');
          return fillPage(host, data, Number(query.get('lista')) || 0, places.length === 1 ? places[0] : '');
        }
        if (kind === 'grants') return loadGrants(data.grants[0]).then(detail => { if (host.isConnected) fillGrants(host, data, detail, query); });
        if (kind === 'places') return fillPlaces(host, data);
        if (kind === 'place') return loadGrants(data.grants[0]).then(detail => { if (host.isConnected) fillPlace(host, data, detail, host.dataset.officialCode || '', query); });
        return fillPanel(host, data, host.dataset.officialEntity);
      }).catch(() => { if (page && host.isConnected) host.textContent = 'Званични подаци нису учитани. Освежите страну.'; });
    }
  }
  const api = Object.freeze({shell, render, bind, ranking, mapShares, leader, share, grantRows, grantRecipients, placeRows});
  if (typeof window !== 'undefined') window.DOSIJE_OFFICIAL_REGISTERS = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
