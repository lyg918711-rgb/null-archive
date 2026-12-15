import { explorations } from '../scenes/exploration-catalog.js';
import { createAmbience } from './ambience.js';
const TRACKS = {
  ...Object.fromEntries(Object.entries(explorations).map(([id,{track}])=>[id,'/assets/bgm/'+track+'.mp3'])),
  '0': '/assets/bgm/level0.mp3',
  '4': '/assets/bgm/lesiakower-dreamcore-alarm-clock-581918.mp3',
  '11': '/assets/bgm/level11.mp3',
  '14': '/assets/bgm/badend.mp3',
  '23': '/assets/bgm/lesiakower-dreamcore-alarm-clock-581918.mp3',
  '94': '/assets/bgm/level94.mp3',
  '188': '/assets/bgm/level188.mp3',
  '37': '/assets/bgm/37.mp3',
  '!': '/assets/bgm/badend.mp3',
  fun: '/assets/bgm/fun.mp3',
  aero: '/assets/bgm/sky.mp3',
};

export function createBackroomsBgm(buttons) {
  const ambience = createAmbience();
  const controls = [...buttons];
  const players = [new Audio(), new Audio()];
  players.forEach((player) => {
    player.loop = true;
    player.preload = 'none';
    player.volume = 0;
  });

  let active = null;
  let currentLevel = null;
  let muted = false;
  let blocked = false;
  let generation = 0;
  let fadeFrame = 0;

  const updateButton = () => {
    controls.forEach((button) => {
      button.hidden = currentLevel === null;
      button.setAttribute('aria-pressed', String(!muted && !blocked));
      button.setAttribute('aria-label', blocked || muted ? '开启背景音乐' : '关闭背景音乐');
      button.textContent = blocked ? '♫ 点击播放' : muted ? '♫ 音乐已关' : '♫ 音乐';
      button.title = muted || blocked ? '开启背景音乐' : '关闭背景音乐';
    });
  };

  const fade = (targets, duration, token, onComplete) => {
    cancelAnimationFrame(fadeFrame);
    const entries = players.map((player) => ({
      player,
      from: player.volume,
      to: targets.get(player) ?? 0,
    }));
    const start = performance.now();
    const tick = (now) => {
      if (token !== generation) return;
      const t = Math.min(1, (now - start) / duration);
      const eased = t * t * (3 - 2 * t);
      entries.forEach(({ player, from, to }) => { player.volume = from + (to - from) * eased; });
      if (t < 1) fadeFrame = requestAnimationFrame(tick);
      else onComplete?.();
    };
    fadeFrame = requestAnimationFrame(tick);
  };

  const pauseAll = () => players.forEach((player) => {
    player.pause();
    player.volume = 0;
  });

  const play = (level = currentLevel) => {
    const key = level === 'bang' ? '!' : String(level);
    const source = TRACKS[key];
    if (!source) return stop();

    currentLevel = key;
    blocked = false;
    updateButton();
    if (muted) return;
    ambience.play(key);

    const alreadyPlaying = players.find((player) => player.dataset.track === source && !player.paused);
    if (alreadyPlaying) {
      active = alreadyPlaying;
      const token = ++generation;
      fade(new Map([[alreadyPlaying, 0.28]]), 350, token);
      return;
    }

    const next = players.find((player) => player !== active);
    const previous = active;
    next.pause();
    next.currentTime = 0;
    next.dataset.track = source;
    next.src = source;
    next.volume = 0;
    const token = ++generation;
    let playback;
    try { playback = next.play(); } catch { playback = Promise.reject(); }

    Promise.resolve(playback).then(() => {
      if (token !== generation) { next.pause(); return; }
      blocked = false;
      active = next;
      updateButton();
      const targets = new Map([[next, muted ? 0 : 0.28]]);
      if (previous && previous !== next) targets.set(previous, 0);
      fade(targets, 850, token, () => {
        if (previous && previous !== next) previous.pause();
      });
    }).catch(() => {
      if (token !== generation) return;
      blocked = true;
      if (previous) {
        fade(new Map(), 300, token, pauseAll);
      }
      updateButton();
    });
  };

  const stop = () => {
    ambience.stop();
    currentLevel = null;
    blocked = false;
    updateButton();
    const token = ++generation;
    fade(new Map(), 400, token, pauseAll);
  };

  const pause = () => {
    ambience.stop();
    const token = ++generation;
    fade(new Map(), 300, token, pauseAll);
  };

  const resume = () => {
    if (currentLevel !== null && !muted) play(currentLevel);
  };

  controls.forEach((button) => button.addEventListener('click', () => {
    if (muted || blocked) {
      muted = false;
      blocked = false;
      play(currentLevel);
    } else {
      muted = true;
      ambience.stop();
      const token = ++generation;
      fade(new Map(), 250, token, pauseAll);
      updateButton();
    }
  }));

  updateButton();
  return { play, stop, pause, resume };
}
