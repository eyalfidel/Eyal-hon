// Playing from several devices: opening a room, joining it, the lobby, and staying connected.
(() => {
// Where the rooms live. On the game's own Worker it is the same address; other addresses use SERVER.
const SERVER = 'https://eyal-hon.eyal-fidel.workers.dev', at = location.hostname, own = /\.workers\.dev$|^localhost$|^127\./.test(at), base = own ? location.origin : /^hon\.eyalfidel\.com$|\.github\.io$/.test(at) ? SERVER : '';
const $ = i => document.getElementById(i), U = () => globalThis.HON_UI, A = globalThis.HON_ART, D = globalThis.HON_DATA, NAME = 'eyal-hon-me';
let ws = null, code = '', tv = false, info = null, tries = 0, timer = 0, heard = 0, drawn = '';
const key = () => { let k = U().store.get('eyal-hon-key'); if (!k) { k = crypto.randomUUID(); U().store.set('eyal-hon-key', k); } return memo ||= k; }; let memo;
const me = () => ({ name: '', form: 'm', token: 0, ...U().store.get(NAME) });
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const hash = h => { try { history.replaceState(null, '', h || location.pathname); } catch {} };
const page = body => { document.body.className = ''; $('app').innerHTML = `<main class="setup"><section class="hero">${A.skyline}<div><h1>איל הון</h1><p>מי ישתלט על תל אביב?</p></div></section><div class="form">${body}</div></main>`; };
const note = t => { let n = $('net'); if (!t) return n?.remove(); if (!n) { n = document.createElement('div'); n.id = 'net'; n.setAttribute('role', 'status'); document.body.append(n); } n.textContent = t; };

function home(msg = '') {
  stop(); U().leave(); hash('');
  page(`${U().modes('net')}<h2>כל אחד מהטלפון שלו</h2>${msg ? `<p class="bad" role="alert">${msg}</p>` : ''}
  <div class="row"><button class="b go" id="n-new">פתיחת חדר חדש</button></div>
  <h2 class="gap">יש כבר חדר?</h2><form id="n-join" class="join"><input id="n-code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="קוד בן 6 ספרות" aria-label="קוד החדר"><button class="b">הצטרפות</button></form>
  <h2 class="gap">הלוח על הטלוויזיה</h2><p class="hint">פותחים את המשחק בדפדפן של הטלוויזיה, או במחשב שמחובר אליה, ולוחצים כאן. המסך יציג קוד, וכל אחד מצטרף מהטלפון.</p><div class="row"><button class="b no" id="n-tv">המסך הזה הוא הלוח</button></div>`);
  $('m-here').onclick = () => U().setup(); $('n-new').onclick = () => make(false); $('n-tv').onclick = () => { const c = $('n-code').value.trim(); /^\d{6}$/.test(c) ? enter(c, true) : make(true); };
  $('n-join').onsubmit = e => { e.preventDefault(); const c = $('n-code').value.replace(/\D/g, ''); c.length === 6 ? enter(c, false) : $('n-code').focus(); };
}
async function make(asTv) {
  note('פותחים חדר...'); try { const r = await fetch(base + '/api/new', { method: 'POST' }), x = await r.json(); note(''); if (!x.code) throw 0; enter(x.code, asTv); } catch { note(''); home('לא הצלחנו לפתוח חדר. כדאי לבדוק את החיבור ולנסות שוב.'); }
}
function enter(c, asTv) { stop(); U().leave(); code = c; tv = asTv; info = null; drawn = ''; tries = 0; hash(`#${tv ? 'tv' : 'room'}-${code}`); page('<h2>מתחברים לחדר...</h2>'); connect(); }
function connect() {
  clearTimeout(timer); const w = ws = new WebSocket(`${base.replace(/^http/, 'ws')}/api/room/${code}`); heard = Date.now();
  w.onopen = () => { tries = 0; note(''); w.send(JSON.stringify({ t: 'hello', key: key() + (tv ? '-tv' : ''), tv })); };
  w.onmessage = e => { heard = Date.now(); if (w === ws && e.data !== 'pong') got(JSON.parse(e.data)); };
  w.onclose = e => { if (w !== ws) return; ws = null; if (e.code === 4004) return home('אין חדר כזה, או שהוא כבר נסגר.'); if (e.code === 4008) return home('החדר מלא.'); if (tries > 0 || info) note('החיבור נותק. מתחברים מחדש...'); timer = setTimeout(connect, Math.min(8000, 500 * 2 ** tries++)); };
}
function stop() { clearTimeout(timer); const w = ws; ws = null; w?.close(); code = ''; note(''); }
setInterval(() => { if (ws?.readyState !== 1) return; if (Date.now() - heard > 30000) { const w = ws; w.close(); w.onclose?.({ code: 0 }); } else ws.send('ping'); }, 10000);
const wake = () => { if (!code || document.hidden) return; if (!ws) { tries = 0; connect(); } else if (ws.readyState === 1) ws.send('ping'); };
addEventListener('visibilitychange', wake); addEventListener('online', wake);

function got(m) {
  const was = info; info = m;
  if (m.game) { drawn = ''; if (m.you < 0 && !tv && !was?.game) note(''); return U().arrive(m.game, was?.game ? m.type : undefined, { you: m.you, host: m.host, room: m.room, seq: m.seq, send, quit }); }
  if (was?.game) U().leave(); lobby(m);
}
function quit() {
  U().open(`<h2 id="dt">לצאת מהמשחק?</h2><p class="msg">${info.you < 0 ? 'המשחק ימשיך אצל השחקנים.' : 'המחשב ישחק במקומך. אפשר לחזור עם אותו קישור, מאותו מכשיר.'}</p><div class="row"><button class="b go" id="yes">יציאה</button><button class="b no" data-close>להמשיך לשחק</button></div>`);
  $('yes').onclick = () => { send({ t: 'leave' }); $('dlg').close(); setTimeout(home, 150); };
}
const link = () => `${location.origin}${location.pathname}#room-${code}`;
function qr() { try { const q = globalThis.qrcode(0, 'M'); q.addData(link()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); } catch { return ''; } }
function lobby(m) {
  const { room, you, host } = m, mine = room.seats[you], pic = JSON.stringify([room, you, host]); if (pic === drawn) return;
  const typing = document.activeElement?.id, old = $('l-name')?.value, scroll = scrollY; drawn = pic; const U1 = U(), my = mine || { ...me() }; if (!mine && room.seats.some(p => p.token === my.token)) my.token = D.tokens.findIndex((_, i) => !room.seats.some(p => p.token === i));
  page(`<div class="lob"><div><p class="hint">קוד החדר</p><p class="big" id="l-code">${code}</p><button class="b no" id="l-copy">העתקת קישור</button></div><div class="qr" aria-label="קוד לסריקה מהטלפון">${qr()}</div></div>
  ${tv || room.seats.length > 7 && !mine ? '' : `<h2 class="gap">${mine ? 'הפרטים שלי' : 'מי משחק כאן?'}</h2><form id="l-me" class="pl"><button type="button" class="tk" id="l-tk" style="background:${U1.COL[my.token]}" aria-label="החלפת כלי, עכשיו ${D.tokens[my.token][1]}">${A.token(D.tokens[my.token][0])}</button><input id="l-name" maxlength="14" placeholder="שם" aria-label="השם שלי" value="${U1.esc(old ?? my.name)}"><span></span><div class="two"><select id="l-form" aria-label="איך לפנות"><option value="m">לשון זכר</option><option value="f">לשון נקבה</option></select><button class="b ${mine ? 'no' : 'go'}">${mine ? 'שמירה' : 'הצטרפות'}</button></div></form>`}
  <h2 class="gap">בחדר (${room.seats.length})</h2>${room.seats.map((p, i) => `<div class="seat">${U1.chip(p)}<b>${U1.esc(p.name)}</b><span>${p.bot ? 'מחשב' : !p.on ? 'לא מחובר' : i === you ? 'המכשיר הזה' : ''}</span>${host && i !== you ? `<button class="x" data-drop="${i}" aria-label="הסרת ${U1.esc(p.name)}">×</button>` : ''}</div>`).join('') || '<p class="hint">עוד אין שחקנים.</p>'}
  ${host ? `<div class="row gap"><button class="b no" id="l-bot" ${room.seats.length > 7 ? 'disabled' : ''}>הוספת מחשב</button></div><div id="l-rules" class="gap">${U1.rulesHtml()}</div><div class="row"><button class="b go" id="l-go" ${room.seats.length < 2 ? 'disabled' : ''}>מתחילים</button></div>${room.seats.length < 2 ? '<p class="hint">צריך לפחות שני שחקנים.</p>' : ''}` : '<p class="msg gap">מי שפתח את החדר יתחיל את המשחק.</p>'}<div class="row"><button class="b no" id="l-out">יציאה מהחדר</button></div>`);
  const save = () => { const p = { name: $('l-name').value.trim(), form: $('l-form').value, token: my.token }; U1.store.set(NAME, p); send({ t: 'sit', ...p }); };
  if ($('l-me')) { $('l-form').value = my.form; $('l-me').onsubmit = e => { e.preventDefault(); if (!$('l-name').value.trim()) return $('l-name').focus(); save(); }; if (mine) $('l-form').onchange = save;
    $('l-tk').onclick = () => { let k = my.token; do k = (k + 1) % 8; while (k !== my.token && room.seats.some(p => p.token === k)); my.token = k; if (mine) save(); else { $('l-tk').innerHTML = A.token(D.tokens[k][0]); $('l-tk').style.background = U1.COL[k]; } }; }
  $('l-copy').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('l-copy').textContent = 'הועתק'; } catch { $('l-copy').textContent = link(); } };
  $('l-out').onclick = () => { send({ t: 'leave' }); setTimeout(home, 150); };
  if (host) { U1.fillRules(room.opts); $('l-rules').onchange = () => send({ t: 'opts', o: U1.readRules() }); $('l-bot').onclick = () => send({ t: 'bot' }); $('l-go').onclick = () => send({ t: 'start' }); document.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => send({ t: 'drop', i: +b.dataset.drop })); }
  if (typing && $(typing)) $(typing).focus({ preventScroll: true }); scrollTo(0, scroll);
}
globalThis.HON_ONLINE = { ready: !!base && !!globalThis.WebSocket, home, route() { const m = location.hash.match(/^#(room|tv)-(\d{6})$/); if (!m || !base) return false; enter(m[2], m[1] === 'tv'); return true; }, get link() { return { ws, code, send, info }; } };
addEventListener('hashchange', () => { const m = location.hash.match(/^#(room|tv)-(\d{6})$/); if (m && m[2] !== code) globalThis.HON_ONLINE.route(); });
})();
