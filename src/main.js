import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/level0.css';
import { createLabIllustration } from './ui/lab-illustration.js';
import { mountNavigation } from './ui/navigation.js';
import { createArchivePanels } from './ui/archive-panels.js';
import { createInteractionSystem } from './systems/interactions.js';
import { createEmbeddedLevel } from './scenes/embedded-level.js';
import { createBackroomsBgm } from './systems/backrooms-bgm.js';
import { acceptLevel14Ending, addEvidence, addItem, addMemoryPage, addSouvenir, completeEnding, getCompletedEndings, getEndingChoices, getEvidence, getInventory, getLevel37Checkpoint, getSceneResume, getTimePeriod, getWorldState, grantAllArchiveData, hasMemoryPage, hasEvidence, hasItem, hasPermanentFlag, saveGame, saveLevel37Checkpoint, setSceneResume, setActiveWorld, setTimePeriod, startNewCycle, unlockInnerWorld } from './systems/game-state.js';

import { findLevel, levelLabel, terminalLevelCodes } from './systems/levels.js';
import { routeText } from './systems/routes.js';
import { finishAeroTour, hasAeroTour, getKnownRoutes, hasFieldLoop } from './systems/game-state.js';
import { getCastleFrames, getHotelProgress, readNextCycleLog, recordCastleFrames, recordHotelProgress } from './systems/game-state.js';
const sceneRoot = document.querySelector('#scene-container');
const lab = createLabIllustration(sceneRoot);
const archivePanels = createArchivePanels();
let activeBackroomsScene = null;
let activeLevel = null;
let pendingResume = getSceneResume();
let transitionPending = false;
const backroomsBgm = createBackroomsBgm(document.querySelectorAll('[data-bgm-toggle]'));

const startScreen = document.querySelector('#start-screen');
const startStatus = document.querySelector('#start-screen-status');
const retrySaveButton = document.querySelector('#start-save-retry');
const gameRegions = ['#room', '#explore-view', '#level0-view', '#level11-view', '#level14-view', '#level23-view', '#level94-view', '#level188-view', '#level-aero-view', '#level37-view', '#level-bang-view', '#level-fun-view']
  .map((selector) => document.querySelector(selector))
  .filter(Boolean);
let archiveOpen = false;
let sessionPaused = false;
function syncLevelPause() {
  const paused = !startScreen.hidden || archiveOpen || document.hidden;
  activeBackroomsScene?.setPaused(paused);
  if (paused === sessionPaused) return;
  sessionPaused = paused;
  if (paused) backroomsBgm.pause();
  else backroomsBgm.resume();
}
window.addEventListener('archive:panel-open', () => { archiveOpen = true; syncLevelPause(); });
window.addEventListener('archive:panel-close', () => { archiveOpen = false; syncLevelPause(); });
document.addEventListener('visibilitychange', syncLevelPause);

