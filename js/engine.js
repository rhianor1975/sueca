// The rules of Sueca. No screen code here, so the tests can run it alone.
// Seats: 0 you, 1 right, 2 partner, 3 left. Play and deal go 0 -> 1 -> 2 -> 3 (counter-clockwise).
// A card is a number 0..39: suit * 10 + strength, strength 0..9 = 2 3 4 5 6 Q J K 7 A.
(function (root) {
  const RANKS = ['2', '3', '4', '5', '6', 'Q', 'J', 'K', '7', 'A'];
  const POINTS = [0, 0, 0, 0, 0, 2, 3, 4, 10, 11];
  const SUITS = ['h', 's', 'd', 'c'];
  const GAMES_TO_WIN = 4;
  const suitOf = (c) => (c / 10) | 0;
  const strengthOf = (c) => c % 10;
  const pointsOf = (c) => POINTS[c % 10];
  const teamOf = (seat) => seat & 1;

  function shuffled(rng) {
    const deck = Array.from({ length: 40 }, (_, i) => i);
    for (let i = 39; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function dealHand(match, rng) {
    const deck = shuffled(rng);
    const leader = (match.dealer + 1) % 4;
    const hands = [[], [], [], []];
    deck.forEach((c, i) => hands[(leader + i) % 4].push(c));
    match.hand = {
      hands, trumpCard: deck[39], trump: suitOf(deck[39]), // the dealer's own last card
      turn: leader, trick: [], history: [], points: [0, 0], tricks: [0, 0], result: null,
    };
    return match;
  }

  function newMatch(rng) {
    return dealHand({ games: [0, 0], dealer: Math.floor(rng() * 4), bonus: 0, winner: null, hand: null }, rng);
  }

  function legalFrom(cards, trick) {
    if (!trick.length) return cards.slice();
    const led = suitOf(trick[0].card);
    const follow = cards.filter((c) => suitOf(c) === led);
    return follow.length ? follow : cards.slice();
  }
  const legal = (match) => legalFrom(match.hand.hands[match.hand.turn], match.hand.trick);

  // Does card b beat card a, where a is currently winning the trick?
  function beats(b, a, trump) {
    if (suitOf(a) === suitOf(b)) return b > a;
    return suitOf(b) === trump;
  }
  function winning(trick, trump) {
    let best = trick[0];
    for (let i = 1; i < trick.length; i++) if (beats(trick[i].card, best.card, trump)) best = trick[i];
    return best;
  }

  // What a finished hand is worth, given both sides' points and tricks.
  function scoreHand(points, tricks, bonus) {
    if (points[0] === points[1]) return { team: null, games: 0, kind: 'tie' };
    const team = points[0] > points[1] ? 0 : 1;
    if (tricks[team] === 10) return { team, games: GAMES_TO_WIN, kind: 'bandeira' };
    return points[team] >= 91
      ? { team, games: 2 + bonus, kind: 'double' }
      : { team, games: 1 + bonus, kind: 'win' };
  }

  function play(match, card) {
    const h = match.hand;
    if (h.result) throw new Error('hand is over');
    if (!legal(match).includes(card)) throw new Error('illegal card');
    const seat = h.turn;
    h.hands[seat].splice(h.hands[seat].indexOf(card), 1);
    h.trick.push({ seat, card });
    if (h.trick.length < 4) { h.turn = (seat + 1) % 4; return match; }

    const winner = winning(h.trick, h.trump).seat;
    const pts = h.trick.reduce((n, p) => n + pointsOf(p.card), 0);
    h.history.push({ cards: h.trick, winner, points: pts });
    h.points[teamOf(winner)] += pts;
    h.tricks[teamOf(winner)]++;
    h.trick = [];
    h.turn = winner;
    if (h.history.length === 10) {
      h.result = scoreHand(h.points, h.tricks, match.bonus);
      const { team, games, kind } = h.result;
      if (team === null) match.bonus++;
      else {
        match.bonus = 0;
        match.games[team] = kind === 'bandeira' ? GAMES_TO_WIN : Math.min(GAMES_TO_WIN, match.games[team] + games);
        if (match.games[team] >= GAMES_TO_WIN) match.winner = team;
      }
    }
    return match;
  }

  function nextHand(match, rng) {
    match.dealer = (match.dealer + 1) % 4;
    return dealHand(match, rng);
  }

  // Everything one player is entitled to know. The computer players get this and nothing else.
  function view(match, seat) {
    const h = match.hand;
    return JSON.parse(JSON.stringify({
      seat, cards: h.hands[seat], counts: h.hands.map((x) => x.length), dealer: match.dealer,
      trumpCard: h.trumpCard, trump: h.trump, trick: h.trick, history: h.history,
      points: h.points, tricks: h.tricks,
    }));
  }

  const api = { RANKS, POINTS, SUITS, GAMES_TO_WIN, suitOf, strengthOf, pointsOf, teamOf, newMatch, nextHand,
    legal, legalFrom, beats, winning, scoreHand, play, view };
  if (typeof module !== 'undefined') module.exports = api; else root.Sueca = api;
})(globalThis);
