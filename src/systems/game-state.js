const itemCatalog = {
  accessCard: {
    id: 'accessCard', name: '实验室门禁卡', category: '工具',
    description: '旧式门禁卡，边缘有磨损。卡面只剩下“LAB / B”字样。',
    source: '实验柜 · 抽屉 01', use: '用于识别实验室门禁设备。',
  },
  sampleVial: {
    id: 'sampleVial', name: '空白样本瓶', category: '容器',
    description: '一只密封的玻璃样本瓶，标签栏尚未填写。',
    source: '实验柜 · 抽屉 02', use: '可以保存之后找到的样本。',
  },
  sampleKit: {
    id: 'sampleKit', name: '采样工具包', category: '工具',
    description: '包含镊子、一次性手套和封口袋的简易工具包。',
    source: '实验室 · 试剂用品', use: '用于安全地收集实验样本。',
  },
  poolKey: {
    id: 'poolKey', name: '泳池房间钥匙', category: '钥匙',
    description: '从潮湿地面捡到的旧铜钥匙，齿口磨损严重，标签上写着“EXIT”。',
    source: 'Level 37 · 干燥地面的角落', use: '打开 Level 37 中标有 EXIT 的门。',
  },
};

const evidenceCatalog = {
  watermarkStamp: {
    id: 'watermarkStamp', title: '水印 Ⅰ · 留底联', type: '时间记录', source: '过去 · 公告板纸页 02',
    body: '我在 02:14 的设备记录上盖了留底章。背后的复写纸也沾了红印。交班后，留底联会存入实验柜 03 号抽屉。回到现在，看看它还在不在。',
  },
  watermarkCopy: {
    id: 'watermarkCopy', title: '水印 Ⅱ · 受潮的复写件', type: '时间记录', source: '现在 · 实验柜抽屉 03',
    body: '纸上只剩一行倒印的编号「30-90」和半句话「我们曾收到过来自 B 的信号」。页角写着「照水读」。去 Level 37 深水区入口找《水面之下》，再去未来的宇宙信息档案核对原文。',
  },
  watermarkProof: {
    id: 'watermarkProof', title: '水印 Ⅲ · 被抹去的来信', type: '校勘记录', source: '未来 · 宇宙信息档案',
    body: 'RX / 09-03 的原文是「我们曾收到过来自 B 的信号」。有人把「曾」改成了「从未」。改写时间是 02:14，签名栏里盖着我刚刚用过的留底章。',
  },
  notice01: {
    id: 'notice01', title: '实验室值班安排', type: '公告', source: '公告板 · 纸页 01',
    body: '夜间值守：00:00—06:00。终端若在无人操作时自行启动，请勿输入任何回应指令。先切断屏幕电源，再记录发生时间。',
  },
  notice02: {
    id: 'notice02', title: '设备检查记录', type: '记录', source: '公告板 · 纸页 02',
    body: '02:14，主终端出现自动输入现象。键盘未连接，屏幕仍收到指令。记录人备注：输入内容与实验编号相同。',
  },
  nightShift: {
    id: 'nightShift', title: '椅背上的值班便笺', type: '便笺', source: '实验室 · 办公椅',
    body: '“如果我离开后终端又亮起来，不要替我回答。它会记住声音。”字迹在最后一行突然中断。',
  },
  doorLog: {
    id: 'doorLog', title: '门禁异常记录', type: '系统记录', source: '实验室 · 防护门',
    body: '门禁日志显示，事故发生前门锁曾被从内部打开一次。记录中的身份栏为空。',
  },
  powerNote: {
    id: 'powerNote', title: '照明回路标记', type: '设备标记', source: '实验室 · 照明开关',
    body: '开关背面写着“备用回路 L-0”。这个编号没有出现在当前实验室的设备清单中。',
  },
  paperFragment: {
    id: 'paperFragment', title: '未归档的实验摘要', type: '文件', source: '实验桌 · 散落文件',
    body: '摘要提到一次编号为 0000 的空间测绘实验。最后一栏被人撕去，只留下“返回路径尚未验证”。',
  },
  memoryInterleaf: {
    id: 'memoryInterleaf', title: '页缝里的字条', type: '隐藏记忆', source: '记忆之书 · 第一页与第二页之间',
    body: '“如果纸页开始归位，不要只读正面。写下这些字的人并不是实验记录里的那位科学家。”纸条边缘有一行被擦掉的编号：C-03。',
  },
  drownedInterleaf: {
    id: 'drownedInterleaf', title: '空白页上的复写字', type: '隐藏记忆',
    source: '记忆之书 · 第二页与第三页之间',
    body: '原稿写的是「由值班员保管」。复写件的落款却是「由下一次的我保管」。三份回程记录的顺序相同，唯一被改的是签收人。',
  },
  nextCycleLog: {
    id: 'nextCycleLog', title: '留给下一班的回条', type: '跨周目记录',
    source: '未来实验室 · 0000 终端',
    body: '你上次签过的十三件物品依然在接收清单里。03:17 的草丘正重复同一段动作。实验台上还剩一条通向草丘的回程线路。',
  },
  funInvitation: {
    id: 'funInvitation', title: '派对签到回执', type: '现场回执', source: 'Level Fun · 等候室',
    body: '纸帽、气球、蜡烛依次盖了章。接待员把绿色 EXIT 圈了起来，又在对面的红门旁写下：「给迟到的人。进去以前先看清门上的标记。」',
  },
  drawerRecord: {
    id: 'drawerRecord', title: '抽屉盘点条', type: '记录', source: '实验柜 · 抽屉 03',
    body: '盘点条最后一次更新于事故当天。三号抽屉的文件数量比登记值多一份，但没有补充说明。',
  },
  pastDoorLog: {
    id: 'pastDoorLog', title: '事故前门禁日志', type: '时间记录', source: '过去 · 实验室门',
    body: '事故发生前一天，门禁卡曾被用于开启实验室。记录显示门外的读卡器当时尚未安装。',
  },
  futureLabLog: {
    id: 'futureLabLog', title: '未来实验室残存记录', type: '时间记录', source: '未来 · 实验摘要',
    body: '残存日志记载：实验室在事故后仍运行了 11 年。最后一条记录写着“门从里面打开了”。',
  },
  level4Record14: {
    id: 'level4Record14', title: '03/14 · 照明回路异常', type: '值班记录', source: 'Level 4 · 西侧办公桌',
    body: '08:20，办公区照明短暂断电。记录员在页角写下备用编号 L-0，未说明原因。',
  },
  level4Record15: {
    id: 'level4Record15', title: '03/15 · 人员登记', type: '登记表', source: 'Level 4 · 北侧办公桌',
    body: '09:10，实验员进入设施。离开时间栏为空，签名与门禁编号对不上。',
  },
  level4Record18: {
    id: 'level4Record18', title: '03/18 · 防护门记录', type: '门禁日志', source: 'Level 4 · 档案柜旁',
    body: '23:40，西侧防护门从内侧打开。门禁身份字段返回无效字符。',
  },
  level4Record21: {
    id: 'level4Record21', title: '03/21 · 终端异常', type: '事件记录', source: 'Level 4 · 终端桌',
    body: '02:14，主终端在键盘断开的情况下收到指令。屏幕只显示四位数字：0000。',
  },
};