const setGameActive = (active) => {
  startScreen.hidden = active;
  gameRegions.forEach((region) => { region.inert = !active; });
  document.body.classList.toggle('game-exited', !active);
  syncLevelPause();
};
const startGame = () => {
  setGameActive(true);
  if (pendingResume) {
    const resume = pendingResume;
    pendingResume = null;
    enterBackrooms(findLevel(resume.level), resume.position);
  }
};
function showSaveResult(saved) {
  retrySaveButton.hidden = saved;
  if (!saved) {
    startStatus.textContent = '浏览器暂时无法写入存档。你可以重试，或留在当前页面继续游玩。';
    return;
  }
  const resume = getSceneResume();
  const level = findLevel(resume?.level);
  startStatus.textContent = level
    ? `已保存 ${level.name}。同页继续保留现场，刷新后可从该层的保存点继续。`
    : '档案进度已保存。刷新后从实验室继续。';
  if (!level && getLevel37Checkpoint()) {
    startStatus.textContent += ' 输入 37 可继续深水区。';
  }
}
if (pendingResume) showSaveResult(true);
else if (getLevel37Checkpoint()) startStatus.textContent = 'Level 37 已存有深水区入口检查点。进入实验室后输入 37 可继续。';
setGameActive(false);
const saveAndExit = () => {
  setGameActive(false);
  archivePanels.close();
  const drawer = document.querySelector('#navigation-drawer');
  drawer.inert = true;
  drawer.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('nav-open');
  document.querySelector('#nav-trigger').setAttribute('aria-expanded', 'false');
  if (!transitionPending && !pendingResume) setSceneResume(activeLevel?.id, activeBackroomsScene?.getPosition?.());
  showSaveResult(saveGame());
  document.querySelector('#start-game-button').focus();
};
document.querySelectorAll('.save-exit-trigger').forEach((button) => button.addEventListener('click', saveAndExit));
document.querySelectorAll('.embedded-level-return[data-level]').forEach((button) => button.addEventListener('click', () => {
  if (transitionPending || button.closest('.level0-view').hidden) return;
  window.dispatchEvent(new CustomEvent('game:backrooms-exit-requested', { detail: { level: button.dataset.level } }));
}));
document.querySelector('#accept-level14-ending').addEventListener('click', () => {
  if (transitionPending || document.querySelector('#level14-view').hidden) return;
  if (!acceptLevel14Ending()) return;
  window.dispatchEvent(new CustomEvent('game:backrooms-exit-requested', { detail: { level: 14 } }));
});
window.addEventListener('message', (event) => {
  const frame = document.querySelector('#level37-renderer iframe');
  if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return;
  if (!frame || event.data?.source !== 'null-archive-level37') return;
  const type = event.data.type;
  if (type === 'memory-ready' || type === 'memory-pickup' || type === 'checkpoint-reached') {
    if (type === 'memory-pickup' && !sessionPaused) addMemoryPage('level37Page');
    const checkpointSaved = type === 'checkpoint-reached' && !transitionPending && !sessionPaused
      ? saveLevel37Checkpoint() : undefined;
    frame.contentWindow.postMessage({
      source: 'null-archive', type: 'memory-state', collected: hasMemoryPage('level37Page'),
      checkpoint: type === 'memory-ready' ? getLevel37Checkpoint() : null,
      checkpointSaved: type === 'checkpoint-reached' ? checkpointSaved ?? false : undefined,
    }, window.location.origin);
    return;
  }
  if (type !== 'next-level' || transitionPending) return;
  window.dispatchEvent(new CustomEvent('game:level-completed', { detail: { level: 37, to:'fun' } }));
  window.dispatchEvent(new CustomEvent('game:backrooms-level-switch-requested', { detail: { level: 'fun' } }));
});
window.addEventListener('message', (event) => {
  const frame = document.querySelector('#level188-renderer iframe');
  if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return;
  if (event.data?.source !== 'null-archive-level188') return;
  if (event.data.type === 'hotel-ready') {
    frame.contentWindow.postMessage({ source:'null-archive', type:'hotel-state', progress:getHotelProgress() }, location.origin);
    return;
  }
  if (transitionPending || sessionPaused) return;
  if (event.data.type === 'hotel-progress') {
    recordHotelProgress(event.data.progress);
    return;
  }
  if (event.data.type !== 'exit') return;
  window.dispatchEvent(new CustomEvent('game:level-completed', { detail: { level: 188, to:'lab' } }));
  window.dispatchEvent(new CustomEvent('game:backrooms-exit-requested', { detail: { level: 188 } }));
});
window.addEventListener('message', event => {
  const frame = document.querySelector('#level94-renderer iframe');
  if (event.origin !== location.origin || event.source !== frame?.contentWindow ||
      event.data?.source !== 'null-archive-level94') return;
  if (event.data.type === 'trial-ready') {
    frame.contentWindow.postMessage({ source:'null-archive', type:'trial-state', count:getCastleFrames() }, location.origin);
  } else if (event.data.type === 'trial-progress' && !transitionPending && !sessionPaused) {
    recordCastleFrames(event.data.count);
  }
});
window.addEventListener('message', (event) => {
  const frame = document.querySelector('#level23-renderer iframe');
  if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return;
  if (event.data?.source !== 'null-archive-level23' || event.data?.type !== 'exit' || transitionPending) return;
  window.dispatchEvent(new CustomEvent('game:level-completed', { detail: { level: 23, to:'lab' } }));
  window.dispatchEvent(new CustomEvent('game:backrooms-exit-requested', { detail: { level: 23 } }));
});
window.addEventListener('message', (event) => {
  const frame = document.querySelector('#levelfun-renderer iframe');
  if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return;
  if (event.data?.source !== 'null-archive-levelfun') return;
  if (event.data.type === 'invitation-ready') {
    frame.contentWindow.postMessage({ source:'null-archive', type:'invitation-state', signed:hasEvidence('funInvitation') }, location.origin);
    return;
  }
  if (transitionPending || sessionPaused) return;
  if (event.data.type === 'invitation-signed') {
    addEvidence('funInvitation');
    return;
  }
  if (event.data.type !== 'route-completed') return;
  window.dispatchEvent(new CustomEvent('game:level-completed', { detail: { level: 'fun', to:'warehouse' } }));
});
retrySaveButton.addEventListener('click', () => showSaveResult(saveGame()));
document.querySelector('#start-game-button').addEventListener('click', startGame);

