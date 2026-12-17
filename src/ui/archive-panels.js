import { renderWatermark } from './watermark.js';
import { getKnownRoutes,hasFieldLoop } from '../systems/game-state.js';
import { getTimePeriod, hasMemoryPage, readDrownedInterleaf } from '../systems/game-state.js';
import { exits,destination } from '../systems/routes.js';
import { addEvidence, addItem, classifyUniverseSignal, findEvidence, findItem, getEvidence, getInventory, getLevelRecords, getMemoryPages, getSouvenirCatalog, getSouvenirs, getUniverseSignals, hasEvidence, hasSouvenir, markLevelCompleted, markLevelVisited } from '../systems/game-state.js';

const panelData = {
    terminal: {
    code: 'SYS / 01', eyebrow: '网页终端', title: '未知服务器',
    body: `<div class="terminal-window"><div class="window-bar"><span>NULL ARCHIVE / RESEARCH TERMINAL</span><span class="window-controls">—　□　×</span></div><div class="terminal-shell"><aside class="terminal-rail"><span class="eyebrow">CONNECTION</span><b><i class="live-dot"></i> UNKNOWN SERVER</b><span>SESSION / 001</span><span>ACCESS / LOCAL</span><span>STATUS / UNSTABLE</span><div class="terminal-rail-rule"></div><span class="eyebrow">ARCHIVE</span><span>SYS LOG</span><span>FILES / CLUES<br>ROUTES / EXITS</span></aside><div class="terminal-screen"><div class="terminal-screen-head"><span>REMOTE CONSOLE</span><span>LINK 01 <i class="signal"><i></i><i></i><i></i></i></span></div><div class="terminal-lines"><p><span>›</span> 正在连接未知服务器…</p><p><span>›</span> 欢迎，迷失的科学家。</p><p><span>›</span> 你是否还记得一切？</p><p class="terminal-cursor">› <i></i></p></div><form class="terminal-input-row" id="terminal-form" autocomplete="off"><label for="terminal-input">›</label><input id="terminal-input" name="command" type="text" inputmode="text" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="输入终端指令" placeholder="输入指令"><button type="submit">执行</button></form>
      <div class="terminal-shortcuts" role="group" aria-label="快捷查询">
        <button type="submit" form="terminal-form" data-command="guide">下一步 <span>GUIDE</span></button>
        <button type="submit" form="terminal-form" data-command="help">指令表 <span>HELP</span></button>
      </div>
      <div class="terminal-feedback" id="terminal-feedback" aria-live="polite"></div><button class="souvenir-clue" type="button" data-souvenir-pickup="headphones">终端底座后有一段多出来的线缆 · 检查</button><div class="terminal-screen-foot"><span>当前会话为游戏内模拟</span><span>UTF-8　·　LOCAL</span></div></div></div><div class="terminal-statusbar"><span><i class="live-dot"></i> 连接未验证</span><span>模拟终端　/　不连接本机命令行</span></div></div>`,
  },
  levels: {
    code: 'ARCHIVE / 02', eyebrow: '后室层级档案', title: '尚未记录',
    body: `<div id="level-record-list"></div>`,
  },
  evidence: {
    code: 'FILES / 03', eyebrow: '线索档案', title: '线索记录',
    body: `<div class="archive-record-layout"><div class="archive-record-list" id="evidence-list"></div><article class="archive-record-detail" id="evidence-detail"></article></div>`,
  },
  souvenirs: {
    code: 'COLLECTION / 04', eyebrow: '纪念品收藏', title: '特殊收藏',
    body: `<section class="souvenir-archive"><div class="souvenir-summary"><span class="eyebrow">RECOVERED OBJECTS</span><strong id="souvenir-count">00 / 13</strong><p>点击实验室、终端和档案页面里藏着的特殊物件，将它们收进收藏。</p></div><div class="collection-grid" id="souvenir-grid"></div><article class="souvenir-detail" id="souvenir-detail"><span class="eyebrow">COLLECTION NOTE</span><b>选择已发现的纪念品查看记录</b></article></section>`,
  },
  universes: {
    code: 'SIGNALS / 05', eyebrow: '宇宙信息档案', title: '未知来源的回声',
    body: `<section class="universe-archive"><div class="universe-summary"><span class="eyebrow">RECEIVED SIGNALS</span><strong id="universe-count">00 / 04</strong><p>收到的信息暂时都标记为 UNKNOWN SOURCE。结合线索判断来源；判断可以随时修改。</p></div><div class="universe-signal-list" id="universe-signal-list"></div></section>`,
  },
  inventory: {
    code: 'ITEMS / 05', eyebrow: '背包', title: '随身物品',
    body: `<div class="inventory-board"><div class="inventory-summary"><span class="eyebrow">CARRYING ITEMS</span><strong id="inventory-count">00</strong><span>已收集物品</span></div><div class="archive-record-layout"><div class="archive-record-list" id="inventory-list"></div><article class="archive-record-detail" id="inventory-detail"></article></div></div>`,
  },
  profile: {
    code: 'PROFILE / 06', eyebrow: '角色资料', title: '迷失的科学家',
    body: `<div class="profile-sheet"><div class="profile-mark">?</div><div class="profile-fields"><div><span>身份</span><b>科学家</b></div><div><span>记忆</span><b>已失去</b></div><div><span>当前区域</span><b>实验室</b></div><div><span>个人资料</span><b>尚未确认</b></div></div></div><p class="panel-note">随着探索推进，已确认的资料会记录在这里。</p><button class="souvenir-clue" type="button" data-souvenir-pickup="handCream">资料卡夹层有硬物顶住纸页 · 检查</button>`,
  },
  memory: {
    code: 'MEMORY / 07', eyebrow: '记忆之书', title: '残缺的记忆',
    body: `<div class="memory-book-status"><span class="eyebrow">PAGES RESTORED</span><strong id="memory-page-count">00 / 03</strong><span>已归位纸页</span></div><div class="memory-page-list" id="memory-page-list"></div><div class="memory-interleaf" id="memory-interleaf"></div>`,
  },
};

