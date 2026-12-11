import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCss } from '../src/styles.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFile(path.join(root, file), 'utf8');
const pkg = JSON.parse(await read('package.json'));

function stripModuleSyntax(source) {
  return source
    .replace(/^import[^\n]*\n/gm, '')
    .replace(/^export default[^\n]*\n/gm, '')
    .replace(/^export \{[^}]*\};?[ \t]*\n/gm, '')
    .replace(/^export (const|let|function|class) /gm, '$1 ');
}

const sources = [
  'src/model.js',
  'src/options.js',
  'src/styles.js',
  'src/stride.js',
];

const stripped = [];
for (const file of sources) {
  stripped.push((await read(file)).replace(/^import[^\n]*$/gm, '').replace(/^export default[^\n]*$/gm, ''));
}

const coreVersion = /const VERSION = '([^']+)'/.exec(await read('src/stride.js'))?.[1];
if (coreVersion !== pkg.version) {
  throw new Error(`Version mismatch: package.json ${pkg.version} vs src/stride.js ${coreVersion}`);
}

const body = stripped.map(stripModuleSyntax).join('\n\n');
if (/^\s*(import|export)\s/m.test(body)) {
  throw new Error('Unresolved module syntax in bundle body');
}

const banner = `/*! stride-bar v${pkg.version} | MIT | zero dependencies */`;
const umd = `${banner}
(function (global, factory) {
  if (typeof exports === 'object' && typeof module !== 'undefined') module.exports = factory();
  else if (typeof define === 'function' && define.amd) define(factory);
  else {
    global = typeof globalThis !== 'undefined' ? globalThis : global || self;
    global.Stride = factory();
  }
})(this, function () {
  'use strict';

${body}

  return Stride;
});
`;

new Function(umd);

const css = `/*! stride-bar v${pkg.version} | MIT */\n${buildCss('.stride-root')}`;

await mkdir(path.join(root, 'dist'), { recursive: true });
await writeFile(path.join(root, 'dist/stride.umd.js'), umd);
await writeFile(path.join(root, 'dist/stride.umd.cjs'), umd);
await writeFile(path.join(root, 'dist/stride.css'), css);

const kb = (bytes) => `${(bytes / 1024).toFixed(2)} KB`;
const gz = (text) => gzipSync(Buffer.from(text)).length;

console.log(`stride-bar v${pkg.version}`);
console.log(`  dist/stride.umd.js   ${kb(Buffer.byteLength(umd))}  (gzip ${kb(gz(umd))})`);
console.log(`  dist/stride.css      ${kb(Buffer.byteLength(css))}  (gzip ${kb(gz(css))})`);