const endingScreen = document.querySelector('#ending-screen');
const endingCandidates = document.querySelector('#ending-candidates');
const endingTitle = document.querySelector('#ending-screen-title');
const endingKind = document.querySelector('#ending-screen-kind');
const endingStory = document.querySelector('#ending-screen-story');
const endingClose = () => {
  endingScreen.hidden = true;
  document.body.classList.remove('ending-open');
};
const showEndingScreen = () => {
  archivePanels.close();
  const choices = getEndingChoices();
  const completed = new Set(getCompletedEndings());
  endingCandidates.replaceChildren();
  choices.forEach((choice) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `ending-route${choice.available ? ' is-available' : ' is-locked'}`;
    button.disabled = !choice.available;
    button.dataset.endingId = choice.id;
    const kind = document.createElement('span');
    kind.className = 'eyebrow';
    kind.textContent = `${choice.kind} · ${completed.has(choice.id) ? '已记录' : choice.available ? '已解锁' : '未解锁'}`;
    const title = document.createElement('b');
    title.textContent = choice.title;
    const detail = document.createElement('small');
    detail.textContent = choice.available ? '点击查看这条结局记录。' : `还需要：${choice.missing.join('、')}`;
    button.append(kind, title, detail);
    endingCandidates.append(button);
  });
  endingTitle.textContent = '结局路线';
  endingKind.textContent = 'FINAL RECORD';
  endingStory.textContent = choices.some((choice) => choice.available)
    ? '选择一条已解锁的路线。未满足的条件会列在每条路线下方。'
    : '当前还没有结局路线解锁。完成主线后再回来查看。';
  document.querySelector('#new-cycle-button').hidden = true;
  document.querySelector('#ending-permanent-note').textContent = hasPermanentFlag('specialEnding') ? '永久记录：已留存' : '';
  endingScreen.hidden = false;
  document.body.classList.add('ending-open');
  document.querySelector('#ending-close').focus();
};
document.querySelector('#ending-close').addEventListener('click', endingClose);
endingCandidates.addEventListener('click', (event) => {
  const button = event.target.closest('[data-ending-id]');
  if (!button || button.disabled) return;
  const choice = getEndingChoices().find((ending) => ending.id === button.dataset.endingId);
  if (!choice) return;
  if (choice.id !== 'badend') completeEnding(choice.id);
  displayEnding(choice, button);
});
function displayEnding(choice, button) {
  const status = button.querySelector('.eyebrow');
  if (status) status.textContent = `${choice.kind} · 已记录`;
  endingKind.textContent = choice.kind.toUpperCase();
  endingTitle.textContent = choice.title;
  endingStory.textContent = choice.body;
  document.querySelector('#new-cycle-button').hidden = choice.id !== 'special';
  document.querySelector('#ending-permanent-note').textContent = choice.id === 'special' ? '永久记录：已留存' : '';
}
document.querySelector('#new-cycle-button').addEventListener('click', () => {
  if (!hasPermanentFlag('specialEnding')) return;
  startNewCycle();
  window.location.reload();
});

window.addEventListener('archive:souvenir-found', (event) => addSouvenir(event.detail?.id));
window.addEventListener('archive:souvenir-updated', (event) => {
  const toast = document.querySelector('#toast');
  toast.textContent = `新纪念品：${event.detail.souvenir.name}`;
  toast.classList.add('is-visible');
  window.clearTimeout(toast.dataset.souvenirTimer);
  toast.dataset.souvenirTimer = String(window.setTimeout(() => toast.classList.remove('is-visible'), 2600));
});

window.addEventListener('message', event => {
  const frame=document.querySelector('#level-aero-renderer iframe');
  if (!frame || event.origin!==location.origin || event.source!==frame.contentWindow ||
      event.data?.source!=='null-archive-aero') return;
  if (event.data.type==='tour-complete') finishAeroTour();
  frame.contentWindow.postMessage({source:'null-archive',type:'tour-state',done:hasAeroTour()},location.origin);
});

const embeddedRoutes = [
  [94, { 'trial-complete':0, house:9 }],
  [11, { mall:33, hotel:5, suburb:9, fields:10 }],
  ['fun', { emergency:'!' }],
];
window.addEventListener('message',event=>{
  if(event.origin!==location.origin || transitionPending || sessionPaused)return;
  for(const [from,routes] of embeddedRoutes){
    if(event.data?.source!=='null-archive-level'+from || !Object.hasOwn(routes,event.data.type))continue;
    const frame=document.querySelector('#level'+from+'-renderer iframe');
    if(!frame || frame.contentWindow!==event.source || frame.closest('.level0-view').hidden)return;
    window.dispatchEvent(new CustomEvent('game:level-completed',{detail:{level:from,to:routes[event.data.type]}}));
    window.dispatchEvent(new CustomEvent('game:backrooms-level-switch-requested',{detail:{from,level:routes[event.data.type]}}));
  }
});

