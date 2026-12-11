import test from 'node:test';
import assert from 'node:assert/strict';
import { TRICKLE_CEILING, clamp01, incAmount, nextTrickle } from '../src/model.js';

test('clamp01 bounds values', () => {
  assert.equal(clamp01(-3), 0);
  assert.equal(clamp01(0.4), 0.4);
  assert.equal(clamp01(9), 1);
});

test('trickle never moves backwards or past the ceiling', () => {
  for (const start of [0, 0.08, 0.5, 0.9, 0.993]) {
    const next = nextTrickle(start, 240, 4200);
    assert.ok(next >= start);
    assert.ok(next <= TRICKLE_CEILING);
  }
});

test('trickle decelerates as progress grows', () => {
  let progress = 0.08;
  let previousDelta = Infinity;
  for (let i = 0; i < 60; i += 1) {
    const next = nextTrickle(progress, 240, 4000);
    const delta = next - progress;
    assert.ok(delta >= 0);
    assert.ok(delta <= previousDelta + 1e-12, 'delta must not grow');
    previousDelta = delta;
    progress = next;
  }
  assert.ok(progress > 0.9, `expected progress to pass 90%, got ${progress}`);
  assert.ok(progress < TRICKLE_CEILING);
});

test('trickle respects elapsed time and falls back safely', () => {
  const quick = nextTrickle(0.2, 100, 4000);
  const slow = nextTrickle(0.2, 1000, 4000);
  assert.ok(slow > quick);
  assert.ok(nextTrickle(0.4, -500, 4000) >= 0.4);
  assert.ok(nextTrickle(0.4, 1e9, 4000) <= TRICKLE_CEILING);
});

test('jitter stays within bounds and never decreases progress', () => {
  const high = nextTrickle(0.5, 240, 4000, 0.04, () => 1);
  const low = nextTrickle(0.5, 240, 4000, 0.04, () => 0);
  assert.ok(high > low);
  assert.ok(low >= 0.5);
  assert.ok(high <= TRICKLE_CEILING);
});

test('incAmount is always a positive step and never completes the bar', () => {
  for (const start of [0, 0.1, 0.5, 0.9, 0.993]) {
    const step = incAmount(start);
    assert.ok(step > 0);
    assert.ok(start + step <= TRICKLE_CEILING);
  }
  assert.ok(incAmount(0.1) > incAmount(0.9));
});
