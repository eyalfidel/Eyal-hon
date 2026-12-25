(() => {
const D = globalThis.HON_DATA, H = globalThis.HON, A = globalThis.HON_ART, B = D.board, $ = i => document.getElementById(i), app = $('app'), dlg = $('dlg');
const COL = ['#d6336c', '#1450a8', '#2b8a3e', '#c2410c', '#6741d9', '#0b7285', '#7a4a12', '#343a40'], KEY = 'eyal-hon-game', PKEY = 'eyal-hon-players', OKEY = 'eyal-hon-rules-2';
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nis = n => `${n.toLocaleString('he-IL')}\u00a0ש"ח`;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const short = t => t.replace('תחנת ', '').replace('שדרות ', "שד' ");
const color = i => B[i].type === 'street' ? D.groups[B[i].group].color : '#1450a8';
const chip = (p, c = 'dot') => `<span class="${c}" style="--o:${COL[p.token]}">${A.token(D.tokens[p.token][0])}</span>`;
let s = null, shown = [], busy = false, run = 0;
// net: set while playing in a room { you, host, room, send }. `mineToPlay` is true when this screen may act for player w.
let net = null; const mineToPlay = w => w !== null && (net ? net.you === w && !s.players[w].bot : !s.players[w].bot);
const F = (t, i = H.actor(s)) => H.say(t, s.players[i].form);

const CKS = [['pot', 'ארנונה, דו"חות וקנסות נאספים בקופה, ומי שנוחת בחיפוש חניה לוקח אותה'], ['auction', 'מכירה פומבית כשמוותרים על נכס'], ['double', 'שכר דירה כפול למי שמחזיק את כל השכונה'], ['jailRent', 'מקבלים שכר דירה גם כשאבודים בסנטר']];
// whose assets the side list shows: the person playing now, or the last one who did
let seat = 0; const viewer = () => { if (net) return net.you; const w = H.actor(s); if (w !== null && !s.players[w].bot) seat = w; else if (s.players[seat]?.bot || !s.players[seat]) seat = Math.max(0, s.players.findIndex(p => !p.bot)); return seat; };

/* ---- setup ---- */
const BOTS = [['רוני', 'f'], ['נועם', 'm'], ['שירה', 'f'], ['עומר', 'm'], ['טליה', 'f'], ['איתן', 'm'], ['יעל', 'f']];
const good = l => Array.isArray(l) && l.length >= 2 && l.length <= 8 && l.every(p => p && D.tokens[p.token]);
let list = store.get(PKEY); if (!good(list)) list = [{ name: '', token: 0, form: 'm', bot: false }, { name: 'רוני', token: 6, form: 'f', bot: true }, { name: 'נועם', token: 1, form: 'm', bot: true }];
let opts = { ...D.opts, slow: true, ...store.get(OKEY) };
const rulesHtml = () => `<div class="opts"><label>אורך המשחק<select id="rounds"><option value="0">עד שנשאר שחקן אחד</option><option value="15">קצר, 15 סיבובים</option><option value="30">בינוני, 30 סיבובים</option></select></label>
  <label>כסף בהתחלה<select id="cash">${[500, 1000, 1500, 2000, 3000].map(n => `<option value="${n}">${nis(n)}</option>`).join('')}</select></label>
  <label>קצב המחשב<select id="slow"><option value="1">רגוע</option><option value="">מהיר</option></select></label></div>
  <h2>חוקי בית</h2><div class="opts"><label>נחיתה בול בנתיבי איילון<select id="start0"><option value="200">200, כמו מעבר רגיל</option><option value="300">300</option><option value="400">400</option></select></label></div>
  <div class="cks">${CKS.map(([k, t]) => `<label class="ck"><input type="checkbox" id="o-${k}">${t}</label>`).join('')}</div>`;
const fillRules = o => { $('rounds').value = o.rounds; $('cash').value = o.cash; $('slow').value = o.slow ? '1' : ''; $('start0').value = o.start; for (const [k] of CKS) $('o-' + k).checked = o[k]; };
const readRules = () => { const o = { rounds: +$('rounds').value, cash: +$('cash').value, slow: !!$('slow').value, start: +$('start0').value }; for (const [k] of CKS) o[k] = $('o-' + k).checked; return o; };
const modes = on => globalThis.HON_ONLINE?.ready ? `<div class="modes"><button type="button" class="${on === 'here' ? 'on' : ''}" id="m-here">על המכשיר הזה</button><button type="button" class="${on === 'net' ? 'on' : ''}" id="m-net">מכמה מכשירים</button></div>` : '';
function setup() {
  s = null; net = null; run++; document.body.className = ''; const saved = store.get(KEY), ok = saved && saved.v === 2 && saved.phase !== 'over';
  app.innerHTML = `<main class="setup"><section class="hero">${A.skyline}<div><h1>איל הון</h1><p>מי ישתלט על תל אביב?</p></div></section><form class="form">${modes('here')}
  ${ok ? '<div class="row" style="margin-bottom:22px"><button type="button" class="b go" id="resume">המשך המשחק השמור</button></div>' : ''}
  <h2>מי משחק?</h2><p class="hint">לחיצה על הכלי מחליפה אותו. לשון זכר או נקבה: כך המשחק יפנה לכל אחד.</p><div id="pls"></div><div class="row" style="margin-top:14px"><button type="button" class="b no" id="addH">הוספת שחקן</button><button type="button" class="b no" id="addB">הוספת מחשב</button></div>
  ${rulesHtml()}<div class="row"><button type="button" class="b go" id="start">מתחילים</button></div></form></main>`;
  fillRules(opts); if ($('m-net')) $('m-net').onclick = () => globalThis.HON_ONLINE.home();
  const free = () => D.tokens.findIndex((_, i) => !list.some(p => p.token === i));
  const draw = () => {
    $('pls').innerHTML = list.map((p, i) => `<div class="pl"><button type="button" class="tk" style="background:${COL[p.token]}" data-t="${i}" aria-label="החלפת כלי, עכשיו ${D.tokens[p.token][1]}">${A.token(D.tokens[p.token][0])}</button>
    <input id="n${i}" data-n="${i}" maxlength="14" value="${esc(p.name)}" placeholder="שם" aria-label="שם שחקן ${i + 1}">${list.length > 2 ? `<button type="button" class="x" data-x="${i}" aria-label="הסרת שחקן ${i + 1}">×</button>` : '<span></span>'}
    <div class="two"><select data-f="${i}" id="f${i}" aria-label="איך לפנות"><option value="m">לשון זכר</option><option value="f">לשון נקבה</option></select><select data-b="${i}" id="b${i}" aria-label="סוג שחקן"><option value="">משחק כאן</option><option value="1">מחשב</option></select></div></div>`).join('');
    list.forEach((p, i) => { $('f' + i).value = p.form; $('b' + i).value = p.bot ? '1' : ''; }); $('addH').disabled = $('addB').disabled = list.length > 7; store.set(PKEY, list);
  };
  const f = app.querySelector('form');
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t) { const p = list[d.t]; let k = p.token; do k = (k + 1) % 8; while (k !== p.token && list.some(q => q.token === k)); p.token = k; draw(); f.querySelector(`[data-t="${d.t}"]`).focus(); }
    if (d.x) { list.splice(+d.x, 1); draw(); }
    if (b.id === 'addH') { list.push({ name: '', token: free(), form: 'm', bot: false }); draw(); $('n' + (list.length - 1)).focus(); }
    if (b.id === 'addB') { const n = BOTS.find(x => !list.some(p => p.name === x[0])) || BOTS[0]; list.push({ name: n[0], token: free(), form: n[1], bot: true }); draw(); }
    if (b.id === 'resume') { s = store.get(KEY); play(); } };
  f.oninput = e => { const d = e.target.dataset; if (d.n) list[d.n].name = e.target.value; if (d.f) list[d.f].form = e.target.value; if (d.b) list[d.b].bot = !!e.target.value; store.set(PKEY, list); };
  f.onsubmit = e => { e.preventDefault(); $('start').click(); };
  $('start').onclick = () => { opts = readRules(); store.set(OKEY, opts);
    s = H.create({ ...opts, seed: crypto.getRandomValues(new Int32Array(1))[0], players: list.map((p, i) => ({ ...p, name: p.name.trim() || `שחקן ${i + 1}` })) }); s.slow = opts.slow; play(); };
  draw();
}

