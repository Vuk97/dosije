/* Мапа моћи: командна табла (war-map.js). Три слоја: територије као плоче-провинције,
   странке као заставе-штитови, актери као попрсја-медаљони. Механика из претходне
   верзије остаје: агрегати се рачунају једном по ревизији извоза, степен актера не
   рачуна пријаве прихода, фракције се читају из релација ка странка, чврста линија је
   документовано а испрекидана навод или приписано. Само читање података. */
(() => {
  'use strict';

  const SECTION_ID = 'war-map';
  const HOME_HASHES = ['', '#', '#/'];
  const LAYERS = ['teritorije', 'stranke', 'akteri'];
  const MAX_CROSS_LINES = 10;
  const MAX_PARTY_SHIELDS = 30;
  const MAX_ACTORS = 20;
  const MAX_ACTOR_LINES = 36;
  const ZOOMS = [1, 1.15, 1.3, 1.5];
  const MOBILE_ZOOMS = [1, 1.5, 2, 3];
  const BOARDS = { teritorije: { w: 1080, h: 640 }, stranke: { w: 1080, h: 700 }, akteri: { w: 1080, h: 660 } };

  const SHORT = { people: 'ЉУДИ', parties: 'СТРАНКЕ', institutions: 'ИНСТИТУЦИЈЕ', companies: 'ФИРМЕ', media: 'МЕДИЈИ', 'media-sector': 'МЕДИЈИ', platforms: 'ПЛАТФОРМЕ' };
  const KINDS = { person: 'особа', party: 'странка', parliamentary_group: 'посланичка група', electoral_list: 'изборна листа', institution: 'институција', company: 'фирма', media: 'медиј', platform: 'платформа', organization: 'организација' };
  const VERBS = { APPOINTMENT: 'функција или именовање', DECLARED_INCOME: 'пријава прихода', DECLARED_SECURITIES: 'хартије од вредности' };
  const PARTY_TYPES = new Set(['party', 'parliamentary_group', 'electoral_list']);
  const SENTENCES = {
    teritorije: 'Плоче приказују актере и врсте записа, не утицај. Приходи и хартије су пријављени. Медијска област се преклапа са врстама актера и није укључена у путеве.',
    stranke: 'Штит је странка, посланичка група или изборна листа. Значка уз штит броји особе повезане везом у бази.',
    akteri: 'Медаљон је актер. Величина прати број различитих повезаних актера, без пријава прихода и хартија, не утицај или одговорност.'
  };
  const LIST_LINKS = { people: ['#/ljudi', 'све особе'], media: ['#/mediji', 'медији'], 'media-sector': ['#/mediji', 'медији'] };
  /* Зоне плоча на папирној карти: власнички комплекс у средишту, странке као логор горе,
     медији на периферији, људи доле, платформе у углу. */
  const ZONES = { parties: [0.5, 0.2], institutions: [0.36, 0.47], companies: [0.63, 0.53], people: [0.44, 0.82], media: [0.12, 0.32], 'media-sector': [0.12, 0.32], platforms: [0.86, 0.8], other: [0.86, 0.25] };

  let cache = null;          // агрегати по ревизији извоза
  let cachedInputs = null;
  let layoutCache = null;    // распореди по ревизији
  let view = { layer: 'teritorije', territory: null, party: null, from: null };
  let pending = null;        // параметри ухваћени са директне адресе
  let waiting = false;
  let zoomIdx = 0;
  let isFull = false;
  let lastOrigin = null;     // плоча или штит из којег је отворен следећи слој (прстен избора)

  /* esc уз нормализацију дугих црта из извора: имена остају препознатљива, типографија једнообразна. */
  const esc = s => String(s == null ? '' : s).replace(/[–—]/g, '-').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('sr-RS');
  const plural = (n, f) => n % 10 === 1 && n % 100 !== 11 ? f[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? f[1] : f[2];
  const akterN = n => plural(n, ['актер', 'актера', 'актера']);
  const vezaN = n => plural(n, ['веза', 'везе', 'веза']);
  const osobaN = n => plural(n, ['особа', 'особе', 'особа']);
  const isClaim = r => r.kind === 'attributed' || (r.claimClass ? r.claimClass !== 'FACT' : r.kind !== 'documented');
  const claimLabel = r => ({DISPUTED:'оспорени навод', ALLEGATION:'приписани навод', INFERENCE:'закључак за проверу', HYPOTHESIS:'хипотеза', FACT:'чињеница по извору'})[r.claimClass] || (r.kind === 'attributed' ? 'приписани навод' : 'врста тврдње није наведена');
  const entityHref = e => (e.type === 'person' ? '#/osoba/' : '#/subjekt/') + encodeURIComponent(e.id);
  const verbOf = r => VERBS[(r.metadata || {}).relationshipType] || (r.label ? 'однос: ' + r.label : 'документован однос');
  const groupKey = t => (t === 'media-sector' ? 'media' : t);
  const recordType = r => ({APPOINTMENT:'appointments', DECLARED_INCOME:'income', DECLARED_SECURITIES:'securities'})[(r.metadata || {}).relationshipType] || 'other';
  const emptyCounts = () => ({appointments:0, income:0, securities:0, other:0});
  const countsText = c => `${fmt(c.appointments)} функција и именовања · ${fmt(c.income)} пријављених прихода · ${fmt(c.securities)} пријављених хартија · ${fmt(c.other)} осталих записа`;

  /* Иконе: чисти SVG путеви, 24x24 оквир, туш линија. Уз сваку боју иде и икона или текст. */
  const ICONS = {
    person: '<circle cx="12" cy="7.6" r="3.5"/><path d="M5.4 20.5c0-4.4 3-6.6 6.6-6.6s6.6 2.2 6.6 6.6"/>',
    dome: '<path d="M4 11V9.6C4 6.6 7.6 4.4 12 4.4s8 2.2 8 5.2V11z"/><path d="M12 4.4V2.4"/><path d="M7 11v8.5M12 11v8.5M17 11v8.5"/><path d="M3.4 20.5h17.2"/>',
    flag: '<path d="M6 21V3"/><path d="M6 4h12.5l-3.2 3.2 3.2 3.2H6"/>',
    factory: '<path d="M3.5 20.5v-11l4.5 3v-3l4.5 3v-3l4.5 3v8z"/><path d="M3 20.5h18"/><path d="M16 8.2a2.1 2.1 0 1 0 .001 0"/>',
    tower: '<path d="M8.4 21L12 4.2 15.6 21"/><path d="M9.9 16.6h4.2M9.1 19h5.8"/><path d="M8.4 4.6a5.2 5.2 0 0 1 7.2 0"/><path d="M6.5 2.6a8 8 0 0 1 11 0"/>',
    globe: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8c3.4 3.2 3.4 13.2 0 16.4-3.4-3.2-3.4-13.2 0-16.4z"/><path d="M3.8 12h16.4"/><path d="M5.2 7.4h13.6M5.2 16.6h13.6"/>',
    building: '<path d="M5 21V8l7-4.6L19 8v13z"/><path d="M10.4 21v-4.4h3.2V21"/><path d="M3 21h18"/><path d="M8.6 10.4h1.6M13.8 10.4h1.6M8.6 13.6h1.6M13.8 13.6h1.6"/>',
    hammer: '<path d="M13.6 3.8l6.6 6.6-2.3 2.3-6.6-6.6z"/><path d="M12 8.9L3.6 17.3l3.1 3.1 8.4-8.4"/>',
    scales: '<path d="M12 4v16"/><path d="M4.6 7h14.8"/><path d="M9 20h6"/><path d="M4.6 7l-2 4.3h4z"/><path d="M19.4 7l-2 4.3h4z"/><path d="M2.6 11.3a2 2 0 0 0 4 0"/><path d="M17.4 11.3a2 2 0 0 0 4 0"/>',
    excl: '<path d="M12 4.4v9.4"/><circle cx="12" cy="17.8" r="1.25" fill="currentColor" stroke="none"/>',
    chevrons: '<path d="M5 5l6 7-6 7"/><path d="M12.5 5l6 7-6 7"/>',
    close: '<path d="M5 5l14 14M19 5L5 19"/>'
  };
  const icon = (name, size) => `<svg class="wm-ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.building}</svg>`;
  const TERR_ICON = { people: 'person', parties: 'flag', institutions: 'dome', companies: 'factory', media: 'tower', 'media-sector': 'tower', platforms: 'globe' };
  const entityIcon = e => e.type === 'person' ? 'person' : PARTY_TYPES.has(e.type) ? 'flag' : e.type === 'institution' ? 'dome' : e.type === 'company' ? 'factory' : e.type === 'media' ? 'tower' : e.type === 'platform' ? 'globe' : 'building';

  const initialsOf = name => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  const shorten = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const abbrOf = name => {
    let n = String(name || '').replace(/^Посланичка група\s+/, 'ПГ ').replace(/^Изборна листа\s+/, 'ИЛ ');
    const words = n.split(/\s+/).filter(Boolean);
    let a = words.slice(0, 3).join(' ');
    if (a.replace(/\s/g, '').length > 14) a = words.slice(0, 2).join(' ');
    if (a.replace(/\s/g, '').length > 14) a = words[0] || a;
    return a.toUpperCase();
  };

  function aggregates() {
    const D = window.DOSIJE_DATA;
    const rev = (D.meta && D.meta.revision) || null;
    const inputs = {
      entities: D.entities, entityCount: (D.entities || []).length,
      relations: D.relations, relationCount: (D.relations || []).length,
      mediaActors: D.mediaActors, mediaActorCount: (D.mediaActors || []).length,
      cases: D.cases, caseCount: (D.cases || []).length,
      registryRevision: D.registryGraph?.revision || null
    };
    if (cache && cache.rev === rev && Object.keys(inputs).every(key => cachedInputs[key] === inputs[key])) return cache;

    const entities = D.entities || [];
    const byId = new Map(entities.map(e => [e.id, e]));
    const model = window.DOSIJE_TERRITORIES.compute(Object.assign({}, D, { entities }));

    const shown = model.territories.filter(t => t.count > 0);
    const unclassified = model.territories.find(t => t.id === 'other');
    const territoryById = new Map(shown.map(t => [t.id, t]));
    const byGroup = new Map(shown.map(t => [groupKey(t.id), t]));
    const identityGroups = new Map(shown.filter(t => t.groupKind === 'ACTOR_TYPE').map(t => [t.id, t]));
    const groupsOf = new Map();
    for (const t of shown) for (const id of t.memberIds) {
      if (!groupsOf.has(id)) groupsOf.set(id, []);
      groupsOf.get(id).push(t.id);
    }

    /* Један пролаз кроз релације: степен без пријава прихода, путеви између области,
       парови актера, везе ка странкама и бројач веза по области. */
    const neighbors = new Map();
    const cross = new Map();
    const pairs = new Map();
    const partyPersons = new Map();
    const relByGroup = new Map();
    const claimTouch = new Set();
    for (const r of D.relations || []) {
      const f = byId.get(r.from), t = byId.get(r.to);
      if (!f || !t) continue;
      const claimed = isClaim(r);
      if (claimed) { claimTouch.add(r.from); claimTouch.add(r.to); }
      if (r.from !== r.to && !['DECLARED_INCOME','DECLARED_SECURITIES'].includes((r.metadata || {}).relationshipType)) {
        if (!neighbors.has(r.from)) neighbors.set(r.from, new Set());
        if (!neighbors.has(r.to)) neighbors.set(r.to, new Set());
        neighbors.get(r.from).add(r.to);
        neighbors.get(r.to).add(r.from);
      }
      const ga = model.byEntity[r.from], gb = model.byEntity[r.to];
      if (ga && gb && ga !== gb && identityGroups.has(ga) && identityGroups.has(gb)) {
        const key = [ga, gb].sort().join('|');
        const rec = cross.get(key) || { key, solid: 0, dashed: 0, counts:emptyCounts() };
        if (claimed) rec.dashed += 1; else rec.solid += 1;
        rec.counts[recordType(r)]++;
        cross.set(key, rec);
      }
      for (const group of new Set([...(groupsOf.get(r.from) || []), ...(groupsOf.get(r.to) || [])])) {
        if (!relByGroup.has(group)) relByGroup.set(group, emptyCounts());
        relByGroup.get(group)[recordType(r)]++;
      }
      const pk = [r.from, r.to].sort().join('|');
      const pr = pairs.get(pk) || { solid: 0, dashed: 0, rep: null };
      if (claimed) pr.dashed += 1; else pr.solid += 1;
      if (!pr.rep) pr.rep = r;
      else if (isClaim(pr.rep) && !claimed) pr.rep = r;
      pairs.set(pk, pr);
      const fParty = PARTY_TYPES.has(f.type) ? f : null, tParty = PARTY_TYPES.has(t.type) ? t : null;
      if (fParty && t.type === 'person') {
        if (!partyPersons.has(fParty.id)) partyPersons.set(fParty.id, new Set());
        partyPersons.get(fParty.id).add(t.id);
      }
      if (tParty && f.type === 'person') {
        if (!partyPersons.has(tParty.id)) partyPersons.set(tParty.id, new Set());
        partyPersons.get(tParty.id).add(f.id);
      }
    }

    const deg = new Map([...neighbors].map(([id, connected]) => [id, connected.size]));
    const crossList = [...cross.values()]
      .map(e => ({ ...e, total: e.solid + e.dashed, a: identityGroups.get(e.key.split('|')[0]), b: identityGroups.get(e.key.split('|')[1]) }))
      .filter(e => e.a && e.b && e.total > 0)
      .sort((x, y) => y.total - x.total)
      .slice(0, MAX_CROSS_LINES);
    const crossByKey = new Map(crossList.map(e => [e.key, e]));
    const maxCross = crossList.length ? crossList[0].total : 1;

    /* Предмети су повезани са учесницима, али исход припада конкретној улози. */
    const caseIndex = new Map();
    for (const c of (D.cases || [])) {
      const kind = (c.status && c.status.kind) || '';
      for (const p of (c.participants || [])) {
        if (!byId.has(p.id)) continue;
        const rec = caseIndex.get(p.id) || { items: [] };
        if (rec.items.length < 4) rec.items.push({ id: c.id, title: c.title, kind, outcome: c.legalOutcome || 'UNKNOWN' });
        caseIndex.set(p.id, rec);
      }
    }

    const degSorted = ids => ids.map(id => [id, deg.get(id) || 0]).sort((a, b) => b[1] - a[1] || String(byId.get(a[0]).name).localeCompare(String(byId.get(b[0]).name), 'sr'));
    const yearIn = text => {
      const m = /основ\w*\D{0,60}?(1[89]\d{2}|20\d{2})/i.exec(text || '');
      return m ? m[1] : null;
    };
    const parties = entities.filter(e => PARTY_TYPES.has(e.type)).map(p => {
      const members = degSorted([...(partyPersons.get(p.id) || [])]);
      return {
        id: p.id, name: p.name, type: p.type, role: p.role || '', logo: p.logo || '',
        persons: members.length, members, founded: yearIn((p.role || '') + ' ' + (p.bio || ''))
      };
    }).sort((a, b) => b.persons - a.persons || a.name.localeCompare(b.name, 'sr'));
    parties.forEach((p, i) => { p.color = partyShade(i); });
    parties.forEach((p, i) => { p.lead = i === 0 && p.persons > 0; if (p.lead) p.color = leadShade(p.color); });
    const partyById = new Map(parties.map(p => [p.id, p]));

    const hubless = new Map(shown.map(t => [t.id, !t.memberIds.some(id => (deg.get(id) || 0) > 0)]));

    cache = {
      rev, model, shown, territoryById, byGroup, unclassifiedCount: unclassified ? unclassified.count : 0,
      deg, pairs, crossList, crossByKey, maxCross, relByGroup, hubless,
      parties, partyById, caseIndex, claimTouch, byId
    };
    cachedInputs = inputs;
    layoutCache = null;
    return cache;
  }

  /* Нијансе странака: утврђени распон, детерминистички по реду. */
  function partyShade(i) {
    const hues = [271, 286, 257, 301, 243, 316, 229, 331, 214, 346];
    const h = hues[i % hues.length], s = 28 + (i % 3) * 4, l = 42 + ((i >> 1) % 3) * 7;
    return `hsl(${h} ${s}% ${l}%)`;
  }
  /* Водећи логор: иста нијанса, енергичнија засићеност. */
  function leadShade(color) {
    const m = /hsl\((\d+) (\d+)% (\d+)%\)/.exec(color || '');
    if (!m) return color;
    return `hsl(${m[1]} ${Math.min(64, Number(m[2]) + 20)}% ${Math.max(30, Number(m[3]) - 7)}%)`;
  }

  /* Стални распореди: зоне и прстенови уз детерминистички пролаз размака правоугаоника.
     Нема покретне физике; распоред се кешира по ревизији. */
  function relax(nodes, W, H, pad, passes) {
    for (let p = 0; p < (passes || 20); p++) {
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const ox = (a.w + b.w) / 2 + pad - Math.abs(b.x - a.x);
        const oy = (a.h + b.h) / 2 + pad - Math.abs(b.y - a.y);
        if (ox > 0 && oy > 0) {
          let dx = 0, dy = 0;
          if (ox < oy) dx = (b.x >= a.x ? 1 : -1) * (ox / 2 + 0.5);
          else dy = (b.y >= a.y ? 1 : -1) * (oy / 2 + 0.5);
          a.x -= dx; a.y -= dy; b.x += dx; b.y += dy;
        }
      }
      for (const n of nodes) {
        n.x = Math.max(n.w / 2 + 8, Math.min(W - n.w / 2 - 8, n.x));
        n.y = Math.max(n.h / 2 + 10, Math.min(H - n.h / 2 - 8, n.y));
      }
    }
    return nodes;
  }
  const ringPlace = (nodes, cx, cy, rx, ry) => {
    nodes.forEach((n, i) => {
      const a = (-90 + i * 360 / nodes.length) * Math.PI / 180;
      n.x = cx + rx * Math.cos(a);
      n.y = cy + ry * Math.sin(a);
    });
  };
  const sqrtScale = (v, minV, maxV) => maxV <= minV ? 0.66 : (Math.sqrt(Math.max(0, v)) - Math.sqrt(minV)) / (Math.sqrt(maxV) - Math.sqrt(minV));
  const mobileMap = () => typeof window.matchMedia === 'function' && window.matchMedia('(max-width:640px)').matches;
  function mobileGrid(nodes, width, rowHeight) {
    nodes.forEach((n, i) => {
      n.x = width * (i % 2 ? 0.75 : 0.25);
      n.y = 16 + Math.floor(i / 2) * rowHeight + rowHeight / 2;
    });
    return { w: width, h: Math.max(rowHeight + 32, Math.ceil(nodes.length / 2) * rowHeight + 80) };
  }

  function layouts() {
    const a = aggregates();
    const mobile = mobileMap();
    if (layoutCache && layoutCache.rev === a.rev && layoutCache.mobile === mobile) return layoutCache;
    /* Слој 1: плоче-провинције по зонама. */
    const B1 = BOARDS.teritorije;
    const counts = a.shown.map(t => t.count);
    const minC = Math.min(...counts), maxC = Math.max(...counts);
    const plates = relax(a.shown.map(t => {
      const zone = ZONES[t.id] || [0.5, 0.5];
      const k = sqrtScale(t.count, minC, maxC);
      return { t, w: Math.round(212 + 96 * k), h: Math.round(116 + 30 * k), x: zone[0] * B1.w, y: zone[1] * B1.h };
    }), B1.w, B1.h, 18, 24);
    /* Слој 2: штитови странки, водић у средишњем горњем делу, остали у прстеновима. */
    const B2 = BOARDS.stranke;
    const topParties = a.parties.slice(0, MAX_PARTY_SHIELDS);
    const shieldNodes = topParties.map(p => ({ p, w: 132, h: 178, x: B2.w / 2, y: B2.h / 2 }));
    if (shieldNodes.length) {
      const rest = shieldNodes.slice(1);
      const half = Math.ceil(rest.length / 2);
      ringPlace(rest.slice(0, half), B2.w * 0.5, B2.h * 0.52, B2.w * 0.27, B2.h * 0.24);
      ringPlace(rest.slice(half), B2.w * 0.5, B2.h * 0.52, B2.w * 0.415, B2.h * 0.395);
      shieldNodes[0].x = B2.w * 0.5; shieldNodes[0].y = B2.h * 0.16;
    }
    relax(shieldNodes, B2.w, B2.h, 8, 16);
    let boards = BOARDS;
    if (mobile) {
      for (const n of plates) { n.w = 156; n.h = 138; }
      boards = {
        teritorije: mobileGrid(plates, 340, 166),
        stranke: mobileGrid(shieldNodes, 340, 196)
      };
    }
    layoutCache = { rev: a.rev, mobile, boards, plates, shieldNodes, hiddenParties: a.parties.length - topParties.length, actors: new Map() };
    return layoutCache;
  }

  /* Трећи слој за територију или странку: до 20 најповезанијих актера, degree без пријава прихода. */
  function actorSet(v) {
    const a = aggregates();
    if (v.party) {
      const p = a.partyById.get(v.party);
      if (!p) return { title: '', ids: [], color: '#876aa1' };
      return { title: p.name, context: p, ids: p.members.slice(0, MAX_ACTORS).map(x => x[0]), color: '#876aa1' };
    }
    const t = a.territoryById.get(v.territory);
    if (!t) return { title: '', ids: [], color: '#777' };
    const connected = t.memberIds.filter(id => (a.deg.get(id) || 0) > 0);
    const ids = (connected.length ? connected : t.memberIds).slice(0, MAX_ACTORS);
    return { title: t.label, context: t, ids, color: t.color };
  }

  function actorLayout(v) {
    const a = aggregates(), L = layouts(), key = (v.party ? 's:' : 't:') + (v.party || v.territory);
    if (L.actors.has(key)) return L.actors.get(key);
    const set = actorSet(v);
    const B3 = BOARDS.akteri;
    const rows = set.ids.map(id => ({ id, deg: a.deg.get(id) || 0 }));
    const maxD = Math.max(1, ...rows.map(r => r.deg));
    const hub = v.party && a.partyById.get(v.party) ? [{ id: v.party, deg: a.partyById.get(v.party).persons, hub: true }] : [];
    const mk = rows.map(r => {
      const m = Math.round(46 + 40 * sqrtScale(r.deg, 0, maxD));
      return { id: r.id, deg: r.deg, m, w: Math.max(m + 28, 104), h: m + 48, x: B3.w / 2, y: B3.h / 2 };
    });
    const hubNode = hub.length ? [{ id: v.party, deg: hub[0].deg, hub: true, w: 150, h: 190, x: B3.w * 0.5, y: B3.h * 0.3 }] : [];
    const actors = mk;
    if (actors.length) {
      const half = Math.ceil(actors.length / 2);
      ringPlace(actors.slice(0, half), B3.w * 0.5, B3.h * 0.56, B3.w * 0.29, B3.h * 0.26);
      ringPlace(actors.slice(half), B3.w * 0.5, B3.h * 0.56, B3.w * 0.425, B3.h * 0.385);
    }
    const nodes = relax([...hubNode, ...actors], B3.w, B3.h, 6, 18);
    const board = L.mobile ? mobileGrid(nodes, 340, 180) : B3;
    const lines = [];
    if (hubNode.length) {
      for (const m of nodes) {
        if (m.hub) continue;
        const rec = a.pairs.get([v.party, m.id].sort().join('|'));
        if (rec) lines.push({ a: nodes[0], b: m, solid: rec.solid, dashed: rec.dashed, total: rec.solid + rec.dashed, rep: rec.rep });
      }
    }
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      if (nodes[i].hub || nodes[j].hub) continue;
      const rec = a.pairs.get([nodes[i].id, nodes[j].id].sort().join('|'));
      if (rec) lines.push({ a: nodes[i], b: nodes[j], solid: rec.solid, dashed: rec.dashed, total: rec.solid + rec.dashed, rep: rec.rep });
    }
    lines.sort((x, y) => y.total - x.total);
    const maxT = lines.length ? Math.max(1, lines[0].total) : 1;
    const out = { set, nodes, board, lines: lines.slice(0, MAX_ACTOR_LINES), maxT, more: Math.max(0, (set.context ? (v.party ? set.context.persons : set.context.count) : set.ids.length) - set.ids.length) };
    L.actors.set(key, out);
    return out;
  }

  /* Значка означава само повезаност са предметом, не лични правни исход. */
  function badgeOf(e) {
    const a = aggregates();
    const c = a.caseIndex.get(e.id);
    if (c?.items.length) return { icon: 'scales', tone: 'ink', label: 'повезани предмет: ' + shorten(c.items[0].title, 42) + '; лична улога је у предмету' };
    if (a.claimTouch.has(e.id)) return { icon: 'excl', tone: 'ink', label: 'појављује се у наводним или оспореним везама' };
    return null;
  }

  const markHTML = () => `<span class="wm-mark" title="садржај чека анализу материјала">${icon('chevrons', 11)}ЗА АНАЛИЗУ</span>`;
  const linePair = (W, x1, y1, x2, y2, w, solid, tipSpec, label) =>
    `<line class="wm-edge${solid ? '' : ' claimed'}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke-width="${w.toFixed(1)}"${solid ? '' : ' stroke-dasharray="8 6"'} aria-hidden="true"></line>` +
    `<line class="wm-edge-hit" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" data-wm-tip="${tipSpec}" tabindex="0" role="button" aria-label="${esc(label)}" aria-describedby="wm-card"></line>`;

  /* Слој 1: плоче-провинције са именом, иконом-гербом и статус-редом. */
  function layer1HTML(v) {
    const a = aggregates(), L = layouts(), B = L.boards.teritorije;
    const nodeById = new Map(L.plates.map(n => [n.t.id, n]));
    let lines = '';
    for (const e of a.crossList) {
      const p = nodeById.get(e.a.id), q = nodeById.get(e.b.id);
      if (!p || !q) continue;
      lines += linePair(B, p.x, p.y, q.x, q.y, 1.4 + 6 * Math.sqrt(e.total / a.maxCross), e.dashed === 0, 'x:' + esc(e.key), 'Веза: ' + e.a.label + ' и ' + e.b.label);
    }
    const plates = L.plates.map(n => {
      const t = n.t;
      const rel = a.relByGroup.get(t.id) || emptyCounts();
      const hollow = a.hubless.get(t.id);
      const selected = lastOrigin && lastOrigin.kind === 't' && lastOrigin.id === t.id;
      const openSpec = t.id === 'parties' ? 'stranke:' : 't:' + esc(t.id);
      const aria = `${t.label}: ${fmt(t.count)} ${akterN(t.count)}. ${countsText(rel)}. ${t.id === 'parties' ? 'Отвори слој странака.' : 'Отвори најповезаније актере.'}`;
      return `<div class="wm-plate${hollow ? ' wm-hollow' : ''}${selected ? ' wm-selected' : ''}" style="left:${Math.round(n.x - n.w / 2)}px;top:${Math.round(n.y - n.h / 2)}px;width:${n.w}px;height:${n.h}px;--pc:${esc(t.color)}" data-wm-open="${openSpec}" data-wm-tip="t:${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(aria)}">
        <span class="wm-plate-icon" style="color:${esc(t.color)};background:${esc(t.color)}1c">${icon(TERR_ICON[t.id] || 'building', 30)}</span>
        <span class="wm-plate-text">
          <span class="wm-plate-name">${esc(SHORT[t.id] || t.short || t.label)}</span>
          <span class="wm-plate-sub">${fmt(t.count)} ${akterN(t.count)}<br>${fmt(rel.appointments)} функција · ${fmt(rel.income)} пријава прихода<br>${fmt(rel.securities)} пријава хартија · ${fmt(rel.other)} осталих записа</span>
        </span>
        ${hollow ? markHTML() : ''}
      </div>`;
    }).join('');
    return { roads: lines, body: plates, B, aria: 'Врсте и области актера: ' + a.shown.map(t => t.label + ' ' + t.count).join(', ') };
  }

  /* Слој 2: заставе-штитови са скраћеницом, значком чланова и водићем. */
  function layer2HTML(v) {
    const a = aggregates(), L = layouts(), B = L.boards.stranke;
    const shields = L.shieldNodes.map(n => {
      const p = n.p;
      const hollow = p.persons === 0;
      const selected = lastOrigin && lastOrigin.kind === 's' && lastOrigin.id === p.id;
      const aria = `${esc(p.name)}: ${p.persons} ${osobaN(p.persons)} повезано везом. Отвори актере странке.`;
      return `<div class="wm-shield${p.lead ? ' wm-lead' : ''}${hollow ? ' wm-hollow' : ''}${selected ? ' wm-selected' : ''}" style="left:${Math.round(n.x - n.w / 2)}px;top:${Math.round(n.y - n.h / 2)}px;width:${n.w}px" data-wm-open="s:${esc(p.id)}" data-wm-tip="p:${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(aria)}">
        ${p.lead ? '<span class="wm-lead-tag">НАЈВИШЕ ПОВЕЗАНИХ ОСОБА</span>' : ''}
        <span class="wm-shield-shape">
          <svg viewBox="0 0 96 110" aria-hidden="true" focusable="false"><path d="M6 5H90V62L48 104L6 62Z" fill="${esc(p.color)}" stroke="#282924" stroke-width="2.5"/>${p.lead ? '<path d="M14 13H82V59L48 92L14 59Z" fill="none" stroke="#faf9f3" stroke-width="2"/>' : ''}</svg>
          <span class="wm-shield-abbr">${esc(abbrOf(p.name))}</span>
          <span class="wm-shield-n">${icon('person', 10)}${fmt(p.persons)}</span>
        </span>
        <span class="wm-shield-name">${esc(shorten(p.name, 34))}</span>
        ${hollow ? markHTML() : ''}
      </div>`;
    }).join('');
    const hidden = L.hiddenParties;
    const more = hidden > 0 ? `<div class="wm-more" style="left:${B.w - 190}px;top:${B.h - 52}px;width:170px"><span>Још ${fmt(hidden)} ${plural(hidden, ['странка је', 'странке су', 'странки је'])} у списку испод</span></div>` : '';
    const note = a.parties.length ? '' : `<div class="wm-empty">${markHTML()}<p>Садржај чека анализу материјала.</p></div>`;
    return { roads: '', body: shields + more + note, B, aria: 'Странке по броју повезаних особа' + (hidden > 0 ? `, још ${hidden} у списку` : '') };
  }

  /* Слој 3: попрсја-медаљони са увек видљивим именом, траком фракције и значком статуса. */
  function layer3HTML(v) {
    const a = aggregates(), A = actorLayout(v), B = A.board;
    let lines = '';
    for (const e of A.lines) lines += linePair(B, e.a.x, e.a.y, e.b.x, e.b.y, 1 + 3.6 * Math.sqrt(e.total / A.maxT), e.dashed === 0, 'v:' + esc(e.a.id) + '|' + esc(e.b.id), 'Веза: ' + a.byId.get(e.a.id).name + ' и ' + a.byId.get(e.b.id).name);
    const busts = A.nodes.map(n => {
      if (n.hub) {
        const p = a.partyById.get(n.id);
        const aria = `${esc(p.name)}: ${p.persons} ${osobaN(p.persons)}. Отвори досије странке.`;
        return `<a class="wm-bust wm-hub wm-selected" href="#/subjekt/${encodeURIComponent(p.id)}" data-wm-tip="p:${esc(p.id)}" style="left:${Math.round(n.x - n.w / 2)}px;top:${Math.round(n.y - n.h / 2)}px;width:${n.w}px" aria-label="${esc(aria)}">
          <span class="wm-medal wm-medal-shield" style="--pc:${esc(p.color)}">
            <svg viewBox="0 0 96 110" aria-hidden="true" focusable="false"><path d="M6 5H90V62L48 104L6 62Z" fill="${esc(p.color)}" stroke="#282924" stroke-width="2.5"/></svg>
            <span class="wm-hub-abbr">${esc(abbrOf(p.name))}</span>
          </span>
          <span class="wm-bust-name">${esc(shorten(p.name, 30))}</span>
        </a>`;
      }
      const e = a.byId.get(n.id);
      if (!e) return '';
      const terr = e.type === 'person' ? null : a.byGroup.get(groupKey(a.model.byEntity[e.id] || ''));
      const ring = terr ? terr.color : null;
      const disc = ring || (a.byGroup.get(groupKey(a.model.byEntity[e.id] || '')) || {}).color || '#9a988c';
      const badge = badgeOf(e);
      const deg0 = n.deg === 0;
      const aria = `${esc(e.name)}, ${esc(KINDS[e.type] || 'актер')}: ${n.deg} различитих повезаних актера без пријава прихода и хартија. Отвори досије.`;
      return `<a class="wm-bust" href="${entityHref(e)}" data-wm-tip="a:${esc(e.id)}" style="left:${Math.round(n.x - n.w / 2)}px;top:${Math.round(n.y - n.h / 2)}px;width:${n.w}px" aria-label="${esc(aria)}">
        <span class="wm-medal" style="--pc:${esc(ring || '#9a988c')};width:${n.m}px;height:${n.m}px">
          ${e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy">` : `<span class="wm-init" style="background:${esc(disc)};font-size:${Math.max(13, Math.round(n.m * 0.33))}px">${esc(initialsOf(e.name))}</span>`}
          ${badge ? `<span class="wm-badge wm-${badge.tone}" title="${esc(badge.label)}">${icon(badge.icon, 13)}</span>` : ''}
          ${deg0 ? markHTML() : ''}
        </span>
        <span class="wm-bust-name">${esc(shorten(e.name, 30))}</span>
      </a>`;
    }).join('');
    if (!A.nodes.length) return { roads: '', body: `<div class="wm-empty">${markHTML()}<p>Садржај чека анализу материјала.</p><a href="#/subjekti">Сви субјекти у бази</a></div>`, B, aria: 'Избор без приказаних актера' };
    const moreHref = v.party ? '#/subjekt/' + encodeURIComponent(v.party) : (LIST_LINKS[groupKey(v.territory)] || ['#/subjekti', 'сви субјекти'])[0];
    const more = A.more > 0 ? `<a class="wm-more" href="${moreHref}" style="left:${B.w - 190}px;top:${B.h - 52}px;width:170px"><span>Још ${fmt(A.more)} у бази ›</span></a>` : '';
    return { roads: lines, body: busts + more, B, aria: `Актери: ${A.nodes.length} најповезанијих у избору` };
  }

  function boardHTML(v) {
    const layer = v.layer === 'stranke' ? layer2HTML(v) : v.layer === 'akteri' ? layer3HTML(v) : layer1HTML(v);
    const B = layer.B;
    const roadsSvg = `<svg class="wm-roads" viewBox="0 0 ${B.w} ${B.h}" role="group" aria-label="Везе на карти"><defs><pattern id="wm-paper" width="28" height="16" patternUnits="userSpaceOnUse"><path d="M0 12L7 5L14 12L21 5L28 12" fill="none" stroke="#282924" stroke-opacity=".05" stroke-width="1.3"/></pattern></defs><rect width="100%" height="100%" fill="url(#wm-paper)" aria-hidden="true"/>${layer.roads}</svg>`;
    return { html: `<div class="wm-board" id="wm-board" style="width:${B.w}px;height:${B.h}px" role="group" aria-label="${esc(layer.aria)}">${roadsSvg}${layer.body}</div>`, B };
  }

  /* Мини-картица за ховер: портрет или икона, име, један статус, једна бројка, изворна напомена. */
  function cardHTML(kind, key) {
    const a = aggregates();
    const note = '<div class="wm-card-note">по подацима графа</div>';
    if (kind === 't') {
      const t = a.territoryById.get(key);
      if (!t) return '';
      const rel = a.relByGroup.get(t.id) || emptyCounts();
      const hollow = a.hubless.get(t.id);
      return `<div class="wm-card-head"><span class="wm-card-face" style="color:${esc(t.color)};background:${esc(t.color)}1c">${icon(TERR_ICON[t.id] || 'building', 22)}</span><b>${esc(t.label)}</b></div>
        <div class="wm-card-row">${fmt(t.count)} ${akterN(t.count)}</div><p>${countsText(rel)}.</p><p>Броје се записи са оба актера у бази, не различити парови или актуелни односи.</p>
        ${t.hint ? `<p>${esc(t.hint)}</p>` : ''}
        ${hollow ? `<div class="wm-card-row wm-warn">${icon('chevrons', 10)} садржај чека анализу материјала</div>` : ''}
        <div class="wm-card-go">${t.id === 'parties' ? 'Клик: слој странака' : 'Клик: најповезанији актери'}</div>${note}`;
    }
    if (kind === 'x') {
      const e = a.crossByKey.get(key);
      if (!e) return '';
      return `<div class="wm-card-head"><span class="wm-card-face">${icon('flag', 20)}</span><b>Пут између ${esc(e.a.label)} и ${esc(e.b.label)}</b></div>
        <div class="wm-card-row">${countsText(e.counts)}.</div>
        <p>${fmt(e.total)} записа укупно: ${fmt(e.solid)} документованих и ${fmt(e.dashed)} навода или других тврдњи. Ово није мера утицаја.</p>${note}`;
    }
    if (kind === 'p') {
      const p = a.partyById.get(key);
      if (!p) return '';
      const top = p.members.length ? a.byId.get(p.members[0][0]) : null;
      const topDeg = p.members.length ? p.members[0][1] : 0;
      const face = top ? (top.image ? `<img src="${esc(top.image)}" alt="" loading="lazy">` : `<span class="wm-init sm" style="background:${esc(p.color)}">${esc(initialsOf(top.name))}</span>`) : '';
      return `<div class="wm-card-head"><span class="wm-card-flag" style="background:${esc(p.color)}"></span><b>${esc(p.name)}</b></div>
        <div class="wm-card-row">${p.persons ? fmt(p.persons) + ' ' + osobaN(p.persons) + ' повезано везом' : 'без повезаних особа'}</div>
        ${p.founded ? `<div class="wm-card-row">оснивачка година из података: ${esc(p.founded)}</div>` : ''}
        ${p.lead ? '<div class="wm-card-row">највише особа повезаних у овом избору података</div>' : ''}
        ${p.persons === 0 ? `<div class="wm-card-row wm-warn">${icon('chevrons', 10)} садржај чека анализу материјала</div>` : ''}
        ${top ? `<div class="wm-card-member">${face}<span><b>${esc(top.name)}</b><small>${topDeg} ${vezaN(topDeg)} без пријава прихода</small></span></div>` : ''}
        <div class="wm-card-go">Клик: актери странке</div>${note}`;
    }
    if (kind === 'a') {
      const e = a.byId.get(key);
      if (!e) return '';
      const d = a.deg.get(e.id) || 0;
      const badge = badgeOf(e);
      const face = e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy">` : `<span class="wm-init sm" style="background:${esc((a.byGroup.get(groupKey(a.model.byEntity[e.id] || '')) || {}).color || '#9a988c')}">${esc(initialsOf(e.name))}</span>`;
      return `<div class="wm-card-head"><span class="wm-card-face img">${face}</span><b>${esc(e.name)}</b></div>
        <div class="wm-card-row">${esc(KINDS[e.type] || 'актер')} · ${d} ${vezaN(d)} без пријава прихода</div>
        ${badge ? `<div class="wm-card-row wm-${badge.tone === 'green' ? 'ok' : badge.tone === 'red' ? 'warn' : ''}">${icon(badge.icon, 11)} ${esc(badge.label)}</div>` : ''}
        ${d === 0 ? `<div class="wm-card-row wm-warn">${icon('chevrons', 10)} садржај чека анализу материјала</div>` : ''}
        <div class="wm-card-go">Клик: досије актера</div>${note}`;
    }
    if (kind === 'v') {
      const [idA, idB] = String(key).split('|');
      const rec = a.pairs.get([idA, idB].sort().join('|'));
      const ea = a.byId.get(idA), eb = a.byId.get(idB);
      if (!rec || !ea || !eb) return '';
      const r = rec.rep || null;
      const names = r ? [a.byId.get(r.from), a.byId.get(r.to)] : [ea, eb];
      const verb = r ? verbOf(r) : 'документован однос';
      const period = r ? (r.period || 'период непознат') : 'период непознат';
      return `<div class="wm-card-head"><span class="wm-card-face">${icon('flag', 20)}</span><b>Каква је ова веза?</b></div>
        <div class="wm-card-row">${esc(names[0].name)} → ${esc(names[1].name)}: ${esc(verb)} · ${esc(period)} · ${esc(r ? claimLabel(r) : 'врста тврдње непозната')}.</div>
        <div class="wm-card-row">${fmt(rec.solid + rec.dashed)} записа · ${fmt(rec.solid)} документованих · ${fmt(rec.dashed)} навода или других тврдњи</div>${note}`;
    }
    return '';
  }

  /* Горњи ред легенде: граматика линија, траке, шеврон. Свака боја има и текст. */
  function hudLegendHTML() {
    return `<div class="wm-hud-legend">
      <span class="wm-chip"><svg width="30" height="6" aria-hidden="true"><line x1="1" y1="3" x2="29" y2="3" class="wm-edge" stroke-width="3"/></svg>документовано</span>
      <span class="wm-chip"><svg width="30" height="6" aria-hidden="true"><line x1="1" y1="3" x2="29" y2="3" class="wm-edge claimed" stroke-width="3" stroke-dasharray="6 4"/></svg>садржи навод или другу тврдњу</span>
      <span class="wm-chip"><i class="wm-ribbon"></i>трака = фракција странке</span>
      <span class="wm-chip">дебљина = број веза</span>
      <span class="wm-chip">${icon('chevrons', 10)}за анализу</span>
    </div>`;
  }

  /* Мала легенда на дну карте по слоју. */
  function stageLegendHTML(v) {
    const a = aggregates();
    if (v.layer === 'teritorije') {
      return a.shown.map(t => `<span class="wm-chip"><i style="background:${esc(t.color)}"></i>${icon(TERR_ICON[t.id] || 'building', 11)}${esc(SHORT[t.id] || t.short || t.label)}</span>`).join('');
    }
    if (v.layer === 'stranke') {
      return `<span class="wm-chip">${icon('flag', 11)}штит = странка, група или листа</span><span class="wm-chip">${icon('person', 11)}значка = број повезаних особа, не број чланова</span><span class="wm-chip">дупли оквир = највише повезаних особа у бази</span>`;
    }
    return `<span class="wm-chip">величина = различити повезани актери, без пријава прихода и хартија</span>`;
  }

  function fallbackHTML(v) {
    const a = aggregates();
    if (v.layer === 'teritorije') {
      const rows = a.shown.map(t => {
        const link = LIST_LINKS[t.id] || ['#/subjekti', 'сви субјекти'];
        const rel = a.relByGroup.get(t.id) || emptyCounts();
        return `<li><a href="${link[0]}"><strong>${esc(t.label)}</strong><small>${fmt(t.count)} ${akterN(t.count)} · ${countsText(rel)} · ${link[1]}</small></a></li>`;
      }).join('');
      return `<details class="wm-text"><summary>Текстуални приказ слоја</summary><ul class="wm-textlist">${rows}</ul><p class="wm-note">Броје се записи са оба актера у бази. Пријављени приходи и хартије не доказују контролу, а непознат период не потврђује садашњи однос. Медијска област се преклапа са врстама актера.</p></details>`;
    }
    if (v.layer === 'stranke') {
      const rows = a.parties.map(p => `<li><a href="#/subjekt/${encodeURIComponent(p.id)}"><strong>${esc(p.name)}</strong><small>${esc(KINDS[p.type] || 'странка')} · ${p.persons} ${osobaN(p.persons)}${p.founded ? ' · ' + p.founded : ''}</small></a></li>`).join('');
      return `<details class="wm-text"><summary>Текстуални приказ слоја</summary><ul class="wm-textlist">${rows}</ul></details>`;
    }
    const A = actorLayout(v);
    const rows = A.nodes.map(n => {
      const e = a.byId.get(n.id);
      if (!e) return '';
      return `<li><a href="${entityHref(e)}"><strong>${esc(e.name)}</strong><small>${esc(KINDS[e.type] || 'актер')} · ${n.deg} различитих повезаних актера, без пријава прихода и хартија</small></a></li>`;
    }).join('');
    const edges = A.lines.slice(0, 12).map(e => {
      const fa = a.byId.get(e.a.id), fb = a.byId.get(e.b.id);
      return fa && fb ? `<li><span><strong>${esc(fa.name)} · ${esc(fb.name)}</strong><small>${fmt(e.total)} ${vezaN(e.total)} · ${esc(claimLabel(e.rep))}</small></span></li>` : '';
    }).join('');
    return `<details class="wm-text" open><summary>Текстуални приказ слоја</summary><div class="wm-text-grid"><ul class="wm-textlist">${rows}</ul>${edges ? `<ul class="wm-textlist"><li><b>Везе између приказаних актера</b><small>Уз сваки пар приказана је врста једног примера, не свих записа.</small></li>${edges}</ul>` : ''}</div></details>`;
  }

  function crumb(v) {
    const parts = ['<button class="wm-crumb-btn" data-wm-open="root">Територије</button>'];
    if (v.layer === 'stranke') {
      parts.push('<span class="wm-sep" aria-hidden="true">›</span><b>Странке</b>');
    } else if (v.layer === 'akteri') {
      const viaParties = v.party || (v.from && v.from.layer === 'stranke');
      if (viaParties) parts.push('<span class="wm-sep" aria-hidden="true">›</span><button class="wm-crumb-btn" data-wm-open="stranke:">Странке</button>');
      const set = actorSet(v);
      parts.push(`<span class="wm-sep" aria-hidden="true">›</span><b>${esc(set.title || 'актери')}</b>`);
    }
    return parts.join('');
  }

  function renderSection(v) {
    const a = aggregates();
    const board = boardHTML(v);
    return `<section id="${SECTION_ID}" class="wm-root${isFull ? ' wm-full' : ''}" aria-label="Мапа актера и записа: врсте актера, странке и актери">
      <header class="wm-hud">
        <div class="wm-hud-row">
          <div class="wm-hud-brand">
            <span class="wm-eyebrow">МАПА АКТЕРА И ЗАПИСА</span>
            <h2 id="wm-title" tabindex="-1">КОМАНДНА ТАБЛА</h2>
          </div>
          <nav class="wm-crumbs" aria-label="Слојеви карте">${crumb(v)}</nav>
          <div class="wm-hud-tools">
            ${v.layer !== 'teritorije' || v.territory || v.party ? '<button class="wm-tool" data-wm-back type="button">← Назад</button>' : ''}
            <span class="wm-zoom" aria-label="Зум карти">
              <button class="wm-tool" data-wm-zoom="-1" type="button" aria-label="Умањи карту">−</button>
              <button class="wm-tool" data-wm-zoom="1" type="button" aria-label="Увеличај карту">+</button>
            </span>
            <button class="wm-tool" data-wm-reset type="button">Ресет</button>
            <button class="wm-tool" data-wm-full type="button">${isFull ? 'Затвори карту' : 'Цео екран'}</button>
          </div>
        </div>
        ${hudLegendHTML()}
      </header>
      <p class="wm-sentence">${SENTENCES[v.layer] || ''}</p>
      <p class="wm-map-hint">Додирните линију за детаље везе. Користите + за увећање и померајте карту прстом.</p>
      <div class="wm-stage" id="wm-stage" data-wm-layer="${esc(v.layer)}">
        <button class="wm-full-close" data-wm-full type="button" aria-label="Затвори приказ преко целог екрана">${icon('close', 14)}</button>
        <div class="wm-sizer" id="wm-sizer">${board.html}</div>
        <div class="wm-stage-legend" aria-hidden="true">${stageLegendHTML(v)}</div>
      </div>
      ${fallbackHTML(v)}
      <div class="wm-card" id="wm-card" role="tooltip" hidden></div>
      <p class="wm-cover">${window.DOSIJE_DATA.registryGraph ? 'Приказ укључује учитани регистарски граф.' : 'Приказан је почетни скуп; регистарски граф није учитан.'} Извор: текући извоз базе${a.rev ? ' (ревизија ' + esc(String(a.rev).slice(0, 8)) + ')' : ''}. Присуство у графу не означава кривицу; значке прате статус поступка из внесених предмета.</p>
    </section>`;
  }

  /* Директна адреса слоја: #/?mapa=stranke&s=<id> односно #/?mapa=akteri&t=<id>. */
  function encodeMapHash(v) {
    let h = '#/?mapa=' + v.layer;
    if (v.territory) h += '&t=' + encodeURIComponent(v.territory);
    if (v.party) h += '&s=' + encodeURIComponent(v.party);
    return h;
  }
  function parseMapHash(hash) {
    const m = /^#\/\?mapa=([^&]+)/.exec(hash || '');
    if (!m) return null;
    const layer = LAYERS.includes(m[1]) ? m[1] : 'teritorije';
    const q = /[&?](?:t|id)=([^&]+)/.exec(hash || '');
    const s = /[&?]s=([^&]+)/.exec(hash || '');
    return { layer, territory: q ? decodeURIComponent(q[1]) : null, party: s ? decodeURIComponent(s[1]) : null };
  }
  function normalizeView(p) {
    const v = { layer: p.layer, territory: p.territory || null, party: p.party || null, from: null };
    if (v.layer === 'akteri' && !v.territory && !v.party) v.layer = 'teritorije';
    if (v.layer === 'stranke') { v.territory = null; v.party = null; }
    if (v.layer === 'teritorije') { v.territory = null; v.party = null; }
    return v;
  }

  function updateHash(v) {
    try {
      if (typeof history !== 'undefined' && history && typeof history.replaceState === 'function') {
        history.replaceState(null, '', (location.pathname || '/') + encodeMapHash(v));
      }
    } catch (e) { /* адреса остаје стара; слој и даље ради */ }
  }

  /* Почетна размера уклапа ширину табле у оквир; увећана табла се помера. */
  function applyScale() {
    try {
      const stage = document.getElementById('wm-stage');
      const sizer = document.getElementById('wm-sizer');
      const board = document.getElementById('wm-board');
      if (!stage || !sizer || !board) return;
      const B = { w: parseFloat(board.style.width), h: parseFloat(board.style.height) };
      const narrow = mobileMap();
      let fit = Math.min((stage.clientWidth || 0) / B.w, 1.18);
      if (!isFinite(fit) || fit <= 0) fit = 1;
      if (!narrow && fit < 0.66) fit = 0.66;
      const s = fit * (narrow ? MOBILE_ZOOMS : ZOOMS)[zoomIdx];
      sizer.style.width = Math.round(B.w * s) + 'px';
      sizer.style.height = Math.round(B.h * s) + 'px';
      board.style.transform = 'scale(' + s.toFixed(4) + ')';
    } catch (e) { /* без размере табла остаје у природној величини */ }
  }

  function paint() {
    const el = document.getElementById(SECTION_ID);
    if (el) {
      el.outerHTML = renderSection(view);
      const title = document.getElementById('wm-title');
      if (title && typeof title.focus === 'function') { try { title.focus({ preventScroll: true }); } catch (e) { /* фокус није критичан */ } }
    } else mount();
    applyScale();
  }

  function open(target, id) {
    const from = { layer: view.layer, territory: view.territory, party: view.party };
    if (mobileMap()) zoomIdx = 0;
    if (target === 'root') { view = { layer: 'teritorije', territory: null, party: null, from: null }; lastOrigin = null; }
    else if (target === 'stranke') { view = { layer: 'stranke', territory: null, party: null, from }; lastOrigin = null; }
    else if (target === 't') { view = { layer: 'akteri', territory: id, party: null, from }; lastOrigin = { kind: 't', id }; }
    else if (target === 's') { view = { layer: 'akteri', territory: null, party: id, from }; lastOrigin = { kind: 's', id }; }
    else return;
    updateHash(view);
    paint();
  }
  function back() {
    const f = view.from;
    if (mobileMap()) zoomIdx = 0;
    view = f ? { layer: f.layer, territory: f.territory, party: f.party, from: null } : { layer: 'teritorije', territory: null, party: null, from: null };
    updateHash(view);
    paint();
  }
  function resetView() {
    zoomIdx = 0;
    if (view.layer !== 'teritorije' || view.territory || view.party) open('root');
    else { lastOrigin = null; paint(); }
  }
  function toggleFull() {
    isFull = !isFull;
    const el = document.getElementById(SECTION_ID);
    const canToggle = !!(el && el.classList && typeof el.classList.toggle === 'function');
    if (canToggle) {
      el.classList.toggle('wm-full', isFull);
      if (typeof document.querySelectorAll === 'function') {
        for (const b of document.querySelectorAll('[data-wm-full]')) {
          if (b.closest && b.closest('#' + SECTION_ID) && !b.classList.contains('wm-full-close')) b.textContent = isFull ? 'Затвори карту' : 'Цео екран';
        }
      }
      applyScale();
    } else {
      paint();
    }
  }

  const isHome = () => HOME_HASHES.includes(location.hash || '');
  const ready = () => !window.DOSIJE_ROUTE_SLICE?.light && !!(window.DOSIJE_DATA && Array.isArray(window.DOSIJE_DATA.entities) && window.DOSIJE_TERRITORIES);

  function insert() {
    const main = document.querySelector('main#main');
    if (!main) return;
    const old = document.getElementById(SECTION_ID);
    if (old) old.remove();
    const html = renderSection(view);
    const map = main.querySelector('#home-map');
    if (map) map.insertAdjacentHTML('beforebegin', html);
    else {
      const intro = main.querySelector('.intro');
      if (intro) intro.insertAdjacentHTML('afterend', html);
      else main.insertAdjacentHTML('afterbegin', html);
    }
  }

  function mount() {
    const h = location.hash || '';
    if (h.indexOf('#/?mapa=') === 0) {
      pending = parseMapHash(h);
      try { location.hash = '#/'; } catch (e) { /* адреса се нормализује и без догађаја */ }
    }
    if (!isHome()) return;
    if (!ready()) {
      if (!waiting) { waiting = true; window.addEventListener('load', mount); setTimeout(mount, 500); }
      return;
    }
    if (pending) { view = normalizeView(pending); pending = null; }
    try { insert(); } catch (e) { /* подаци или DOM нису спремни; не прекидамо остатак странице */ }
    applyScale();
  }

  window.addEventListener('hashchange', () => {
    const old = document.getElementById(SECTION_ID);
    if (old) old.remove();
    view = { layer: 'teritorije', territory: null, party: null, from: null };
    lastOrigin = null;
    mount();
  });
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('resize', () => {
      if (!document.getElementById(SECTION_ID)) return;
      if (layoutCache && layoutCache.mobile !== mobileMap()) paint();
      else applyScale();
    });
  }

  document.addEventListener('click', event => {
    const t = event.target;
    if (!t || typeof t.closest !== 'function') return;
    const edge = t.closest('.wm-edge-hit');
    if (edge && edge.closest('#' + SECTION_ID)) { showCard(edge, event); return; }
    hideCard();
    const opener = t.closest('[data-wm-open]');
    if (opener && opener.closest('#' + SECTION_ID)) {
      event.preventDefault();
      const value = opener.getAttribute('data-wm-open');
      if (value === 'root') open('root');
      else if (value === 'stranke:') open('stranke');
      else {
        const [kind, id] = value.split(':');
        open(kind, id);
      }
      return;
    }
    const backBtn = t.closest('[data-wm-back]');
    if (backBtn && backBtn.closest('#' + SECTION_ID)) { event.preventDefault(); back(); return; }
    const zoomBtn = t.closest('[data-wm-zoom]');
    if (zoomBtn && zoomBtn.closest('#' + SECTION_ID)) {
      event.preventDefault();
      zoomIdx = Math.max(0, Math.min(ZOOMS.length - 1, zoomIdx + Number(zoomBtn.getAttribute('data-wm-zoom'))));
      applyScale();
      return;
    }
    const resetBtn = t.closest('[data-wm-reset]');
    if (resetBtn && resetBtn.closest('#' + SECTION_ID)) { event.preventDefault(); resetView(); return; }
    const fullBtn = t.closest('[data-wm-full]');
    if (fullBtn && fullBtn.closest('#' + SECTION_ID)) { event.preventDefault(); toggleFull(); }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isFull) { toggleFull(); return; }
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const t = event.target;
    if (!t || typeof t.closest !== 'function') return;
    const edge = t.closest('.wm-edge-hit');
    if (edge && edge.closest('#' + SECTION_ID)) { event.preventDefault(); showCard(edge, null); return; }
    const opener = t.closest('[data-wm-open]');
    if (opener && opener.closest('#' + SECTION_ID)) {
      event.preventDefault();
      opener.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });

  /* Мини-картица: садржај се гради из кешираних карта (O(1), без скенирања базе при покрету миша). */
  function cardEl() { return document.getElementById('wm-card'); }
  function showCard(el, ev) {
    const card = cardEl();
    if (!card) return;
    const spec = el.getAttribute('data-wm-tip');
    if (!spec) return;
    const kind = spec.slice(0, spec.indexOf(':'));
    const key = spec.slice(spec.indexOf(':') + 1);
    const html = cardHTML(kind, key);
    if (!html) return;
    card.innerHTML = html;
    card.hidden = false;
    moveCard(ev, el);
  }
  function moveCard(ev, el) {
    const card = cardEl();
    if (!card || card.hidden) return;
    let x = (ev && ev.clientX || 0) + 16, y = Math.max(64, (ev && ev.clientY || 0) + 18);
    if (!ev || !ev.clientX) {
      const r = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
      if (r && r.left) { x = r.right + 14; y = Math.max(64, r.top); }
      else { x = 40; y = 200; }
    }
    const maxLeft = Math.max(12, ((window.innerWidth) || 1280) - 320);
    card.style.left = Math.min(x, maxLeft) + 'px';
    const maxTop = Math.max(8, (window.innerHeight || 800) - (card.offsetHeight || 0) - 8);
    card.style.top = Math.min(y, maxTop) + 'px';
  }
  function hideCard() { const card = cardEl(); if (card) card.hidden = true; }
  document.addEventListener('mouseover', event => {
    const t = event.target;
    if (!t || typeof t.closest !== 'function') return;
    const el = t.closest('[data-wm-tip]');
    if (el && el.closest('#' + SECTION_ID)) showCard(el, event);
  });
  document.addEventListener('mousemove', event => {
    const t = event.target;
    if (!t || typeof t.closest !== 'function') return;
    if (t.closest('[data-wm-tip]') && t.closest('#' + SECTION_ID)) moveCard(event, null);
  });
  document.addEventListener('mouseout', event => {
    const t = event.target;
    if (!t || typeof t.closest !== 'function') return;
    const el = t.closest('[data-wm-tip]');
    if (el && el.closest('#' + SECTION_ID) && !(event.relatedTarget && event.relatedTarget.closest && event.relatedTarget.closest('[data-wm-tip]'))) hideCard();
  });
  document.addEventListener('focusin', event => {
    const t = event.target;
    if (!t || typeof t.closest !== 'function') return;
    const el = t.closest('[data-wm-tip]');
    if (el && el.closest('#' + SECTION_ID)) showCard(el, null);
  });
  document.addEventListener('focusout', hideCard);

  mount();
  if (typeof MutationObserver === 'function') {
    const host = document.getElementById('app');
    if (host) new MutationObserver(() => {
      if (isHome() && !document.getElementById(SECTION_ID)) mount();
    }).observe(host, { childList: true });
  }

  window.DOSIJE_WAR_MAP = {
    model: aggregates,
    layouts,
    actorSet,
    actorLayout,
    badges: badgeOf,
    state: () => ({ ...view }),
    open,
    back,
    html: v => renderSection(v ? normalizeView(v) : view),
    tooltip: cardHTML,
    card: cardHTML,
    hash: { encode: encodeMapHash, parse: parseMapHash },
    grammar: { isClaim, claimLabel, verbOf },
    mount
  };
})();
