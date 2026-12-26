const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/engine.js');
const AI = require('../js/ai.js');

function seeded(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const card = (name) => S.SUITS.indexOf(name[1]) * 10 + S.RANKS.indexOf(name[0]);

test('the deck holds 120 points, 30 a suit, ranked A 7 K J Q 6 5 4 3 2', () => {
  let sum = 0;
  for (let c = 0; c < 40; c++) sum += S.pointsOf(c);
  assert.equal(sum, 120);
  assert.equal(S.RANKS.slice().reverse().join(''), 'A7KJQ65432');
  assert.deepEqual(['A', '7', 'K', 'J', 'Q', '6'].map((r) => S.pointsOf(card(r + 'h'))), [11, 10, 4, 3, 2, 0]);
});

test('the dealer holds the trump card and the player to the right leads', () => {
  for (let i = 0; i < 200; i++) {
    const m = S.newMatch(seeded(i)), h = m.hand;
    assert.deepEqual(h.hands.map((x) => x.length), [10, 10, 10, 10]);
    assert.equal(new Set(h.hands.flat()).size, 40);
    assert.ok(h.hands[m.dealer].includes(h.trumpCard));
    assert.equal(h.trump, S.suitOf(h.trumpCard));
    assert.equal(h.turn, (m.dealer + 1) % 4);
  }
});

test('you must follow suit, and may play anything when you cannot', () => {
  const hand = [card('Ah'), card('2h'), card('7s')];
  assert.deepEqual(S.legalFrom(hand, [{ seat: 1, card: card('3h') }]), [card('Ah'), card('2h')]);
  assert.deepEqual(S.legalFrom(hand, [{ seat: 1, card: card('3c') }]), hand);
  assert.deepEqual(S.legalFrom(hand, []), hand);
  const m = S.newMatch(seeded(1));
  assert.throws(() => S.play(m, m.hand.hands[(m.hand.turn + 1) % 4][0]), /illegal/);
});

test('who wins a trick', () => {
  const win = (names, trump) => S.winning(names.split(' ').map((n, seat) => ({ seat, card: card(n) })), S.SUITS.indexOf(trump)).seat;
  assert.equal(win('Kc 2c 7c Ac', 'h'), 3);
  assert.equal(win('Kc 7c Ac 2h', 'h'), 3);
  assert.equal(win('Kc 2h 3h Ac', 'h'), 2);
  assert.equal(win('2c Ad As 7d', 'h'), 0);
  assert.equal(win('Qc Jc 6c 5c', 'c'), 1);
});

test('hand scores at every edge', () => {
  const s = (a, tricks = [5, 5], bonus = 0) => { const r = S.scoreHand([a, 120 - a], tricks, bonus); return [r.team, r.games]; };
  assert.deepEqual(s(60), [null, 0]);
  assert.deepEqual(s(61), [0, 1]);
  assert.deepEqual(s(59), [1, 1]);
  assert.deepEqual(s(90), [0, 1]);
  assert.deepEqual(s(91), [0, 2]);
  assert.deepEqual(s(29), [1, 2]);
  assert.deepEqual(s(120, [9, 1]), [0, 2]);
  assert.deepEqual(s(120, [10, 0]), [0, 4]);
  assert.deepEqual(s(61, [5, 5], 1), [0, 2]);
  assert.deepEqual(s(91, [8, 2], 2), [0, 4]);
});

test('2000 random matches keep every rule', () => {
  let ties = 0;
  for (let i = 0; i < 2000; i++) {
    const rng = seeded(i + 5000), m = S.newMatch(rng);
    for (;;) {
      while (!m.hand.result) { const l = S.legal(m); S.play(m, l[Math.floor(rng() * l.length)]); }
      const h = m.hand;
      assert.equal(h.points[0] + h.points[1], 120);
      assert.equal(h.tricks[0] + h.tricks[1], 10);
      assert.equal(new Set(h.history.flatMap((t) => t.cards.map((p) => p.card))).size, 40);
      if (h.result.kind === 'tie') { ties++; assert.ok(m.bonus > 0); } else assert.equal(m.bonus, 0);
      if (m.winner !== null) { assert.equal(m.games[m.winner], 4); assert.ok(m.games[1 - m.winner] < 4); break; }
      const d = m.dealer; S.nextHand(m, rng); assert.equal(m.dealer, (d + 1) % 4);
    }
  }
  assert.ok(ties > 0);
});

test('computer players cannot see hidden cards, and what they imagine fits the play', () => {
  for (let i = 0; i < 150; i++) {
    const rng = seeded(i + 900), m = S.newMatch(rng);
    while (!m.hand.result) {
      const seat = m.hand.turn, v = S.view(m, seat);
      assert.ok(!('hands' in v));
      const deal = AI.imagine(v, rng), out = AI.voids(v);
      assert.deepEqual(deal.map((x) => x.length), m.hand.hands.map((x) => x.length));
      assert.deepEqual(deal.flat().sort(), m.hand.hands.flat().sort());
      deal.forEach((cards, s) => s !== seat && cards.forEach((c) => assert.ok(!out[s][S.suitOf(c)])));
      m.hand.hands.forEach((cards, s) => cards.forEach((c) => assert.ok(!out[s][S.suitOf(c)])));
      const l = S.legal(m); S.play(m, l[Math.floor(rng() * l.length)]);
    }
  }
});

test('the end-of-hand solver matches a full search', () => {
  const full = (hands, trick, turn, trump) => {
    if (!hands[turn].length) return 0;
    const vals = S.legalFrom(hands[turn], trick).map((c) => {
      const next = hands.map((h) => h.filter((x) => x !== c)), t = [...trick, { seat: turn, card: c }];
      if (t.length < 4) return full(next, t, (turn + 1) % 4, trump);
      const w = S.winning(t, trump).seat;
      return (w % 2 ? 0 : 1 + 20 * t.reduce((n, p) => n + S.pointsOf(p.card), 0)) + full(next, [], w, trump);
    });
    return turn % 2 ? Math.min(...vals) : Math.max(...vals);
  };
  for (let i = 0; i < 60; i++) {
    const h = S.newMatch(seeded(i)).hand, hands = h.hands.map((x) => x.slice(0, 3));
    assert.equal(AI.solve(hands.map((x) => x.slice()), [], i % 4, h.trump, -1, 1e9), full(hands, [], i % 4, h.trump));
  }
});

test('the computer players clearly beat simple ones', () => {
  let us = 0, worst = 0; const N = 60;
  for (let i = 0; i < N; i++) for (const side of [0, 1]) { // same cards, played from both sides
    const rng = seeded(i + 77), m = S.newMatch(rng);
    while (!m.hand.result) {
      const v = S.view(m, m.hand.turn), t = performance.now();
      const c = m.hand.turn % 2 === side ? AI.choose(v, rng) : AI.quick(v.cards, v.trick, v.trump);
      worst = Math.max(worst, performance.now() - t);
      S.play(m, c);
    }
    us += m.hand.points[side];
  }
  const avg = us / (2 * N);
  console.log(`average ${avg.toFixed(1)} of 120 points, slowest move ${worst.toFixed(0)} ms`);
  assert.ok(avg > 63);
});
