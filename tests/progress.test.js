import test from 'node:test';
import assert from 'node:assert/strict';
import { findLevel, terminalLevelCodes } from '../src/systems/levels.js';

// Reload the state module against the same in-memory browser save.
const storage = new Map();
globalThis.window = Object.assign(new EventTarget(), {
  localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  },
});
let session = 0;
const reload = () => import(`../src/systems/game-state.js?session=${++session}`);
const record = (game, id) => game.getLevelRecords().find(entry => entry.id === String(id));
const available = (game, id) => game.getEndingChoices().find(route => route.id === id).available;

test('every advertised terminal code resolves to a unique playable level', () => {
  const advertised = terminalLevelCodes.map(findLevel);
  assert.equal(advertised.length, 16);
  assert.equal(new Set(advertised.map(level => level.id)).size, 16);
  assert.ok(advertised.every(level => level.view && (level.load || level.path)));
  assert.equal(findLevel(' the   end ').id, 'end');
  assert.equal(findLevel('【').id, '!');
  assert.equal(findLevel('0').id, '0');
  assert.equal(findLevel('4'), undefined);
});

test('resume data and the two puzzle milestones survive a reload and clear in a new cycle', async () => {
  storage.clear();
  let game = await reload();
  game.markLevelVisited(94);
  game.markLevelVisited(188);
  game.recordCastleFrames(3);
  assert.equal(game.getCastleFrames(), 0);
  game.recordCastleFrames(1);
  game.recordHotelProgress({radios:[1, 1, 8], powered:true});
  game.recordHotelProgress({radios:[2], powered:false});
  const position = { x:-49, z:-54, yaw:0.1, pitch:-0.3 };
  game.setSceneResume('0000', position);
  assert.equal(game.saveGame(), true);
  game = await reload();
  assert.deepEqual(game.getSceneResume(), { level:'0', position });
  assert.equal(game.getCastleFrames(), 1);
  assert.deepEqual(game.getHotelProgress(), { radios:[1, 2], powered:true });
  game.setSceneResume('94', position);
  assert.deepEqual(game.getSceneResume(), { level:'94' });
  game.startNewCycle();
  game = await reload();
  assert.equal(game.getSceneResume(), null);
  assert.equal(game.getCastleFrames(), 0);
  assert.deepEqual(game.getHotelProgress(), { radios:[], powered:false });
});

test('the second interleaf and special ending follow their timeline conditions', async () => {
  storage.clear();
  let game = await reload();
  game.unlockInnerWorld();
  for (const id of ['labPage','level0Page','level37Page']) game.addMemoryPage(id);
  assert.equal(game.readDrownedInterleaf(), false);
  game.addEvidence('memoryInterleaf');
  game.setTimePeriod('future');
  assert.equal(game.readDrownedInterleaf(), true);
  assert.equal(game.readNextCycleLog(), false);
  for (const id of [0, 37]) {
    game.markLevelVisited(id);
    game.markLevelCompleted(id);
  }
  for (const item of game.getSouvenirCatalog()) game.addSouvenir(item.id);
  assert.equal(game.completeEnding('special'), true);
  assert.equal(game.readNextCycleLog(), false);
  game.startNewCycle();
  game = await reload();
  assert.equal(game.hasPermanentFlag('specialEnding'), true);
  assert.equal(game.readNextCycleLog(), false);
  game.setTimePeriod('future');
  assert.equal(game.readNextCycleLog(), true);
  game = await reload();
  assert.equal(game.hasEvidence('nextCycleLog'), true);
  assert.equal(game.hasEvidence('drownedInterleaf'), false);
});

test('visits survive reload and revisiting preserves completion', async () => {
  storage.clear();
  let game = await reload();
  const ids = [0, 11, 14, 23, 37, 94, 188, '!', 'fun'];
  for (const id of ids) game.markLevelVisited(id);
  game = await reload();
  for (const id of ids) {
    assert.equal(record(game, id).completed, false);
    game.markLevelCompleted(id);
    game.markLevelVisited(String(id));
  }
  game = await reload();
  for (const id of ids) assert.equal(record(game, id).completed, true);
});

