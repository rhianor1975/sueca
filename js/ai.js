// The computer players. They see only Sueca.view(): their own cards and what was played in the open.
// They imagine many deals that fit what they know, play each one out, and pick the best card on average.
(function (root) {
  const S = typeof module !== 'undefined' ? require('./engine.js') : root.Sueca;
  const { suitOf, pointsOf, beats, winning, legalFrom } = S;

  // Suits each player has shown to be out of, by not following.
  function voids(view) {
    const out = [0, 1, 2, 3].map(() => [false, false, false, false]);
    for (const cards of [...view.history.map((t) => t.cards), view.trick]) {
      if (!cards.length) continue;
      const led = suitOf(cards[0].card);
      for (const p of cards) if (suitOf(p.card) !== led) out[p.seat][led] = true;
    }
    return out;
  }

  // One random deal of the unseen cards that contradicts nothing seen so far.
  function imagine(view, rng) {
    const seen = new Set(view.cards);
    for (const t of view.history) for (const p of t.cards) seen.add(p.card);
    for (const p of view.trick) seen.add(p.card);
    const hands = [[], [], [], []];
    hands[view.seat] = view.cards.slice();
    if (!seen.has(view.trumpCard)) { hands[view.dealer].push(view.trumpCard); seen.add(view.trumpCard); }
    const out = voids(view);
    const room = view.counts.map((n, s) => n - hands[s].length);
    const cards = [];
    for (let c = 0; c < 40; c++) {
      if (seen.has(c)) continue;
      const who = [0, 1, 2, 3].filter((s) => s !== view.seat && !out[s][suitOf(c)]);
      cards.push({ c, who, key: who.length + rng() });
    }
    cards.sort((a, b) => a.key - b.key); // most restricted cards first
    const place = (i) => {
      if (i === cards.length) return true;
      const { c, who } = cards[i];
      const left = who.filter((s) => room[s] > 0);
      while (left.length) {
        let r = rng() * left.reduce((n, s) => n + room[s], 0), k = 0;
        while (k < left.length - 1 && (r -= room[left[k]]) >= 0) k++;
        const s = left.splice(k, 1)[0];
        room[s]--; hands[s].push(c);
        if (place(i + 1)) return true;
        room[s]++; hands[s].pop();
      }
      return false;
    };
    if (!place(0)) throw new Error('no deal fits');
    return hands;
  }

  // A sensible quick player, used to finish imagined deals.
  function quick(cards, trick, trump) {
    const moves = legalFrom(cards, trick);
    if (moves.length === 1) return moves[0];
    const cost = (c) => pointsOf(c) * 3 + (c % 10) + (suitOf(c) === trump ? 14 : 0);
    const least = (list, f) => list.reduce((a, b) => (f(b) < f(a) ? b : a));
    if (!trick.length) {
      const ace = moves.find((c) => c % 10 === 9 && suitOf(c) !== trump);
      return ace !== undefined ? ace : least(moves, cost);
    }
    const best = winning(trick, trump);
    const last = trick.length === 3;
    const me = (trick[0].seat + trick.length) % 4;
    const ours = (best.seat & 1) === (me & 1);
    const safe = last || best.card % 10 === 9 || (suitOf(best.card) === trump && suitOf(trick[0].card) !== trump);
    if (ours && safe) return least(moves, (c) => (suitOf(c) === trump ? 20 : 0) - pointsOf(c));
    const wins = moves.filter((c) => beats(c, best.card, trump));
    if (wins.length && !ours) {
      const plain = wins.filter((c) => suitOf(c) !== trump);
      if (last) return plain.length ? least(plain, (c) => -pointsOf(c)) : least(wins, cost);
      const ace = plain.find((c) => c % 10 === 9);
      if (ace !== undefined) return ace;
      if (!plain.length && trick.reduce((n, p) => n + pointsOf(p.card), 0) > 0) return least(wins, cost);
    }
    return least(moves, cost);
  }

  // Values below count 20 per card point plus 1 per trick, for the side of seats 0 and 2.
  const trickValue = (trick) => 20 * trick.reduce((n, p) => n + pointsOf(p.card), 0) + 1;

  function finish(hands, trick, turn, trump) {
    let total = 0;
    while (hands[turn].length) {
      const c = quick(hands[turn], trick, trump);
      hands[turn].splice(hands[turn].indexOf(c), 1);
      trick.push({ seat: turn, card: c });
      if (trick.length === 4) {
        const w = winning(trick, trump).seat;
        if (!(w & 1)) total += trickValue(trick);
        trick = []; turn = w;
      } else turn = (turn + 1) % 4;
    }
    return total;
  }

  // Perfect play when few cards are left.
  function solve(hands, trick, turn, trump, lo, hi) {
    if (!hands[turn].length) return 0;
    const max = !(turn & 1);
    let best = max ? -1 : 1e9;
    const moves = legalFrom(hands[turn], trick).sort((a, b) => b % 10 - a % 10);
    for (const c of moves) {
      const at = hands[turn].indexOf(c);
      hands[turn].splice(at, 1);
      trick.push({ seat: turn, card: c });
      let v;
      if (trick.length === 4) {
        const w = winning(trick, trump).seat;
        const got = w & 1 ? 0 : trickValue(trick);
        v = got + solve(hands, [], w, trump, lo - got, hi - got);
      } else v = solve(hands, trick, (turn + 1) % 4, trump, lo, hi);
      trick.pop();
      hands[turn].splice(at, 0, c);
      if (max) { if (v > best) best = v; if (best > lo) lo = best; } else { if (v < best) best = v; if (best < hi) hi = best; }
      if (lo >= hi) break;
    }
    return best;
  }

  // How good a finished hand is for a side: games won or lost first, then card points.
  function worth(points, tricks) {
    const games = tricks === 10 ? 4 : tricks === 0 ? -4 : points >= 91 ? 2 : points >= 61 ? 1 : points === 60 ? 0 : points >= 30 ? -1 : -2;
    return games + points / 60;
  }

  // maxMs stops the thinking early on a slow machine.
  function choose(view, rng = Math.random, maxMs = Infinity) {
    const moves = legalFrom(view.cards, view.trick);
    if (moves.length === 1) return moves[0];
    const exact = view.cards.length <= 4;
    const n = exact ? 40 : 150;
    const stop = Date.now() + maxMs;
    const team = view.seat & 1;
    const score = moves.map(() => 0);
    for (let i = 0; i < n && (i < 5 || Date.now() < stop); i++) {
      const deal = imagine(view, rng);
      moves.forEach((c, m) => {
        const hands = deal.map((h) => h.slice());
        hands[view.seat].splice(hands[view.seat].indexOf(c), 1);
        let trick = [...view.trick, { seat: view.seat, card: c }];
        let turn = (view.seat + 1) % 4, v = 0;
        if (trick.length === 4) {
          turn = winning(trick, view.trump).seat;
          if (!(turn & 1)) v = trickValue(trick);
          trick = [];
        }
        v += exact ? solve(hands, trick, turn, view.trump, -1, 1e9) : finish(hands, trick, turn, view.trump);
        v += view.points[0] * 20 + view.tricks[0];
        const points = Math.floor(v / 20), tricks = v % 20;
        score[m] += team ? worth(120 - points, 10 - tricks) : worth(points, tricks);
      });
    }
    let best = 0;
    for (let m = 1; m < moves.length; m++) if (score[m] > score[best]) best = m;
    return moves[best];
  }

  const api = { choose, quick, imagine, voids, solve };
  if (typeof module !== 'undefined') module.exports = api; else root.SuecaAI = api;
})(globalThis);
