(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const kindLabels = {people: 'ЉУДИ У БАЗИ', entities: 'ИНСТИТУЦИЈЕ И ОРГАНИЗАЦИЈЕ'};
  const classFor = type => ({
    person: 'person', institution: 'institution', company: 'company', media: 'media',
    party: 'party', platform: 'platform', organization: 'organization',
    electoral_list: 'party', parliamentary_group: 'party'
  })[type] || 'unknown';

  const styles = `.directory-scene{margin:1.5rem 0 2rem;padding:clamp(1.2rem,3vw,2.5rem);color:#eff0df;background:radial-gradient(ellipse at 15% 0%,#35544b,#142b2d 70%);border:1px solid #58766b}.directory-scene-heading{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2rem;align-items:end}.directory-scene-heading>div:first-child>span{color:#acd9b5;font-size:.68rem;font-weight:800;letter-spacing:.13em}.directory-scene-heading h2{max-width:20ch;margin:.65rem 0;font:800 clamp(1.8rem,3.2vw,3rem)/1.06 system-ui,sans-serif;letter-spacing:-.035em}.directory-scene-heading p{max-width:58ch;color:#cedccd;font-size:.9rem;line-height:1.5}.directory-scene-count{display:grid;min-width:150px;padding:0 0 .5rem 1rem;border-left:2px solid #efbd70}.directory-scene-count strong{color:#efbd70;font:800 2.2rem/1 system-ui,sans-serif}.directory-scene-count span,.directory-scene-count small{margin-top:.4rem;color:#d3e2d3;font-size:.7rem}.directory-scene-context{display:flex;justify-content:space-between;gap:1rem;margin:1.5rem 0 .8rem;padding:.7rem 0;border-top:1px solid #607b6e;border-bottom:1px solid #607b6e;color:#c5dcc9;font-size:.68rem;font-weight:700;letter-spacing:.07em}.directory-board{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.65rem}.directory-board:before{content:'';position:absolute;z-index:0;top:0;bottom:0;left:50%;width:1px;background:#67847655;pointer-events:none}.directory-unit{position:relative;z-index:1;min-width:0;background:#152f30;border:1px solid #628276;box-shadow:0 5px 13px #07181766;animation:directory-enter .2s both;animation-delay:calc(var(--unit-order)*12ms)}.directory-unit:hover{border-color:#f0c77d;transform:translateY(-2px)}.directory-unit-link{display:flex;align-items:center;gap:.75rem;min-height:82px;padding:.7rem;color:inherit;text-decoration:none}.directory-emblem{display:grid;width:42px;height:42px;flex:none;place-items:center;border:1px solid #afd6b4;background:#34534a;color:#eef0dc;border-radius:4px}.directory-emblem.person{border-radius:50%;font-weight:800}.directory-emblem svg{width:26px;height:26px}.directory-emblem.company{background:#504536;border-color:#d6b277}.directory-emblem.media{background:#284958;border-color:#a9d4dc}.directory-emblem.party{background:#574139;border-color:#e0b38c}.directory-emblem.unknown{border-style:dashed}.directory-unit-copy{display:grid;gap:.2rem;min-width:0}.directory-unit-copy small{color:#aedabb;font-size:.58rem;font-weight:800;letter-spacing:.11em}.directory-unit-copy strong{overflow-wrap:anywhere;font-size:.86rem;line-height:1.25}.directory-unit-copy>span{overflow:hidden;color:#c0d3c3;font-size:.69rem;line-height:1.35;text-overflow:ellipsis;white-space:nowrap}.directory-unit-open{margin-left:auto;color:#efbd70}.directory-unit-context{border-top:1px solid #48695b;padding:.55rem .75rem}.directory-unit-context summary{color:#d5c48e;cursor:pointer;font-size:.61rem;font-weight:800;letter-spacing:.1em;list-style:none}.directory-unit-context summary::-webkit-details-marker{display:none}.directory-unit-context summary:after{content:' +';color:#efbd70}.directory-unit-context[open] summary:after{content:' −'}.directory-unit-context p,.directory-unit-context li{color:#d1ddcf;font-size:.72rem;line-height:1.5}.directory-unit-context ul{padding-left:1.1rem}.directory-unit-context>a{color:#b5e4be;font-size:.74rem;text-decoration:underline}.directory-empty{grid-column:1/-1;display:grid;gap:.5rem;padding:1.5rem;border:1px dashed #8aab96}.directory-empty span{color:#d0dfd0;font-size:.8rem}.directory-scene-note{margin:1rem 0 0;color:#b9cdbb;font-size:.7rem;line-height:1.5}.directory-scene :focus-visible{outline:3px solid #ffd383;outline-offset:3px}@keyframes directory-enter{from{opacity:.55;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}@media(max-width:850px){.directory-board{grid-template-columns:repeat(2,minmax(0,1fr))}.directory-board:before{left:50%}}@media(max-width:570px){.directory-scene-heading{grid-template-columns:1fr auto;gap:.8rem}.directory-scene-count{min-width:auto}.directory-scene-count strong{font-size:1.5rem}.directory-board{grid-template-columns:1fr}.directory-board:before{left:1rem}.directory-scene-context{flex-direction:column;gap:.4rem}}@media(prefers-reduced-motion:reduce){.directory-unit{animation:none}.directory-unit:hover{transform:none}}`;
  if (typeof document !== 'undefined' && document.head?.append && !document.getElementById('directory-scene-style')) {
    const style = document.createElement('style');
    style.id = 'directory-scene-style';
    style.textContent = styles + `.directory-board{grid-template-columns:1fr 1fr}.directory-board:before{display:none}.directory-unit{box-shadow:none;animation:none}.directory-unit-link{min-height:68px}.directory-emblem{overflow:hidden}.directory-emblem img{width:100%;height:100%;object-fit:cover}.directory-unit-context{padding:.4rem .75rem}@media(max-width:700px){.directory-board{grid-template-columns:1fr}}`;
    document.head.append(style);
  }

  function render({kind, items, total, page, pageSize, query = '', filter = 'all'}) {
    if (!['people', 'entities'].includes(kind) || !Array.isArray(items)) {
      throw new TypeError('Directory needs a supported kind and a bounded list of items.');
    }
    const size = Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 60;
    if (items.length > size) throw new RangeError('Directory items exceed the requested page size.');
    const count = Number.isSafeInteger(total) && total >= 0 ? total : items.length;
    const pageNumber = Number.isSafeInteger(page) && page >= 0 ? page + 1 : 1;
    const rows = items.map((item, index) => {
      const href = typeof item.href === 'string' && item.href.startsWith('#/') ? item.href : '#/';
      const roles = Array.isArray(item.roles) ? item.roles.filter(Boolean).slice(0, 3) : [];
      const relations = Array.isArray(item.relations) ? item.relations.filter(Boolean).slice(0, 4) : [];
      const evidence = (Array.isArray(item.evidence) ? item.evidence : []).map(source => {
        try { const link = new URL(source.url); return link.protocol === 'https:' && !link.username && !link.password ? `<a href="${escape(link.href)}" target="_blank" rel="noopener noreferrer">${escape(source.title || 'Извор')} ↗</a>` : ''; } catch { return ''; }
      }).filter(Boolean).join(' ');
      const summary = [
        `${Number(item.relationCount) || 0} записа о везама`,
        `${Number(item.caseCount) || 0} повезаних предмета`,
        item.sourceCountUnresolved === true ? `Разрешено ${Number(item.sourceCount) || 0} упутница; укупан број извора није утврђен` : `${Number(item.sourceCount) || 0} повезаних извора`
      ].join(' · ');
      let image = typeof item.image === 'string' && /^assets\/[\w./-]+$/.test(item.image) && !item.image.includes('..') ? item.image : '';
      if (!image && typeof item.image === 'string') {
        try { const candidate = new URL(item.image); if (candidate.protocol === 'https:' && !candidate.username && !candidate.password) image = candidate.href; } catch {}
      }
      const initials = String(item.name || '?').split(/\s+/).slice(0, 2).map(word => word[0]).join('');
      const icon = image ? `<span class="directory-emblem ${classFor(item.type)}" data-image-fallback="${escape(initials)}" aria-hidden="true"><img src="${escape(image)}" alt=""></span>` : item.type === 'person'
        ? `<span class="directory-emblem person" aria-hidden="true">${escape(String(item.name || '?').split(/\s+/).slice(0, 2).map(word => word[0]).join(''))}</span>`
        : `<span class="directory-emblem ${classFor(item.type)}" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11 16 4l12 7v2H4zm3 3v8m6-8v8m6-8v8m6-8v8M3 25h26M5 28h22"/></svg></span>`;
      return `<article class="directory-unit" style="--unit-order:${index}">
        <a class="directory-unit-link" href="${escape(href)}" aria-label="Отвори профил: ${escape(item.name || 'Име није наведено')}">
          ${icon}<span class="directory-unit-copy"><small>${escape(item.typeLabel || 'ВРСТА НИЈЕ РАЗВРСТАНА')}</small>
          <strong>${escape(item.name || 'Име није наведено')}</strong><span>${escape(item.role || 'Јавна улога није наведена')}</span></span>
          <span class="directory-unit-open" aria-hidden="true">↗</span>
        </a>
        <details class="directory-unit-context"><summary>Везе, предмети и извори</summary>
          <p>${escape(summary)}</p>
          ${item.organizationCategories?.length ? `<p><strong>Тематска улога по називу:</strong></p><p>${item.organizationCategories.map(escape).join(' · ')}</p><p>Ово је предлог за навигацију из назива у запису, не независна потврда делатности.</p>` : item.organizationClassificationStatus === 'UNCLASSIFIED' ? '<p>Улога установе није разврстана. Назив не даје довољан траг.</p>' : ''}
          ${roles.length ? `<p><strong>Категорије функција:</strong> ${roles.map(escape).join(' · ')}</p>` : '<p>Разврстана категорија функције није наведена.</p>'}
          ${item.incomeRoles?.entries?.length ? `<p><strong>Назив у пријави прихода:</strong> ${item.incomeRoles.entries.slice(0,3).map(entry=>escape(entry.roleDisplay)).join(' · ')}. То није потврда именовања или тренутног мандата.</p>` : ''}
          ${relations.length ? `<ul>${relations.map(label => `<li>${escape(label)}</li>`).join('')}</ul>` : '<p>Описане везе нису приложене овом прегледу.</p>'}
          ${evidence ? `<p>Извори изабраних веза: ${evidence}</p>` : ''}${item.evidenceUnresolved === true ? '<p class="directory-scope-note">Део референци изабраних веза није приказан јер идентитет извора или списак референци није једнозначно разрешен. То није доказ да извор не постоји.</p>' : ''}
          <a href="${escape(href)}">Отвори профил и прегледај изворе</a>
        </details>
      </article>`;
    }).join('');
    const queryLabel = String(query || '').trim();
    const filterLabel = String(filter || 'all').replace(/^role:/, '');
    return `<section class="directory-scene" aria-label="${kindLabels[kind]}">
      <div class="directory-scene-heading"><div><span>РЕГИСТАР АКТЕРА / ${kindLabels[kind]}</span>
        <h2>${kind === 'people' ? 'Ко је на терену?' : 'Које установе и организације се појављују?'}</h2>
        <p>Изабери субјект да отвориш профил. Овде су приказани само резултати твоје претраге и изабране врсте.</p></div>
        <div class="directory-scene-count"><strong>${count.toLocaleString('sr-RS')}</strong><span>резултата у овом избору</span><small>страница ${pageNumber} · до ${size} приказа</small></div>
      </div>
      <div class="directory-scene-context" aria-live="polite"><span>${queryLabel ? `ПРЕТРАГА: ${escape(queryLabel)}` : 'СВИ УНЕТИ НАЗИВИ'}</span><span>${filterLabel === 'all' ? 'Све категорије' : `Изабрана категорија: ${escape(filterLabel)}`}</span></div>
      <div class="directory-board">${rows || `<div class="directory-empty"><strong>Нема субјеката у овом избору.</strong><span>Промени појам претраге или уклони филтер изнад.</span></div>`}</div>
      <p class="directory-scene-note">Број записа описује попуњеност базе, не утицај или кривицу. Име, функција и веза воде до засебног профила и његових извора.</p>
    </section>`;
  }

  window.DOSIJE_DIRECTORY_SCENE = Object.freeze({render});
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('error', event => {
    const image = event.target;
    if (image?.tagName === 'IMG' && image.parentElement?.hasAttribute('data-image-fallback')) {
      image.parentElement.textContent = image.parentElement.getAttribute('data-image-fallback') || '?';
    }
  }, true);
})();
