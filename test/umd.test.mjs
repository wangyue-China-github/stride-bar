import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const Stride = require('../dist/stride.umd.cjs');

test('UMD build exposes the facade', () => {
  assert.equal(typeof Stride.create, 'function');
  assert.equal(typeof Stride.start, 'function');
  assert.equal(typeof Stride.promise, 'function');
  assert.equal(Stride.version, pkg.version);
  assert.equal(typeof Stride.Bar, 'function');
});

test('SSR-safe: lifecycle works without a DOM', () => {
  const bar = Stride.create();
  bar.start();
  assert.equal(bar.status, 'active');
  assert.ok(Math.abs(bar.progress - 0.08) < 1e-9);
  bar.inc();
  assert.ok(bar.progress > 0.08);
  bar.done();
  assert.equal(bar.status, 'done');
  assert.equal(bar.progress, 1);
  bar.remove();
  assert.equal(bar.status, 'idle');
  assert.equal(bar.progress, 0);
});

test('promise helper completes the bar and preserves values', async () => {
  const bar = Stride.create();
  const value = await bar.promise(Promise.resolve('payload'));
  assert.equal(value, 'payload');
  assert.equal(bar.status, 'done');
  assert.equal(bar.progress, 1);
});

test('promise helper completes on rejection and rethrows', async () => {
  const bar = Stride.create();
  await assert.rejects(bar.promise(Promise.reject(new Error('boom'))), /boom/);
  assert.equal(bar.status, 'done');
  bar.remove();
});

test('listeners fire in order and can unsubscribe', () => {
  const bar = Stride.create({ trickle: false });
  const seen = [];
  const off = bar.on('progress', (detail) => seen.push(detail.progress));
  bar.start();
  bar.set(0.5);
  assert.deepEqual(seen.map((value) => Math.round(value * 100)), [8, 50]);
  off();
  bar.set(0.6);
  assert.equal(seen.length, 2);
  bar.remove();
});

test('destroy is final', () => {
  const bar = Stride.create();
  bar.destroy();
  bar.start();
  assert.equal(bar.status, 'idle');
});