const memoryPageCatalog = {
  labPage: {
    id: 'labPage', number: '01', title: '实验前一夜', location: '实验室 · 散落文件',
    text: '编号 0000 的空间测绘实验将在今晚进行。终端显示的走廊长度与图纸不符。我把这一页留在实验桌上，免得明天忘记检查。',
  },
  level0Page: {
    id: 'level0Page', number: '02', title: '黄色走廊', location: 'Level 0 · 迷宫角落',
    text: '我记得那些灯。每经过一个转角，它们都会短暂熄灭。再亮起时，墙上的标记就多了一笔。我不知道是谁在跟着我记录。',
  },
  level37Page: {
    id: 'level37Page', number: '03', title: '水面之下', location: 'Level 37 · 拱廊浴池，深水区入口',
    text: '水面映出的房间比眼前多一扇门。我没有走进去，但门后有人用我的声音说：“这不是第一次。”',
  },
};

const souvenirCatalog = [
  { id: 'tarotCard', number: '01', name: '塔罗牌', icon: '▱', source: '实验室 · 实验摘要旁', description: '牌面画着一扇没有把手的门，边角沾着黄色粉尘。' },
  { id: 'tapeRoll', number: '02', name: '一卷胶带', icon: '◎', source: '里世界实验室 · 实验柜顶层', description: '剩下半卷的灰色胶带，内圈写着一个模糊的日期。' },
  { id: 'catnipBall', number: '03', name: '猫薄荷球', icon: '◉', source: '实验室 · 办公椅旁', description: '一只缝线松开的布球，靠近时有淡淡的草叶气味。' },
  { id: 'wallBanana', number: '04', name: '粘在墙上的香蕉', icon: '⌒', source: '实验室 · 公告板上方', description: '香蕉被胶带固定在墙上，表皮仍然新鲜。' },
  { id: 'bunnyToy', number: '05', name: '兔子玩偶', icon: '♧', source: '里世界实验室 · 桌边阴影', description: '一只褪色的兔子玩偶，胸口绣着不属于实验室的编号。' },
  { id: 'deadGoldfish', number: '06', name: '一条死掉的金鱼', icon: '≈', source: '里世界实验室 · 采样用品旁', description: '小玻璃罐里装着一条静止的金鱼，水面没有任何波纹。' },
  { id: 'perfume', number: '07', name: '一罐香水', icon: '♢', source: '实验室 · 实验柜抽屉 01', description: '玻璃香水瓶已经空了，瓶身却残留着陌生的花香。' },
  { id: 'tinCan', number: '08', name: '一个空的铁罐子', icon: '▥', source: '实验室 · 实验柜抽屉 02', description: '没有标签的空铁罐，摇晃时里面传来水声。' },
  { id: 'bottleOcean', number: '09', name: '一块瓶中海', icon: '◉', source: '记忆之书 · 纸页夹层', description: '密封瓶子里装着一片微缩海面，浪潮始终朝同一个方向涌动。' },
  { id: 'handCream', number: '10', name: '一支护手霜', icon: '▱', source: '角色资料 · 资料卡夹层', description: '挤不出东西的护手霜软管，标签上印着实验室的旧标志。' },
  { id: 'headphones', number: '11', name: '一个头戴式耳机', icon: 'Ω', source: '网页终端 · 主机背面', description: '耳机里没有音乐，只有很远处传来的脚步声。' },
  { id: 'blueFingernail', number: '12', name: '一个蓝色的指甲', icon: '⌒', source: '宇宙信息档案 · 信号 03', description: '一枚被染成蓝色的指甲，背面刻着细小的刻度。' },
  { id: 'greenIronBall', number: '13', name: '一个绿色的铁球', icon: '●', source: '实验室 · 实验柜抽屉 03', description: '沉重的绿色铁球表面没有接缝，内部却传来轻微回响。' },
];

