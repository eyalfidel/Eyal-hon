// Rooms for "איל הון". The rules run here, so a phone can only ask for a move, never make one.
import { DurableObject } from 'cloudflare:workers';
import '../data.js';
import '../engine.js';
const H = globalThis.HON, D = globalThis.HON_DATA, WEEK = 7 * 864e5;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST' };
const json = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json', ...cors } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/api\/room\/(\d{6})$/);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (url.pathname === '/api/new' && req.method === 'POST') {
      for (let i = 0; i < 5; i++) {
        const code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
        if (await env.ROOM.get(env.ROOM.idFromName(code)).open(code)) return json({ code });
      }
      return json({ error: 'busy' }, 503);
    }
    if (m) { const room = env.ROOM.get(env.ROOM.idFromName(m[1])); return req.headers.get('upgrade') === 'websocket' ? room.fetch(req) : json({ exists: await room.exists() }); }
    return url.pathname.startsWith('/api/') ? json({ error: 'not found' }, 404) : env.ASSETS.fetch(req);
  },
};

const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const text = (x, n) => String(x ?? '').replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, n);
const BOTS = [['רוני', 'f'], ['נועם', 'm'], ['שירה', 'f'], ['עומר', 'm'], ['טליה', 'f'], ['איתן', 'm'], ['יעל', 'f'], ['גיא', 'm']];
const pick = { rounds: [0, 15, 30], cash: [500, 1000, 1500, 2000, 3000], start: [200, 300, 400] };
// only the known moves, rebuilt field by field
function clean(a) {
  if (!a || typeof a !== 'object') return null;
  const side = x => x && int(x.cash, 0, 1e7) && int(x.free, 0, 2) && Array.isArray(x.lots) && x.lots.length <= 28 && x.lots.every(i => int(i, 0, 39)) ? { cash: x.cash, free: x.free, lots: x.lots } : null;
  switch (a.type) {
    case 'roll': case 'payExit': case 'cardExit': case 'buy': case 'decline': case 'pass': case 'card': case 'payDebt': case 'bankrupt': case 'accept': case 'reject': case 'end': return { type: a.type };
    case 'bid': return int(a.amount, 1, 1e7) ? { type: 'bid', amount: a.amount } : null;
    case 'build': case 'sell': case 'mortgage': case 'redeem': return int(a.sq, 0, 39) ? { type: a.type, sq: a.sq } : null;
    case 'offer': { const give = side(a.give), get = side(a.get); return give && get && int(a.to, 0, 7) ? { type: 'offer', to: a.to, give, get } : null; }
  }
  return null;
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.r = await ctx.storage.get('room') || null; this.plan(); });
  }
  // r: { code, host, opts, seats: [{ key, name, token, form, bot, left }], game, seq }
  async exists() { return !!this.r; }
  async open(code) {
    if (this.r) return false;
    this.r = { code, host: null, opts: { ...D.opts, slow: true }, seats: [], game: null, seq: 1 };
    await this.save(); return true;
  }
  async save() {
    await this.ctx.storage.put('room', this.r);
    if (!(this.kept > Date.now() + 5 * 864e5)) { this.kept = Date.now() + WEEK; await this.ctx.storage.setAlarm(this.kept); }
  }
  async alarm() { // a week without play: forget the room
    for (const w of this.ctx.getWebSockets()) w.close(4004, 'gone');
    await this.ctx.storage.deleteAll(); this.r = null; clearTimeout(this.t);
  }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    if (!this.r) { server.accept(); server.close(4004, 'gone'); return new Response(null, { status: 101, webSocket: client }); }
    if (this.ctx.getWebSockets().length >= 24) { server.accept(); server.close(4008, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    this.ctx.acceptWebSocket(server); server.serializeAttachment({});
    return new Response(null, { status: 101, webSocket: client });
  }
  who(w) { const k = w.deserializeAttachment()?.key; return k ? this.r.seats.findIndex(p => p.key === k) : -1; }
  live(skip) { return this.ctx.getWebSockets().filter(w => w !== skip && w.readyState === 1); }
  on(skip) { const keys = new Set(this.live(skip).map(w => w.deserializeAttachment()).filter(a => a && !a.tv).map(a => a.key)); return this.r.seats.map(p => !!p.key && keys.has(p.key)); }
  hostKey(skip) { // whoever opened the room, or the first one still here
    const here = this.live(skip).map(w => w.deserializeAttachment()?.key).filter(Boolean);
    return here.includes(this.r.host) ? this.r.host : this.r.seats.find(p => p.key && here.includes(p.key))?.key ?? here[0];
  }
  tell(type, skip) {
    const { r } = this, on = this.on(skip), host = this.hostKey(skip), tv = this.live(skip).some(w => w.deserializeAttachment()?.tv);
    const seats = r.seats.map((p, i) => ({ name: p.name, token: p.token, form: p.form, bot: p.bot || !!p.left, on: on[i] || p.bot, mine: undefined }));
    let game = null; if (r.game) { const { seed, decks, ...open } = r.game; game = open; } // the dice to come and the order of the cards stay here
    for (const w of this.live(skip)) { const a = w.deserializeAttachment(); if (!a?.key) continue;
      try { w.send(JSON.stringify({ t: 'state', type, seq: r.seq, you: a.tv ? -1 : this.who(w), host: a.key === host, room: { code: r.code, opts: r.opts, seats, tv }, game })); } catch {} }
  }
  free() { return D.tokens.findIndex((_, i) => !this.r.seats.some(p => p.token === i)); }
  plan() { // let the computer players move, slowly enough to follow
    clearTimeout(this.t); const g = this.r?.game, w = g && H.actor(g); if (!g || w === null || !g.players[w].bot) return;
    if (!this.ctx.getWebSockets().length) return;
    this.t = setTimeout(async () => { const s = this.r?.game; if (!s) return; const b = H.actor(s); if (b === null || !s.players[b].bot) return; const a = H.bot(s); if (this.play(a)) await this.done(a.type); }, H.pause(g) + (this.walk || 0));
  }
  play(a) {
    const s = structuredClone(this.r.game), c = s.cur, from = s.players[c].pos;
    try { if (!H.act(s, a)) return false; } catch { return false; }
    const steps = (s.players[c].pos - from + 40) % 40, slow = s.players[H.actor(this.r.game)]?.bot && s.slow; // time the walk takes on the screens
    this.walk = (a.type === 'roll' ? slow ? 1000 : 480 : 0) + (steps && !s.players[c].jail ? steps > 36 ? 700 : steps * (steps > 12 ? 80 : slow ? 240 : 130) : 0);
    this.r.game = s; this.r.seq++; return true;
  }
  async done(type) { await this.save(); this.tell(type); this.plan(); }

  async webSocketMessage(w, raw) {
    if (!this.r || typeof raw !== 'string' || raw.length > 4000) return;
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    const { r } = this, at = w.deserializeAttachment() || {};
    if (m.t === 'hello') { // { key, tv }
      if (!/^[\w-]{16,64}$/.test(m.key || '')) return w.close(4000, 'key');
      w.serializeAttachment({ key: m.key, tv: !!m.tv }); if (!r.host) r.host = m.key;
      const i = m.tv ? -1 : r.seats.findIndex(p => p.key === m.key); if (i >= 0 && r.seats[i].left) { r.seats[i].left = false; if (r.game) r.game.players[i].bot = false; }
      return this.done();
    }
    if (!at.key) return;
    const me = this.who(w), seat = at.tv ? null : r.seats[me], host = at.key === this.hostKey();
    if (m.t === 'act') {
      const a = clean(m.a);
      if (!r.game || !seat || seat.left || H.actor(r.game) !== me || m.seq !== r.seq || !a || !this.play(a)) return this.tell();
      return this.done(a.type);
    }
    if (m.t === 'cover' && r.game && int(m.i, 0, 7)) { // the computer stands in for someone whose phone is gone
      const p = r.seats[m.i]; if (p && !p.bot && !p.left && !this.on()[m.i] && (seat || host)) { p.left = true; r.game.players[m.i].bot = true; return this.done(); } return;
    }
    if (m.t === 'leave' && seat) {
      if (r.game) { seat.left = true; r.game.players[me].bot = true; } else r.seats.splice(me, 1);
      return this.done();
    }
    if (r.game) { if (m.t === 'again' && host && r.game.phase === 'over') { r.game = null; r.seq++; r.seats = r.seats.filter(p => !p.left); return this.done(); } return; }
    // before the game
    if (m.t === 'sit' && !at.tv) {
      const token = int(m.token, 0, 7) && !r.seats.some(p => p.token === m.token && p !== seat) ? m.token : seat ? seat.token : this.free();
      const p = { key: at.key, name: text(m.name, 14) || 'שחקן', form: m.form === 'f' ? 'f' : 'm', token, bot: false };
      if (seat) Object.assign(seat, p); else if (r.seats.length < 8) r.seats.push(p); return this.done();
    }
    if (!host) return;
    if (m.t === 'bot' && r.seats.length < 8) { const b = BOTS.find(x => !r.seats.some(p => p.name === x[0])) || BOTS[0]; r.seats.push({ key: null, name: b[0], form: b[1], token: this.free(), bot: true }); return this.done(); }
    if (m.t === 'drop' && int(m.i, 0, 7) && r.seats[m.i]) { r.seats.splice(m.i, 1); return this.done(); }
    if (m.t === 'opts' && m.o && typeof m.o === 'object') { for (const k in pick) if (pick[k].includes(m.o[k])) r.opts[k] = m.o[k]; for (const k of ['pot', 'auction', 'double', 'jailRent', 'slow']) if (typeof m.o[k] === 'boolean') r.opts[k] = m.o[k]; return this.done(); }
    if (m.t === 'start' && r.seats.length > 1) {
      r.game = H.create({ ...r.opts, seed: crypto.getRandomValues(new Int32Array(1))[0], players: r.seats }); r.game.slow = r.opts.slow; r.seq++; this.walk = 0; return this.done();
    }
  }
  async webSocketClose(w) { if (this.r) this.tell(undefined, w); }
  async webSocketError(w) { if (this.r) this.tell(undefined, w); }
}
