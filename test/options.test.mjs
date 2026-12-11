import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, resolveOptions } from '../src/options.js';

test('resolves defaults without mutating them', () => {
  const options = resolveOptions();
  assert.equal(options.height, DEFAULTS.height);
  assert.equal(options.position, 'top');
  assert.equal(options.shadow, true);
  assert.equal(options.minimum, 0.08);
});

test('clamps numeric options into sane ranges', () => {
  const options = resolveOptions({
    height: 999,
    zIndex: '42',
    speed: -10,
    minimum: 5,
    trickleSpeed: 1,
    trickleTau: 0,
    jitter: 2,
    offset: -4,
  });
  assert.equal(options.height, 24);
  assert.equal(options.zIndex, 42);
  assert.equal(options.speed, 0);
  assert.equal(options.minimum, 0.99);
  assert.equal(options.trickleSpeed, 50);
  assert.equal(options.trickleTau, 400);
  assert.equal(options.jitter, 0.05);
  assert.equal(options.offset, 0);
});

test('normalizes invalid enums and booleans', () => {
  const options = resolveOptions({
    position: 'left',
    shadow: 'nope',
    trickle: false,
    ariaBusy: 'yes',
    ariaLabel: '   ',
  });
  assert.equal(options.position, 'top');
  assert.equal(options.shadow, true);
  assert.equal(options.trickle, false);
  assert.equal(options.ariaBusy, false);
  assert.equal(options.ariaLabel, 'Loading');
});

test('only allows namespaced theme custom properties', () => {
  const options = resolveOptions({
    theme: {
      '--stride-gradient': 'red',
      '--stride-height': 6,
      'color': 'blue',
      '--other': 'nope',
      '--stride-x': {},
    },
  });
  assert.deepEqual(options.theme, {
    '--stride-gradient': 'red',
    '--stride-height': '6',
  });
  assert.equal(resolveOptions({ theme: {} }).theme, null);
});

test('configure-style merges keep previous values', () => {
  const first = resolveOptions({ height: 6, theme: { '--stride-glow-color': 'cyan' } });
  const second = resolveOptions({ ...first, position: 'bottom' });
  assert.equal(second.height, 6);
  assert.equal(second.position, 'bottom');
  assert.equal(second.theme['--stride-glow-color'], 'cyan');
});