const universeSignalCatalog = [
  {
    id: 'signal-01', code: 'RX / 02-17', title: '原始世界声明',
    text: '你所在的宇宙 A 是一份仿制记录。实验室保存的所有日志都经过修订。不要相信你最先读到的版本。',
  },
  {
    id: 'signal-02', code: 'RX / 11-04', title: '不存在的发送者',
    text: '宇宙 B 并不存在。你收到的所谓 B 信号，是由 C 的中继站伪装出来的。',
  },
  {
    id: 'signal-03', code: 'RX / 06-02', title: '起源争议',
    text: 'B 才是原始宇宙。A 是一次测绘实验的副本，C 只是从 B 分裂出的回声。',
  },
  {
    id: 'signal-04', code: 'RX / 09-03', title: '互相矛盾的记录',
    text: 'C 才是原始宇宙。我们从未收到过来自 B 的信号；如果你看见 B 的声明，那是 A 在模仿我们。',
  },
];

const inventory = new Map();
const evidence = new Map();
const memoryPages = new Map();
const souvenirs = new Set();
const universeClassifications = new Map();
import { findLevel, levelInfo } from './levels.js';
import { exits } from './routes.js';


const levelRecords = new Map();
const knownRoutes=new Set();
export const getKnownRoutes=()=>new Set(knownRoutes);
export const hasFieldLoop=()=>['5>9','9>10','10>5'].every(key=>knownRoutes.has(key));
let arcade = {};
let aeroTour = false;
export const hasAeroTour = () => aeroTour;
export function finishAeroTour() {
  aeroTour = true;
  knownRoutes.add('aero>plaza');
  saveProgress();
}
export function arcadeProgress() {
  const stamp = ['9','10','33','5','end','23'].some(id => levelRecords.get(id)?.completed);
  return { ...arcade, stamp, ready: Boolean(arcade.ticket && arcade.dance && stamp) };
}
export function stampArcade(key) {
  if (!levelRecords.has('3999')) return;
  if (key === 'issued' || (arcade.issued && (key === 'ticket' || key === 'dance')) ||
      (key === 'redeemed' && arcadeProgress().ready)) {
    arcade[key] = true;
    saveProgress();
  }
}
const completedEndings = new Set();
const permanentFlags = new Set();
let innerWorldUnlocked = false;
let activeWorld = 'surface';
let activeTimePeriod = 'now';
let level37Checkpoint = null;
let sceneResume = null;
let castleFrames = 0;
let hotelProgress = { radios: [], powered: false };