async function openExploration(view, entry) {
  const level = entry.id;
  view.querySelector('strong').textContent=entry.name+' / '+entry.title;
  view.querySelector('[data-level]').dataset.level=level;
  const [{createWalk},{build}]=await Promise.all([import('./scenes/walk.js'),entry.load()]);
  activeBackroomsScene=createWalk(view.querySelector('.level0-renderer'),build,String(level),destination=>{
    if(transitionPending || sessionPaused || view.hidden)return;
    window.dispatchEvent(new CustomEvent('game:level-completed',{detail:{level,to:destination??'lab'}}));
    activeBackroomsScene.setPaused(true);
    const type=destination?'game:backrooms-level-switch-requested':'game:backrooms-exit-requested';
    window.dispatchEvent(new CustomEvent(type,{detail:{level:destination||level,from:level}}));
  });
  activeBackroomsScene.setPaused(sessionPaused);
}

async function loadLevel(view, level, position) {
  if (level.exploration) {
    await openExploration(view, level);
    return;
  }
  const container = document.getElementById(level.renderer + '-renderer');
  if (!container) throw new Error('Missing renderer for ' + level.id);
  if (level.path) {
    activeBackroomsScene = createEmbeddedLevel(container, '/assets/' + level.path, level.frameTitle);
  } else {
    const createScene = await level.load();
    activeBackroomsScene = createScene(container, position);
  }
}

function changeLevel(level, { from, position, switching = false } = {}) {
  if (!level || transitionPending) return;
  const view = document.getElementById(level.view + '-view');
  if (!view) return;
  backroomsBgm.play(level.id);
  if (sessionPaused) backroomsBgm.pause();
  transitionPending = true;
  archivePanels.close();
  document.body.classList.add('is-glitching');
  const glitch = document.querySelector('#glitch-overlay');
  const label = levelLabel(level);
  glitch.querySelector('.glitch-code').textContent = (switching ? 'ROUTE SHIFT / ' : 'SIGNAL ERROR / ') + label;
  glitch.querySelector('strong').textContent = switching ? '通道切换中' : '连接中断';
  glitch.querySelector('.glitch-subline').textContent = switching
    ? (from ? `LEVEL ${from} → ${level.name}` : `LEVEL → ${level.name}`)
    : 'UNKNOWN SPACE DETECTED';
  glitch.hidden = false;
  activeBackroomsScene?.setPaused(true);
  window.setTimeout(async () => {
    document.querySelector('#room').hidden = true;
    document.querySelectorAll('.level0-view').forEach(region => { region.hidden = true; });
    view.hidden = false;
    try {
      activeBackroomsScene?.dispose();
      activeBackroomsScene = null;
      activeLevel = null;
      // Set the session mode during loading. Embedded frames may announce
      // their initial checkpoint as soon as their scripts are ready.
      archivePanels.setBackroomsMode(true);
      await loadLevel(view, level, position);
      activeLevel = level;
      setSceneResume(level.id, activeBackroomsScene.getPosition?.());
      saveGame();
      window.dispatchEvent(new CustomEvent('game:backrooms-entered', { detail:{ level:level.id } }));
      glitch.hidden = true;
    } catch (error) {
      console.error(`Level ${level.id} initialization failed:`, error);
      view.hidden = true;
      document.querySelector('#room').hidden = false;
      window.dispatchEvent(new CustomEvent('game:backrooms-exited'));
      setSceneResume(null);
      saveGame();
      glitch.querySelector('strong').textContent = '3D 场景启动失败';
      glitch.querySelector('.glitch-subline').textContent = '已返回实验室';
      window.setTimeout(() => { glitch.hidden = true; }, 2600);
    } finally {
      transitionPending = false;
      document.body.classList.remove('is-glitching');
      syncLevelPause();
    }
  }, switching ? 850 : 1150);
}

function enterBackrooms(level, position) {
  if (!document.body.classList.contains('in-backrooms')) changeLevel(level, { position });
}

window.addEventListener('game:backrooms-level-switch-requested', event => {
  if (!document.body.classList.contains('in-backrooms')) return;
  changeLevel(findLevel(event.detail?.level), { from:event.detail?.from, switching:true });
});

createInteractionSystem({
  onOpenDetail: (item) => archivePanels.openInvestigation(item),
});