/* ---- board ---- */
const sideOf = i => Math.floor(i / 10), cell = i => { const k = i % 10; return [[11, 11 - k], [11 - k, 1], [1, 1 + k], [1 + k, 11]][sideOf(i)]; };
const mid = n => (n === 1 ? .8 : n === 11 ? 11.4 : n - .5 + .6 - 0) / 12.2 * 100, at = i => { const [r, c] = cell(i); return [mid(c), mid(r)]; };
function play() {
  run++; busy = false; shown = s.players.map(p => p.pos); if (!net) store.set(KEY, s); if (dlg.open) dlg.close();
  app.innerHTML = `<main class="game"><div class="stage"><div id="board">${B.map((q, i) => { const [r, c] = cell(i), corner = i % 10 === 0;
    return `<button class="sq s${sideOf(i)}${corner ? ' corner' : ''}" data-sq="${i}" style="grid-area:${r}/${c};${q.type === 'street' ? `--c:${color(i)}` : ''}">${A.of(q)}${q.type === 'street' ? '<span class="bar"></span>' : ''}<span class="n">${esc(short(q.name))}${q.price ? `<small>${q.price}</small>` : ''}</span></button>`; }).join('')}
  <div class="mid">${A.skyline}<div class="in"><h1>איל הון</h1><div class="dice" id="dice"></div><p id="pot"></p></div></div>${s.players.map((p, i) => `<span class="pc" id="pc${i}" style="--o:${COL[p.token]}">${A.token(D.tokens[p.token][0])}</span>`).join('')}</div>
  <div class="core"><section class="panel act" id="panel"></section><section class="panel lg"><ol class="log" id="log"></ol></section></div></div>
  <div class="side"><section class="panel pp"><div class="ps" id="ps"></div></section><section class="panel" id="mine"></section></div>
  <div class="lots"><div class="foot"><h1>איל הון</h1>${net ? `<b class="code">חדר ${net.room.code}</b>` : ''}<button id="rules">חוקים</button>${net && net.you >= 0 ? '<button id="pad"></button>' : ''}<button id="quit">${net ? 'יציאה' : 'משחק חדש'}</button></div><section class="panel" id="map"></section></div><div id="tip" class="panel" role="tooltip" hidden></div></main>`;
  const log = $('log'), tip = $('tip'), row = e => e.target.closest?.('[data-d]'), show = e => { const l = row(e); if (!l) return; tip.innerHTML = dealHtml(s.log[l.dataset.d].deal); tip.hidden = false; const r = l.getBoundingClientRect(), h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2)) + 'px'; tip.style.top = (r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px'; }, hide = () => { tip.hidden = true; };
  log.onpointerover = e => { if (e.pointerType === 'mouse') show(e); }; log.onpointerout = hide; log.onfocusin = show; log.onfocusout = hide; log.onscroll = hide;
  const big = e => { const l = row(e); if (l) { hide(); open(`<h2 id="dt">הצעת העסקה</h2>${dealHtml(s.log[l.dataset.d].deal)}`); } }; log.onclick = big; log.onkeydown = e => { if (e.key === 'Enter') big(e); };
  $('mine').onclick = $('map').onclick = e => { const b = e.target.closest('[data-l]'); if (b) deed(+b.dataset.l); else if (e.target.closest('#deal')) trade(); };
  $('board').onclick = e => { const b = e.target.closest('[data-sq]'); if (b) deed(+b.dataset.sq); };
  $('panel').onclick = e => { const b = e.target.closest('[data-a]'); if (b && !busy) command(b.dataset); };
  $('ps').onclick = e => { const b = e.target.closest('[data-p]'); if (b) holdings(+b.dataset.p); };
  $('rules').onclick = rules; if ($('pad')) $('pad').onclick = () => { document.body.classList.toggle('pad'); padName(); scrollTo(0, 0); }; padName();
  $('quit').onclick = () => { if (net) return net.quit(); open(`<h2 id="dt">להתחיל משחק חדש?</h2><p class="msg">המשחק הנוכחי יישאר שמור עד שיתחיל אחר.</p><div class="row"><button class="b go" id="yes">למסך הפתיחה</button><button class="b no" data-close>להמשיך לשחק</button></div>`); $('yes').onclick = () => { dlg.close(); setup(); }; };
  scrollTo(0, 0); render(); step();
}
const padName = () => { if ($('pad')) $('pad').textContent = document.body.classList.contains('pad') ? 'הצגת הלוח' : 'הסתרת הלוח'; };
const pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function place() {
  const by = {}, key = (q, i) => q === H.JAIL && s.players[i].jail ? 'in' : q; shown.forEach((q, i) => { if (!s.players[i].out) (by[key(q, i)] ||= []).push(i); });
  const wide = $('board').clientWidth >= 620;
  s.players.forEach((p, i) => { const e = $('pc' + i); e.hidden = p.out; e.classList.toggle('me', i === s.cur && s.phase !== 'over'); if (p.out) { e.style.display = 'none'; return; }
    const g = by[key(shown[i], i)], k = g.indexOf(i), [ax, ay] = at(shown[i]), cor = shown[i] === H.JAIL ? p.jail ? [1.6, -2.2] : [-2.4, 2.4] : [0, wide ? -1.7 : 0], x = ax + cor[0], y = ay + cor[1], w = g.length > 1 ? 2.1 : 0, a = k / g.length * 6.283; e.style.left = x + Math.cos(a) * w + '%'; e.style.top = y + Math.sin(a) * w + '%'; });
}
function render() {
  $('dice').innerHTML = (s.dice || []).map(n => `<span class="die">${Array.from({ length: 9 }, (_, i) => `<i class="${pips[n].includes(i) ? 'on' : ''}"></i>`).join('')}</span>`).join('');
  document.querySelectorAll('[data-sq]').forEach((e, i) => { const o = s.own[i], n = s.apt[i] || 0, q = B[i]; e.classList.toggle('mort', !!s.mort[i]); e.classList.toggle('here', i === s.players[s.cur].pos);
    let m = e.querySelector('.own'); if (o === undefined) m?.remove(); else { if (!m) { m = document.createElement('span'); m.className = 'own'; e.append(m); } m.style.setProperty('--o', COL[s.players[o].token]); if (m.dataset.o !== String(o)) { m.dataset.o = o; m.innerHTML = A.token(D.tokens[s.players[o].token][0]); } } e.classList.toggle('owned', o !== undefined);
    const b = e.querySelector('.bar'); if (b) b.innerHTML = n === 5 ? '<i class="big"></i>' : '<i></i>'.repeat(n);
    e.setAttribute('aria-label', `${q.name}${o === undefined ? '' : ', שייך ל' + s.players[o].name}${n ? n === 5 ? ', בניין' : `, ${n} דירות` : ''}`); });
  $('ps').innerHTML = s.players.map((p, i) => `<button data-p="${i}" class="${i === H.actor(s) ? 'on' : ''}${p.out ? ' out' : ''}">${chip(p)}<span>${esc(p.name)}</span>${net && !net.room.seats[i].on && !p.out ? '<em>לא מחובר</em>' : ''}<b>${p.out ? 'בפתח תקווה' : nis(p.cash)}</b></button>`).join('');
  const lines = s.log.map((l, i) => `<li${l.deal ? ` class="dl" tabindex="0" role="button" data-d="${i}"` : ''}><b style="--o:${COL[s.players[l.p].token]}">${esc(s.players[l.p].name)}</b> ${esc(l.t)}</li>`).reverse().join(''); if (lines !== $('log').last) { $('log').innerHTML = $('log').last = lines; $('tip').hidden = true; }
  $('pot').textContent = s.opts.pot ? `בקופת החניה: ${nis(s.pot)}` : '';
  place(); panel(); mine(); map();
}
const dealHtml = d => `<div class="swap">${[[d.from, d.give], [d.to, d.get]].map(([p, x]) => `<div><b>${esc(s.players[p].name)} ${H.say('{נותן|נותנת}', s.players[p].form)}</b>${bundle(x)}</div>`).join('')}</div>`;
const sign = (i, extra = '') => `<div class="sign${B[i].type === 'street' ? ' c' : ''}" style="--c:${color(i)}">${A.of(B[i])}<div><h3>${esc(B[i].name)}</h3><p>${B[i].type === 'street' ? D.groups[B[i].group].name + '. ' : ''}${extra}</p></div></div>`;
const btn = (a, t, c = '', x = '') => `<button class="b ${c}" data-a="${a}" ${x}>${t}</button>`;
// The action panel keeps one size: header, body, and a button row that never moves.
function panel() {
  const w = H.actor(s), put = (head, body, foot) => { $('panel').innerHTML = `<div class="who">${head}</div><div class="body">${body}</div><div class="row">${foot}</div>`; };
  if (w === null) { const r = s.players.map((p, i) => i).sort((a, b) => s.players[a].out - s.players[b].out || H.worth(s, b) - H.worth(s, a)), W = s.players[s.winner];
    return put(`${chip(W)}<h2>${esc(W.name)}, ${H.say('{איל ההון|אילת ההון}', W.form)} של תל אביב</h2>`, `<table>${r.map(i => `<tr><td>${esc(s.players[i].name)}</td><td>${s.players[i].out ? 'בפתח תקווה' : 'שווי ' + nis(H.worth(s, i))}</td></tr>`).join('')}</table>`, !net || net.host ? btn('again', 'משחק נוסף', 'go') : '<span class="wait">מי שפתח את החדר יכול להתחיל משחק נוסף</span>'); }
  const p = s.players[w], ph = s.phase, q = B[p.pos]; let h = '', b = '';
  const news = s.log.filter(l => l.n === s.turn).slice(-2).map(l => `<p class="ev">${l.p === w ? '' : `<b>${esc(s.players[l.p].name)}</b> `}${esc(l.t)}</p>`).join('');
  if (ph === 'roll' || ph === 'end') h = sign(p.pos, squareLine(p.pos, p)) + news;
  if (ph === 'roll') { if (p.jail) { h = sign(p.pos, `ניסיון ${p.jail} מתוך 3. דאבל מוציא מיד, תשלום או כרטיס מוציאים לתור הבא.`); b = btn('roll', 'זריקת קוביות', 'go') + btn('payExit', `תשלום ${D.exit}`, '', p.cash < D.exit ? 'disabled' : '') + (p.free.length ? btn('cardExit', 'כרטיס יציאה') : ''); } else b = btn('roll', s.dbl ? 'דאבל! עוד זריקה' : 'זריקת קוביות', 'go'); }
  if (ph === 'buy') { h = sign(p.pos, `מחיר ${nis(q.price)}`) + (p.cash < q.price ? '<p class="ev">אין מספיק מזומן. אפשר למשכן נכס או למכור דירה (לחיצה על הנכס) ואז לקנות.</p>' : news); b = btn('buy', `קנייה ב-${q.price}`, 'go', p.cash < q.price ? 'disabled' : '') + btn('decline', s.opts.auction ? 'ויתור ומכירה פומבית' : 'ויתור', 'no'); }
  if (ph === 'card') { const d = D.decks[s.card.deck]; h = `<div class="card ${s.card.deck}">${A.scene(s.card.deck)}<small>${d.lead}</small><p>${esc(F(d.cards[s.card.id][0]))}</p></div>`; b = btn('card', 'הבנתי', 'go'); }
  if (ph === 'auction') { const a = s.auction, m = a.bid; h = sign(a.sq, `מכירה פומבית. בלוח: ${nis(B[a.sq].price)}`) + `<p class="bid">${a.lead === null ? 'עוד אין הצעה' : `${nis(m)} <small>${esc(s.players[a.lead].name)}</small>`}</p>`; b = [1, 10, 100].map(x => btn('bid', `+${x}<small>${m + x}</small>`, 'up', `data-v="${m + x}" ${p.cash < m + x ? 'disabled' : ''}`)).join('') + btn('pass', 'פרישה', 'no'); }
  if (ph === 'debt') { const d = s.debts[0], no = p.cash < d.amount; h = `<p class="msg">חוב של <b>${nis(d.amount)}</b> ${d.to === null ? 'לעירייה' : 'ל' + esc(s.players[d.to].name)}. ${no ? `חסרים ${nis(d.amount - p.cash)}. אפשר למכור דירות או למשכן: לחיצה על נכס ברשימת הנכסים.` : 'יש מספיק כסף לתשלום.'}</p>`; b = btn('payDebt', 'תשלום החוב', 'go', no ? 'disabled' : '') + (no ? btn('assets', 'לנכסים שלי') + btn('bankrupt', 'פשיטת רגל', 'bad') : ''); }
  if (ph === 'trade') { const t = s.trade; h = `<p class="msg"><b>${esc(s.players[t.from].name)}</b> ${H.say('{מציע|מציעה}', s.players[t.from].form)} עסקה:</p><div class="swap"><div><b>${F('{תקבל|תקבלי}')}</b>${bundle(t.give)}</div><div><b>${F('{תיתן|תיתני}')}</b>${bundle(t.get)}</div></div>`; b = btn('accept', 'מסכימים', 'go') + btn('reject', 'לא תודה', 'no'); }
  if (ph === 'end') b = btn('end', 'סיום התור', 'go');
  put(`${chip(p)}<h2>${esc(p.name)}</h2><b>${nis(p.cash)}</b>`, h, mineToPlay(w) ? b : waiting(w));
}
const waiting = w => { const p = s.players[w], gone = net && !p.bot && !net.room.seats[w].on; return `<span class="wait">${p.bot ? 'המחשב משחק...' : gone ? `${esc(p.name)} לא ${H.say('{מחובר|מחוברת}', p.form)} כרגע` : `התור של ${esc(p.name)}`}</span>${gone && (net.you >= 0 || net.host) ? btn('cover', `המחשב ישחק במקום ${esc(p.name)}`, 'no') : ''}`; };
const homes = n => n === 5 ? '<i class="big"></i>' : '<i></i>'.repeat(n || 0);
const nowRent = i => { const q = B[i], n = H.members[i].filter(j => s.own[j] === s.own[i]).length; return s.mort[i] ? 'ממושכן' : q.type === 'street' ? H.rentAt(s, i, s.apt[i] || 0) : q.type === 'train' ? D.trainRent[n - 1] : `×${D.showRent[n - 1]}`; };
const lotRow = i => `<button class="lt${s.mort[i] ? ' mo' : ''}" data-l="${i}" style="--c:${color(i)}"><span>${esc(B[i].name)}</span><span class="hm">${homes(s.apt[i])}</span><b>${nowRent(i)}</b></button>`;
const myTurn = () => { const w = H.actor(s); return mineToPlay(w) && (s.phase === 'roll' || s.phase === 'end'); };
function mine() {
  const v = viewer(); $('mine').hidden = v < 0; if (v < 0) return; const l = H.lots(s, v), p = s.players[v];
  $('mine').innerHTML = `<div class="hd">${chip(p)}<h2>הנכסים של ${esc(p.name)}</h2><button class="b no" id="deal" ${myTurn() && Object.keys(s.own).length ? '' : 'disabled'}>הצעת עסקה</button></div>${l.length ? `<p class="cap"><span>נכס</span><span>שכר דירה עכשיו</span></p>${l.map(lotRow).join('')}` : '<p class="hint">עוד אין נכסים.</p>'}${p.free.length ? `<p class="hint">כרטיסי יציאה מהסנטר: ${p.free.length}</p>` : ''}`;
}
const ROWS = [...D.groups.map((g, k) => [g.name, B.flatMap((q, i) => q.type === 'street' && q.group === k ? [i] : [])]), ['רכבות', H.members[B.findIndex(q => q.type === 'train')]], ['תיאטראות', H.members[B.findIndex(q => q.type === 'show')]]];
function map() {
  const v = viewer();
  $('map').innerHTML = `<div class="hd"><h2>כל הנכסים</h2><small>המסגרת בצבע של הבעלים</small></div>${ROWS.map(([name, m]) => { const o = s.own[m[0]], all = o !== undefined && H.full(s, o, m[0]), k = m.filter(i => s.own[i] === v).length;
    return `<div class="gr${all ? ' all' : ''}" style="${all ? `--o:${COL[s.players[o].token]};` : ''}--c:${color(m[0])}"><p><b>${name}</b><span>${all ? `הכול של ${esc(s.players[o].name)}` : k ? `${k} מתוך ${m.length} שלך` : ''}</span></p><div class="n${m.length}">${m.map(i => { const w = s.own[i]; return `<button class="mp${w === undefined ? ' none' : ''}${s.mort[i] ? ' mo' : ''}" data-l="${i}" style="${w === undefined ? '' : `--o:${COL[s.players[w].token]}`}" aria-label="${esc(B[i].name)}, ${w === undefined ? 'פנוי' : 'של ' + esc(s.players[w].name)}">${esc(short(B[i].name))}<span class="hm">${homes(s.apt[i])}</span></button>`; }).join('')}</div></div>`; }).join('')}`;
}
function squareLine(i, p) {
  const q = B[i], o = s.own[i]; if (q.type === 'jail') return p && p.jail ? 'הלכת לאיבוד' : 'רק חותכים דרך הסנטר'; if (q.type === 'start') return s.opts.start > D.salary ? `מעבר ${D.salary}, נחיתה בול ${nis(s.opts.start)}` : `כל מעבר כאן: ${nis(D.salary)}`; if (q.type === 'parking') return s.opts.pot ? `בקופה: ${nis(s.pot)}` : 'התור נעצר כאן';
  return o === undefined ? q.price ? 'עוד לא נקנה' : q.amount ? nis(q.amount) : q.type === 'card' ? D.decks[q.deck].lead : '' : `שייך ל${esc(s.players[o].name)}${s.mort[i] ? ', ממושכן' : ''}`;
}
const bundle = x => [...x.lots.map(i => esc(B[i].name) + (s.mort[i] ? ' (ממושכן)' : '')), x.cash ? nis(x.cash) : '', x.free ? `${x.free} כרטיסי יציאה` : ''].filter(Boolean).join('<br>') || 'כלום';