const SAVE_KEY = 'null-archive-save-v1';
const saveProgress = () => {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 1,
      inventory: [...inventory.keys()],
      evidence: [...evidence.keys()],
      memoryPages: [...memoryPages.keys()],
      souvenirs: [...souvenirs],
      universeClassifications: [...universeClassifications.entries()],
      levelRecords: [...levelRecords.entries()],
      knownRoutes:[...knownRoutes],
      arcade, aeroTour,
      completedEndings: [...completedEndings],
      permanentFlags: [...permanentFlags],
      innerWorldUnlocked,
      activeWorld,
      activeTimePeriod,
      level37Checkpoint,
      sceneResume,
      castleFrames,
      hotelProgress,
    }));
    return true;
  } catch {
    // Storage can be disabled or full; gameplay remains available in memory.
    return false;
  }
};

export const saveGame = () => saveProgress();

// A damaged collection must not abort restoration of the rest of a v1 save.
const savedList = value => Array.isArray(value) ? value : [];
const savedPairs = value => savedList(value).filter(Array.isArray);
const isLevelId = value => typeof value === 'string' || Number.isInteger(value);

function restoreCatalog(ids, catalog, target) {
  for (const id of savedList(ids)) {
    if (typeof id === 'string' && Object.hasOwn(catalog, id)) target.set(id, catalog[id]);
  }
}