window.addEventListener('archive:inspect', (event) => {
  const item = event.detail;
  const evidenceForItem = {
    chair: 'nightShift', door: 'doorLog', papers: 'paperFragment', switch: 'powerNote',
  }[item.id];
  let message = item.description;
  if (item.id === 'supplies') {
    const added = addItem('sampleKit');
    message = added ? `${item.description} 采样工具包已放入背包。` : `${item.description} 工具包已经收好。`;
    archivePanels.open('inventory');
    const toast = document.querySelector('#toast');
    toast.textContent = added ? '已获得：采样工具包（可在背包查看）' : '采样工具包已在背包中';
    toast.classList.add('is-visible');
    window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
  } else if (evidenceForItem) {
    message = addEvidence(evidenceForItem) ? `${item.description} 新线索已加入档案。` : `${item.description} 线索已在档案中。`;
  }
  if (item.id === 'papers') {
    const paper = document.querySelector('[data-lab-item="papers"]');
    const rect = paper?.getBoundingClientRect();
    const restored = addMemoryPage('labPage', rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null);
    message += restored ? ' 一张旧纸页自行浮起，随后归入记忆之书。' : '';
  }
  const timeEvidence = getTimePeriod() === 'past' && item.id === 'door'
    ? 'pastDoorLog'
    : getTimePeriod() === 'future' && item.id === 'papers' ? 'futureLabLog' : null;
  if (timeEvidence) {
    const record = addEvidence(timeEvidence);
    message += record ? ' 一段只存在于这个时间状态的记录已加入线索档案。' : ' 相关时间记录已在档案中。';
  }
  if (item.id === 'papers' && getTimePeriod() === 'future' && hasPermanentFlag('specialEnding')) {
    message += ' 纸背印着一行回条编号。旁边有人写了 ECHO，可以用实验室终端读取。';
  }
  document.querySelector('#inspect-description').textContent = message;
  const existing = document.querySelector('#inspect-card [data-story-portal]');
  existing?.remove();
  if (item.id === 'door' && getWorldState().activeWorld === 'inner') {
    const button = document.createElement('button');
    button.className = 'souvenir-clue';
    button.dataset.storyPortal = '0';
    button.textContent = '循着门后的灯声走进去';
    document.querySelector('#inspect-description').after(button);
  }
});

document.addEventListener('click', event => {
  const portal = event.target.closest('[data-story-portal]');
  if (!portal || !startScreen.hidden) return;
  if (portal.dataset.storyPortal === '0' && getWorldState().activeWorld !== 'inner') return;
  enterBackrooms(findLevel(portal.dataset.storyPortal));
});

window.addEventListener('archive:memory-page-restored', (event) => {
  const page = document.createElement('div');
  page.className = 'memory-flying-page';
  page.setAttribute('aria-hidden', 'true');
  document.body.append(page);
  const origin = event.detail.origin ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const trigger = document.querySelector('#memory-trigger');
  const triggerRect = trigger?.getBoundingClientRect();
  const destination = triggerRect?.width
    ? { x: triggerRect.left + triggerRect.width / 2, y: triggerRect.top + triggerRect.height / 2 }
    : { x: window.innerWidth - 56, y: window.innerHeight - 58 };
  page.style.left = `${origin.x - 15}px`;
  page.style.top = `${origin.y - 21}px`;
  const dx = destination.x - origin.x;
  const dy = destination.y - origin.y;
  const animation = page.animate([
    { transform: 'translate(0,0) rotate(-8deg) scale(.85)', opacity: 0 },
    { transform: 'translate(0,-26px) rotate(7deg) scale(1.08)', opacity: 1, offset: 0.28 },
    { transform: `translate(${dx * 0.72}px,${dy * 0.72}px) rotate(3deg) scale(.72)`, opacity: 1, offset: 0.74 },
    { transform: `translate(${dx}px,${dy}px) rotate(0) scale(.12)`, opacity: 0.15 },
  ], { duration: 900, easing: 'cubic-bezier(.22,.72,.25,1)' });
  animation.onfinish = () => {
    page.remove();
    trigger?.classList.add('has-new-memory');
    window.setTimeout(() => trigger?.classList.remove('has-new-memory'), 1100);
    const toast = document.querySelector('#toast');
    toast.textContent = `记忆纸页 ${event.detail.page.number} 已归位：${event.detail.page.title}`;
    toast.classList.add('is-visible');
    window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
  };
});

