// Real taps on the new controls, on a phone and on a computer screen.
const { chromium, devices } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const b = await chromium.launch(), out = process.argv[2] || '.';
  await Promise.all([['phone', devices['iPhone 13']], ['small', devices['iPhone SE']], ['desk', { viewport: { width: 1360, height: 860 }, hasTouch: true }], ['mid', { viewport: { width: 1000, height: 760 }, hasTouch: true }]].map(async ([name, o]) => {
    const { defaultBrowserType, ...ctx } = o, p = await (await b.newContext(ctx)).newPage(); p.on('pageerror', e => { console.log(name, 'ERR', e.message); process.exitCode = 1; });
    const shot = n => p.screenshot({ path: `${out}/${name}-${n}.png` }), S = f => p.evaluate(f), boxes = {};
    const put = async (key, o) => { await p.evaluate(o => { const s = HON.create({ seed: 4, cash: 1500, pot: true, players: [{ name: 'איל', token: 0, form: 'm' }, { name: 'רוני', token: 6, form: 'f' }, { name: 'נועם', token: 1, form: 'm', bot: true }] }); s.cur = 0; s.pot = 240; s.own = { 1: 0, 3: 0, 5: 0, 15: 0, 12: 0, 37: 0, 39: 0, 11: 1, 13: 1, 14: 2, 25: 2, 31: 1, 34: 1, 21: 2, 23: 2, 24: 2 }; s.apt = { 37: 1, 39: 1, 21: 5, 23: 5, 24: 4 }; s.mort = { 31: true }; s.players[0].pos = 14; Object.assign(s, o); HON_UI.set(s); }, o); await p.waitForTimeout(150);
      boxes[key] = await S(() => { const r = e => { const x = document.querySelector(e).getBoundingClientRect(); return [x.top + scrollY, x.height].map(Math.round); }; return { panel: r('#panel'), foot: r('#panel>.row'), ps: r('#ps'), log: r('#log'), over: document.querySelector('.act .body').scrollHeight - document.querySelector('.act .body').clientHeight, rowOver: document.querySelector('#panel>.row').scrollWidth - document.querySelector('#panel>.row').clientWidth, wide: document.documentElement.scrollWidth - innerWidth }; }); await shot(key); };
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${name}-setup.png`, fullPage: true });
    await p.selectOption('#cash', '3000'); await p.selectOption('#start0', '400'); await p.tap('#o-jailRent'); await p.tap('#start'); await p.waitForTimeout(100);
    assert.deepEqual(await S(() => [HON_UI.state.players[0].cash, HON_UI.state.opts.start, HON_UI.state.opts.jailRent]), [3000, 400, true]);
    await put('buy', { phase: 'buy', dice: [6, 4], own: {}, apt: {}, mort: {} });
    await put('card', { phase: 'card', card: { deck: 'h', id: 14 } }); await put('auction', { phase: 'auction', auction: { sq: 18, bid: 120, lead: 1, in: [0, 1], turn: 0 } });
    await p.tap('[data-v="121"]'); await p.waitForTimeout(100); assert.equal(await S(() => HON_UI.state.auction.bid), 121);
    await put('debt', { phase: 'debt', debts: [{ from: 0, to: 1, amount: 1900 }] }); await put('trade', { phase: 'trade', trade: { from: 1, to: 0, back: 'end', give: { cash: 200, free: 0, lots: [13] }, get: { cash: 0, free: 0, lots: [5, 15] } } });
    await S(() => { const s = HON_UI.state; s.players[0].pos = 10; s.players[0].jail = 2; s.players[1].pos = 10; }); await put('jail', await S(() => ({ players: HON_UI.state.players })));
    await put('roll', {});
    for (const k in boxes) { const x = boxes[k], r = boxes.roll; for (const e of ['panel', 'foot', 'ps', 'log']) assert.deepEqual(x[e], r[e], `${name} ${k} moved: ${e}`); if (x.over > 0 || x.rowOver > 0 || x.wide > 0) console.log(name, k, 'overflow', x.over, x.rowOver, x.wide); }
    // tap a property in the list, build, sell, mortgage
    await p.tap('#mine [data-l="39"]'); await p.waitForTimeout(150); await shot('deed'); await p.tap('[data-m=build]'); await p.waitForTimeout(150);
    assert.deepEqual(await S(() => [HON_UI.state.apt[39], HON_UI.state.players[0].cash]), [2, 1300]); assert(/עם 2 דירות/.test(await p.textContent('.now')));
    await p.tap('[data-m=sell]'); await p.waitForTimeout(150); assert.equal(await S(() => HON_UI.state.apt[39]), 1); await p.tap('.close');
    await p.tap('#map [data-l="5"]'); await p.waitForTimeout(100); await p.tap('[data-m=mortgage]'); await p.waitForTimeout(100); await p.tap('[data-m=redeem]'); await p.waitForTimeout(100); assert(!await S(() => HON_UI.state.mort[5])); await p.tap('[data-m=trade]');
    // trade with the slider
    await p.selectOption('#to', '1'); assert(await p.isChecked('[data-a="5"]')); const r = await p.locator('#zr').boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(80); const cash = +await p.inputValue('#zc'); assert(cash > 500 && cash < 1000, 'slider ' + cash); await shot('offer');
    await p.tap('#send'); await p.waitForTimeout(200); await p.tap('[data-a=accept]'); await p.waitForTimeout(200); assert.equal(await S(() => HON_UI.state.own[5]), 1); assert((await p.textContent('#log li')).includes('תחנת ההגנה'));
    // short of cash on a free street: mortgage the station, then buy
    await put('short', { phase: 'buy', players: await S(() => { const q = HON_UI.state.players; q[0].cash = 100; q[0].pos = 18; return q; }) }); assert(await p.isDisabled('[data-a=buy]')); await p.tap('#mine [data-l="5"]'); await p.tap('[data-m=mortgage]'); await p.waitForTimeout(100); await p.tap('.close'); await p.tap('[data-a=buy]'); await p.waitForTimeout(100); assert.equal(await S(() => HON_UI.state.own[18]), 0);
    // an offer stays in the log and can be opened
    await S(() => { const s = HON_UI.state; s.phase = 'end'; HON.act(s, { type: 'offer', to: 1, give: { cash: 20, free: 0, lots: [12] }, get: { cash: 0, free: 0, lots: [13] } }); HON.act(s, { type: 'reject' }); HON_UI.set(s); }); await p.waitForTimeout(150);
    if (name === 'desk' || name === 'mid') { await p.hover('#log .dl'); await p.waitForTimeout(100); assert(/הקאמרי[^]*שדרות וושינגטון/.test(await p.textContent('#tip'))); await shot('tip'); await p.mouse.move(2, 2); }
    await p.tap('#log .dl'); await p.waitForTimeout(100); assert((await p.textContent('#dlg')).includes('הקאמרי')); await p.tap('.close');
    await p.screenshot({ path: `${out}/${name}-full.png`, fullPage: true }); console.log(name, 'ok');
  }));
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
