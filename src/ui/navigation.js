const items = [
  { id: 'terminal', label: '网页终端', sub: 'SYSTEM TERMINAL', icon: '⌘', key: '01' },
  { id: 'levels', label: '后室层级档案', sub: 'LEVEL ARCHIVE', icon: '▦', key: '02' },
  { id: 'evidence', label: '线索档案', sub: 'EVIDENCE FILES', icon: '▤', key: '03' },
  { id: 'souvenirs', label: '纪念品收藏', sub: 'SOUVENIRS', icon: '✳', key: '04' },
  { id: 'universes', label: '宇宙信息档案', sub: 'UNIVERSE SIGNALS', icon: '⌁', key: '05' },
];

const buttonMarkup = (item, mobile = false) => `<button class="nav-item${mobile ? ' mobile-nav-item' : ''}" data-nav="${item.id}" type="button" aria-label="${item.label}" aria-current="${item.id === 'terminal' ? 'page' : 'false'}">
  <span class="nav-icon" aria-hidden="true">${item.icon}</span><span class="nav-label">${item.label}</span>${mobile ? '' : `<span class="nav-key">${item.key}</span>`}
</button>`;

export function mountNavigation({ onSelect }) {
  const nav = document.querySelector('#primary-nav');
  nav.innerHTML = items.map((item) => buttonMarkup(item)).join('');

  nav.querySelectorAll('[data-nav]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.nav;
      document.querySelectorAll('.nav-item').forEach((candidate) => candidate.setAttribute('aria-current', String(candidate.dataset.nav === id)));
      document.body.classList.remove('nav-open');
      const drawer = document.querySelector('#navigation-drawer');
      drawer.inert = true;
      drawer.setAttribute('aria-hidden', 'true');
      document.querySelector('#nav-trigger').setAttribute('aria-expanded', 'false');
      onSelect(id);
    });
  });

}