const worldToggle = document.querySelector('#world-toggle');
const timeLabels = { past: '过去', now: '现在', future: '未来' };
const timelineSelect = document.querySelector('#timeline-select');
const updateLabView = () => {
  const { activeWorld, innerWorldUnlocked } = getWorldState();
  const period = getTimePeriod();
  const inInnerWorld = activeWorld === 'inner';
  document.body.classList.toggle('in-inner-world', inInnerWorld);
  document.body.classList.toggle('era-past', period === 'past');
  document.body.classList.toggle('era-future', period === 'future');
  document.querySelector('#location-name').textContent = '实验室';
  document.querySelector('#location-variant').textContent = inInnerWorld ? '里世界' : '表世界';
  document.querySelector('#location-time').textContent = timeLabels[period];
  const headings = {
    past: ['实验室记录 · 过去', '灯还亮着。', '事故尚未发生，门禁记录仍然完整。'],
    now: ['未知设施 · 记录 001', '一切的起点。', '记忆中断。实验室无人。'],
    future: ['实验室记录 · 未来', '档案在这里停止。', '设备已经断电，门锁记录来自内部。'],
  };
  const [eyebrow, title, description] = headings[period];
  document.querySelector('.scene-heading .eyebrow').textContent = inInnerWorld ? `镜像设施 · ${timeLabels[period]}` : eyebrow;
  document.querySelector('.scene-heading h1').textContent = inInnerWorld ? (period === 'past' ? '有人刚刚离开。' : period === 'future' ? '这里没有人回应。' : '这里曾经有人。') : title;
  document.querySelector('.scene-heading p').textContent = inInnerWorld ? '相同的房间，在不同时间留下了不同痕迹。' : description;
  document.querySelector('#scene-world-label').textContent = `${inInnerWorld ? 'LAB / 001-B · INNER' : 'LAB / 001 · SURFACE'} · ${period.toUpperCase()}`;
  document.querySelectorAll('[data-lab-item="door"] .object-tag').forEach((tag) => {
    tag.textContent = period === 'past' ? '未上锁的门' : period === 'future' ? '损坏的门' : inInnerWorld ? '镜像门' : '关闭的门';
  });
  timelineSelect.value = period;
  worldToggle.hidden = !innerWorldUnlocked;
  worldToggle.textContent = inInnerWorld ? '返回表世界' : '进入里世界';
  worldToggle.setAttribute('aria-label', worldToggle.textContent);
};
worldToggle.addEventListener('click', () => setActiveWorld(getWorldState().activeWorld === 'surface' ? 'inner' : 'surface'));
timelineSelect.addEventListener('change', () => setTimePeriod(timelineSelect.value));
window.addEventListener('archive:world-unlocked', updateLabView);
window.addEventListener('archive:world-changed', updateLabView);
window.addEventListener('archive:time-changed', updateLabView);
updateLabView();

window.addEventListener('game:backrooms-entered', () => archivePanels.setBackroomsMode(true));
window.addEventListener('game:backrooms-exited', () => {
  archivePanels.setBackroomsMode(false);
  backroomsBgm.stop();
});
window.addEventListener('game:backrooms-exit-requested', (event) => {
  if (!document.body.classList.contains('in-backrooms') || transitionPending) return;
  transitionPending = true;
  document.body.classList.add('is-glitching');
  const glitch = document.querySelector('#glitch-overlay');
  const level = event.detail?.level;
  glitch.querySelector('.glitch-code').textContent = `RETURN SIGNAL / ${level === 'aero' ? 'AERO' : level === 11 ? '11' : level === 'fun' ? 'FUN' : level || '0000'}`;
  glitch.querySelector('strong').textContent = '正在返回实验室';
  glitch.querySelector('.glitch-subline').textContent = 'SPACE SIGNAL RESTORING';
  glitch.hidden = false;
  window.setTimeout(() => {
    activeBackroomsScene?.dispose();
    activeBackroomsScene = null;
    activeLevel = null;
    setSceneResume(null);
    saveGame();
    document.querySelectorAll('.level0-view').forEach((view) => { view.hidden = true; });
    document.querySelector('#room').hidden = false;
    window.dispatchEvent(new CustomEvent('game:backrooms-exited'));
    document.body.classList.remove('is-glitching');
    glitch.hidden = true;
    transitionPending = false;
    if (level === 14 && getCompletedEndings().includes('badend')) {
      showEndingScreen();
      displayEnding(getEndingChoices().find((choice) => choice.id === 'badend'), endingCandidates.querySelector('[data-ending-id="badend"]'));
    }
  }, 850);
});

mountNavigation({
  onSelect: (section) => {
    archivePanels.open(section);
  },
});

document.querySelector('#backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#explore-pack').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#level0-backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#level37-backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#level11-backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#level14-backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#level94-backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#level188-backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#levelbang-backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#levelfun-backpack-trigger').addEventListener('click', () => archivePanels.open('inventory'));
document.querySelector('#profile-trigger').addEventListener('click', () => archivePanels.open('profile'));
document.querySelector('#memory-trigger').addEventListener('click', () => archivePanels.open('memory'));