const restoreProgress = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? 'null');
    if (saved?.version !== 1) return;
    aeroTour = saved.aeroTour === true;
    if (saved.arcade?.issued === true) {
      arcade = { issued:true, ticket:saved.arcade.ticket===true, dance:saved.arcade.dance===true };
      arcade.redeemed = arcade.ticket && arcade.dance && saved.arcade.redeemed===true;
    }
    restoreCatalog(saved.inventory, itemCatalog, inventory);
    restoreCatalog(saved.evidence, evidenceCatalog, evidence);
    restoreCatalog(saved.memoryPages, memoryPageCatalog, memoryPages);
    savedList(saved.souvenirs).forEach((id) => { if (souvenirCatalog.some((item) => item.id === id)) souvenirs.add(id); });
    savedPairs(saved.universeClassifications).forEach(([id, source]) => {
      if (universeSignalCatalog.some((signal) => signal.id === id) && ['A', 'B', 'C', 'UNKNOWN'].includes(source)) universeClassifications.set(id, source);
    });
    savedPairs(saved.levelRecords).forEach(([id, record]) => {
      if (!isLevelId(id)) return;
      const key = String(id);
      if (levelInfo(key) && typeof record?.completed === 'boolean') {
        levelRecords.set(key, { id: key, ...levelInfo(key), completed: record.completed });
      }
    });
    if(Array.isArray(saved.knownRoutes)){
      for(const [from,targets] of Object.entries(exits)){
        if(!levelRecords.get(from)?.completed)continue;
        for(const to of Object.keys(targets)){
          const key=from+'>'+to;
          if(saved.knownRoutes.includes(key))knownRoutes.add(key);
        }
      }
    }
    if(aeroTour)knownRoutes.add('aero>plaza');
    savedList(saved.completedEndings).filter((id) => ['ordinary', 'signal', 'hidden', 'special', 'badend'].includes(id)).forEach((id) => completedEndings.add(id));
    savedList(saved.permanentFlags).filter((id) => ['specialEnding'].includes(id)).forEach((id) => permanentFlags.add(id));
    innerWorldUnlocked = saved.innerWorldUnlocked === true;
    activeWorld = innerWorldUnlocked && saved.activeWorld === 'inner' ? 'inner' : 'surface';
    activeTimePeriod = ['past', 'now', 'future'].includes(saved.activeTimePeriod) ? saved.activeTimePeriod : 'now';
    if (saved.level37Checkpoint === 'deep-water-entrance') level37Checkpoint = saved.level37Checkpoint;
    if (isLevelId(saved.sceneResume?.level)) setSceneResume(saved.sceneResume.level, saved.sceneResume.position);
    castleFrames = validCastleFrames(saved.castleFrames);
    hotelProgress = validHotelProgress(saved.hotelProgress);
  } catch {
    // Ignore malformed saves and start a clean session.
  }
};

restoreProgress();

export const getLevel37Checkpoint = () => level37Checkpoint;
export const getSceneResume = () => sceneResume;

export function setSceneResume(id, position) {
  const level = findLevel(id);
  sceneResume = level ? { level:level.id } : null;
  if (level?.id !== '0' || !position) return;
  const { x, z, yaw, pitch } = position;
  if ([x, z, yaw, pitch].every(Number.isFinite)) {
    sceneResume.position = { x, z, yaw, pitch };
  }
}

function validCastleFrames(count) {
  return Number.isInteger(count) && count >= 0 && count <= 3 ? count : 0;
}
function validHotelProgress(progress) {
  const radios = Array.isArray(progress?.radios)
    ? [...new Set(progress.radios.filter(index => Number.isInteger(index) && index >= 0 && index <= 2))]
    : [];
  return { radios, powered: progress?.powered === true };
}
export const getCastleFrames = () => castleFrames;
export function recordCastleFrames(count) {
  if (!levelRecords.has('94') || count !== castleFrames + 1 || !validCastleFrames(count)) return;
  castleFrames = count;
  saveProgress();
}
export const getHotelProgress = () => hotelProgress;
export function recordHotelProgress(progress) {
  if (!levelRecords.has('188')) return;
  const next = validHotelProgress(progress);
  hotelProgress = {
    radios: [...new Set([...hotelProgress.radios, ...next.radios])],
    powered: hotelProgress.powered || next.powered,
  };
  saveProgress();
}

