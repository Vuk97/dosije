/* When a portrait or logo from an outside site cannot load (moved, blocked or offline),
   show the person's or organisation's initials instead of a broken-image icon. */
(() => {
  'use strict';
  const initials = text => String(text || '').replace(/[^\p{L}\s-]/gu, ' ').trim().split(/\s+/).filter(Boolean)
    .slice(0, 2).map(word => word[0].toLocaleUpperCase('sr-RS')).join('') || '•';
  const nameFor = img => img.dataset.name || img.getAttribute('alt') || img.title
    || img.closest('[data-name],[aria-label]')?.getAttribute('data-name') || img.closest('[aria-label]')?.getAttribute('aria-label')
    || img.parentElement?.textContent || '';
  const placeholder = label => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#2f5a4b"/>` +
    `<text x="50" y="50" dy=".35em" text-anchor="middle" font-family="system-ui,sans-serif" font-size="38" font-weight="700" fill="#e6f0e1">${label.replace(/[<&>]/g, '')}</text></svg>`);
  document.addEventListener('error', event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || img.dataset.fallback) return;
    img.dataset.fallback = 'initials';
    img.removeAttribute('srcset');
    img.src = placeholder(initials(nameFor(img)));
  }, true);
})();