const appendTerminalLine = (text) => {
  const lines = document.querySelector('.terminal-lines');
  if (!lines) return;
  lines.querySelector('.terminal-cursor')?.remove();
  const line = document.createElement('p');
  line.textContent = `› ${text}`;
  lines.append(line);
  const cursor = document.createElement('p');
  cursor.className = 'terminal-cursor';
  cursor.textContent = '›';
  const caret = document.createElement('i');
  cursor.append(caret);
  lines.append(cursor);
  lines.scrollTop = lines.scrollHeight;
};

const runTerminalCommand = (rawCommand) => {
  const command = rawCommand.trim().toLowerCase();
  const routeQuery = command.match(/^routes?(?:\s+(.+))?$/);
  if (routeQuery) {
    const requested = routeQuery[1]?.replace(/^level\s*/, '');
    const id = requested ? (findLevel(requested)?.id ?? requested) : null;
    const known = getKnownRoutes();
    const output = id ? routeText(id, known) :
      `本周目已确认 ${known.size} 条通道。输入 routes 11 可查询单层出口。　` +
      (hasFieldLoop()
        ? '录音 05 · 第五次叫醒服务　03:17　「前台。您要的叫醒电话。」　「我已经退房了。我穿过住宅区，走了好远，刚推开谷仓的门……」　门铃响了。电话两端同时传来我的声音。「欢迎回来。钥匙还在老地方。」'
        : '录音 05 缺失。追踪月牙门、FIELD 小径和谷仓后门留下的三段信号。');
    appendTerminalLine(`$ ${command}`);
    appendTerminalLine(output);
    document.querySelector('#terminal-feedback').textContent = output;
    return { entered: false, output };
  }
  if (import.meta.env.DEV && command === '1234') {
    const added = grantAllArchiveData();
    const output = `测试档案已收录：新增物品 ${added.items} 件、线索 ${added.evidence} 条、记忆碎片 ${added.pages} 页。可在背包、线索档案和记忆之书中查看。`;
    appendTerminalLine(`$ ${command}`);
    appendTerminalLine(output);
    document.querySelector('#terminal-feedback').textContent = output;
    return { entered: false, output };
  }
  if (command === 'l-0') {
    const requirements = [
      [hasItem('accessCard'), '实验室门禁卡'],
      [hasEvidence('paperFragment'), '未归档的实验摘要'],
      [hasEvidence('powerNote'), '照明回路标记'],
    ];
    const missing = requirements.filter(([found]) => !found).map(([, label]) => label);
    if (missing.length) {
      const output = `镜像回路仍锁定。缺少记录：${missing.join('、')}。`;
      appendTerminalLine('$ L-0');
      appendTerminalLine(output);
      document.querySelector('#terminal-feedback').textContent = output;
      return { entered: false, output };
    }
    unlockInnerWorld();
    setActiveWorld('inner');
    const output = '备用回路 L-0 已接通。镜像实验室已解锁。';
    appendTerminalLine('$ L-0');
    appendTerminalLine(output);
    document.querySelector('#terminal-feedback').textContent = output;
    return { entered: false, output };
  }
  if (command === 'echo' && (readNextCycleLog() || hasEvidence('nextCycleLog'))) {
    const output = '已收录《留给下一班的回条》。输入 ECHO 94 接通草丘的回程线路。';
    appendTerminalLine(output);
    document.querySelector('#terminal-feedback').textContent = output;
    return { entered: false, output };
  }
  if (command === 'echo 94' && hasEvidence('nextCycleLog')) {
    appendTerminalLine('RETURN LINE / MOTION 94');
    enterBackrooms(findLevel('94'));
    return { entered: true };
  }
  const timeMatch = command.match(/^time\s+(past|now|present|future)$/);
  if (timeMatch) {
    const period = timeMatch[1] === 'present' ? 'now' : timeMatch[1];
    setTimePeriod(period);
    const output = `时间状态已切换：${timeLabels[period]}。已收集物品和线索保持不变。`;
    appendTerminalLine(`$ ${command}`);
    appendTerminalLine(output);
    document.querySelector('#terminal-feedback').textContent = output;
    return { entered: false, output };
  }
  const level = findLevel(command.replace(/^enter\s+/, ''));
  if (level) {
    appendTerminalLine(`SIGNAL LOST / ${levelLabel(level)}`);
    document.querySelector('#terminal-feedback').textContent = 'SIGNAL LOST';
    enterBackrooms(level);
    return { entered: true };
  }
  const inventory = getInventory();
  const evidence = getEvidence();
  const ordinary = command === 'guide' ? getEndingChoices().find(ending => ending.id === 'ordinary') : null;
  const commands = {
    help: 'HELP / GUIDE / ROUTES / STATUS / ITEMS / FILES / INBOX / ENDING / TIME PAST|NOW|FUTURE / L-0 / ENTER <CODE>'
      + ' / ' + terminalLevelCodes.join(' / ')
      + (hasPermanentFlag('specialEnding') && getTimePeriod() === 'future' ? ' / ECHO（回条）' : '')
      + (import.meta.env.DEV ? ' / 1234（测试收录全部档案）' : ''),
    status: `AREA / LABORATORY · WORLD / ${getWorldState().activeWorld.toUpperCase()} · TIME / ${getTimePeriod().toUpperCase()} · ITEMS / ${inventory.length} · FILES / ${evidence.length} · LINK / UNVERIFIED${hasPermanentFlag('specialEnding') ? ' · ECHO / PERSISTENT' : ''}`,
    items: inventory.length ? inventory.map((item) => item.name).join(' / ') : '背包为空。',
    files: evidence.length ? evidence.map((record) => record.title).join(' / ') : '线索档案为空。',
    inbox: '收到 4 条来源未知的信息。请打开“宇宙信息档案”进行判断；判断之后仍可修改。',
    ending: '结局路线已打开。记录需要满足主线、信号调查或纪念品收藏等条件。',
    guide: !ordinary ? '' : ordinary.available ? '回程记录齐全。输入 ENDING，查看《回到原点》。'
      : !getWorldState().innerWorldUnlocked ? '检查实验柜 01、实验摘要和照明开关，收齐线索后输入 L-0。'
      : !hasMemoryPage('labPage') ? '实验桌的摘要下面压着第一页。'
      : !hasMemoryPage('level0Page') ? '检查里世界的门。留意黄色走廊里从出生点不远处开始反光的纸页。'
      : !hasMemoryPage('level37Page') ? '实验柜 02 里玻璃瓶的倒影通往拱廊浴池。第三页在深水区蓝牌前的干燥池沿。'
      : '两层的回程信号尚未收齐。输入 ROUTES 0 和 ROUTES 37 查询出口记录。',
  };
  if (command === 'ending') showEndingScreen();
  const output = commands[command] ?? 'UNKNOWN INPUT · 输入 HELP 查看可用指令。';
  appendTerminalLine(`$ ${command || '(empty)'}`);
  appendTerminalLine(output);
  document.querySelector('#terminal-feedback').textContent = output;
  return { entered: false, output };
};

