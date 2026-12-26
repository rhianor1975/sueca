const test = require('node:test');
const assert = require('node:assert');
const Sound = require('../js/sound.js');

test('every sound can be heard, is not distorted and ends quietly', () => {
  for (const name of Sound.names) {
    const s = Sound.make(name);
    let peak = 0;
    for (const x of s) { assert.ok(Number.isFinite(x), name); peak = Math.max(peak, Math.abs(x)); }
    assert.ok(peak >= 0.2 && peak <= 0.85, `${name} ${peak}`);
    assert.ok(Math.abs(s.at(-1)) < 0.02, `${name} ends with a click`);
  }
});

test('the table only asks for sounds that exist', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/game.js'), 'utf8');
  const asked = [...src.matchAll(/sound\(([^;]*)\)/g)].flatMap((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1]));
  for (const a of asked) assert.ok(Sound.names.some((n) => n === a || n.startsWith(a) || n.endsWith(a)), a);
  for (const n of ['handWon', 'handLost', 'matchWon', 'matchLost']) assert.ok(Sound.names.includes(n));
});

test('the strings are in tune', () => {
  for (const [name, f] of Object.entries(Sound.NOTE)) {
    const s = Sound.pluck(f, 1).subarray(4000, 24000);
    const power = (hz) => { let a = 0, b = 0; for (let i = 0; i < s.length; i++) { const w = 2 * Math.PI * hz * i / 44100; a += s[i] * Math.cos(w); b += s[i] * Math.sin(w); } return a * a + b * b; };
    let best = 0, at = 0;
    for (let cents = -60; cents <= 60; cents += 4) { const p = power(f * 2 ** (cents / 1200)); if (p > best) { best = p; at = cents; } }
    assert.ok(Math.abs(at) <= 14, `${name} is ${at} cents off`);
  }
});
