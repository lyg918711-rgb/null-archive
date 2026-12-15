import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameRateSample } from '../public/assets/frame-rate-sample.js';

test('slow frames keep their full duration', () => {
  const sample = createFrameRateSample();
  for (let time = 0; time < 4000; time += 100) assert.equal(sample.record(time), null);
  assert.equal(sample.record(4000), 10);
});

test('the first frame only establishes the timestamp', () => {
  const sample = createFrameRateSample(400);
  assert.equal(sample.record(100), null);
  assert.equal(sample.record(125), null);
  assert.equal(sample.record(200), null);
  assert.equal(sample.record(500), 7.5);
});

test('reset discards the partial window and the pause between frames', () => {
  const sample = createFrameRateSample(100);
  assert.equal(sample.record(0), null);
  assert.equal(sample.record(30), null);
  sample.reset();
  assert.equal(sample.record(1040), null);
  assert.equal(sample.record(1090), null);
  assert.equal(sample.record(1140), 20);
});
