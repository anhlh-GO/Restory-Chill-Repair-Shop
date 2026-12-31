// Only measure fixed-size labels after layout. Transient transforms from
// popup entrances and page turns must not change their final font size.
const labels = [
  '.dialog-copy',
  '.rs-content',
  '.caption',
  '.intro-name',
  '.intro-story',
  '.win-name',
  '.win-pay',
  '.task-title',
  '.fine',
  '.bundle-title',
  '.discount',
  '.coin-label',
  '.option-name',
  '.test-levels',
  '.invoice-device',
  '.invoice-net',
  '.invoice-total',
  '.stock-name',
  '.unit-price',
  '.tray-label',
  '.ticket-heading',
  '.notice',
  '.revive-note',
  '.headline',
  '.counter-note',
  '.basket-total > .box',
  '.star-requirement',
].join(',');

export function fitJournalText(root: HTMLElement) {
  if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return;
  const pending = new Set<HTMLElement>();
  let frame = 0;
  function flush() {
    frame = 0;
    const fields = Array.from(pending).filter((el) => el.isConnected && el.textContent);
    pending.clear();
    for (const el of fields) el.style.removeProperty('font-size');
    let active = fields.filter((el) => el.clientWidth && el.clientHeight);
    // Batch reads before writes to avoid repeated layout with a long shop list.
    for (let pass = 0; active.length && pass < 6; pass++) {
      active = active.filter(
        (el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
      );
      const sizes = active.map((el) => parseFloat(getComputedStyle(el).fontSize));
      active.forEach((el, i) => (el.style.fontSize = sizes[i] * 0.92 + 'px'));
    }
  }
  const add = (el: HTMLElement) => {
    if (el.matches(labels)) pending.add(el);
    el.querySelectorAll<HTMLElement>(labels).forEach((field) => pending.add(field));
    if (pending.size && !frame) frame = requestAnimationFrame(flush);
  };
  new ResizeObserver(() => add(root)).observe(root);
  new MutationObserver((changes) => {
    for (const change of changes) {
      for (const node of change.addedNodes) {
        if (node instanceof HTMLElement) add(node);
        else if (node.nodeType === 3 && change.target instanceof HTMLElement && change.target.matches(labels))
          add(change.target);
        else if (node.nodeType === 3 && change.target instanceof HTMLElement && change.target.parentElement?.matches('.rs-content'))
          add(change.target.parentElement);
      }
    }
  }).observe(root, { childList: true, subtree: true });
  document.fonts?.addEventListener('loadingdone', () => add(root));
}