/* ---- turns ---- */
function command(d) {
  if (d.a === 'assets') return $('mine').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' }); if (d.a === 'again') return net ? net.send({ t: 'again' }) : setup(); if (d.a === 'cover') return net.send({ t: 'cover', i: H.actor(s) });
  doAct(d.a === 'bid' ? { type: 'bid', amount: +d.v } : { type: d.a });
}
async function doAct(a) {
  if (busy) return; const before = s.cur, calm = s.players[H.actor(s)].bot && s.slow;
  if (net) { if (!mineToPlay(H.actor(s)) || !H.act(JSON.parse(JSON.stringify({ seed: 1, decks: { h: [0], k: [0] }, ...s })), a)) return; busy = true; $('panel').querySelectorAll('button').forEach(b => b.disabled = true); return net.send({ t: 'act', a, seq: net.seq }); }
  const n = s.log.at(-1); if (!H.act(s, a)) return; store.set(KEY, s.phase === 'over' ? null : s); await show(before, a.type, calm, n); step();
}
// Shows the move that led to the state s: dice, the walk, then everything else.
async function show(before, type, calm, n) {
  const id = run, roll = type === 'roll'; busy = true;
  if (roll) { const dice = s.dice; $('panel').querySelectorAll('button').forEach(b => b.disabled = true); if (dice) { $('dice').innerHTML = dice.map(v => `<span class="die">${Array.from({ length: 9 }, (_, i) => `<i class="${pips[v].includes(i) ? 'on' : ''}"></i>`).join('')}</span>`).join(''); if (!still) { $('dice').classList.remove('roll'); void $('dice').offsetWidth; $('dice').classList.add('roll'); } } await wait(still ? 50 : calm ? 1000 : 480); if (id !== run) return; }
  const p = s.players[before], to = p.pos;
  if (shown[before] !== to && !p.out) { const f = (to - shown[before] + 40) % 40; if (!still && !p.jail && f && (roll || type === 'card')) { const back = f > 36; let k = back ? 40 - f : f; const ms = k > 12 ? 80 : calm ? 240 : 130; while (k--) { shown[before] = (shown[before] + (back ? 39 : 1)) % 40; place(); await wait(ms); if (id !== run) return; } } shown[before] = to; }
  busy = false; render(); const l = s.log.at(-1); if (l !== n) $('live').textContent = `${s.players[l.p].name} ${l.t}`;
  if (dlg.open && dlg.dataset.k === 'deed') deed(+dlg.dataset.i); if (dlg.open && dlg.dataset.k === 'trade' && !myTurn()) dlg.close();
}
// ---- a room: states arrive from the server and are shown one after the other ----
let line = Promise.resolve(), queued = 0;
function arrive(game, type, info) {
  if (!net || !s) { net = info; s = game; document.body.className = info.you < 0 ? 'tv' : info.room.tv && innerWidth < 900 ? 'pad' : ''; play(); return; }
  const id = run; queued++;
  line = line.then(async () => { queued--; if (id !== run || !net) return; const before = s.cur, w = H.actor(s), calm = w !== null && !mineToPlay(w) && s.slow; Object.assign(net, info); s = game;
    if (!type || queued > 2 || document.hidden) { shown = s.players.map(p => p.pos); busy = false; render(); if (dlg.open && dlg.dataset.k === 'trade' && !myTurn()) dlg.close(); } else await show(before, type, calm); }).catch(e => { console.error(e); busy = false; });
}
async function step() { // let the computer move
  const w = H.actor(s); if (net || w === null || !s.players[w].bot) return; const id = run;
  await wait(H.pause(s)); while (dlg.open && id === run) await wait(300); if (id === run && !busy) doAct(H.bot(s));
}