const investigationViews = {
  terminal: {
    code: 'LAB / TERMINAL', eyebrow: '现场调查 · 电脑终端', title: '远程终端',
    body: panelData.terminal.body,
  },
  notice: {
    code: 'LAB / BOARD', eyebrow: '现场调查 · 公告板', title: '公告板记录',
    body: `<div class="notice-closeup"><div class="notice-tools"><span>纸页 02</span><span>纸页 01</span><span>拖夹 02</span><span>拖夹 01</span></div><div class="notice-sheet-grid"><button class="notice-sheet" data-note="01" aria-label="查看公告板纸页 01"><span class="sheet-number">01</span><i></i><i></i><i></i><i class="short"></i></button><button class="notice-sheet" data-note="02" aria-label="查看公告板纸页 02"><span class="sheet-number">02</span><i></i><i></i><i class="short"></i><i></i></button></div><div class="notice-focus" id="notice-focus"><span class="eyebrow">DOCUMENT DETAIL</span><b>选择一张纸页以放大查看</b><div class="focus-lines"><i></i><i></i><i></i><i></i></div></div></div>`,
  },
  cabinet: {
    code: 'LAB / CABINET', eyebrow: '现场调查 · 实验柜', title: '金属档案柜',
    body: `<div class="cabinet-investigation"><div class="cabinet-sim">${[1, 2, 3].map((n) => {
      const contents = {
        1: ['实验室门禁卡', '可在背包查看物品说明'],
        2: ['空白样本瓶', '密封玻璃容器'],
        3: ['抽屉盘点条', '已归档至线索档案'],
      }[n];
      return `<button class="cabinet-drawer" data-drawer="${n}" aria-expanded="false" aria-label="打开第 ${n} 层抽屉"><span class="cabinet-drawer-label">抽屉 0${n}</span><span class="cabinet-drawer-front"><i></i><b></b></span><span class="cabinet-drawer-inside"><b>${contents[0]}</b><small>${contents[1]}</small></span></button>`;
    }).join('')}</div><div class="cabinet-status" id="cabinet-status"><span class="eyebrow">DRAWER STATUS</span><b>选择一层抽屉进行调查</b><p>打开抽屉后，发现的物品会放进背包。</p></div></div>`,
  },
};