export function saveLevel37Checkpoint() {
  if (!levelRecords.has('37')) return false;
  level37Checkpoint = 'deep-water-entrance';
  return saveProgress();
}

const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

export const getInventory = () => [...inventory.values()];
export const getEvidence = () => [...evidence.values()];
export const getMemoryPages = () => [...memoryPages.values()].sort((a, b) => Number(a.number) - Number(b.number));
export const findItem = (id) => itemCatalog[id] ?? null;
export const findEvidence = (id) => evidenceCatalog[id] ?? null;
export const findMemoryPage = (id) => memoryPageCatalog[id] ?? null;
export const findSouvenir = (id) => souvenirCatalog.find((item) => item.id === id) ?? null;
export const getSouvenirs = () => souvenirCatalog.filter((item) => souvenirs.has(item.id));
export const getSouvenirCatalog = () => [...souvenirCatalog];
export const hasSouvenir = (id) => souvenirs.has(id);
export const hasMemoryPage = (id) => memoryPages.has(id);
export const hasEvidence = (id) => evidence.has(id);
export const hasItem = (id) => inventory.has(id);
export const getWorldState = () => ({ innerWorldUnlocked, activeWorld });
export const getTimePeriod = () => activeTimePeriod;
export const getLevelRecords = () => [...levelRecords.values()];
export const getCompletedEndings = () => [...completedEndings];
export const hasPermanentFlag = (id) => permanentFlags.has(id);

export function readDrownedInterleaf() {
  if (!['labPage', 'level0Page', 'level37Page'].every(hasMemoryPage) ||
      !hasEvidence('memoryInterleaf') || activeTimePeriod !== 'future') return false;
  return addEvidence('drownedInterleaf');
}

export function readNextCycleLog() {
  if (!hasPermanentFlag('specialEnding') || (completedEndings.has('special') && getEndingChoices().find(ending => ending.id === 'special').available) ||
      activeTimePeriod !== 'future') return false;
  return addEvidence('nextCycleLog');
}
export const getEndingChoices = () => {
  const mainRouteComplete = innerWorldUnlocked
    && ['labPage', 'level0Page', 'level37Page'].every((id) => memoryPages.has(id))
    && ['0', '37'].every((id) => levelRecords.get(id)?.completed === true);
  const signalsAssessed = universeSignalCatalog.every((signal) => {
    const source = universeClassifications.get(signal.id);
    return source && source !== 'UNKNOWN';
  });
  const interleafFound = evidence.has('memoryInterleaf');
  const fullCollection = souvenirs.size === souvenirCatalog.length;
  return [
    { id: 'ordinary', title: '回到原点', kind: '普通结局', available: mainRouteComplete, missing: [['里世界已解锁', innerWorldUnlocked], ['三页记忆已归位', ['labPage', 'level0Page', 'level37Page'].every((id) => memoryPages.has(id))], ['Level 0 与 Level 37 已完成', ['0', '37'].every((id) => levelRecords.get(id)?.completed === true)]], body: '0000 并非房间编号。那是你写给测绘仪的回程坐标。事故发生时，仪器把实验员的声音当成了回程信号，每次听到它便复制一间实验室。你把三页记录依次放回桌上，拔下仍在重播的麦克风。门后的灯第一次没有跟着你的呼吸闪烁。' },
    { id: 'signal', title: '互证回声', kind: '支线结局', available: mainRouteComplete && signalsAssessed, missing: [['完成主线路线', mainRouteComplete], ['为四条信号判断来源', signalsAssessed]], body: '四条信号并没有给出同一个答案。你没有选出唯一的真相，而是把矛盾本身留在了档案里。'
      + (hasEvidence('watermarkProof') ? ' 你把复写件贴上屏幕。隔着那枚红章，「从未」两个字慢慢褪去，露出了底下的「曾」。终端响了一声。来自 B 的第一封信，发件人是你。' : '') },
    { id: 'hidden', title: '书页背面', kind: '隐藏结局', available: mainRouteComplete && interleafFound, missing: [['完成主线路线', mainRouteComplete], ['发现记忆之书的页缝字条', interleafFound]], body: '夹层里的字迹与你的笔迹相同。日期却在实验开始之前。那本书记下的，或许不是回忆，而是一次次重来的记录。'
      + (hasEvidence('drownedInterleaf') ? ' 你对着那行褪色的签名念出自己的名字。扬声器没响，隔壁却传来拖动椅子的声音。那里有人在等你签收。' : '') },
    { id: 'special', title: '档案之外', kind: '特殊结局', available: mainRouteComplete && interleafFound && fullCollection, missing: [['完成隐藏结局条件', mainRouteComplete && interleafFound], ['集齐 13 件纪念品', fullCollection]], body: '十三件物品在桌面围成一圈。终端显示：记录者已确认。页面关闭后，档案仍记得你。' },
    { id: 'badend', title: '乐园的挽留', kind: 'BAD END · 坏结局', available: completedEndings.has('badend'), missing: [['在 Level 14 接受结局', completedEndings.has('badend')]], body: '夜林没有出口。你接受了实验室传来的回程信号，却再也无法确认自己离开的究竟是乐园，还是现实。档案将这次选择记作 Bad End。' },
  ].map((ending) => ({ ...ending, missing: ending.missing.filter(([, ready]) => !ready).map(([label]) => label) }));
};
export const getUniverseSignals = () => universeSignalCatalog.map((signal) => ({
  ...signal,
  source: universeClassifications.get(signal.id) ?? 'UNKNOWN',
}));

