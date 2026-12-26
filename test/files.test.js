const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
require('../js/text.js');
const dir = path.join(__dirname, '..');

test('both languages have the same words', () => {
  const { en, pt } = globalThis.SuecaText;
  assert.deepEqual(Object.keys(pt), Object.keys(en));
  for (const k of Object.keys(en)) assert.equal(typeof pt[k], typeof en[k], k);
  assert.equal(pt.rules.length, en.rules.length);
  const used = new Set([...fs.readFileSync(path.join(dir, 'js/game.js'), 'utf8').matchAll(/\bT\.(\w+)/g)].map((m) => m[1]));
  for (const k of used) assert.ok(k in en, k);
});

test('the page loads only files that are here, nothing from the internet', () => {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const [, f] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (f.startsWith('data:')) continue;
    assert.ok(!/^(https?:)?\/\//.test(f), f);
    assert.ok(fs.existsSync(path.join(dir, f)), f);
  }
});