test('version 1 saves retain existing progress and refresh outdated descriptions', async () => {
  storage.clear();
  storage.set('null-archive-save-v1', JSON.stringify({
    version: 1,
    levelRecords: [['37', { id: '37', description: '铜钥匙', completed: true }],
      ['23', { completed: false }], ['94', { completed: true }], ['unknown', { completed: true }]],
    memoryPages: ['labPage', 'level37Page'],
    completedEndings: ['hidden'],
  }));
  const game = await reload();
  assert.match(record(game, 37).description, /深水区/);
  assert.equal(record(game, 37).completed, true);
  assert.equal(record(game, 23).completed, false);
  assert.equal(record(game, 94).completed, true);
  assert.equal(record(game, 'unknown'), undefined);
  assert.equal(game.hasMemoryPage('level37Page'), true);
  assert.deepEqual(game.getCompletedEndings(), ['hidden']);
});

test('page 03 unlocks the ordinary route once all other requirements are met', async () => {
  storage.clear();
  let game = await reload();
  game.unlockInnerWorld();
  for (const id of [0, 37]) {
    game.markLevelVisited(id);
    game.markLevelCompleted(id);
  }
  game.addMemoryPage('labPage');
  game.addMemoryPage('level0Page');
  assert.equal(available(game, 'ordinary'), false);
  assert.equal(game.addMemoryPage('level37Page'), true);
  assert.equal(available(game, 'ordinary'), true);
  game = await reload();
  assert.equal(game.addMemoryPage('level37Page'), false);
  assert.equal(game.getMemoryPages().length, 3);
  assert.equal(game.completeEnding('ordinary'), true);
});

test('Level 14 requires in-level acceptance and the bad ending remains readable after reload', async () => {
  storage.clear();
  const game = await reload();
  assert.equal(game.acceptLevel14Ending(), false);
  assert.equal(game.completeEnding('badend'), false);
  game.markLevelVisited(14);
  assert.equal(available(game, 'badend'), false);
  assert.equal(game.completeEnding('badend'), false);
  assert.deepEqual(game.getCompletedEndings(), []);
  assert.equal(record(game, 14).completed, false);
  assert.equal(game.acceptLevel14Ending(), true);
  assert.equal(game.acceptLevel14Ending(), true);
  assert.equal(game.completeEnding('badend'), false);
  const restored = await reload();
  assert.equal(available(restored, 'badend'), true);
  assert.equal(record(restored, 14).completed, true);
  assert.deepEqual(restored.getCompletedEndings(), ['badend']);
});

test('legacy completion alone does not grant the bad ending and legacy endings are readable', async () => {
  storage.clear();
  const key = 'null-archive-save-v1';
  const legacy = { version: 1, levelRecords: [['14', { completed: true }]] };
  storage.set(key, JSON.stringify(legacy));
  let game = await reload();
  assert.equal(record(game, 14).completed, true);
  assert.equal(available(game, 'badend'), false);
  storage.set(key, JSON.stringify({ ...legacy, levelRecords: [], completedEndings: ['badend'] }));
  game = await reload();
  assert.equal(available(game, 'badend'), true);
});

test('Level 37 checkpoint survives reload without completing the route and clears in a new cycle', async () => {
  storage.clear();
  let game = await reload();
  assert.equal(game.getLevel37Checkpoint(), null);
  assert.equal(game.saveLevel37Checkpoint(), false);
  game.markLevelVisited(37);
  assert.equal(game.saveLevel37Checkpoint(), true);
  game = await reload();
  assert.equal(game.getLevel37Checkpoint(), 'deep-water-entrance');
  assert.equal(record(game, 37).completed, false);
  game.startNewCycle();
  game = await reload();
  assert.equal(game.getLevel37Checkpoint(), null);
});