/* ---- dialogs ---- */
function open(h, k = '') { dlg.innerHTML = `<button class="x close" data-close aria-label="סגירה">×</button>${h}`; dlg.dataset.k = k; if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
function deed(i) {
  const q = B[i], o = s.own[i], g = D.groups[q.group], n = s.apt[i] || 0, P = s.players[o], ph = s.phase, tr = (t, v, on) => `<tr${on ? ' class="now"' : ''}><td>${t}${on ? ' <small>עכשיו</small>' : ''}</td><td>${v}</td></tr>`;
  const have = o === undefined ? 0 : H.members[i].filter(j => s.own[j] === o).length, live = o !== undefined && !s.mort[i], dbl = live && s.opts.double && H.full(s, o, i); let t = '', acts = '';
  if (q.type === 'street') t = tr('מחיר', nis(q.price)) + tr('שכר דירה', nis(q.rent[0]), live && !n && !dbl) + (s.opts.double ? tr('עם כל השכונה', nis(q.rent[0] * 2), dbl && !n) : '') + [1, 2, 3, 4, 5].map(k => tr(k === 5 ? 'עם בניין' : k === 1 ? 'עם דירה אחת' : `עם ${k} דירות`, nis(q.rent[k]), live && n === k)).join('') + tr('מחיר כל דירה, וגם הבניין', nis(g.build)) + tr('משכנתא', nis(q.price / 2), s.mort[i]);
  else if (q.type === 'train') t = tr('מחיר', nis(q.price)) + D.trainRent.map((r, k) => tr(k ? `בעלות על ${k + 1} תחנות` : 'תחנה אחת', nis(r), live && have === k + 1)).join('') + tr('משכנתא', nis(q.price / 2), s.mort[i]);
  else if (q.type === 'show') t = tr('מחיר', nis(q.price)) + D.showRent.map((r, k) => tr(k ? 'שני התיאטראות' : 'תיאטרון אחד', `הקוביות כפול ${r}`, live && have === k + 1)).join('') + tr('משכנתא', nis(q.price / 2), s.mort[i]);
  t = t ? `<table>${t}</table>` : `<p class="msg">${{ start: `כל מעבר בנתיבי איילון מזכה במשכורת של ${D.salary} ש"ח. נחיתה בול: ${s.opts.start} ש"ח.`, tax: `תשלום לעירייה: ${nis(q.amount || 0)}.`, card: `לוקחים קלף: "${q.deck ? D.decks[q.deck].lead : ''}"`, jail: 'מי שרק עובר הולך בשביל שמסביב, במעבר חופשי. מי שהלך לאיבוד צריך דאבל, כרטיס יציאה או 50 ש"ח.', parking: s.opts.pot ? 'מי שנוחת כאן לוקח את כל מה שנאסף בקופה, והתור נעצר, גם אחרי דאבל.' : 'מצאת חניה? התור נעצר, גם אחרי דאבל.', tojail: 'עוברים ישר לסנטר, בלי משכורת.' }[q.type]}</p>`;
  const w = H.actor(s), act = mineToPlay(w), turn = act && (ph === 'roll' || ph === 'end'), raise = turn || (act && ['debt', 'buy', 'auction'].includes(ph));
  if (o !== undefined && o === w && raise) {
    const go = (k, x, note = '') => `<div class="do"><button class="b ${k === 'build' ? 'go' : 'no'}" data-m="${k}">${x}</button>${note ? `<span>${note}</span>` : ''}</div>`, diff = k => `שכר דירה: <b>${H.rentAt(s, i, n)}</b> עכשיו, <b>${H.rentAt(s, i, k)}</b> אחרי`;
    if (turn && H.can.build(s, o, i)) acts += go('build', `${n === 4 ? 'בניין' : 'הוספת דירה'} ב-${g.build}`, diff(n + 1));
    else if (turn && g && n < 5 && !s.mort[i]) { const low = H.members[i].find(j => (s.apt[j] || 0) < n);
      acts += `<p class="hint">${!H.full(s, o, i) ? 'כדי לבנות צריך את כל השכונה.' : H.members[i].some(j => s.mort[j]) ? 'כדי לבנות צריך קודם לפדות את המשכנתאות בשכונה.' : low !== undefined ? `בונים באופן שווה: קודם ב${esc(B[low].name)}.` : 'אין מספיק מזומן לבנייה.'}</p>`; }
    if (H.can.sell(s, o, i)) acts += go('sell', `${n === 5 ? 'מכירת הבניין' : 'מכירת דירה'}, +${g.build / 2}`, diff(n - 1));
    if (H.can.mortgage(s, o, i)) acts += go('mortgage', `משכון, +${q.price / 2}`, 'בלי שכר דירה עד הפדיון'); else if (!s.mort[i] && g && !n && H.members[i].some(j => s.apt[j])) acts += '<p class="hint">כדי למשכן צריך קודם למכור את כל הדירות בשכונה.</p>';
    if (s.mort[i]) { const x = Math.ceil(q.price * .55); acts += turn && H.can.redeem(s, o, i) ? go('redeem', `פדיון ב-${x}`) : `<p class="hint">הנכס ממושכן. פדיון עולה ${x}${turn ? ', ואין מספיק מזומן' : ', בתחילת התור או בסופו'}.</p>`; }
    if (turn && H.can.trade(s, o, i)) acts += go('trade', 'מכירה לשחקן אחר');
  } else if (o !== undefined && turn && H.can.trade(s, o, i)) acts = `<div class="do"><button class="b no" data-m="trade">הצעה ל${esc(P.name)}</button></div>`;
  else if (o !== undefined && !P.bot && (!net || o === net.you)) acts = `<p class="hint">${o === w ? 'אפשר לבנות, למכור ולמשכן אחרי שמסיימים את הפעולה שעל המסך.' : `אפשר לבנות, למכור ולמשכן כשמגיע התור של ${esc(P.name)}.`}</p>`;
  dlg.dataset.i = i; const top = dlg.scrollTop;
  open(`<h2 id="dt" class="sr">${esc(q.name)}</h2>${sign(i, squareLine(i))}${acts ? `<div class="acts">${acts}</div>` : ''}${t}`, 'deed'); dlg.scrollTop = top;
  dlg.querySelectorAll('[data-m]').forEach(b => b.onclick = () => b.dataset.m === 'trade' ? trade(o === w ? undefined : o, i) : doAct({ type: b.dataset.m, sq: i }));
}
function holdings(p) {
  const P = s.players[p], l = H.lots(s, p);
  open(`<div class="hd">${chip(P)}<h2 id="dt">הנכסים של ${esc(P.name)}</h2></div><p class="msg">מזומן ${nis(P.cash)}, שווי כולל ${nis(H.worth(s, p))}${P.free.length ? `, כרטיסי יציאה: ${P.free.length}` : ''}</p>${l.length ? `<p class="cap"><span>נכס</span><span>שכר דירה עכשיו</span></p>${l.map(lotRow).join('')}` : '<p class="hint">עוד אין נכסים.</p>'}`);
  dlg.querySelectorAll('[data-l]').forEach(b => b.onclick = () => deed(+b.dataset.l));
}
function trade(to, pick) {
  const me = H.actor(s), others = H.alive(s).filter(i => i !== me); to ??= others[0]; const M = s.players[me], T = s.players[to];
  const col = (p, k) => `<div><h3>${k === 'a' ? F('{אתה נותן|את נותנת}') : `${esc(s.players[p].name)} ${H.say('{נותן|נותנת}', s.players[p].form)}`}</h3><div class="cash"><input type="range" id="${k}r" min="0" max="${Math.ceil(s.players[p].cash / 10) * 10}" step="10" value="0" aria-label="סרגל סכום"><input type="number" inputmode="numeric" min="0" max="${s.players[p].cash}" id="${k}c" value="0" aria-label="סכום מדויק"><small>מתוך ${s.players[p].cash}</small></div>${s.players[p].free.length ? `<label><input type="checkbox" id="${k}f">כרטיס יציאה</label>` : ''}${H.lots(s, p).filter(i => H.can.trade(s, p, i)).map(i => `<label style="--c:${color(i)}"><input type="checkbox" data-${k}="${i}"${i === pick ? ' checked' : ''}>${esc(B[i].name)}</label>`).join('')}</div>`;
  open(`<h2 id="dt">הצעת עסקה</h2><label>עם מי? <select id="to">${others.map(i => `<option value="${i}">${esc(s.players[i].name)}</option>`).join('')}</select></label><div class="deal sheet">${col(me, 'a')}${col(to, 'z')}</div><p class="hint" id="err" role="alert"></p><div class="row"><button class="b go" id="send">שליחת ההצעה</button></div>`, 'trade');
  $('to').value = to; $('to').onchange = e => trade(+e.target.value, pick);
  for (const [k, p] of [['a', me], ['z', to]]) { const r = $(k + 'r'), c = $(k + 'c'), top = s.players[p].cash; r.oninput = () => { c.value = Math.min(+r.value, top); }; c.oninput = () => { r.value = Math.min(+c.value || 0, top); }; c.onfocus = () => c.select(); }
  const side = k => ({ cash: Math.floor(+$(k + 'c').value || 0), free: $(k + 'f')?.checked ? 1 : 0, lots: [...dlg.querySelectorAll(`[data-${k}]:checked`)].map(e => +e.dataset[k]) });
  $('send').onclick = () => { const a = { type: 'offer', to, give: side('a'), get: side('z') }; if (!H.act(JSON.parse(JSON.stringify(s)), a)) { $('err').textContent = 'אי אפשר לשלוח: ההצעה ריקה, או שהסכום גדול מהמזומן.'; return; } dlg.close(); doAct(a); };
}
function rules() {
  open(`<h2 id="dt">איך משחקים</h2><div class="msg"><p><b>המטרה:</b> להישאר עם כסף אחרי שכל השאר עברו לפתח תקווה.</p><p>זורקים קוביות ומתקדמים. נחתת על נכס פנוי? אפשר לקנות. נחתת על נכס של מישהו אחר? משלמים.</p><p><b>שכונה שלמה</b> ${s.opts.double ? 'מכפילה את שכר הדירה ו' : ''}מאפשרת לבנות. בונים באופן שווה בכל השכונה, עד ארבע דירות ואז בניין.</p><p><b>דאבל</b> נותן עוד זריקה. שלושה ברצף, והולכים לאיבוד בסנטר.</p><p><b>הסנטר:</b> דאבל מוציא מיד. תשלום או כרטיס מוציאים, וממשיכים רק בתור הבא. ${s.opts.jailRent ? 'גם מי שאבוד שם מקבל שכר דירה.' : 'מי שאבוד שם לא מקבל שכר דירה.'}</p><p><b>חיפוש חניה:</b> ${s.opts.pot ? 'לוקחים את הקופה שנאספה מארנונה, דו"חות וקנסות.' : 'לא משלמים ולא מקבלים.'} התור נעצר, גם אחרי דאבל.</p><p><b>נתיבי איילון:</b> מעבר ${D.salary}, נחיתה בול בקוביות ${s.opts.start}.</p><p><b>אין כסף?</b> אפשר למכור דירות בחצי מחיר או למשכן נכסים. פדיון עולה 10% יותר.</p><p>לחיצה על נכס, בלוח או ברשימות, מציגה את המחירים ומאפשרת לבנות, למכור ולמשכן.</p></div>`);
}
globalThis.HON_UI = { get state() { return s; }, set(x) { s = x; play(); }, arrive, setup, modes, rulesHtml, fillRules, readRules, chip, esc, open, store, COL, leave() { net = null; s = null; run++; document.body.className = ''; if (dlg.open) dlg.close(); } };
// a new version of the page reloads it: go straight back to the game
const hot = globalThis.claude?.hot; hot?.snapshot?.(() => ({ s }));
if (hot?.ready) hot.ready(d => { if (d?.s?.v === 2) { s = d.s; play(); } else setup(); }); else if (!globalThis.HON_ONLINE?.route()) setup();
})();
