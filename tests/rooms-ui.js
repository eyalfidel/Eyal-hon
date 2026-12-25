// Two phones and a television in real browsers: node tests/rooms-ui.js <dir> [url]
const { chromium, devices } = require('playwright'), dir = process.argv[2] || '.', url = process.argv[3] || 'http://localhost:8787/', assert = require('assert');
(async () => {
  const b = await chromium.launch(), { defaultBrowserType, ...ph } = devices['iPhone 13'], errs = [];
  const open = async (o, u) => { const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.goto(u); return p; };
  const tv = await open({ viewport: { width: 1920, height: 1080 } }, url); await tv.click('#m-net'); await tv.click('#n-tv'); await tv.waitForSelector('#l-code'); const code = await tv.textContent('#l-code');
  const A = await open(ph, url), B = await open({ ...ph, viewport: { width: 360, height: 640 } }, url + '#room-' + code);
  await A.tap('#m-net'); await A.screenshot({ path: dir + '/home.png' }); await A.fill('#n-code', code); await A.tap('#n-join .b'); await A.waitForSelector('#l-name');
  await A.fill('#l-name', 'איל'); await A.tap('#l-me .b'); await B.waitForSelector('#l-name'); await B.fill('#l-name', 'מיכל'); await B.selectOption('#l-form', 'f'); await B.tap('#l-me .b');
  await tv.waitForFunction(() => document.querySelectorAll('.seat').length === 2); await tv.screenshot({ path: dir + '/tv-lobby.png' });
  await tv.selectOption('#cash', '500'); await tv.selectOption('#slow', ''); await tv.waitForTimeout(300); await A.screenshot({ path: dir + '/lobby.png', fullPage: true });
  await tv.click('#l-go'); for (const p of [tv, A, B]) await p.waitForSelector('#panel');
  const T = Date.now(); let moves = 0, reloaded = false; const seen = {};
  while (Date.now() - T < 45000) {
    let any = false;
    for (const [n, p] of [['A', A], ['B', B]]) {
      const over = await p.evaluate(() => globalThis.HON_UI.state?.phase === 'over'); if (over) { moves = moves || 1; break; }
      const list = p.locator('#panel button[data-a]:not([disabled]):visible'); const c = await list.count(); if (!c) continue; const kinds = await list.evaluateAll(x => x.map(e => e.dataset.a)); if (kinds.length === 1 && kinds[0] === 'cover') continue;
      const want = ['roll', 'buy', 'card', 'pass', 'payDebt', 'end', 'payExit', 'decline', 'reject', 'bankrupt'].find(k => kinds.includes(k)); if (!want) continue; if (!seen[want]) { seen[want] = 1; await p.screenshot({ path: `${dir}/p-${want}.png` }); }
      try { await p.locator(`#panel button[data-a="${want}"]`).first().tap({ timeout: 1500 }); moves++; any = true; } catch {}
    }
    if (moves > 14 && !reloaded) { reloaded = true; await B.reload(); await B.waitForSelector('#panel'); await tv.waitForTimeout(600); await tv.screenshot({ path: dir + '/tv.png' }); }
    if (!any) await A.waitForTimeout(80);
  }
  await A.waitForTimeout(2500); const st = await Promise.all([tv, A, B].map(p => p.evaluate(() => JSON.stringify([HON_UI.state.turn, HON_UI.state.cur, HON_UI.state.players.map(x => [x.cash, x.pos])]))));
  assert.equal(st[0], st[1]); assert.equal(st[1], st[2]); assert(reloaded);
  await A.screenshot({ path: dir + '/pad.png' }); if (await A.locator('#pad').isVisible()) { await A.tap('#pad'); await A.waitForTimeout(200); await A.screenshot({ path: dir + '/pad-board.png' }); await A.tap('#pad'); }
  assert.equal(await tv.locator('#panel button[data-a]:visible').count(), 0, 'no game buttons on the television');
  for (const [n, p] of [['tv', tv], ['A', A], ['B', B]]) assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n + ' overflows');
  await B.context().setOffline(true); await B.close(); await A.waitForTimeout(500); await A.screenshot({ path: dir + '/gone.png' });
  console.log('moves', moves, 'errors', errs.length, errs.slice(0, 3)); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