export function createArchivePanels() {
  const panel = document.querySelector('#system-panel');
  const backdrop = document.querySelector('#panel-backdrop');
  const content = document.querySelector('#panel-content');
  const navTrigger = document.querySelector('#nav-trigger');
  const panelNavTrigger = document.querySelector('#panel-nav');
  const navigationDrawer = document.querySelector('#navigation-drawer');
  const profileTrigger = document.querySelector('#profile-trigger');
  const memoryTrigger = document.querySelector('#memory-trigger');
  let active = false;
  let activeSection = null;
  let inBackrooms = false;
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const pruneCollectedSouvenirPickups = (root = content) => {
    root.querySelectorAll('[data-souvenir-pickup]').forEach((pickup) => {
      if (hasSouvenir(pickup.dataset.souvenirPickup)) pickup.remove();
    });
  };

  const renderInventory = () => {
    const list = content.querySelector('#inventory-list');
    const detail = content.querySelector('#inventory-detail');
    const count = content.querySelector('#inventory-count');
    if (!list || !detail || !count) return;
    const items = getInventory();
    count.textContent = String(items.length).padStart(2, '0');
    if (!items.length) {
      list.innerHTML = `<div class="archive-empty-note"><span class="empty-glyph">▣</span><span class="eyebrow">INVENTORY EMPTY</span><p>调查实验室并打开实验柜，收集到的物品会放在这里。</p></div>`;
      detail.innerHTML = `<span class="eyebrow">ITEM DETAIL</span><b>尚无物品</b><p>发现物品后，可以查看它的来源和用途。</p>`;
      return;
    }
    list.innerHTML = items.map((item, index) => `<button class="archive-record-item${index === 0 ? ' is-selected' : ''}" type="button" data-inventory-item="${escapeHtml(item.id)}"><span class="archive-record-index">${String(index + 1).padStart(2, '0')}</span><span><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.category)}</small></span><i>›</i></button>`).join('');
    showInventoryItem(items[0].id);
  };

  const showInventoryItem = (id) => {
    const item = findItem(id);
    const detail = content.querySelector('#inventory-detail');
    if (!item || !detail) return;
    content.querySelectorAll('[data-inventory-item]').forEach((button) => {
      const selected = button.dataset.inventoryItem === id;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    detail.innerHTML = `<span class="eyebrow">${escapeHtml(item.category)} / ITEM DETAIL</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description)}</p><dl><div><dt>发现位置</dt><dd>${escapeHtml(item.source)}</dd></div><div><dt>可能用途</dt><dd>${escapeHtml(item.use)}</dd></div></dl>`;
  };

  const renderEvidence = () => {
    const list = content.querySelector('#evidence-list');
    const detail = content.querySelector('#evidence-detail');
    if (!list || !detail) return;
    const records = getEvidence();
    if (!records.length) {
      list.innerHTML = `<div class="archive-empty-note"><span class="empty-glyph">▤</span><span class="eyebrow">NO EVIDENCE FOUND</span><p>调查场景、查看公告纸页后，记录会归档在这里。</p></div>`;
      detail.innerHTML = `<span class="eyebrow">FILE DETAIL</span><b>尚无线索</b><p>线索会保留来源，方便之后重新查看。</p>`;
      return;
    }
    list.innerHTML = records.map((record, index) => `<button class="archive-record-item${index === 0 ? ' is-selected' : ''}" type="button" data-evidence-item="${escapeHtml(record.id)}"><span class="archive-record-index">${String(index + 1).padStart(2, '0')}</span><span><b>${escapeHtml(record.title)}</b><small>${escapeHtml(record.type)}</small></span><i>›</i></button>`).join('');
    showEvidence(records[0].id);
  };

  const renderMemory = () => {
    const list = content.querySelector('#memory-page-list');
    const count = content.querySelector('#memory-page-count');
    const interleaf = content.querySelector('#memory-interleaf');
    if (!list || !count || !interleaf) return;
    const pages = getMemoryPages();
    count.textContent = `${String(pages.length).padStart(2, '0')} / 03`;
    list.innerHTML = pages.length
      ? pages.map((page) => `<article class="memory-restored-page"><span class="memory-page-number">PAGE ${escapeHtml(page.number)}</span><h3>${escapeHtml(page.title)}</h3><p>${escapeHtml(page.text)}</p><small>${escapeHtml(page.location)}</small></article>`).join('')
      : `<div class="archive-empty-note"><span class="empty-glyph">◫</span><span class="eyebrow">NO PAGES RESTORED</span><p>调查实验室文件和后室区域，寻找被撕下的记忆纸页。</p></div>`;
    renderInterleaf();
    if (pages.length === 3) {
      list.insertAdjacentHTML('beforeend', `
        <article class="memory-restored-page">
          <span class="memory-page-number">三页连续记录</span>
          <h3>我回来过</h3>
          <p>实验开始前，我对着话筒报了四次零。打印机吐出一张比房间还长的测绘图。我以为仪器坏了，把图纸折好，塞在桌上那摞文件里。</p>
          <p>走廊里的灯每次熄灭，都有人在纸边多记一笔。我把第一个拐角叫作起点，后来才发现每一笔都是我已经走过的路。我撕掉那页，放在进门就能看见的地方。</p>
          <p>最后一页沾了水。池底的倒影里，另一个我先一步找到了门。他把手贴在玻璃上，指向身后。玻璃上有四道擦痕，和我喊过的四个零一样多。</p>
          <p>我把回程路线分开记在三张纸上。下一次醒来，先拿起第一张。</p>
        </article>`);
    }
  };

  const renderUniverseSignals = () => {
    const list = content.querySelector('#universe-signal-list');
    const count = content.querySelector('#universe-count');
    if (!list || !count) return;
    renderWatermark(content.querySelector('.universe-summary'), 'signals');
    const signals = getUniverseSignals();
    const classifiedCount = signals.filter((signal) => signal.source !== 'UNKNOWN').length;
    count.textContent = `${String(classifiedCount).padStart(2, '0')} / ${String(signals.length).padStart(2, '0')}`;
    const sourceLabels = { A: '宇宙 A', B: '宇宙 B', C: '宇宙 C', UNKNOWN: '仍未知' };
    list.innerHTML = signals.map((signal) => `<article class="universe-signal-card">
      <header><span class="universe-signal-code">${escapeHtml(signal.code)}</span><span class="universe-source-state">${signal.source === 'UNKNOWN' ? 'UNKNOWN SOURCE' : `暂定来源：${sourceLabels[signal.source]}`}</span></header>
      <h3>${escapeHtml(signal.title)}</h3><p>${escapeHtml(signal.text)}</p>
      <div class="universe-source-picker" role="group" aria-label="判断${escapeHtml(signal.title)}的来源">
        ${Object.entries(sourceLabels).map(([source, label]) => `<button type="button" data-universe-source="${source}" data-signal-id="${signal.id}" aria-pressed="${signal.source === source}">${label}</button>`).join('')}
      </div><small>来源判断为暂定记录，之后仍可更改。</small>
      ${signal.id === 'signal-03' ? '<button class="souvenir-clue" type="button" data-souvenir-pickup="blueFingernail">信号图谱边缘有异物反光 · 检查</button>' : ''}
    </article>`).join('');
    pruneCollectedSouvenirPickups(list);
  };

  const renderSouvenirs = (selectedId = null) => {
    const grid = content.querySelector('#souvenir-grid');
    const count = content.querySelector('#souvenir-count');
    const detail = content.querySelector('#souvenir-detail');
    if (!grid || !count || !detail) return;
    const catalog = getSouvenirCatalog();
    const found = getSouvenirs();
    count.textContent = `${String(found.length).padStart(2, '0')} / ${String(catalog.length).padStart(2, '0')}`;
    const selected = selectedId && hasSouvenir(selectedId) ? selectedId : found[0]?.id;
    grid.innerHTML = catalog.map((item) => {
      const unlocked = hasSouvenir(item.id);
      return `<button class="collection-slot${unlocked ? ' is-found' : ' is-unknown'}${selected === item.id ? ' is-selected' : ''}" type="button" data-souvenir="${item.id}" ${unlocked ? `aria-pressed="${selected === item.id}"` : 'disabled aria-label="尚未发现的纪念品"'}><span>${item.number}</span><i>${unlocked ? escapeHtml(item.icon) : '?'}</i><b>${unlocked ? escapeHtml(item.name) : '未发现'}</b></button>`;
    }).join('');
    const record = catalog.find((item) => item.id === selected);
    detail.innerHTML = record
      ? `<span class="eyebrow">${record.number} / ${escapeHtml(record.source)}</span><h3>${escapeHtml(record.name)}</h3><p>${escapeHtml(record.description)}</p>`
      : `<span class="eyebrow">COLLECTION NOTE</span><b>还没有发现纪念品</b><p>仔细调查实验室、终端和档案页面中的特殊物件，找到后点击即可收藏。</p>`;
  };

  const renderLevels = () => {
    const list = content.querySelector('#level-record-list');
    if (!list) return;
    const records = getLevelRecords();
    const known=getKnownRoutes();
    if (known.has('aero>plaza')) records.push({
      id:'aero', name:'AERO', title:'晴空水岛', description:'独立环游记录，已回到玻璃广场。', completed:true
    });
    const paths=id=>{
      const targets=Object.entries(exits[id]??{});
      if(!targets.length)return '';
      return '<div class="exit-list">'+targets.map(([to,label])=>known.has(id+'>'+to)
        ? '<span>✓ '+escapeHtml(label)+' → '+escapeHtml(destination(to))+'</span>'
        : '<span class="unseen">◇ '+escapeHtml(id==='!'?'未知落点':label)+'</span>').join('')+'</div>';
    };
    content.querySelector('h2').textContent = records.length ? '已探索层级' : '尚未记录';
    list.innerHTML = records.length
      ? `<div class="level-record-list">
          <article class="level-record-card"><span class="eyebrow">ROUTES / ${known.size} 条路线已确认</span>
            <p>◇ 出口线索　✓ 已通过　·　终端输入 routes 11 可查询指定层级。</p>
            ${hasFieldLoop()?'<h3>新录音 · 第五次叫醒服务</h3><p>终端输入 routes 可查看录音转写。</p>':''}
          </article>
          ${records.map(record=>`<article class="level-record-card"><span class="eyebrow">${escapeHtml(record.name)} / FIELD RECORD</span><h3>${escapeHtml(record.title)}</h3><p>${escapeHtml(record.description)}</p><small>${record.completed?'状态 / ROUTE CLEARED':'状态 / 已进入，仍在探索'}</small>${paths(record.id)}</article>`).join('')}</div>`
      : `<div class="empty-record"><span class="empty-glyph">▦</span><span class="eyebrow">NO LEVELS RECORDED</span><p>进入后室后，已探索层级的资料将在此归档。</p></div>`;
  };

  const renderInterleaf = () => {
    const interleaf = content.querySelector('#memory-interleaf');
    if (!interleaf) return;
    const pages = new Set(getMemoryPages().map((page) => page.id));
    if (!pages.has('labPage') || !pages.has('level0Page')) {
      interleaf.innerHTML = `<span class="eyebrow">HIDDEN BETWEEN PAGES</span><p>找到实验室与 Level 0 的两页记忆后，可以检查它们之间的夹层。</p>`;
      return;
    }
    if (hasEvidence('memoryInterleaf')) {
      interleaf.innerHTML = `<span class="eyebrow">INTERLEAF CLUE RECOVERED</span><p>页缝里的字条已加入线索档案。</p><button class="souvenir-clue" type="button" data-souvenir-pickup="bottleOcean">页缝深处传来潮声 · 检查夹层</button>`;
      if (pages.has('level37Page')) {
        const clue = document.createElement('p');
        clue.textContent = hasEvidence('drownedInterleaf') ? '第二道夹层的复写字已归档。'
          : '第三页的墨迹沾过水。等到未来的纸面干透，第二道夹层才会显字。';
        interleaf.append(clue);
        if (!hasEvidence('drownedInterleaf') && getTimePeriod() === 'future') {
          const button = document.createElement('button');
          button.className = 'memory-interleaf-action';
          button.dataset.drownedInterleaf = '';
          button.textContent = '揭开第二道夹层';
          interleaf.append(button);
        }
      }
      pruneCollectedSouvenirPickups(interleaf);
      return;
    }
    interleaf.innerHTML = `<span class="eyebrow">HIDDEN BETWEEN PAGES</span><p>两张纸页的边缘没有对齐，夹层里似乎藏着一张窄纸条。</p><button class="memory-interleaf-action" type="button" data-memory-interleaf>检查页缝</button><button class="souvenir-clue" type="button" data-souvenir-pickup="bottleOcean">页缝深处传来潮声 · 检查夹层</button>`;
    pruneCollectedSouvenirPickups(interleaf);
  };

  const showEvidence = (id) => {
    const record = findEvidence(id);
    const detail = content.querySelector('#evidence-detail');
    if (!record || !detail) return;
    content.querySelectorAll('[data-evidence-item]').forEach((button) => {
      const selected = button.dataset.evidenceItem === id;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    detail.innerHTML = `<span class="eyebrow">${escapeHtml(record.type)} / FILE DETAIL</span><h3>${escapeHtml(record.title)}</h3><p>${escapeHtml(record.body)}</p><dl><div><dt>来源</dt><dd>${escapeHtml(record.source)}</dd></div></dl>`;
  };

  const render = (data, section, detail = false) => {
    document.querySelector('#panel-code').textContent = data.code;
    content.innerHTML = `<span class="eyebrow panel-eyebrow">${data.eyebrow}</span><h2>${data.title}</h2>${data.body}`;
    pruneCollectedSouvenirPickups();
    panel.dataset.section = section;
    panel.classList.toggle('detail-mode', detail);
    panel.classList.add('is-open');
    backdrop.classList.add('is-visible');
    panel.inert = false;
    panel.setAttribute('aria-hidden', 'false');
    active = true;
    activeSection = section;
    if (section === 'inventory') renderInventory();
    if (section === 'levels') renderLevels();
    if (section === 'evidence') renderEvidence();
    if (section === 'memory') renderMemory();
    if (section === 'souvenirs') renderSouvenirs();
    if (section === 'universes') renderUniverseSignals();
    window.dispatchEvent(new CustomEvent('archive:panel-open', { detail: { section } }));
    window.setTimeout(() => document.querySelector('#panel-close').focus(), 100);
  };

  const open = (id) => {
    const data = panelData[id];
    if (!data || (inBackrooms && id !== 'inventory')) return false;
    render(data, id);
    return true;
  };

  const openInvestigation = (item) => {
    const data = investigationViews[item?.id];
    if (!data || inBackrooms) return false;
    render(data, `detail-${item.id}`, true);
    return true;
  };

  const close = () => {
    if (!active) return;
    panel.classList.remove('is-open', 'detail-mode');
    backdrop.classList.remove('is-visible');
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    active = false;
    window.dispatchEvent(new CustomEvent('archive:panel-close'));
    activeSection = null;
  };

  const setBackroomsMode = (enabled) => {
    inBackrooms = Boolean(enabled);
    document.body.classList.toggle('in-backrooms', inBackrooms);
    navTrigger.disabled = inBackrooms;
    panelNavTrigger.disabled = inBackrooms;
    profileTrigger.disabled = inBackrooms;
    memoryTrigger.disabled = inBackrooms;
    document.querySelectorAll('#primary-nav [data-nav]').forEach((button) => { button.disabled = inBackrooms; });
    if (inBackrooms) {
      document.body.classList.remove('nav-open');
      navigationDrawer.inert = true;
      navigationDrawer.setAttribute('aria-hidden', 'true');
      navTrigger.setAttribute('aria-expanded', 'false');
      if (activeSection !== 'inventory') close();
    }
  };

  content.addEventListener('click', (event) => {
    const souvenirPickup = event.target.closest('[data-souvenir-pickup]');
    if (souvenirPickup) {
      event.preventDefault();
      event.stopPropagation();
      window.dispatchEvent(new CustomEvent('archive:souvenir-found', { detail: { id: souvenirPickup.dataset.souvenirPickup } }));
      return;
    }
    const souvenir = event.target.closest('[data-souvenir]');
    if (souvenir) {
      renderSouvenirs(souvenir.dataset.souvenir);
      return;
    }
    const inventoryItem = event.target.closest('[data-inventory-item]');
    if (inventoryItem) {
      showInventoryItem(inventoryItem.dataset.inventoryItem);
      return;
    }
    const evidenceItem = event.target.closest('[data-evidence-item]');
    if (evidenceItem) {
      showEvidence(evidenceItem.dataset.evidenceItem);
      return;
    }
    if (event.target.closest('[data-memory-interleaf]')) {
      addEvidence('memoryInterleaf');
      renderInterleaf();
      return;
    }
    if (event.target.closest('[data-drowned-interleaf]')) {
      if (readDrownedInterleaf()) renderInterleaf();
      return;
    }
    const universeSource = event.target.closest('[data-universe-source]');
    if (universeSource) {
      classifyUniverseSignal(universeSource.dataset.signalId, universeSource.dataset.universeSource);
      return;
    }
    const drawer = event.target.closest('[data-drawer]');
    if (drawer) {
      const isOpen = drawer.getAttribute('aria-expanded') !== 'true';
      drawer.setAttribute('aria-expanded', String(isOpen));
      drawer.classList.toggle('is-open', isOpen);
      const reward = {
        1: { kind: 'item', id: 'accessCard' },
        2: { kind: 'item', id: 'sampleVial' },
        3: { kind: 'evidence', id: 'drawerRecord' },
      }[drawer.dataset.drawer];
      const found = isOpen && (reward.kind === 'item' ? addItem(reward.id) : addEvidence(reward.id));
      const record = reward.kind === 'item' ? findItem(reward.id) : findEvidence(reward.id);
      const status = document.querySelector('#cabinet-status');
      const hiddenObjects = {
        1: ['perfume', '柜角里藏着一罐香水'],
        2: ['tinCan', '样本架后面藏着一个空铁罐'],
        3: ['greenIronBall', '盘点条压着一个绿色铁球'],
      }[drawer.dataset.drawer];
      status.innerHTML = `<span class="eyebrow">DRAWER STATUS</span><b>抽屉 0${drawer.dataset.drawer} · ${isOpen ? '已打开' : '已关闭'}</b><p>${isOpen ? `${found ? '新内容已归档' : '内容已在档案中'}：${escapeHtml(record.name ?? record.title)}` : '点击抽屉把手以重新打开。'}</p>${isOpen ? `<button class="souvenir-clue" type="button" data-souvenir-pickup="${hiddenObjects[0]}">抽屉夹层似乎还有东西 · 检查</button>` : ''}`;
      pruneCollectedSouvenirPickups(status);
      if (isOpen && drawer.dataset.drawer === '3') renderWatermark(status, 'drawer');
      if (isOpen && drawer.dataset.drawer === '2' && hasMemoryPage('level0Page')) {
        const tag = document.createElement('button');
        tag.className = 'souvenir-clue';
        tag.dataset.storyPortal = '37';
        tag.textContent = '玻璃瓶里映出水池 · 触碰倒影';
        status.append(tag);
      }
      return;
    }
    const note = event.target.closest('[data-note]');
    if (note) {
      content.querySelectorAll('[data-note]').forEach((button) => button.classList.toggle('is-selected', button === note));
      const number = note.dataset.note;
      const record = findEvidence(number === '01' ? 'notice01' : 'notice02');
      addEvidence(record.id);
      document.querySelector('#notice-focus').innerHTML = `<span class="eyebrow">${escapeHtml(record.type)} · 已加入线索档案</span><b>${escapeHtml(record.title)}</b><p>${escapeHtml(record.body)}</p><small>${escapeHtml(record.source)}</small>`;
      if (number === '02') renderWatermark(content.querySelector('#notice-focus'), 'notice');
    }
  });
  content.addEventListener('keydown', (event) => {
    const souvenirPickup = event.target.closest('[data-souvenir-pickup]');
    if (!souvenirPickup || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    event.stopPropagation();
    window.dispatchEvent(new CustomEvent('archive:souvenir-found', { detail: { id: souvenirPickup.dataset.souvenirPickup } }));
  });

  window.addEventListener('archive:inventory-updated', () => {
    if (active && activeSection === 'inventory') renderInventory();
  });
  window.addEventListener('archive:evidence-updated', () => {
    if (active && activeSection === 'evidence') renderEvidence();
  });
  window.addEventListener('archive:memory-page-restored', () => {
    if (active && activeSection === 'memory') renderMemory();
  });
  window.addEventListener('archive:souvenir-updated', (event) => {
    document.querySelectorAll('[data-souvenir-pickup]').forEach((pickup) => {
      if (pickup.dataset.souvenirPickup === event.detail?.souvenir?.id) pickup.remove();
    });
    if (active && activeSection === 'souvenirs') renderSouvenirs(event.detail?.souvenir?.id);
  });
  window.addEventListener('archive:universe-classified', () => {
    if (active && activeSection === 'universes') renderUniverseSignals();
  });
  window.addEventListener('archive:time-changed', () => {
    if (!active) return;
    if (activeSection === 'universes') renderUniverseSignals();
    const notice = content.querySelector('#notice-focus');
    const drawer = content.querySelector('#cabinet-status');
    if (notice?.querySelector('.watermark')) renderWatermark(notice, 'notice');
    if (drawer?.querySelector('.watermark')) renderWatermark(drawer, 'drawer');
  });
  window.addEventListener('game:backrooms-entered', (event) => {
    markLevelVisited(event.detail.level);
    if (active && activeSection === 'levels') renderLevels();
  });
  window.addEventListener('game:level-completed', (event) => {
    markLevelCompleted(event.detail.level,event.detail.to);
    if (active && activeSection === 'levels') renderLevels();
  });

  return { open, openInvestigation, close, setBackroomsMode };
}
