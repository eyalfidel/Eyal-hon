// Rooms, without a browser: node tests/rooms.js [http://localhost:8787]   (needs `npm run dev` running)
require('../data.js'); require('../engine.js'); const H = globalThis.HON, assert = require('assert');
const base = process.argv[2] || 'http://localhost:8787', wait = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now();
const join = (code, key, tv) => new Promise((ok, no) => { const w = new WebSocket(`${base.replace('http', 'ws')}/api/room/${code}`), c = { w, st: null, n: 0, send: m => w.send(JSON.stringify(m)) };
  w.onopen = () => c.send({ t: 'hello', key, tv }); w.onmessage = e => { c.st = JSON.parse(e.data); c.n++; ok(c); }; w.onclose = e => { c.closed = e.code; ok(c); }; w.onerror = () => {}; });
const until = async (f, what, ms = 5000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw Error('timeout: ' + what); await wait(3); } };
const make = async () => (await (await fetch(base + '/api/new', { method: 'POST' })).json()).code;
const LAG = base.includes('localhost') ? 80 : 1200;
const K = n => `test-key-0000000-${n}`;
(async () => {
  assert.equal((await join('000001', K(1))).closed, 4004, 'a room that was never opened');
  async function game(id) {
    const code = await make(), k = i => K(`${id}-${i}`), a = await join(code, k('a')), b = await join(code, k('b')), c = await join(code, k('c')), tv = await join(code, k('t'), true);
    for (const [x, n, f] of [[a, 'דנה', 'f'], [b, '<b>איתי\u202e', 'm'], [c, 'מאיה', 'f']]) { const k = a.st.room.seats.length; x.send({ t: 'sit', name: n, form: f, token: 0 }); await until(() => a.st.room.seats.length > k, 'seat'); }
    await until(() => a.st.room.seats.length === 3, 'three seats'); assert.equal(new Set(a.st.room.seats.map(p => p.token)).size, 3, 'tokens are unique'); assert(!/[<>\u202e]/.test(b.st.room.seats[1].name));
    b.send({ t: 'start' }); b.send({ t: 'opts', o: { cash: 3000 } }); await wait(LAG); assert(!a.st.game, 'only the host starts'); assert.equal(a.st.room.opts.cash, 1500);
    a.send({ t: 'opts', o: { cash: 500, slow: false, rounds: 15, start: 999999 } }); await until(() => c.st.room.opts.cash === 500, 'opts'); assert.equal(c.st.room.opts.start, 200, 'odd sums are refused');
    a.send({ t: 'start' }); await until(() => tv.st.game && a.st.game && b.st.game && c.st.game, 'start');
    assert(!('seed' in a.st.game) && !('decks' in a.st.game), 'dice and cards to come stay on the server'); assert.equal(tv.st.you, -1);
    assert(!JSON.stringify(a.st).includes(k('b')), 'keys of others are never sent');
    let P = [a, b, c]; P.forEach((x, i) => assert.equal(x.st.you, i, 'seats follow the order of sitting')); const w0 = H.actor(a.st.game), other = P[(w0 + 1) % 3], q = a.st.seq;
    other.send({ t: 'act', a: { type: 'roll' }, seq: q }); tv.send({ t: 'act', a: { type: 'roll' }, seq: q }); P[w0].send({ t: 'act', a: { type: 'buy' }, seq: q }); P[w0].send({ t: 'act', a: { type: 'constructor' }, seq: q }); P[w0].send({ t: 'act', a: { type: 'roll' }, seq: q - 1 }); P[w0].w.send('{bad'); P[w0].w.send('null');
    await wait(LAG); assert.equal(a.st.seq, q, 'out of turn, illegal and stale moves change nothing');
    let moves = 0, back = false;  const t0 = Date.now();
    while (a.st.game.phase !== 'over' && moves < 4000) {
      const s = a.st.game, w = H.actor(s), seq = a.st.seq, p = P[w]; await until(() => P.every(x => x.st.seq >= seq), 'same state'); assert.equal(JSON.stringify(P[1].st.game), JSON.stringify(s), 'everyone sees the same game');
      if (moves === 40 && !back) { P[1].w.close(); await until(() => !a.st.room.seats[1].on, 'gone'); P[1] = await join(code, k('b')); await until(() => a.st.room.seats[1].on, 'back'); assert.equal(P[1].st.you, 1, 'the same seat after coming back'); back = true; continue; }
      P[w].send({ t: 'act', a: H.bot({ seed: 1, decks: { h: [0], k: [0] }, ...JSON.parse(JSON.stringify(s)) }), seq }); await until(() => a.st.seq > seq, `move in ${s.phase}`); moves++;
    }
    if (process.env.V) console.log(id, moves, Date.now() - t0, a.st.game.phase, a.st.game.turn); assert.equal(a.st.game.phase, 'over'); assert(back); P[1].send({ t: 'again' }); await wait(LAG); assert(a.st.game); a.send({ t: 'again' }); await until(() => !a.st.game && !tv.st.game, 'back to the lobby');
    [...P, tv].forEach(x => x.w.close()); return moves;
  }
  async function cover() { // someone vanishes: the computer steps in, and out again when they return
    const code = await make(), a = await join(code, K('ca')), b = await join(code, K('cb')); a.send({ t: 'sit', name: 'א' }); await until(() => a.st.room.seats.length === 1, 'a'); b.send({ t: 'sit', name: 'ב' }); await until(() => a.st.room.seats.length === 2, 'b');
    a.send({ t: 'bot' }); a.send({ t: 'opts', o: { slow: false } }); a.send({ t: 'start' }); await until(() => a.st.game, 'start');
    a.send({ t: 'cover', i: 1 }); await wait(LAG); assert(!a.st.game.players[1].bot, 'nobody replaces a connected player');
    b.w.close(); await until(() => !a.st.room.seats[1].on, 'b gone'); a.send({ t: 'cover', i: 1 }); await until(() => a.st.game.players[1].bot, 'covered');
    const q = a.st.seq, t = Date.now(); while (a.st.seq < q + 6 && Date.now() - t < 25000) { if (H.actor(a.st.game) === 0) { const z = a.st.seq; a.send({ t: 'act', seq: z, a: H.bot({ seed: 1, decks: { h: [0], k: [0] }, ...a.st.game }) }); await until(() => a.st.seq > z, 'a moves'); } await wait(20); } assert(a.st.seq >= q + 6, 'the computer plays on');
    const b2 = await join(code, K('cb')); await until(() => !b2.st.game.players[1].bot, 'returned'); assert.equal(b2.st.you, 1); a.w.close(); await until(() => b2.st.host, 'the next one becomes host'); b2.w.close();
  }
  const r = await Promise.all([game(1), game(2), game(3), cover()]); console.log('ok', r.slice(0, 3).join('/'), 'moves,', ((Date.now() - T0) / 1000).toFixed(1) + 's'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
