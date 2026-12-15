const symbols = {
  terminal: '⌘', chair: '⌖', cabinet: '▤', notice: '▧', door: '↗', switch: '◉', supplies: '▱',
};

export function createInteractionSystem({ onOpenDetail = () => {} } = {}) {
  const card = document.querySelector('#inspect-card');
  const title = document.querySelector('#inspect-title');
  const description = document.querySelector('#inspect-description');
  const index = document.querySelector('#inspect-index');
  const symbol = document.querySelector('#inspect-symbol');

  const inspect = (item) => {
    if (document.body.classList.contains('in-backrooms')) return;
    const data = typeof item === 'string' ? null : item;
    const catalog = data ? null : window.__labItems?.[item];
    const result = data ?? catalog;
    if (!result) return;
    if (['terminal', 'notice', 'cabinet'].includes(result.id)) {
      onOpenDetail(result);
      return;
    }
    title.textContent = result.label;
    description.textContent = result.description;
    symbol.textContent = symbols[result.id] ?? '⌕';
    index.textContent = `LAB / ${String((window.__inspectCount = (window.__inspectCount ?? 0) + 1)).padStart(2, '0')}`;
    card.classList.add('is-visible');
    document.querySelector('#terminal-preview-text').textContent = `${result.label} — 已记录`;
    window.dispatchEvent(new CustomEvent('archive:inspect', { detail: result }));
  };

  window.addEventListener('lab:inspect', (event) => inspect(event.detail));
  return { inspect };
}