test('watermark requires the correct eras and survives saves without changing signal votes', async () => {
  storage.clear();
  let game = await reload();
  const ending = () => game.getEndingChoices().find(route => route.id === 'signal');
  const original = ending();
  game.addEvidence('drawerRecord');
  assert.equal(game.investigateWatermark('copy'), false);
  game.addEvidence('notice02');
  assert.equal(game.investigateWatermark('stamp'), false);
  game.setTimePeriod('past');
  assert.equal(game.investigateWatermark('stamp'), true);
  assert.equal(game.investigateWatermark('copy'), false);
  game = await reload();
  assert.equal(game.getWatermarkStage(), 'copy');
  game.setTimePeriod('now');
  assert.equal(game.investigateWatermark('copy'), true);
  game.setTimePeriod('future');
  assert.equal(game.investigateWatermark('signal-04'), false);
  game.addMemoryPage('level37Page');
  game.classifyUniverseSignal('signal-04', 'B');
  const votes = game.getUniverseSignals();
  assert.equal(game.investigateWatermark('signal-01'), false);
  assert.equal(game.investigateWatermark('signal-04'), true);
  game = await reload();
  assert.equal(game.getWatermarkStage(), 'solved');
  assert.equal(game.investigateWatermark('signal-04'), false);
  assert.deepEqual(game.getUniverseSignals(), votes);
  assert.deepEqual(ending().missing, original.missing);
  assert.match(ending().body, /发件人是你/);
  game.startNewCycle();
  game = await reload();
  assert.equal(game.getWatermarkStage(), 'stamp');
  assert.equal(ending().body, original.body);
});

test('the player can bring page 03 back before stamping the record', async () => {
  storage.clear();
  const game = await reload();
  game.addMemoryPage('level37Page');
  game.setTimePeriod('past');
  game.addEvidence('notice02');
  game.investigateWatermark('stamp');
  game.setTimePeriod('now');
  game.addEvidence('drawerRecord');
  game.investigateWatermark('copy');
  assert.equal(game.getWatermarkStage(), 'compare');
  assert.equal(game.investigateWatermark('signal-04'), false);
  game.setTimePeriod('future');
  assert.equal(game.investigateWatermark('signal-04'), true);
});

test('arcade task slip persists, requires a real exit and resets with the independent island tour', async () => {
  storage.clear();
  let game=await reload();
  game.markLevelVisited('3999');
  game.markLevelVisited('11');
  game.markLevelVisited('end');
  game.stampArcade('ticket');
  assert.ok(!game.arcadeProgress().ticket);
  for(const stamp of ['issued','ticket','dance','redeemed'])game.stampArcade(stamp);
  assert.ok(!game.arcadeProgress().redeemed);
  game.finishAeroTour();
  game=await reload();
  assert.equal(game.hasAeroTour(),true);
  assert.equal(record(game,'aero'),undefined);
  assert.equal(game.arcadeProgress().ready,false);
  game.markLevelCompleted('end');
  assert.equal(game.arcadeProgress().ready,true);
  game.stampArcade('redeemed');
  game=await reload();
  assert.equal(game.arcadeProgress().redeemed,true);
  assert.equal(record(game,'3999').completed,false);
  assert.equal(record(game,'11').completed,false);
  game.startNewCycle();
  game=await reload();
  assert.ok(!game.arcadeProgress().issued);
  assert.equal(game.hasAeroTour(),false);
});

test('a route requires a valid exit and a visit, including the numeric destination 0', async () => {
  storage.clear();
  let game = await reload();
  game.markLevelCompleted(94, 9);
  game.markLevelVisited('!');
  game.markLevelCompleted('!', 14);
  assert.equal(record(game, '!').completed, false);
  assert.equal(game.getKnownRoutes().size, 0);
  game.markLevelCompleted('!', 0);
  game.markLevelVisited(94);
  game.markLevelCompleted(94, 0);
  game.markLevelVisited(0);
  game.markLevelCompleted(0, 11);
  game.markLevelCompleted(0, 'lab');
  game = await reload();
  assert.deepEqual(game.getKnownRoutes(), new Set(['!>0', '94>0', '0>11', '0>lab']));
  const { routeText } = await import('../src/systems/routes.js');
  assert.match(routeText('!', game.getKnownRoutes()), /✓ Level 0/);
  assert.match(routeText('94', game.getKnownRoutes()), /◇ 标有 09/);
  assert.match(routeText('constructor', game.getKnownRoutes()), /没有/);
});

