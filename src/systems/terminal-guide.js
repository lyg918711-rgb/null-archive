import { getEndingChoices, getLevelRecords, getWorldState, hasEvidence, hasItem, hasMemoryPage } from './game-state.js';

// Keep the terminal's hints and its actual unlock requirements in sync.
export function missingCircuitClues() {
  const missing = [];
  if (!hasItem('accessCard')) missing.push({ name: '实验室门禁卡', location: '实验柜的 01 号抽屉' });
  if (!hasEvidence('paperFragment')) missing.push({ name: '未归档的实验摘要', location: '工作台上的实验摘要' });
  if (!hasEvidence('powerNote')) missing.push({ name: '照明回路标记', location: '门边的照明开关' });
  return missing;
}

export function terminalGuide() {
  const { innerWorldUnlocked, activeWorld } = getWorldState();
  if (!innerWorldUnlocked) {
    const missing = missingCircuitClues();
    return missing.length
      ? `还差 ${missing.length} 条记录。请检查${missing.map(clue => clue.location).join('、')}。`
      : '镜像回路的记录已齐。输入 L-0 接通备用回路。';
  }
  if (!hasMemoryPage('labPage')) return '实验桌的摘要下面压着第一页。';
  if (!hasMemoryPage('level0Page')) {
    const switchWorld = activeWorld === 'inner' ? '' : '先切换到里世界，';
    return `${switchWorld}检查实验室的门，走进黄色走廊。入口附近有一张反光的纸页。`;
  }
  if (!hasMemoryPage('level37Page')) return '实验柜 02 里玻璃瓶的倒影通往拱廊浴池。第三页在深水区蓝牌前的干燥池沿。';
  if (getEndingChoices().some(ending => ending.id === 'ordinary' && ending.available)) {
    return '回程记录齐全。输入 ENDING，查看《回到原点》。';
  }
  const completed = new Set(getLevelRecords().filter(record => record.completed).map(record => record.id));
  const routes = ['0', '37'].filter(id => !completed.has(id)).map(id => `ROUTES ${id}`);
  return `请从关内出口离开，顶栏返回不计通关。输入 ${routes.join(' 或 ')} 查询未完成的路线。`;
}
