import { explorations } from '../scenes/exploration-catalog.js';

const existingLevels = {
  0: { name: 'Level 0', title: '黄色迷宫', description: '黄色墙壁构成的迷宫。红色 EXIT 可回实验室，D01 北墙透出蓝光。' },
  11: { name: 'Level 11', title: '无尽城市', description: '在商场街口找到公用电话，拨打四个分机之一，再穿过升起的闸门。' },
  14: { name: 'Level 14', title: '乐园 · Bad End', description: '夜林绿洲看似宁静，但通道没有返回现实的路线。接受实验室的回传信号会记录为坏结局。' },
  23: { name: 'Level 23', title: '石化花园', description: '穿过地表的幽暗森林与蜿蜒隧道，进入由生物荧光照亮的地下光穴，寻找 M.E.G. 基苗前哨。' },
  188: { name: 'Level 188', title: '百窗庭', description: '在旅馆走廊收听三段广播录音，解锁南翼紧急出口。' },
  94: { name: 'Level 94', title: 'Motion', description: '沿北面的土路找到雾中绳索，进入浮空城堡，在王座厅完成三次定格。夜间遇到发条人可进屋躲避，09 号住宅另有出路。' },
  37: { name: 'Level 37', title: '崇高 · 水池房间', description: '从拱廊浴池或螺旋楼梯圆厅进入深水区，沿蓝灯下潜穿过潜廊。拱顶蓄水厅的天窗梯子通向下一层。' },
  '!': { name: 'Level !', title: '逃离走廊', description: '实体从后方追来；只有贴有红色「!」的门可切出，目的地随机。被实体抓住会自动坠入 Level 14 Bad End。' },
  fun: { name: 'Level Fun', title: '派对房间', description: '等候室绿色 EXIT 门通往仓库入口，对面的红门通往逃离走廊。' },
  aero: { name: 'AERO', title: '晴空水岛', description: '乘四段泡泡电梯回到玻璃广场。' },
};

const embedded = (view, path, frameTitle, renderer = view) => ({ view, renderer, path, frameTitle });
const levelScene = {
  0: { view:'level0', renderer:'level0', code:'0000', load: () => import('../scenes/level0.js').then(module => module.createLevel0) },
  11: embedded('level11', 'level11-experience/index.html?v=switchboard-3', '后室 Level 11'),
  14: embedded('level14', 'level14-experience/index.html?v=session-1', '后室 Level 14'),
  23: embedded('level23', 'level23-experience/index.html?v=night-1', '后室 Level 23 · 石化花园'),
  37: embedded('level37', 'level37-experience/index.html?v=jelly-1', '后室 Level 37'),
  94: embedded('level94', 'level94-experience/index.html?v=willow-3', '后室 Level 94'),
  188: embedded('level188', 'level188-experience/index.html?v=court-2', '后室 Level 188'),
  '!': { view:'level-bang', renderer:'levelbang', code:'【', load: () => import('../scenes/level-bang.js').then(module => module.createLevelBang) },
  fun: embedded('level-fun', 'levelfun-experience/index.html?v=emergency-2', '后室 Level Fun', 'levelfun'),
  aero: embedded('level-aero', 'level-aero/index.html?v=tour-1', '晴空水岛'),
};

const levels = new Map();
for (const [id, info] of Object.entries(existingLevels)) {
  levels.set(id, { id, name:info.name, title:info.title, description:info.description, ...levelScene[id] });
}
for (const [id, info] of Object.entries(explorations)) {
  levels.set(id, { id, ...info, view:'explore', exploration:true });
}

const aliases = new Map([
  ['0000', '0'], ['【', '!'], ['bang', '!'],
  ['the end', 'end'], ['sky', 'aero'], ['晴空水岛', 'aero'], ['水岛', 'aero'],
]);

export function findLevel(value) {
  const key = String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  return levels.get(aliases.get(key) ?? key);
}

export function levelInfo(id) {
  // Preserve archived Level 4 records from earlier saves and keep AERO's
  // separate tour record.
  if (id === '4') return {
    name: 'Level 4', title: '空旷办公室',
    description: '在办公区调查四份带日期的记录，按时间顺序整理后使用出口。',
  };
  if (id === 'aero') return null;
  const level = levels.get(id);
  if (!level) return null;
  const { name, title, description } = level;
  return { name, title, description };
}

export const terminalLevelCodes = [...levels.values()].map(level => level.code ?? level.id.toUpperCase());
export const levelLabel = level => level.id === '0' ? level.code : level.id.toUpperCase();
