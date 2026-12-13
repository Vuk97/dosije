/* Праћење: шта је ново од последње посете читаоца.
   Подаци о праћењу остају у овом прегледачу (localStorage). Модул само чита
   статичне датотеке follow-feed/*.json са истог сајта; ништа не шаље. */
(function (root) {
  'use strict';
  const FEED_DIR = 'follow-feed/';
  const KEY = /^[0-9a-f]{8}$/;
  const DAY = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/;
  const SEEN_AT = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?Z)?$/;
  const REVISION = /^[0-9a-f]{1,64}$/;
  const MAX_KEYS = 2000;
  const VISIBLE = 5;          // rows shown per item before the „Још“ fold
  const KIND_LABELS = {
    event: 'Нов догађај у предмету',
    status: 'Стање предмета',
    source: 'Нов извор',
    office: 'Функција или улога',
    'case-event': 'Догађај у повезаном предмету',
    article: 'Чланак у архиви'
  };

  // FNV-1a 32 over UTF-8; scripts/build_follow_feed.py computes the same keys.
  function fnv(text) {
    let hash = 0x811c9dc5;
    for (const byte of new TextEncoder().encode(String(text))) {
      hash ^= byte;
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, '0');
  }
  function keyed(identities) {
    const seen = new Map();
    return identities.map(identity => {
      const n = seen.get(identity) || 0;
      seen.set(identity, n + 1);
      return fnv(n ? identity + '#' + n : identity);
    });
  }
  const sortedIds = ids => (Array.isArray(ids) ? ids.filter(x => typeof x === 'string') : []).slice().sort().join(',');
  function caseEventKeys(caseRecord) {
    const events = Array.isArray(caseRecord?.events) ? caseRecord.events : [];
    return keyed(events.map(e => 'event|' + caseRecord.id + '|' + (e?.date || '') + '|' + sortedIds(e?.sourceIds)));
  }
  function isoDay(value) {
    const match = typeof value === 'string' ? /^\d{4}(?:-\d{2}(?:-\d{2})?)?/.exec(value.trim()) : null;
    return match ? match[0] : '';
  }
  // Same rule as the builder: the newest checkedAt of the cited sources, else the event date.
  function eventAdded(event, sources, edition) {
    let best = '';
    for (const id of Array.isArray(event?.sourceIds) ? event.sourceIds : []) {
      const day = isoDay(sources?.get?.(id)?.checkedAt);
      if (day > best) best = day;
    }
    best = best || isoDay(event?.date);
    return edition && best > edition ? edition : best;
  }
  function shardOf(id, shards) {
    return parseInt(fnv(id), 16) % shards;
  }

  // --- state per followed id: {seenAt, rev?, keys?, floor?, baseline?} -----------------------
  function validEntry(entry) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
    if (typeof entry.seenAt !== 'string' || !SEEN_AT.test(entry.seenAt)) return false;
    if ('rev' in entry && !(typeof entry.rev === 'string' && REVISION.test(entry.rev))) return false;
    if ('keys' in entry && !(Array.isArray(entry.keys) && entry.keys.length <= MAX_KEYS && entry.keys.every(k => typeof k === 'string' && KEY.test(k)))) return false;
    if ('floor' in entry && !(typeof entry.floor === 'string' && DAY.test(entry.floor))) return false;
    if ('baseline' in entry && entry.baseline !== true) return false;
    return true;
  }
  function cleanEntry(entry) {
    const out = {seenAt: entry.seenAt};
    if (entry.rev) out.rev = entry.rev;
    if (entry.keys) out.keys = [...new Set(entry.keys)];
    if (entry.floor) out.floor = entry.floor;
    if (entry.baseline) out.baseline = true;
    return out;
  }
  // Old workspaces have no follow map; a malformed entry is dropped, never fatal.
  function normalizeFollow(raw, savedIds) {
    const saved = new Set(Array.isArray(savedIds) ? savedIds : []);
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const [id, entry] of Object.entries(raw)) if (saved.has(id) && validEntry(entry)) out[id] = cleanEntry(entry);
    return out;
  }
  // Followed ids without state (older data, or another tab) start from "now":
  // the reader sees changes that arrive after this point.
  function ensureEntries(follow, savedIds, now) {
    let changed = false;
    for (const id of savedIds || []) if (!follow[id]) { follow[id] = {seenAt: now, baseline: true}; changed = true; }
    for (const id of Object.keys(follow)) if (!(savedIds || []).includes(id)) { delete follow[id]; changed = true; }
    return changed;
  }
  function seenEntry(item, now, revision, extraKeys) {
    const rows = Array.isArray(item?.c) ? item.c : [];
    const keys = [...new Set([...rows.map(r => r[0]), ...(extraKeys || [])].filter(k => KEY.test(k)))].slice(0, MAX_KEYS);
    const entry = {seenAt: now, keys};
    if (revision && REVISION.test(revision)) entry.rev = revision;
    if (rows.length && item.n > rows.length) entry.floor = rows.reduce((min, r) => r[1] < min ? r[1] : min, rows[0][1]);
    return entry;
  }
  // A row is new when its key was not known at the last "seen" mark. Without a
  // key list (an older visit or a hand-set date) the added date decides.
  function isNewKey(key, added, entry) {
    if (!entry || entry.baseline) return false;
    if (Array.isArray(entry.keys)) return !entry.keys.includes(key) && !(entry.floor && added < entry.floor);
    return Boolean(added) && added >= entry.seenAt.slice(0, 10);
  }
  const isNew = (row, entry) => isNewKey(row[0], row[1], entry);
  const unseen = (item, entry) => (Array.isArray(item?.c) ? item.c : []).filter(row => isNew(row, entry));
  // A baseline (followed before this feature, or while the feed was loading) becomes a
  // real "seen" mark once the feed for that id has been read.
  function captureBaselines(follow, items, now, revision, extraKeysFor, loaded) {
    let changed = false;
    for (const [id, entry] of Object.entries(follow || {})) {
      if (!entry.baseline || (loaded && !loaded.has(id))) continue;
      follow[id] = seenEntry(items.get(id), entry.seenAt || now, revision, extraKeysFor?.(id));
      changed = true;
    }
    return changed;
  }
  function summarize(savedIds, follow, items) {
    const perItem = [];
    let total = 0;
    for (const id of savedIds || []) {
      const item = items?.get(id);
      const rows = item ? unseen(item, follow[id]) : [];
      total += rows.length;
      perItem.push({id, rows, known: Boolean(item), count: item?.n || 0, kept: Array.isArray(item?.c) ? item.c.length : 0});
    }
    return {total, perItem};
  }
  // New case events on the case page, from the loaded data alone.
  function newEventIndexes(caseRecord, entry, sources, edition) {
    if (!entry || entry.baseline || !caseRecord) return [];
    const keys = caseEventKeys(caseRecord);
    return keys.map((key, i) => isNewKey(key, eventAdded(caseRecord.events[i], sources, edition), entry) ? i : -1).filter(i => i >= 0);
  }

  // --- loading ----------------------------------------------------------------------------
  function validShard(shard) {
    return shard && typeof shard === 'object' && shard.version === 1 && shard.items && typeof shard.items === 'object' && !Array.isArray(shard.items);
  }
  function validRow(row) {
    return Array.isArray(row) && row.length === 8 && KEY.test(row[0]) && DAY.test(row[1]) && typeof row[3] === 'string' && Object.prototype.hasOwnProperty.call(KIND_LABELS, row[3]) && typeof row[4] === 'string';
  }
  function createLoader(fetchImpl, base) {
    const dir = base || FEED_DIR;
    let indexPromise = null;
    const shards = new Map();
    const getJSON = url => fetchImpl(url, {credentials: 'same-origin', mode: 'same-origin', redirect: 'error'}).then(r => {
      if (!r.ok) throw new Error(url + ' unavailable');
      return r.json();
    });
    function index() {
      if (!indexPromise) indexPromise = getJSON(dir + 'index.json').then(value => {
        if (!value || value.version !== 1 || !Number.isInteger(value.shards) || value.shards < 1 || value.shards > 4096) throw new Error('invalid follow feed index');
        return value;
      }).catch(error => { indexPromise = null; throw error; });
      return indexPromise;
    }
    async function load(ids) {
      const meta = await index();
      const wanted = [...new Set((ids || []).map(id => shardOf(id, meta.shards)))].sort((a, b) => a - b);
      const items = new Map();
      await Promise.all(wanted.map(async n => {
        if (!shards.has(n)) {
          const name = dir + String(n).padStart(2, '0') + '.json';
          shards.set(n, getJSON(name).then(s => { if (!validShard(s)) throw new Error('invalid follow feed shard'); return s; })
            .catch(error => { shards.delete(n); throw error; }));
        }
        const shard = await shards.get(n);
        for (const id of ids) {
          const item = Object.prototype.hasOwnProperty.call(shard.items, id) ? shard.items[id] : null;
          if (item && shardOf(id, meta.shards) === n && Array.isArray(item.c)) items.set(id, {t: item.t, n: Number(item.n) || 0, c: item.c.filter(validRow)});
        }
      }));
      return {index: meta, items};
    }
    return {load};
  }

  // --- rendering (plain HTML strings; the caller passes esc/date helpers) ------------------
  const plural = (n, one, few, many) => {
    const t = n % 100, u = n % 10;
    return t >= 11 && t <= 14 ? many : u === 1 ? one : u >= 2 && u <= 4 ? few : many;
  };
  const countLabel = n => n + ' ' + plural(n, 'нова промена', 'нове промене', 'нових промена');
  function rowHTML(row, h, itemId) {
    const [, added, when, kind] = row;
    const resolved = h.resolveRow ? h.resolveRow(row, itemId) : null;
    const label = resolved?.label || row[4] || 'Запис без наслова';
    const url = resolved?.url ?? row[5];
    const publisher = resolved?.publisher ?? row[6];
    const href = resolved?.href || '';
    const context = resolved?.context ? `<span class="follow-row-context">${h.esc(resolved.context)}</span>` : '';
    const title = href ? `<a href="${h.esc(href)}">${h.esc(label)}</a>` : url ? `<a href="${h.esc(url)}" target="_blank" rel="noopener noreferrer">${h.esc(label)}<span class="sr-only"> (отвара се у новом прозору)</span></a>` : h.esc(label);
    const source = url && href ? ` · <a class="follow-row-source" href="${h.esc(url)}" target="_blank" rel="noopener noreferrer">${h.esc(publisher || 'извор')}<span class="sr-only"> (отвара се у новом прозору)</span></a>` : publisher ? ` · ${h.esc(publisher)}` : '';
    return `<li class="follow-row" data-follow-kind="${h.esc(kind)}"><div class="follow-row-meta"><span class="follow-kind">${h.esc(KIND_LABELS[kind] || kind)}</span> · <time datetime="${h.esc(when || added)}">${h.esc(when ? h.date(when) : 'датум није наведен')}</time>${source}</div>${context}<p>${title}</p></li>`;
  }
  function renderNews(state, h) {
    const ids = state.ids || [];
    if (!ids.length) return '';
    const head = `<div class="section-heading"><h2 id="follow-news-title">Шта је ново.</h2><span class="tiny">${state.ready ? h.esc(countLabel(state.summary.total).toUpperCase()) : ''}</span></div>`;
    const storageNote = state.storageAvailable ? '' : '<p class="scope-badge" role="note">Меморија прегледача није доступна: ознака „прегледано“ важи само док је страница отворена.</p>';
    const intro = `<p class="scope-badge">Промене у јавним подацима издања од ваше последње посете праћеним записима. Датум уз ставку је датум догађаја или објаве; податак о праћењу чува се само у овом прегледачу.</p>`;
    if (state.error) return `<section class="saved-section follow-news" aria-labelledby="follow-news-title" data-follow-news>${head}${intro}<p role="status">Подаци о променама нису доступни у овом издању. Праћени записи остају сачувани.</p></section>`;
    if (!state.ready) return `<section class="saved-section follow-news" aria-labelledby="follow-news-title" data-follow-news aria-busy="true">${head}${intro}<p role="status">Учитавамо промене за праћене записе…</p></section>`;
    const blocks = state.summary.perItem.map(({id, rows, known, count, kept}) => {
      const ref = h.resolveItem(id);
      if (!ref) return '';
      const entry = state.follow[id];
      const since = entry?.seenAt ? h.date(entry.seenAt.slice(0, 10)) : '';
      const sinceText = entry?.baseline ? 'праћење почиње сада' : since ? 'од ' + since : '';
      // Every kept row is new and the item has older ones: the reader may have missed more.
      const more = rows.length && rows.length === kept && count > kept;
      const shown = rows.slice(0, VISIBLE), rest = rows.slice(VISIBLE);
      const restHTML = rest.length ? `<details class="follow-more"><summary>Још ${rest.length} ${plural(rest.length, 'промена', 'промене', 'промена')}</summary><ol class="follow-rows">${rest.map(row => rowHTML(row, h, id)).join('')}</ol></details>` : '';
      const list = rows.length ? `<ol class="follow-rows">${shown.map(row => rowHTML(row, h, id)).join('')}</ol>${restHTML}${more ? `<p class="follow-empty">Наведене су само најновије промене (${kept}); старије погледајте на страници записа.</p>` : ''}` : `<p class="follow-empty">${known ? 'Нема нових промена од последње посете.' : 'За овај запис издање још нема праћене промене.'}</p>`;
      const button = rows.length ? `<button type="button" class="text-link" data-action="follow-seen" data-id="${h.esc(id)}" aria-label="Означи као прегледано: ${h.esc(ref.title)}">Означи као прегледано</button>` : '';
      return `<article class="follow-item${rows.length ? ' has-news' : ''}" data-follow-item="${h.esc(id)}"><header><h3><a href="${h.esc(ref.href)}">${h.esc(ref.title)}</a></h3><span class="follow-count${rows.length ? '' : ' zero'}" aria-label="${h.esc((more ? 'више од ' : '') + countLabel(rows.length))}">${rows.length}${more ? '+' : ''}</span><span class="tiny">${h.esc(ref.kind)}${sinceText ? ' · ' + h.esc(sinceText) : ''}</span>${button}</header>${list}</article>`;
    }).join('');
    const all = state.summary.total ? `<button type="button" class="button secondary" data-action="follow-seen-all">Означи све као прегледано</button>` : '';
    return `<section class="saved-section follow-news" aria-labelledby="follow-news-title" data-follow-news>${head}${intro}${storageNote}<div class="section-actions">${all}</div><div class="follow-items">${blocks}</div></section>`;
  }

  // --- Atom feeds per item (feeds/, scripts/build_item_feeds.py) ------------------------------
  // A reader subscribes in a news reader and is notified without visiting. The index lists
  // which items have a feed; only those get a link, so a link never points to a missing file.
  const ITEM_FEED_DIR = 'feeds/';
  const ITEM_FEED_ROUTES = ['slucaj', 'osoba', 'subjekt'];
  const ITEM_ID = /^[A-Za-z0-9][A-Za-z0-9._~-]{0,199}$/;
  const ITEM_FEED_LABEL = 'Претплати се (RSS/Atom)';
  function itemFeedIndex(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.version !== 1 || !ITEM_FEED_ROUTES.every(r => Array.isArray(raw[r])))
      throw new Error('invalid item feed index');
    const map = new Map();
    for (const route of ITEM_FEED_ROUTES) for (const id of raw[route]) if (typeof id === 'string' && ITEM_ID.test(id) && !map.has(id)) map.set(id, route);
    return map;
  }
  function loadItemFeedIndex(fetchImpl, base) {
    return fetchImpl((base || ITEM_FEED_DIR) + 'index.json', {credentials: 'same-origin', mode: 'same-origin', redirect: 'error'})
      .then(r => { if (!r.ok) throw new Error('item feed index unavailable'); return r.json(); })
      .then(itemFeedIndex);
  }
  function itemFeedPath(index, id) {
    const route = index && typeof index.get === 'function' ? index.get(id) : '';
    return route && ITEM_FEED_ROUTES.includes(route) && ITEM_ID.test(id) ? ITEM_FEED_DIR + route + '/' + id + '.xml' : '';
  }
  function itemFeedLinkHTML(path, h, name) {
    if (!path) return '';
    const label = name ? ITEM_FEED_LABEL + ': ' + name : ITEM_FEED_LABEL;
    return `<a class="item-feed-link" data-item-feed href="${h.esc(path)}" type="application/atom+xml" aria-label="${h.esc(label)}" title="Адреса за читач вести: копирајте је у свој читач и он ће вам јављати нове промене.">${h.esc(ITEM_FEED_LABEL)}</a>`;
  }
  // The short explainer on #/radni-sto, with the feeds of the followed items that have one.
  function renderItemFeedHelp(state, h) {
    const rows = (state.ids || []).map(id => {
      const path = state.ready ? itemFeedPath(state.index, id) : '';
      const ref = path ? h.resolveItem(id) : null;
      return ref ? `<li><a href="${h.esc(ref.href)}">${h.esc(ref.title)}</a> · <a class="item-feed-link" data-item-feed href="${h.esc(path)}" type="application/atom+xml" aria-label="${h.esc(ITEM_FEED_LABEL + ': ' + ref.title)}">RSS/Atom</a></li>` : '';
    }).filter(Boolean);
    const list = rows.length ? `<ul class="item-feed-list">${rows.join('')}</ul>` : '';
    return `<section class="saved-section item-feed-help" aria-labelledby="item-feed-help-title" data-item-feed-help><div class="section-heading"><h2 id="item-feed-help-title">Пратите у читачу вести.</h2><span class="tiny">RSS / ATOM</span></div><p>Не морате да отварате Досије да бисте сазнали шта је ново. Предмети и профили са праћеним променама имају свој канал вести (RSS/Atom): на страници записа копирајте везу „${h.esc(ITEM_FEED_LABEL)}“ у читач вести (на пример Feedly, Inoreader, NetNewsWire или Thunderbird), и он ће вам јављати нове догађаје, изворе, функције и наслове из архиве. Канал садржи само наслове, датуме, медије и везе који су већ јавни на сајту; за претплату није потребан налог.</p>${list}</section>`;
  }

  root.DOSIJE_FOLLOW = Object.freeze({
    FEED_DIR, KIND_LABELS, fnv, keyed, caseEventKeys, isoDay, eventAdded, shardOf,
    validEntry, normalizeFollow, ensureEntries, seenEntry, isNew, isNewKey, unseen,
    captureBaselines, summarize, newEventIndexes, createLoader, renderNews, countLabel,
    ITEM_FEED_DIR, ITEM_FEED_LABEL, itemFeedIndex, loadItemFeedIndex, itemFeedPath, itemFeedLinkHTML, renderItemFeedHelp
  });
})(typeof window !== 'undefined' ? window : globalThis);