export function classifyUniverseSignal(id, source) {
  if (!universeSignalCatalog.some((signal) => signal.id === id)) return false;
  if (!['A', 'B', 'C', 'UNKNOWN'].includes(source)) return false;
  if (universeClassifications.get(id) === source) return false;
  universeClassifications.set(id, source);
  saveProgress();
  const signal = getUniverseSignals().find((entry) => entry.id === id);
  emit('archive:universe-classified', { signal });
  return true;
}

export function unlockInnerWorld() {
  if (innerWorldUnlocked) return false;
  innerWorldUnlocked = true;
  saveProgress();
  emit('archive:world-unlocked', { world: 'inner' });
  return true;
}

export function setActiveWorld(world) {
  if (!['surface', 'inner'].includes(world) || (world === 'inner' && !innerWorldUnlocked) || world === activeWorld) return false;
  activeWorld = world;
  saveProgress();
  emit('archive:world-changed', { world });
  return true;
}

export function setTimePeriod(period) {
  if (!['past', 'now', 'future'].includes(period) || period === activeTimePeriod) return false;
  activeTimePeriod = period;
  saveProgress();
  emit('archive:time-changed', { period });
  return true;
}

export function addItem(id) {
  const item = findItem(id);
  if (!item) return false;
  if (inventory.has(id)) return false;
  inventory.set(id, item);
  saveProgress();
  emit('archive:inventory-updated', { item });
  return true;
}

export function addEvidence(id) {
  const clue = findEvidence(id);
  if (!clue) return false;
  if (evidence.has(id)) return false;
  evidence.set(id, clue);
  saveProgress();
  emit('archive:evidence-updated', { evidence: clue });
  return true;
}

// The collected documents are the checkpoints, including across saves and new cycles.
export function getWatermarkStage() {
  if (hasEvidence('watermarkProof')) return 'solved';
  if (!hasEvidence('watermarkStamp')) return 'stamp';
  if (!hasEvidence('watermarkCopy')) return 'copy';
  return hasMemoryPage('level37Page') ? 'compare' : 'page';
}