document.addEventListener('submit', (event) => {
  if (event.target.id !== 'terminal-form') return;
  event.preventDefault();
  const input = event.target.elements.command;
  const result = runTerminalCommand(input.value);
  if (result.entered) {
    input.disabled = true;
    event.target.querySelector('button[type="submit"]').disabled = true;
  } else {
    input.value = '';
    input.focus();
  }
});

document.querySelector('#inspect-close').addEventListener('click', () => {
  document.querySelector('#inspect-card').classList.remove('is-visible');
});

const clock = document.querySelector('.clock-label b');
const updateClock = () => {
  clock.textContent = new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).format(new Date());
};
updateClock();
window.setInterval(updateClock, 1000);

const navTrigger = document.querySelector('#nav-trigger');
const openNavigation = () => {
  if (document.body.classList.contains('in-backrooms')) return;
  const drawer = document.querySelector('#navigation-drawer');
  drawer.inert = false;
  drawer.setAttribute('aria-hidden', 'false');
  document.body.classList.add('nav-open');
  navTrigger.setAttribute('aria-expanded', 'true');
};
const closeNavigation = () => {
  const drawer = document.querySelector('#navigation-drawer');
  document.body.classList.remove('nav-open');
  navTrigger.setAttribute('aria-expanded', 'false');
  drawer.inert = true;
  drawer.setAttribute('aria-hidden', 'true');
};
navTrigger.addEventListener('click', () => {
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    openNavigation();
  } else if (document.body.classList.contains('nav-open')) {
    closeNavigation();
  } else {
    openNavigation();
  }
});
navTrigger.addEventListener('pointerenter', () => {
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) openNavigation();
});
document.querySelector('#nav-close').addEventListener('click', closeNavigation);
document.querySelector('#nav-backdrop').addEventListener('click', closeNavigation);
document.querySelector('#panel-nav').addEventListener('click', () => {
  archivePanels.close();
  openNavigation();
});

document.querySelector('#panel-backdrop').addEventListener('click', () => archivePanels.close());
document.querySelector('#panel-close').addEventListener('click', () => archivePanels.close());
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!endingScreen.hidden) endingClose();
    archivePanels.close();
    closeNavigation();
  }
});

window.addEventListener('beforeunload', () => {
  activeBackroomsScene?.dispose();
  lab.dispose();
});