test('the field recording follows discovered exits and resets with this cycle', async () => {
  storage.clear();
  let game = await reload();
  for (const id of [5, 9, 10]) game.markLevelVisited(id);
  assert.equal(game.hasFieldLoop(), false);
  game.markLevelCompleted(5, 9);
  game.markLevelCompleted(9, 10);
  game.markLevelCompleted(10, 11);
  game = await reload();
  assert.equal(game.hasFieldLoop(), false);
  game.markLevelCompleted(10, 5);
  game.markLevelCompleted(10, '5');
  game = await reload();
  assert.equal(game.hasFieldLoop(), true);
  assert.equal(game.getKnownRoutes().size, 4);
  game.startNewCycle();
  game = await reload();
  assert.equal(game.hasFieldLoop(), false);
  assert.equal(game.getKnownRoutes().size, 0);
});

test('old saves keep level completions without guessing routes and reject stale records', async () => {
  storage.clear();
  const save = { version: 1, aeroTour:true, levelRecords: [['11', { completed: true }], ['9', { completed: false }]] };
  storage.set('null-archive-save-v1', JSON.stringify(save));
  let game = await reload();
  assert.deepEqual(game.getKnownRoutes(), new Set(['aero>plaza']));
  save.knownRoutes = ['11>5','11>999','9>10','!>14','10>5'];
  storage.set('null-archive-save-v1', JSON.stringify(save));
  game = await reload();
  assert.deepEqual(game.getKnownRoutes(), new Set(['aero>plaza','11>5']));
});

test('damaged collections do not erase unrelated progress on the next save', async () => {
  storage.clear();
  storage.set('null-archive-save-v1', JSON.stringify({
    version: 1,
    inventory: {},
    evidence: ['constructor', 'notice01'],
    memoryPages: [['labPage'], 'level37Page'],
    souvenirs: false,
    completedEndings: 'badend',
    permanentFlags: ['specialEnding'],
    sceneResume: { level: '37' },
    level37Checkpoint: 'deep-water-entrance',
  }));
  let game = await reload();
  assert.equal(game.saveGame(), true);
  game = await reload();
  assert.deepEqual(game.getInventory(), []);
  assert.deepEqual(game.getEvidence().map(item => item.id), ['notice01']);
  assert.deepEqual(game.getMemoryPages().map(page => page.id), ['level37Page']);
  assert.deepEqual(game.getCompletedEndings(), []);
  assert.equal(game.hasPermanentFlag('specialEnding'), true);
  assert.deepEqual(game.getSceneResume(), { level: '37' });
  assert.equal(game.getLevel37Checkpoint(), 'deep-water-entrance');
});

test('bad entries in saved pairs do not hide later signal votes or completed exits', async () => {
  storage.clear();
  storage.set('null-archive-save-v1', JSON.stringify({
    version: 1,
    universeClassifications: [null, ['signal-01', 'B']],
    levelRecords: [false, [['0'], { completed: true }], [37, { completed: true }]],
    knownRoutes: ['0>lab', '37>fun'],
    completedEndings: ['badend'],
  }));
  const game = await reload();
  assert.equal(game.getUniverseSignals().find(signal => signal.id === 'signal-01').source, 'B');
  assert.equal(record(game, 0), undefined);
  assert.equal(record(game, 37).completed, true);
  assert.deepEqual([...game.getKnownRoutes()], ['37>fun']);
  assert.deepEqual(game.getCompletedEndings(), ['badend']);
});