export function investigateWatermark(action) {
  const stage = getWatermarkStage();
  if (stage === 'stamp' && activeTimePeriod === 'past' && action === 'stamp' && hasEvidence('notice02')) {
    return addEvidence('watermarkStamp');
  }
  if (stage === 'copy' && activeTimePeriod === 'now' && action === 'copy' && hasEvidence('drawerRecord')) {
    return addEvidence('watermarkCopy');
  }
  if (stage === 'compare' && activeTimePeriod === 'future' && action === 'signal-04') {
    return addEvidence('watermarkProof');
  }
  return false;
}

export function addMemoryPage(id, origin = null) {
  const page = findMemoryPage(id);
  if (!page || memoryPages.has(id)) return false;
  memoryPages.set(id, page);
  saveProgress();
  emit('archive:memory-page-restored', { page, origin });
  return true;
}

export function addSouvenir(id) {
  const souvenir = findSouvenir(id);
  if (!souvenir || souvenirs.has(id)) return false;
  souvenirs.add(id);
  saveProgress();
  emit('archive:souvenir-updated', { souvenir, count: souvenirs.size, total: souvenirCatalog.length });
  return true;
}

export function markLevelVisited(id) {
  const key = String(id);
  if (!levelInfo(key)) return;
  const previous = levelRecords.get(key);
  levelRecords.set(key, { id: key, ...levelInfo(key), completed: previous?.completed ?? false });
  saveProgress();
}

export function markLevelCompleted(id,to) {
  const key = String(id);
  const record = levelRecords.get(key);
  if (!record) return;
  if (to !== undefined) {
    if (!Object.hasOwn(exits[key] ?? {}, to)) return;
    knownRoutes.add(key + '>' + to);
  }
  levelRecords.set(key, { ...record, completed: true });
  saveProgress();
}

export function completeEnding(id) {
  if (id === 'badend') return false;
  const ending = getEndingChoices().find((choice) => choice.id === id);
  if (!ending?.available || completedEndings.has(id)) return false;
  completedEndings.add(id);
  if (id === 'special') permanentFlags.add('specialEnding');
  saveProgress();
  emit('archive:ending-completed', { ending, completed: [...completedEndings], permanent: [...permanentFlags] });
  return true;
}

export function acceptLevel14Ending() {
  const record = levelRecords.get('14');
  if (!record) return false;
  const firstAcceptance = !completedEndings.has('badend');
  if (!firstAcceptance && record.completed) return true;

  levelRecords.set('14', { ...record, completed: true });
  knownRoutes.add('14>lab');
  completedEndings.add('badend');
  saveProgress();
  if (firstAcceptance) {
    const ending = getEndingChoices().find((choice) => choice.id === 'badend');
    emit('archive:ending-completed', { ending, completed: [...completedEndings], permanent: [...permanentFlags] });
  }
  return true;
}

export function startNewCycle() {
  inventory.clear();
  evidence.clear();
  memoryPages.clear();
  souvenirs.clear();
  universeClassifications.clear();
  levelRecords.clear();
  knownRoutes.clear();
  for (const ending of [...completedEndings]) {
    if (ending !== 'badend') completedEndings.delete(ending);
  }
  arcade = {};
  aeroTour = false;
  level37Checkpoint = null;
  sceneResume = null;
  castleFrames = 0;
  hotelProgress = { radios: [], powered: false };
  innerWorldUnlocked = false;
  activeWorld = 'surface';
  activeTimePeriod = 'now';
  saveProgress();
}

export function grantAllArchiveData() {
  const before = { items: inventory.size, evidence: evidence.size, pages: memoryPages.size };
  Object.keys(itemCatalog).forEach(addItem);
  Object.keys(evidenceCatalog).forEach(addEvidence);
  Object.keys(memoryPageCatalog).forEach((id) => addMemoryPage(id));
  return {
    items: inventory.size - before.items,
    evidence: evidence.size - before.evidence,
    pages: memoryPages.size - before.pages,
  };
}
