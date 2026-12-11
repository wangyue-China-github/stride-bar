import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCss } from '../src/styles.js';

test('shadow CSS uses functional :host() selectors', () => {
  const css = buildCss(':host');
  assert.ok(css.includes(':host([data-mode="container"])'));
  assert.ok(css.includes(':host([data-position="bottom"])'));
  assert.ok(css.includes(':host([data-state="fading"])'));
  assert.ok(css.includes(':host([data-state="done"])'));
  assert.ok(!/:host\[/.test(css));
});

test('light DOM CSS scopes host states with the root class', () => {
  const css = buildCss('.stride-root');
  assert.ok(css.includes('.stride-root[data-mode="container"]'));
  assert.ok(css.includes('.stride-root[data-position="bottom"]'));
  assert.ok(css.includes('.stride-root[data-state="fading"]'));
});

test('no template placeholders survive', () => {
  for (const selector of [':host', '.stride-root']) {
    assert.ok(!buildCss(selector).includes('{{'));
  }
});
