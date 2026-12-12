/* Opt-in text-only citation brief. Does not send, persist, or download anything. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DosijeTrailBriefUI = factory();
}(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function mount(container, {buildBrief, navigator: navigatorOverride} = {}) {
    if (!container?.ownerDocument || typeof buildBrief !== 'function') throw new TypeError('A container and synchronous brief builder are required');
    const doc = container.ownerDocument;
    const clipboard = () => (navigatorOverride ?? doc.defaultView?.navigator)?.clipboard;
    const create = (tag, text) => {
      const node = doc.createElement(tag);
      if (text) node.textContent = text;
      return node;
    };
    const panel = create('details');
    panel.className = 'trail-brief';
    const summary = create('summary', 'Прикажи белешку са изворима');
    const description = create('p', 'Текст је за ручну проверу и цитирање. Редослед у трагу не доказује везу између записа.');
    const label = create('label', 'Белешка за цитирање');
    const input = create('textarea');
    input.readOnly = true;
    input.rows = 10;
    input.spellcheck = false;
    label.append(input);
    const copy = create('button', 'Копирај текст');
    copy.type = 'button';
    const status = create('p');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    panel.append(summary, description, label, copy, status);
    container.append(panel);
    let generation = 0, copying = false, disposed = false, selected = '';

    function refresh() {
      generation++;
      copying = false;
      selected = '';
      copy.removeAttribute('aria-disabled');
      input.value = '';
      label.hidden = true;
      copy.hidden = true;
      status.textContent = '';
      if (disposed || !panel.open) return;
      try {
        const result = buildBrief();
        const text = typeof result === 'string' ? result : result?.text;
        if (typeof text !== 'string' || !text.trim()) throw new Error('Brief unavailable');
        selected = text;
        input.value = selected;
        label.hidden = false;
        copy.hidden = false;
      } catch {
        status.textContent = 'Белешка са изворима није доступна за овај траг.';
      }
    }
    function manual(restoreSelection) {
      if (restoreSelection) {
        try {
          input.focus();
          input.select();
          input.setSelectionRange(0, input.value.length);
        } catch { /* The field is still visible, including on mobile. */ }
      }
      status.textContent = 'Текст није аутоматски копиран. Копирајте га из поља.';
    }
    async function onCopy() {
      if (!panel.open || !selected || copying || disposed) return;
      copying = true;
      copy.setAttribute('aria-disabled', 'true');
      const attempt = generation, text = selected;
      const focusStartedOnBody = doc.activeElement === doc.body;
      try {
        const device = clipboard();
        if (typeof device?.writeText !== 'function') throw new Error('Clipboard unavailable');
        await device.writeText(text);
        if (!disposed && panel.open && attempt === generation) status.textContent = 'Текст је копиран.';
      } catch {
        if (!disposed && panel.open && attempt === generation) {
          // Some touch browsers do not focus the activated button. Select in
          // that case only when no other element has received focus meanwhile.
          manual(doc.activeElement === copy || (focusStartedOnBody && doc.activeElement === doc.body));
        }
      } finally {
        if (attempt === generation) {
          copying = false;
          copy.removeAttribute('aria-disabled');
        }
      }
    }
    panel.addEventListener('toggle', refresh);
    copy.addEventListener('click', onCopy);
    refresh();
    return Object.freeze({
      refresh,
      open(){
        if(disposed)return false;
        panel.open=true;
        summary.focus();
        return true;
      },
      dispose() {
        disposed = true;
        refresh();
        panel.removeEventListener('toggle', refresh);
        copy.removeEventListener('click', onCopy);
        panel.remove();
      }
    });
  }
  return Object.freeze({mount});
}));
