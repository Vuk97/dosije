/* While the election silence lasts, the case about the presidential candidacies opens the page on how to vote.
   Same window as izbori-27.js; a second round needs the same change in both files. */
(() => {
  'use strict';
  const FROM = Date.parse('2026-12-25T00:00:00+01:00'), TO = Date.parse('2026-12-27T20:00:00+01:00');
  const CASE = /(?:#\/|\/share\/)slucaj\/izbori-za-predsednika-republike-2026(?![a-z0-9-])/;
  const home = document.currentScript ? document.currentScript.src.replace(/izborna-tisina\.js.*$/, '') : '';
  function check() {
    const now = Date.now();
    if (now >= FROM && now < TO && CASE.test(location.href)) location.replace(home + 'izbori-27.html');
  }
  addEventListener('hashchange', check, true);
  check();
})();
