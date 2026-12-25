// Plays many whole games between computer players and checks the books after every move.
require('../data.js'); require('../engine.js');
const assert = require('assert'), H = globalThis.HON, D = globalThis.HON_DATA;
assert.equal(D.board.length, 40); for (const k in D.decks) assert.equal(D.decks[k].cards.length, 16);
const mk = (n, seed, rounds, o) => H.create({ seed, rounds, ...o, players: Array.from({ length: n }, (_, i) => ({ name: 'ש' + i, token: i, form: i % 2 ? 'f' : 'm', bot: true })) });
const check = s => {
  s.players.forEach((p, i) => { assert(p.cash >= 0 && Number.isInteger(p.cash), 'cash ' + p.cash); if (p.out) assert.equal(H.lots(s, i).length, 0); });
  for (const i in s.apt) { assert(s.own[i] !== undefined && !s.mort[i] && H.full(s, s.own[i], i)); const a = H.members[i].map(j => s.apt[j] || 0); assert(Math.max(...a) - Math.min(...a) <= 1); }
  for (const k in s.decks) assert.equal(s.decks[k].length + s.players.reduce((t, p) => t + p.free.filter(d => d === k).length, 0) + (s.card && s.card.deck === k ? 1 : 0), 16);
};
const seen = {}; let turns = [], ended = 0, games = 0, seat = {};
for (let n = 2; n <= 8; n++) for (let g = 0; g < 150; g++) {
  let s = mk(n, n * 1000 + g, 0, g % 2 ? {} : { cash: [500, 1000, 1500, 2000, 3000][g % 5], start: [200, 300, 400][g % 3], pot: g % 4 > 1, auction: g % 8 > 2, double: g % 6 > 1, jailRent: g % 12 > 5 }), k = 0; games++;
  while (s.phase !== 'over' && s.turn < 3000) {
    const a = H.bot(s); assert(H.act(s, a), 'illegal ' + JSON.stringify(a) + s.phase); seen[a.type] = (seen[a.type] || 0) + 1; check(s);
    if (++k % 50 === 0) s = JSON.parse(JSON.stringify(s)); assert(k < 200000);
  }
  if (s.phase === 'over') { ended++; turns.push(s.round); }
}
turns.sort((a, b) => a - b);
console.log({ games, ended, medianRounds: turns[turns.length >> 1], p90: turns[turns.length * .9 | 0], seen });
assert(ended / games > .9, 'games must end');
// short game stops on time
const q = mk(4, 5, 20); while (q.phase !== 'over') H.act(q, H.bot(q)); assert(q.round <= 21);
// exact rules
const s = mk(2, 1, 0), at = (pos, dice) => { s.cur = 0; s.phase = 'roll'; s.players[0].pos = pos; };
s.own = { 37: 1, 39: 1 }; assert.equal(H.rent(s, 39, 7), 100); s.apt = { 39: 5 }; assert.equal(H.rent(s, 39, 7), 1980);
s.apt = {}; s.own = { 5: 1, 15: 1, 12: 1 }; assert.equal(H.rent(s, 5, 7), 50); assert.equal(H.rent(s, 5, 7, 'near'), 100); assert.equal(H.rent(s, 12, 7), 28); assert.equal(H.rent(s, 12, 7, 'near'), 70);
assert.equal(H.act(s, { type: 'buy' }), false); assert.equal(H.act(s, { type: 'offer', to: 0, give: { cash: -5, free: 0, lots: [] }, get: { cash: 0, free: 0, lots: [] } }), false);
assert.equal(H.say('{קבל|קבלי} 5', 'f'), 'קבלי 5');
for (const k in D.decks) for (const c of D.decks[k].cards) for (const f of 'mf') assert(!/[{}|]/.test(H.say(c[0], f)));
// house rules, the Center and the parking pot
const roll = (r, sum, twin) => { for (let x = 1; x < 9e5; x++) { r.seed = x; const c = JSON.parse(JSON.stringify(r)); if (!H.act(c, { type: 'roll' })) return null; if (c.dice[0] + c.dice[1] === sum && (c.dice[0] === c.dice[1]) === !!twin) return c; } };
const fresh = o => { const r = mk(2, 3, 0, o); r.cur = 0; return r; };
assert.equal(D.opts.pot, false);
let r = fresh({ start: 400 }); r.players[0].pos = 33; assert.equal(roll(r, 7).players[0].cash, 1900); r.players[0].pos = 36; assert.equal(roll(r, 7).players[0].pos, 3); assert.equal(roll(r, 7).players[0].cash, 1700);
r = fresh({ pot: true }); r.pot = 260; r.players[0].pos = 16; let e = roll(r, 4, true); assert.equal(e.players[0].cash, 1760); assert.equal(e.pot, 0); assert.equal(e.phase, 'end');
r = fresh({ pot: false }); r.players[0].pos = 13; assert.equal(roll(r, 7).players[0].cash, 1500);
r = fresh({ pot: true }); const tax = D.board.findIndex(q => q.type === 'tax'); r.players[0].pos = tax - 7 < 0 ? tax - 7 + 40 : tax - 7; e = roll(r, 7); assert.equal(e.pot, D.board[tax].amount);
r = fresh(); r.players[0].pos = 10; r.players[0].jail = 1; assert(H.act(r, { type: 'payExit' })); assert.equal(r.phase, 'end'); assert.equal(r.players[0].cash, 1450); assert.equal(H.act(r, { type: 'roll' }), false); assert.equal(r.players[0].jail, 0);
r = fresh(); r.players[0].pos = 10; r.players[0].jail = 3; e = roll(r, 7); assert.equal(e.players[0].pos, 10); assert.equal(e.players[0].jail, 0); assert.equal(e.phase, 'end'); e = roll(r, 8, true); assert.equal(e.players[0].pos, 18);
for (const jr of [false, true]) { r = fresh({ jailRent: jr }); r.own = { 39: 1 }; r.players[1].jail = 1; r.players[0].pos = 32; assert.equal(roll(r, 7).players[0].cash, jr ? 1450 : 1500); }
r = fresh({ double: false }); r.own = { 37: 1, 39: 1 }; assert.equal(H.rent(r, 39, 7), 50);
r = fresh(); r.own = { 39: 0, 14: 1 }; assert(H.act(r, { type: 'offer', to: 1, give: { cash: 0, free: 0, lots: [39] }, get: { cash: 200, free: 0, lots: [14] } })); assert(H.act(r, { type: 'accept' })); assert(/שבזי/.test(r.log.at(-1).t) && /200/.test(r.log.at(-1).t) && r.log.at(-1).t.includes(D.board[14].name));
r = fresh(); r.phase = 'buy'; r.players[0].pos = 39; H.act(r, { type: 'decline' }); assert.equal(H.act(r, { type: 'bid', amount: 0 }), false); assert(H.act(r, { type: 'bid', amount: 1 }));
r = fresh(); r.own = { 5: 0 }; r.phase = 'buy'; r.players[0].pos = 39; r.players[0].cash = 310; assert.equal(H.act(r, { type: 'buy' }), false); assert(H.act(r, { type: 'mortgage', sq: 5 })); assert.equal(r.phase, 'buy'); assert(H.act(r, { type: 'buy' })); assert.equal(r.own[39], 0);
r = fresh(); r.own = { 39: 0 }; H.act(r, { type: 'offer', to: 1, give: { cash: 0, free: 0, lots: [39] }, get: { cash: 200, free: 0, lots: [] } }); assert(/עסקה/.test(r.log.at(-1).t) && r.log.at(-1).deal.get.cash === 200); H.act(r, { type: 'reject' }); assert.equal(r.log.length, 3);
console.log('ok');
