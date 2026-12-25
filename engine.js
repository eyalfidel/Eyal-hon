// Rules of "איל הון". No DOM here. State is plain JSON and all luck comes from state.seed,
// so the same engine can later run on a server for the remote game.
(() => {
const D = globalThis.HON_DATA, B = D.board, N = B.length, JAIL = B.findIndex(q => q.type === 'jail');
const members = B.map(q => q.type === 'street' ? B.flatMap((x, i) => x.group === q.group && x.type === 'street' ? [i] : []) : q.price ? B.flatMap((x, i) => x.type === q.type ? [i] : []) : []);
const say = (t, form) => t.replace(/\{([^|{}]*)\|([^{}]*)\}/g, (_, m, f) => form === 'f' ? f : m);

function rnd(s) { // mulberry32
  let t = s.seed = (s.seed + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const die = s => 1 + Math.floor(rnd(s) * 6);
const shuffle = (s, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function create({ players, seed, ...o }) {
  const opts = { ...D.opts }; for (const k in opts) if (o[k] !== undefined) opts[k] = o[k];
  const s = { v: 2, seed: seed | 0, opts, pot: 0, cur: 0, round: 1, turn: 1, phase: 'roll', dice: null, dbl: 0, again: false,
    own: {}, apt: {}, mort: {}, card: null, auction: null, trade: null, debts: [], winner: null, log: [], decks: {},
    players: players.map(p => ({ name: p.name, token: p.token, form: p.form, bot: !!p.bot, cash: opts.cash, pos: 0, jail: 0, out: false, free: [], tried: 0 })) };
  for (const k in D.decks) s.decks[k] = shuffle(s, D.decks[k].cards.map((_, i) => i));
  s.cur = Math.floor(rnd(s) * players.length); s.first = s.cur;
  note(s, s.cur, '{פותח|פותחת} את המשחק');
  return s;
}
const note = (s, p, t, deal) => { s.log.push({ p, t: say(t, s.players[p].form), n: s.turn, ...(deal && { deal }) }); if (s.log.length > 60) s.log.shift(); };
const alive = s => s.players.flatMap((p, i) => p.out ? [] : [i]);
const actor = s => s.phase === 'over' ? null : s.phase === 'debt' ? s.debts[0].from : s.phase === 'auction' ? s.auction.in[s.auction.turn] : s.phase === 'trade' ? s.trade.to : s.cur;
const holds = (s, p, sq) => s.own[sq] === p;
const full = (s, p, sq) => members[sq].every(i => holds(s, p, i));
const built = (s, sq) => members[sq].some(i => s.apt[i]);
const lots = (s, p) => Object.keys(s.own).map(Number).filter(i => s.own[i] === p).sort((a, b) => a - b);

const rentAt = (s, sq, n) => n ? B[sq].rent[n] : B[sq].rent[0] * (s.opts.double && full(s, s.own[sq], sq) ? 2 : 1);
function rent(s, sq, sum, mode) {
  const q = B[sq], o = s.own[sq];
  if (q.type === 'street') return rentAt(s, sq, s.apt[sq] || 0);
  const n = members[sq].filter(i => holds(s, o, i)).length;
  return q.type === 'train' ? D.trainRent[n - 1] * (mode === 'near' ? 2 : 1) : sum * (mode === 'near' ? D.showRent[1] : D.showRent[n - 1]);
}
function pay(s, from, to, amount, fine) { // to = null is the city; a fine goes to the parking pot
  if (amount <= 0) return;
  if (s.players[from].cash >= amount) { s.players[from].cash -= amount; if (to !== null) s.players[to].cash += amount; else if (fine && s.opts.pot) s.pot += amount; } else s.debts.push({ from, to, amount, fine: !!fine });
}
function settle(s) {
  if (s.phase === 'over') return;
  if (s.debts.length) { s.phase = 'debt'; return; }
  s.phase = s.again ? 'roll' : 'end';
}
function toJail(s) { const p = s.players[s.cur]; p.pos = JAIL; p.jail = 1; s.again = false; note(s, s.cur, '{הלך|הלכה} לאיבוד בסנטר'); settle(s); }
function advance(s, to, mode) {
  const p = s.players[s.cur];
  if (to < p.pos) { const x = to === 0 && !mode ? s.opts.start : D.salary; p.cash += x; note(s, s.cur, `${x > D.salary ? '{נחת|נחתה} בול על' : '{עבר|עברה} ב'}נתיבי איילון {וקיבל|וקיבלה} ${x} ש"ח`.replace('עלנתיבי', 'על נתיבי')); }
  p.pos = to; land(s, mode);
}
function land(s, mode) {
  const c = s.cur, sq = s.players[c].pos, q = B[sq], sum = s.dice[0] + s.dice[1];
  if (q.price) {
    if (s.own[sq] === undefined) { s.phase = 'buy'; return; }
    const o = s.own[sq];
    if (o !== c && !s.mort[sq] && s.players[o].jail && !s.opts.jailRent) note(s, c, `לא {משלם|משלמת} על ${q.name}: ${s.players[o].name} ${say('{אבוד|אבודה}', s.players[o].form)} בסנטר`);
    else if (o !== c && !s.mort[sq]) { const r = rent(s, sq, sum, mode); note(s, c, `{חייב|חייבת} ${r} ש"ח ל${s.players[o].name} על ${q.name}`); pay(s, c, o, r); }
  } else if (q.type === 'tax') { note(s, c, `{שילם|שילמה} ${q.amount} ש"ח: ${q.name}`); pay(s, c, null, q.amount, true); }
  else if (q.type === 'card') { s.card = { deck: q.deck, id: s.decks[q.deck].shift() }; s.phase = 'card'; return; }
  else if (q.type === 'parking') {
    s.again = false; const x = s.pot; s.pot = 0; s.players[c].cash += x;
    note(s, c, x ? `{מצא|מצאה} חניה, ובה קופה של ${x} ש"ח! התור נעצר` : '{מצא|מצאה} חניה. התור נעצר');
  } else if (q.type === 'tojail') return toJail(s);
  settle(s);
}
function useCard(s) {
  const { deck, id } = s.card, [, act, x] = D.decks[deck].cards[id], c = s.cur, p = s.players[c];
  s.card = null; if (act !== 'free') s.decks[deck].push(id);
  if (act === 'go') return advance(s, x, 'card');
  if (act === 'near') { let i = p.pos; do i = (i + 1) % N; while (B[i].type !== x); return advance(s, i, 'near'); }
  if (act === 'back') { p.pos = (p.pos - x + N) % N; return land(s); }
  if (act === 'jail') return toJail(s);
  if (act === 'free') p.free.push(deck);
  if (act === 'get') p.cash += x;
  if (act === 'pay') pay(s, c, null, x, true);
  if (act === 'fix') pay(s, c, null, lots(s, c).reduce((t, i) => t + ((s.apt[i] || 0) === 5 ? x[1] : (s.apt[i] || 0) * x[0]), 0), true);
  if (act === 'each') for (const o of alive(s)) if (o !== c) x > 0 ? pay(s, o, c, x) : pay(s, c, o, -x);
  settle(s);
}
function next(s) {
  const from = s.cur; s.dbl = 0; s.again = false; s.dice = null; s.turn++;
  do { s.cur = (s.cur + 1) % s.players.length; if (s.cur === s.first) s.round++; } while (s.players[s.cur].out);
  if (s.opts.rounds && s.round > s.opts.rounds) return finish(s);
  s.phase = 'roll'; return from;
}
const worth = (s, p) => lots(s, p).reduce((t, i) => t + B[i].price / (s.mort[i] ? 2 : 1) + (s.apt[i] || 0) * (B[i].type === 'street' ? D.groups[B[i].group].build : 0), s.players[p].cash);
function finish(s) { s.phase = 'over'; s.winner = alive(s).sort((a, b) => worth(s, b) - worth(s, a))[0]; note(s, s.winner, '{הוא איל ההון|היא אילת ההון} של תל אביב!'); }

function bankrupt(s) {
  const { from, to } = s.debts[0], p = s.players[from];
  for (const i of lots(s, from)) {
    if (s.apt[i]) { if (to !== null) s.players[to].cash += s.apt[i] * D.groups[B[i].group].build / 2; delete s.apt[i]; }
    if (to === null) { delete s.own[i]; delete s.mort[i]; } else s.own[i] = to;
  }
  if (to !== null) { s.players[to].cash += p.cash; s.players[to].free.push(...p.free); }
  else for (const d of p.free) s.decks[d].push(D.decks[d].cards.findIndex(c => c[1] === 'free'));
  p.cash = 0; p.free = []; p.out = true; p.jail = 0;
  s.debts = s.debts.filter(d => d.from !== from && d.to !== from);
  note(s, from, '{פשט|פשטה} רגל {ועבר|ועברה} לפתח תקווה');
  if (alive(s).length === 1) return finish(s);
  if (from === s.cur) s.again = false;
  settle(s);
  if (s.phase === 'end' && s.players[s.cur].out) next(s);
}
const can = {
  build: (s, p, i) => B[i].type === 'street' && full(s, p, i) && (s.apt[i] || 0) < 5 && members[i].every(j => !s.mort[j] && (s.apt[j] || 0) >= (s.apt[i] || 0)) && s.players[p].cash >= D.groups[B[i].group].build,
  sell: (s, p, i) => holds(s, p, i) && !!s.apt[i] && members[i].every(j => (s.apt[j] || 0) <= s.apt[i]),
  mortgage: (s, p, i) => holds(s, p, i) && !s.mort[i] && !(B[i].type === 'street' && built(s, i)),
  redeem: (s, p, i) => holds(s, p, i) && !!s.mort[i] && s.players[p].cash >= Math.ceil(B[i].price * .55),
  trade: (s, p, i) => holds(s, p, i) && !(B[i].type === 'street' && built(s, i)),
};
const tradeOk = (s, t) => {
  const side = (p, x) => Number.isInteger(x.cash) && x.cash >= 0 && x.cash <= s.players[p].cash && x.free >= 0 && x.free <= s.players[p].free.length && new Set(x.lots).size === x.lots.length && x.lots.every(i => can.trade(s, p, i));
  const some = x => x.cash || x.free || x.lots.length;
  return t.to !== t.from && s.players[t.to] && !s.players[t.to].out && side(t.from, t.give) && side(t.to, t.get) && (some(t.give) || some(t.get));
};
const items = x => [...x.lots.map(i => B[i].name), ...(x.cash ? [`${x.cash} ש"ח`] : []), ...(x.free ? ['כרטיס יציאה'] : [])].join(' + ') || 'כלום';
function closeAuction(s) {
  const a = s.auction, w = a.lead; s.auction = null;
  if (w === null) note(s, s.cur, `אף אחד לא רצה את ${B[a.sq].name}`);
  else { s.players[w].cash -= a.bid; s.own[a.sq] = w; note(s, w, `{זכה|זכתה} במכירה: ${B[a.sq].name} ב-${a.bid} ש"ח`); }
  settle(s);
}
// Every move in the game. Returns false, changing nothing, when the move is not allowed.
function act(s, a) {
  const who = actor(s), p = s.players[who], ph = s.phase, mine = ph === 'roll' || ph === 'end', raise = mine || ph === 'debt' || ph === 'buy' || ph === 'auction'; // raise: when money can be raised
  switch (a.type) {
    case 'roll': case 'payExit': case 'cardExit': {
      if (ph !== 'roll') return false;
      if (a.type === 'payExit') { if (!p.jail || p.cash < D.exit) return false; p.cash -= D.exit; p.jail = 0; s.phase = 'end'; note(s, who, `{שילם|שילמה} ${D.exit} ש"ח {ויצא|ויצאה} מהסנטר. ממשיכים בתור הבא`); return true; }
      if (a.type === 'cardExit') { if (!p.jail || !p.free.length) return false; const d = p.free.shift(); s.decks[d].push(D.decks[d].cards.findIndex(c => c[1] === 'free')); p.jail = 0; s.phase = 'end'; note(s, who, '{יצא|יצאה} מהסנטר עם כרטיס. ממשיכים בתור הבא'); return true; }
      const d = s.dice = [die(s), die(s)], twin = d[0] === d[1]; s.again = false;
      if (p.jail) {
        if (twin) { p.jail = 0; note(s, who, '{זרק|זרקה} דאבל {ומצא|ומצאה} את היציאה!'); }
        else if (p.jail < 3) { p.jail++; note(s, who, 'עדיין בסנטר. שוב אותה קומה'); s.phase = 'end'; return true; }
        else { p.jail = 0; note(s, who, `{שילם|שילמה} ${D.exit} ש"ח {ויצא|ויצאה} מהסנטר. ממשיכים בתור הבא`); pay(s, who, null, D.exit); settle(s); return true; }
      } else if (twin && ++s.dbl === 3) { note(s, who, 'דאבל שלישי ברצף'); toJail(s); return true; } else s.again = twin;
      advance(s, (p.pos + d[0] + d[1]) % N); return true;
    }
    case 'buy': { const q = B[p.pos]; if (ph !== 'buy' || p.cash < q.price) return false; p.cash -= q.price; s.own[p.pos] = who; note(s, who, `{קנה|קנתה} את ${q.name} ב-${q.price} ש"ח`); settle(s); return true; }
    case 'decline': {
      if (ph !== 'buy') return false; note(s, who, `{ויתר|ויתרה} על ${B[p.pos].name}`);
      if (!s.opts.auction) { settle(s); return true; }
      const n = s.players.length, order = []; for (let k = 1; k <= n; k++) { const i = (who + k) % n; if (!s.players[i].out && s.players[i].cash >= 1) order.push(i); }
      s.auction = { sq: p.pos, bid: 0, lead: null, in: order, turn: 0 }; s.phase = 'auction'; if (!order.length) closeAuction(s); return true;
    }
    case 'bid': { const x = s.auction; if (ph !== 'auction' || !Number.isInteger(a.amount) || a.amount < x.bid + 1 || a.amount > p.cash) return false; x.bid = a.amount; x.lead = who; if (x.in.length === 1) closeAuction(s); else x.turn = (x.turn + 1) % x.in.length; return true; }
    case 'pass': { const x = s.auction; if (ph !== 'auction') return false; x.in.splice(x.turn, 1); if (x.turn >= x.in.length) x.turn = 0; if (!x.in.length || (x.in.length === 1 && x.lead !== null)) closeAuction(s); return true; }
    case 'card': if (ph !== 'card') return false; useCard(s); return true;
    case 'build': if (!mine || !can.build(s, who, a.sq)) return false; p.cash -= D.groups[B[a.sq].group].build; s.apt[a.sq] = (s.apt[a.sq] || 0) + 1; note(s, who, s.apt[a.sq] === 5 ? `{הקים|הקימה} בניין ב${B[a.sq].name}` : `{בנה|בנתה} דירה ב${B[a.sq].name}`); return true;
    case 'sell': if (!raise || !can.sell(s, who, a.sq)) return false; p.cash += D.groups[B[a.sq].group].build / 2; if (!--s.apt[a.sq]) delete s.apt[a.sq]; note(s, who, `{מכר|מכרה} דירה ב${B[a.sq].name}`); return true;
    case 'mortgage': if (!raise || !can.mortgage(s, who, a.sq)) return false; p.cash += B[a.sq].price / 2; s.mort[a.sq] = true; note(s, who, `{משכן|משכנה} את ${B[a.sq].name}`); return true;
    case 'redeem': if (!mine || !can.redeem(s, who, a.sq)) return false; p.cash -= Math.ceil(B[a.sq].price * .55); delete s.mort[a.sq]; note(s, who, `{פדה|פדתה} את ${B[a.sq].name}`); return true;
    case 'payDebt': { const d = s.debts[0]; if (ph !== 'debt' || p.cash < d.amount) return false; s.debts.shift(); pay(s, d.from, d.to, d.amount, d.fine); note(s, who, `{שילם|שילמה} חוב של ${d.amount} ש"ח`); settle(s); return true; }
    case 'bankrupt': if (ph !== 'debt' || p.cash >= s.debts[0].amount) return false; bankrupt(s); return true;
    case 'offer': { const t = { from: who, to: a.to, give: a.give, get: a.get, back: ph }; if (!mine || !tradeOk(s, t)) return false; p.tried = s.turn; s.trade = t; s.phase = 'trade'; note(s, who, `{הציע|הציעה} עסקה ל${s.players[t.to].name}`, { from: t.from, to: t.to, give: t.give, get: t.get }); return true; }
    case 'accept': case 'reject': {
      if (ph !== 'trade') return false; const t = s.trade, F = s.players[t.from]; s.trade = null; s.phase = t.back;
      if (a.type === 'reject' || !tradeOk(s, t)) { note(s, t.to, `{דחה|דחתה} את ההצעה של ${F.name}`, { from: t.from, to: t.to, give: t.give, get: t.get }); return true; }
      F.cash += t.get.cash - t.give.cash; p.cash += t.give.cash - t.get.cash;
      t.give.lots.forEach(i => s.own[i] = t.to); t.get.lots.forEach(i => s.own[i] = t.from);
      const g = F.free.splice(0, t.give.free), h = p.free.splice(0, t.get.free); F.free.push(...h); p.free.push(...g);
      note(s, t.to, `{סגר|סגרה} עסקה עם ${F.name}: {קיבל|קיבלה} ${items(t.give)}, {ונתן|ונתנה} ${items(t.get)}`); return true;
    }
    case 'end': if (ph !== 'end') return false; next(s); return true;
  }
  return false;
}

// ---- computer player ----
function estate(s, p, own) { // rough value of what p holds under the ownership map
  let t = 0;
  B.forEach((q, i) => { if (!q.price || own[i] !== p) return; const n = members[i].filter(j => own[j] === p).length, m = members[i].length;
    const k = q.type === 'street' ? (n === m ? 2.3 : n === m - 1 && m > 2 ? 1.25 : 1) : q.type === 'train' ? 1 + .15 * (n - 1) : 1;
    t += q.price * k * (s.mort[i] ? .6 : 1); });
  return t;
}
function judge(s, t) { // gain of each side: [from, to]
  const own = { ...s.own }; t.give.lots.forEach(i => own[i] = t.to); t.get.lots.forEach(i => own[i] = t.from);
  const d = t.get.cash - t.give.cash + 40 * (t.get.free - t.give.free);
  return [estate(s, t.from, own) - estate(s, t.from, s.own) + d, estate(s, t.to, own) - estate(s, t.to, s.own) - d];
}
const fair = (mine, theirs) => mine > 0 && mine * 1.8 >= theirs;
function idea(s, me) {
  const p = s.players[me], none = { cash: 0, free: 0, lots: [] };
  for (const i of lots(s, me)) {
    if (B[i].type !== 'street') continue; const miss = members[i].filter(j => s.own[j] !== me);
    if (miss.length !== 1 || s.own[miss[0]] === undefined || built(s, i)) continue;
    const to = s.own[miss[0]], get = { ...none, lots: miss }, swaps = [null, ...lots(s, me).filter(j => B[j].group !== B[i].group || B[j].type !== 'street').filter(j => can.trade(s, me, j))];
    for (const j of swaps) for (const x of [0, .3, .6, 1, 1.4, 1.8, 2.3]) {
      const cash = Math.round(B[miss[0]].price * x / 10) * 10; if (cash > p.cash - 100) break;
      const t = { from: me, to, give: { ...none, cash, lots: j === null ? [] : [j] }, get };
      if (!cash && j === null) continue; const [a, b] = judge(s, t);
      if (fair(b, a) && a > 0 && tradeOk(s, t)) return t;
    }
  }
}
function bot(s) {
  const me = actor(s), p = s.players[me], own = lots(s, me), late = Object.keys(s.own).length > 20;
  switch (s.phase) {
    case 'card': return { type: 'card' };
    case 'buy': { const q = B[p.pos], last = members[p.pos].every(j => j === p.pos || holds(s, me, j)); return p.cash >= q.price + (last ? 0 : 60) ? { type: 'buy' } : { type: 'decline' }; }
    case 'auction': {
      const x = s.auction, after = { ...s.own, [x.sq]: me }; let v = estate(s, me, after) - estate(s, me, s.own); v = Math.min(v * .95, p.cash - 40);
      const bid = x.bid + (v - x.bid > 100 ? 40 : 10); return bid <= v ? { type: 'bid', amount: bid } : { type: 'pass' };
    }
    case 'trade': { const [a, b] = judge(s, s.trade); return { type: fair(b, a) && p.cash + s.trade.give.cash - s.trade.get.cash >= 50 ? 'accept' : 'reject' }; }
    case 'debt': {
      if (p.cash >= s.debts[0].amount) return { type: 'payDebt' };
      const loose = own.filter(i => can.mortgage(s, me, i)).sort((a, b) => full(s, me, a) - full(s, me, b) || B[a].price - B[b].price); if (loose.length) return { type: 'mortgage', sq: loose[0] };
      const h = own.filter(i => can.sell(s, me, i)); return h.length ? { type: 'sell', sq: h[0] } : { type: 'bankrupt' };
    }
    case 'roll': case 'end': {
      const b = own.filter(i => can.build(s, me, i) && p.cash >= D.groups[B[i].group].build + 180).sort((x, y) => (s.apt[x] || 0) - (s.apt[y] || 0) || B[y].price - B[x].price); if (b.length) return { type: 'build', sq: b[0] };
      const r = own.filter(i => can.redeem(s, me, i) && p.cash >= B[i].price * .55 + 300).sort((x, y) => full(s, me, y) - full(s, me, x)); if (r.length) return { type: 'redeem', sq: r[0] };
      if (s.turn - p.tried > 2 * s.players.length || !p.tried) { const t = idea(s, me); if (t) return { type: 'offer', to: t.to, give: t.give, get: t.get }; }
      if (s.phase === 'end') return { type: 'end' };
      if (p.jail && !late) { if (p.free.length) return { type: 'cardExit' }; if (p.cash > 200) return { type: 'payExit' }; }
      return { type: 'roll' };
    }
  }
}
// how long a computer player waits before its next move, so people can follow
const pause = s => ({ card: 4200, end: 2400, buy: 2000, trade: 2500, roll: 1500 }[s.phase] || 1600) * (s.slow ? 1 : .4);
globalThis.HON = { pause, create, act, actor, bot, rent, rentAt, can, lots, worth, full, members, say, alive, judge, JAIL, N };
})();
