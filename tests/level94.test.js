import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTrial, marks } from '../public/assets/level94-experience/trial.js';

test('the castle restores completed frames without carrying partial stillness', () => {
  const trial = createTrial();
  trial.restore(1);
  assert.equal(trial.update(0, marks[1], false, .6).count, 1);
  trial.restore(0);
  assert.equal(trial.update(0, marks[1], false, .6).count, 1);
  assert.equal(trial.update(0, marks[1], false, .21).count, 2);
  trial.restore(3);
  assert.equal(trial.update(0, 94, false, .02).exit, true);
});

test('Level 94 requires consecutive stillness at each mark in order', () => {
  const trial = createTrial();
  assert.equal(trial.update(0, marks[1], false, 2).count, 0);
  assert.equal(trial.update(0, 95, false, 2).exit, false);
  assert.equal(trial.update(0, marks[0], false, 1).count, 0);
  assert.equal(trial.update(0, marks[0], true, .05).progress, 0);
  assert.equal(trial.update(0, marks[0], false, .6).count, 0);
  assert.equal(trial.update(3, marks[0], false, 1).progress, 0);
  assert.equal(trial.update(0, marks[0], false, 1.4).count, 1);
  assert.equal(trial.update(0, marks[0], false, 2).count, 1);
});

test('Level 94 only completes once, on the central steps after all three frames', () => {
  const trial = createTrial();
  for (const mark of marks) {
    for (let i = 0; i < 90; i++) assert.equal(trial.update(0, mark, false, 1/60).exit, false);
  }
  assert.equal(trial.update(0, 92, true, .01).count, 3);
  assert.equal(trial.update(3, 95, true, .01).exit, false);
  assert.equal(trial.update(0, 94, true, .01).exit, true);
  assert.equal(trial.update(0, 94, true, .01).exit, false);
});
