// The table: draws the match, takes your clicks, and lets the others play.
(function () {
  const S = Sueca, C = SuecaCards, sound = SuecaSound.play, $ = (id) => document.getElementById(id);
  const NAMES = ['', 'Rosa', 'Amélia', 'Joaquim'];
  const SAVE = 'sueca-match', PREFS = 'sueca-prefs';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: play on, unsaved */ } };

  const prefs = Object.assign({ look: 'blue', sound: 'on', lang: /^pt/i.test(navigator.language) ? 'pt' : 'en' }, read(PREFS));
  let T = SuecaText[prefs.lang];
  SuecaSound.set(prefs.sound === 'on');
  let match = read(SAVE);
  let shown = null;    // a finished trick still lying on the table
  let intro = false;   // the trump card is being shown
  let screen = null;   // which box is open: menu, rules, last, result
  let timer = 0;

  const name = (seat) => NAMES[seat] || T.you;
  const key = (c) => [S.RANKS[S.strengthOf(c)], S.SUITS[S.suitOf(c)]];
  const face = (c) => C.face(...key(c), T.ranks);
  const cardName = (c) => { const [r, s] = key(c); return `${T.rankNames[r] || r} ${T.of} ${T.suits[s]}`; };
  const faceSvg = (c) => `<svg viewBox="0 0 200 280" role="img" aria-label="${cardName(c)}">${face(c)}</svg>`;

  // ---- cards on the table ----
  const els = [];
  for (let c = 0; c < 40; c++) {
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = '<svg viewBox="0 0 200 280"></svg><div class="shade"></div>';
    el.addEventListener('click', () => choose(c));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(c); } });
    $('cards').append(el);
    els.push(el);
  }
  const DECK = [720, 420];
  const SPOT = [[720, 484, 0], [880, 392, 7], [720, 290, -3], [560, 392, -8]];
  const HOME = [[720, 980], [1500, 410], [720, -90], [-60, 410]];

  function put(c, x, y, width, rot, z, o = {}) {
    const el = els[c], want = (o.up ? 'up-' : 'down-') + T.code;
    if (el.dataset.face !== want) { el.dataset.face = want; el.firstChild.innerHTML = o.up ? face(c) : C.back; }
    el.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${width / 200})`;
    el.style.zIndex = z;
    el.style.opacity = o.gone ? 0 : 1;
    el.style.pointerEvents = o.gone ? 'none' : '';
    el.className = 'card' + (o.can ? ' can' : '') + (o.dim ? ' dim' : '') + (o.best ? ' best' : '');
    if (o.can) { el.tabIndex = 0; el.setAttribute('role', 'button'); } else { el.removeAttribute('tabindex'); el.removeAttribute('role'); }
    if (o.up && !o.gone) {
      el.setAttribute('aria-label', cardName(c));
      el.title = `${cardName(c)}. ${T.tipWorth}: ${S.pointsOf(c)}`;
    } else { el.removeAttribute('aria-label'); el.removeAttribute('title'); }
  }

  // Your hand, sorted: trump at the left, then the other suits with colours kept apart.
  function sorted(cards, trump) {
    const order = [trump, (trump + 1) % 4, (trump + 2) % 4, (trump + 3) % 4];
    return cards.slice().sort((a, b) => order.indexOf(S.suitOf(a)) - order.indexOf(S.suitOf(b)) || b - a);
  }

  const myTurn = () => !screen && !intro && !shown && !match.hand.result && match.hand.turn === 0;

  function drawCards() {
    const h = match.hand, can = myTurn() ? S.legal(match) : null;
    for (const t of h.history) for (const p of t.cards) put(p.card, ...HOME[t.winner], 92, 0, 0, { up: true, gone: true });
    sorted(h.hands[0], h.trump).forEach((c, i, all) => {
      const n = all.length, t = i - (n - 1) / 2, gap = n > 1 ? Math.min(134, 728 / (n - 1)) : 0;
      const ok = can && can.includes(c);
      put(c, 720 + t * gap, ok ? 710 : 732, 166, t * 2 * gap / 134, 100 + i, { up: true, can: ok, dim: can && !ok });
    });
    for (const s of [1, 2, 3]) h.hands[s].forEach((c, i, all) => {
      const n = all.length, t = i - (n - 1) / 2, gap = n > 1 ? Math.min(46, 190 / (n - 1)) : 0;
      const along = t * gap, sag = Math.abs(along) * 0.08, tilt = along / 9;
      if (s === 2) put(c, 720 + along, 112 + sag, 92, 180 - tilt, i);
      if (s === 1) put(c, 1306 + sag, 410 + along, 92, -90 - tilt, i);
      if (s === 3) put(c, 134 - sag, 410 + along, 92, 90 + tilt, i);
    });
    const trick = shown ? shown.cards : h.trick;
    trick.forEach((p, i) => {
      const [x, y, r] = SPOT[p.seat];
      put(p.card, x, y, 142, r, 50 + i, { up: true, best: shown && p.seat === shown.winner });
    });
    if (intro) put(h.trumpCard, 720, 420, 190, 0, 200, { up: true });
    $('slot').style.display = can ? '' : 'none';
  }

  const dots = (n) => `<div class="dots">${[0, 1, 2, 3].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;

  function drawHud() {
    const h = match.hand, turn = shown || intro || h.result ? -1 : h.turn;
    const pts = h.points;
    const tag = (s, style) => `<div class="name ${s & 1 ? 'them' : 'us'}${turn === s ? ' turn' : ''}${match.dealer === s ? ' dealer' : ''}" style="${style}" title="${s === 2 ? T.tipPartner : T.tipRival}${match.dealer === s ? `. ${T.tipDealer}` : ''}">${NAMES[s]}</div>`;
    $('hud').innerHTML = `
      ${tag(2, 'left:900px;top:92px')}${tag(3, 'left:68px;top:566px')}${tag(1, 'right:68px;top:566px')}
      <div class="panel" style="left:70px;top:68px;width:316px">
        <div class="row apart" title="${T.tipPoints}"><div><div class="lab cu">${T.us}</div><div class="big">${pts[0]}</div></div>
        <div style="text-align:right"><div class="lab ct">${T.them}</div><div class="big">${pts[1]}</div></div></div>
        <div class="row apart" title="${T.tipGames}"><div class="cu">${dots(match.games[0])}</div><div class="ct">${dots(match.games[1])}</div></div>
      </div>
      <div class="panel row" style="right:70px;top:68px;gap:16px" title="${T.tipTrump}"><div><div class="lab">${T.trump}</div>
        <div style="font-size:21px;margin-top:4px">${T.trick(Math.min(10, h.history.length + (shown ? 0 : 1)))}</div></div>
        <div style="width:84px;height:84px">${C.suitIcon(S.SUITS[h.trump])}</div></div>`;
    $('menuBtn').textContent = T.menu;
    $('lastBtn').textContent = T.last;
    let msg = '';
    if (intro) msg = '';
    else if (shown) msg = T.won(NAMES[shown.winner], shown.points);
    else if (h.result) msg = '';
    else if (h.turn !== 0) msg = T.thinking(NAMES[h.turn]);
    else if (!h.trick.length) msg = T.lead;
    else {
      const led = S.suitOf(h.trick[0].card);
      msg = h.hands[0].some((c) => S.suitOf(c) === led) ? T.follow(T.suits[S.SUITS[led]]) : T.any;
    }
    $('msg').textContent = msg;
    $('msg').style.display = msg ? '' : 'none';
  }

  // ---- boxes over the table ----
  let asked = false;
  function drawBox() {
    const open = screen || (intro ? 'intro' : null);
    $('veil').classList.toggle('show', !!screen);
    let intoTable = document.getElementById('introText');
    if (intoTable) intoTable.remove();
    if (open === 'intro') {
      const h = match.hand, d = document.createElement('div');
      d.id = 'introText'; d.className = 'panel';
      d.style.cssText = 'left:860px;top:330px;width:380px;z-index:250;font-size:25px;line-height:1.45;font-weight:600';
      d.innerHTML = `<div>${T.deal(NAMES[match.dealer])}</div><div style="font-size:32px;font-weight:800;color:var(--glow)">${T.trumpIs(T.suits[S.SUITS[h.trump]])}</div>
        <div>${T.starts(NAMES[(match.dealer + 1) % 4])}</div>${match.bonus ? `<div style="color:var(--us)">${T.bonus(1 + match.bonus)}</div>` : ''}`;
      $('stage').append(d);
    }
    if (!screen) return;
    const box = $('box');
    if (screen === 'menu') {
      const pick = (label, k, a, b) => `<div class="choice"><span>${label}</span><div>${[a, b].map(([v, t]) => `<button data-set="${k}:${v}" class="${prefs[k] === v ? 'on' : ''}" aria-pressed="${prefs[k] === v}">${t}</button>`).join('')}</div></div>`;
      box.innerHTML = `<h1>Sueca</h1><div class="stack">
        ${match ? `<button class="main" data-do="resume">${T.resume}</button><button data-do="new">${asked ? T.sure : T.again}</button>` : `<button class="main" data-do="new">${T.play}</button>`}
        <button data-do="rules">${T.how}</button>
        ${pick(T.look, 'look', ['blue', T.blue], ['wine', T.wine])}
        ${pick(T.sound, 'sound', ['on', T.on], ['off', T.off])}
        ${pick(T.language, 'lang', ['en', 'English'], ['pt', 'Português'])}</div>`;
    } else if (screen === 'rules') {
      const ranks = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((r) => faceSvg(r)).join('');
      box.innerHTML = `<div class="rules">${T.rules.map(([h, p]) => `<b>${h}</b>${p ? `<p>${p}</p>` : `<div class="ranks">${ranks}</div>`}`).join('')}</div><button class="main" data-do="menu">${T.back}</button>`;
    } else if (screen === 'last') {
      const t = match.hand.history.at(-1);
      box.innerHTML = t
        ? `<h2>${T.won(NAMES[t.winner], t.points)}</h2><div class="four">${t.cards.map((p) => `<div class="${p.seat === t.winner ? 'win' : ''}">${faceSvg(p.card)}<p>${name(p.seat)}</p></div>`).join('')}</div><button class="main" data-do="resume">${T.close}</button>`
        : `<p style="margin-bottom:26px">${T.lastEmpty}</p><button class="main" data-do="resume">${T.close}</button>`;
    } else if (screen === 'result') {
      const { result: r, points } = match.hand, over = match.winner !== null;
      const head = over ? (match.winner ? T.matchLost : T.matchWon) : r.team === null ? T.tie : r.team ? T.handLost : T.handWon;
      const note = r.kind === 'tie' ? T.tieNote : r.kind === 'bandeira' ? T.bandeira : (r.kind === 'double' ? `${T.double}: ` : '') + T.gain(r.games);
      const side = (i) => `<div class="${i ? 'ct' : 'cu'}"><div class="lab">${i ? T.them : T.us}</div><div class="big">${points[i]}</div>${dots(match.games[i])}</div>`;
      box.innerHTML = `<h2>${head}</h2><div class="score">${side(0)}${side(1)}</div><p style="margin-bottom:26px">${note}</p><button class="main" data-do="${over ? 'new' : 'next'}">${over ? T.again : T.next}</button>`;
    }
    const first = box.querySelector('.main');
    if (first) first.focus({ preventScroll: true });
  }

  function draw() {
    document.body.className = prefs.look;
    document.documentElement.lang = T.code;
    if (match) { drawCards(); drawHud(); }
    for (const id of ['cards', 'hud', 'menuBtn', 'lastBtn']) $(id).style.visibility = match ? '' : 'hidden';
    if (!match) $('msg').style.display = $('slot').style.display = 'none';
    drawBox();
  }

  // ---- the flow of play: draw, then arrange whatever happens next ----
  function go() {
    draw();
    clearTimeout(timer);
    if (screen || !match) return;
    const h = match.hand;
    const after = (ms, f) => { timer = setTimeout(() => { f(); go(); }, ms); };
    if (intro) after(3200, () => { intro = false; });
    else if (shown) after(1500, () => { shown = null; });
    else if (h.result) after(500, () => { screen = 'result'; endSound(); });
    else if (h.turn !== 0) after(750, () => playCard(SuecaAI.choose(S.view(match, h.turn), Math.random, 250)));
  }

  function endSound() {
    const team = match.hand.result.team;
    sound(team === null ? 'tie' : (match.winner === null ? 'hand' : 'match') + (team ? 'Lost' : 'Won'));
  }

  function playCard(c) {
    const { trick, trump } = match.hand;
    const cut = trick.length && S.suitOf(c) === trump && S.suitOf(trick[0].card) !== trump;
    S.play(match, c);
    sound(cut ? 'cut' : 'card', 0.16); // as the card reaches its place
    if (!match.hand.trick.length) {
      shown = match.hand.history.at(-1);
      sound(S.teamOf(shown.winner) ? 'trickThem' : 'trickUs', 0.5);
    }
    write(SAVE, match);
  }

  function choose(c) {
    if (!myTurn() || !S.legal(match).includes(c)) return;
    playCard(c);
    go();
  }

  function dealOut() {
    shown = null; intro = true; screen = null;
    write(SAVE, match);
    atOnce(() => { for (let c = 0; c < 40; c++) put(c, ...DECK, 92, 0, 0); });
    sound('deal');
    go();
  }

  // Place cards without the gliding animation.
  function atOnce(f) {
    for (const el of els) el.style.transition = 'none';
    f();
    void $('cards').offsetWidth;
    for (const el of els) el.style.transition = '';
  }

  const actions = {
    menu() { asked = false; screen = 'menu'; go(); },
    rules() { screen = 'rules'; go(); },
    last() { screen = 'last'; go(); },
    resume() { screen = null; go(); },
    next() { S.nextHand(match, Math.random); dealOut(); },
    new() {
      if (match && match.winner === null && !asked) { asked = true; go(); return; }
      asked = false; match = S.newMatch(Math.random); dealOut();
    },
  };
  $('box').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.do !== 'next' && b.dataset.do !== 'new') sound('tap');
    if (b.dataset.do) actions[b.dataset.do]();
    else {
      const [k, v] = b.dataset.set.split(':');
      prefs[k] = v; T = SuecaText[prefs.lang]; write(PREFS, prefs);
      if (k === 'sound') { SuecaSound.set(v === 'on'); sound('trickUs'); }
      go();
    }
  });
  $('menuBtn').onclick = actions.menu;
  $('lastBtn').onclick = actions.last;
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !match) return;
    if (screen === 'rules') actions.menu(); else if (screen === 'menu' || screen === 'last') actions.resume(); else if (!screen) actions.menu();
  });

  function fit() {
    const k = Math.min(innerWidth / 1440, innerHeight / 900);
    $('stage').style.transform = `scale(${k}) translate(-50%,-50%)`;
  }
  addEventListener('resize', fit);
  fit();
  $('rim').innerHTML = `<defs>${C.tile('rimTile', 45)}${C.tile('backTile', 41)}</defs><rect width="1440" height="900" fill="url(#rimTile)"/>`;
  if (!match) screen = 'menu';
  atOnce(go);
})();
