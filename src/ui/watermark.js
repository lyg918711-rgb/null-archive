import { findEvidence, getTimePeriod, getUniverseSignals, getWatermarkStage, investigateWatermark } from '../systems/game-state.js';

const hints = {
  stamp: '盘点条上多出一行空格。切到过去，查看公告板的纸页 02，找找缺失的留底联。',
  copy: '留底章已经盖好。回到现在，打开实验柜的 03 号抽屉。',
  page: '复写件上写着「照水读」。到 Level 37 拱廊浴池的深水区入口找回第 3 页《水面之下》，再去未来的宇宙信息档案核对。',
  compare: '复写件与记忆页吻合。切到未来，在宇宙信息档案中找出被改写的信号。',
  solved: '校勘完成。原文已存入线索档案，结局「互证回声」多了一段记录。',
};

// Each investigation shows only the action available at this place and time.
export function renderWatermark(host, place) {
  const stage = getWatermarkStage();
  const era = getTimePeriod();
  const panel = document.createElement('section');
  panel.className = 'watermark';
  const title = document.createElement('b');
  title.textContent = '水印 · 02:14';
  const text = document.createElement('p');
  text.textContent = hints[stage];
  panel.append(title, text);

  function choice(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.watermark = action;
    button.addEventListener('click', () => {
      if (investigateWatermark(action)) {
        renderWatermark(host, place);
        host.querySelector('.watermark').focus();
      } else {
        button.disabled = true;
        feedback.textContent = '这条信号与倒印的编号不符。试着从右往左读整行数字。';
      }
    });
    panel.append(button);
  }

  const feedback = document.createElement('small');
  feedback.setAttribute('role', 'status');
  if (place === 'notice' && era === 'past' && stage === 'stamp') {
    text.textContent = '这张记录下面垫着一层蓝色复写纸。值班员留下的印章还没干。';
    choice('盖上留底章', 'stamp');
  } else if (place === 'drawer' && era === 'now' && stage === 'copy') {
    text.textContent = '盘点条背后多了一张蓝纸。红章边缘缺了一角，和公告板上的印痕完全吻合。';
    choice('取出复写件', 'copy');
  } else if (place === 'signals' && era === 'future' && stage === 'compare') {
    title.textContent = '水印 · 哪条信号被改写了？';
    text.textContent = '把复写件覆在《水面之下》上，倒印的编号浮了出来。对照下方的四条信号，选出被改写的那一条。';
    for (const signal of getUniverseSignals()) choice(signal.code, signal.id);
  }

  if (stage === 'solved' && place === 'signals') {
    text.textContent = findEvidence('watermarkProof').body + ' ' + hints.solved;
  } else if (['page', 'compare'].includes(stage) && place !== 'notice') {
    const copy = document.createElement('blockquote');
    copy.textContent = '30-90　/　「我们曾收到过来自 B 的信号……」';
    text.after(copy);
  }
  if (place === 'notice' && stage !== 'stamp') {
    const seal = document.createElement('span');
    seal.textContent = '已留底';
    title.append(seal);
  }
  panel.tabIndex = -1;
  panel.append(feedback);
  host.querySelector('.watermark')?.remove();
  host.append(panel);
}
