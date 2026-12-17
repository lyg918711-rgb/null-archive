import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = Object.assign(new EventTarget(), {
  localStorage: { getItem: () => null, setItem: () => {} },
});
const game = await import('../src/systems/game-state.js');
const { missingCircuitClues, terminalGuide } = await import('../src/systems/terminal-guide.js');

test('GUIDE narrows the circuit checklist without unlocking anything', () => {
  game.startNewCycle();
  assert.equal(missingCircuitClues().length, 3);
  game.addItem('accessCard');
  game.addEvidence('paperFragment');
  assert.deepEqual(missingCircuitClues().map(clue => clue.name), ['照明回路标记']);
  assert.match(terminalGuide(), /照明开关/);
  assert.doesNotMatch(terminalGuide(), /抽屉|实验摘要/);
  game.addEvidence('powerNote');
  assert.match(terminalGuide(), /L-0/);
  assert.equal(game.getWorldState().innerWorldUnlocked, false);
});

test('GUIDE follows the world, recovered pages and actual exits, not visits', () => {
  game.startNewCycle();
  game.unlockInnerWorld();
  assert.match(terminalGuide(), /第一页/);
  game.addMemoryPage('labPage');
  assert.match(terminalGuide(), /切换到里世界/);
  game.setActiveWorld('inner');
  assert.doesNotMatch(terminalGuide(), /切换/);
  game.addMemoryPage('level0Page');
  assert.match(terminalGuide(), /蓝牌/);
  game.addMemoryPage('level37Page');
  for (const id of [0, 37]) game.markLevelVisited(id);
  assert.match(terminalGuide(), /ROUTES 0.*ROUTES 37/);
  game.markLevelCompleted(37, 'fun');
  assert.match(terminalGuide(), /ROUTES 0/);
  assert.doesNotMatch(terminalGuide(), /ROUTES 37|ENDING/);
  game.markLevelCompleted(0, 'lab');
  assert.match(terminalGuide(), /ENDING/);
  game.startNewCycle();
  assert.match(terminalGuide(), /01 号抽屉/);
});
