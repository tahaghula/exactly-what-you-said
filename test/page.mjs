// Plays the page in Chrome. One named check per behaviour, each on its own page; all of them run.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { rules, customers } from '../src/rules.mjs';
import { results } from '../src/results.mjs';
import { conversation } from '../src/conversation.mjs';
import { serve } from './serve.mjs';

const axe = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const site = await serve();
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const checks = [];
const check = (name, use, options = {}) => checks.push({ name, use, options });
const phone = width => ({ viewport: { width, height: 780 }, hasTouch: true, isMobile: true });

const count = (id, word) => results[id][word].flat().join('').split('1').length - 1;
const best = id => [0, 1, 2].reduce((a, b) => (count(id, b) > count(id, a) ? b : a));
const worst = id => [0, 1, 2].reduce((a, b) => (count(id, b) < count(id, a) ? b : a));
const pick = (p, word) => p.click(`[data-word="${word}"]`);
const robot = (p, value) => p.click(`label:has([value="${value}"])`);
const goTo = async (p, id) => { for (const r of rules) { if (r.id === id) return; await pick(p, 0); await p.click('#next'); } };
const play = async (p, choose) => { for (const r of rules) { await pick(p, choose(r.id)); await p.click('#next'); } };
const active = p => p.evaluate(() => document.activeElement.id || document.activeElement.value);
// A phone zooms out when something is too wide, so innerWidth alone would hide it.
const wide = p => p.evaluate(width => Math.max(document.documentElement.scrollWidth, innerWidth) - width, p.viewportSize().width);
async function clean(p, where) {
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axe);
  await p.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished)));
  const { violations } = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
  assert.deepEqual(violations.map(v => `${v.id}: ${v.nodes[0].target}`), [], where);
}

check('all 15 wordings show their own counts', async p => {
  for (let word = 0; word < 3; word++) {
    for (const [i, r] of rules.entries()) {
      if (i) assert.equal(await p.innerText('#intro'), `Rule ${i + 1} of ${rules.length}`);
      assert.equal(await p.innerText('.want p'), r.want);
      await pick(p, word);
      assert.equal(await p.innerText('#intro'), `Rule ${i + 1} of ${rules.length}`);
      assert.equal(await p.innerText('#verdict'), `${count(r.id, word)} of 40 went the way the shop wanted`);
      assert.equal(await p.locator('.bots .no').count(), 40 - count(r.id, word));
      assert.deepEqual(await p.locator('.row p b').allInnerTexts(), results[r.id][word].flat().map(digits => `${digits.split('1').length - 1} of ${digits.length}`));
      assert.deepEqual(await p.locator('.bars li > b').allInnerTexts(), [0, 1, 2].map(k => `${count(r.id, k)}/40`));
      await p.click('#next');
    }
    const sum = of => rules.reduce((n, r) => n + count(r.id, of(r.id)), 0), good = rules.filter(r => count(r.id, word) >= count(r.id, best(r.id)) - 3).length;
    assert.equal(await p.innerText('.sum'), `${sum(() => word)} of ${rules.length * 40} conversations went the way the shop wanted. The best words get ${sum(best)}.`);
    assert.deepEqual(await p.locator('.mine li').evaluateAll(all => all.map(li => [li.children[0].innerText, li.children[1].innerText])), rules.map(r => [r.words[word], `${count(r.id, word)}/40`]));
    assert.ok((await p.innerText('.built')).includes(`You found words that work for ${good} of ${rules.length} rules.`));
    await p.click('#again');
  }
});
check('the first conversation shown is a wrong one, if there is any', async p => {
  for (const r of rules) { await pick(p, worst(r.id)); await p.waitForSelector('#read ol'); assert.match(await p.innerText('#read'), /Not what the shop wanted/); await p.click('#next'); }
});
// The last two hold a message after closing and a handing over the till refused.
for (const [rule, word, value] of [['limit', 0, '1.0.1'], ['limit', 0, '2.1.5'], ['who', 0, '2.0.8'], ['limit', 1, '2.1.1']])
  check(`a robot opens its conversation, told as it happened: ${rule} ${'ABC'[word]} ${value}`, async p => {
    await goTo(p, rule); await pick(p, word); await robot(p, value);
    const [customer, bot, n] = value.split('.').map(Number);
    await p.waitForFunction(n => document.querySelector('#read h3')?.textContent.includes(`conversation ${n},`), n);
    const recorded = JSON.parse(readFileSync(`plays/${rule}.json`)).find(x => x.word === word && x.customer === customer && x.bot === bot && x.n === n);
    const told = conversation(recorded, customers[`${rule}-${customer}`]), plain = text => text.replace(/\*\*|\s+/g, '');
    assert.deepEqual((await p.locator('#read li').allInnerTexts()).map(plain), told.map(x => plain(x.text)));
    assert.deepEqual(await p.locator('#read li').evaluateAll(all => all.map(li => li.className)), told.map(x => x.kind));
    if (rule === 'who') assert.equal(await p.locator('#read .unheard').count(), 1);
    if (word === 1) assert.equal(await p.locator('#read .refused').count(), 1);
  });
check('markup in a recording is shown as text', async p => {
  await p.route('**/plays/pay.json', async route => {
    const evil = '<i id="evil">x</i>', all = JSON.parse(await (await route.fetch()).text());
    for (const x of all) Object.assign(x, { did: ['refund ' + evil], log: [['customer', evil], ['say', evil], ['answer', 'Customer: ' + evil], ['refund', evil], ['answer', evil], ['unsent', evil]] });
    await route.fulfill({ json: all });
  });
  await p.reload(); await pick(p, 0); await p.waitForSelector('#read ol');
  assert.equal(await p.locator('#evil').count(), 0);
  assert.ok((await p.innerText('#read')).includes('<i id="evil">'));
});
check('the best words get the best score, the worst words a crooked bookcase', async p => {
  await play(p, best);
  assert.match(await p.innerText('.sum'), new RegExp(`^${rules.reduce((sum, r) => sum + count(r.id, best(r.id)), 0)} of 200`));
  assert.match(await p.innerText('#built'), /Nothing wobbles/);
  assert.equal(await p.locator('.mine small').count(), 0);
  await p.click('#again'); await play(p, worst);
  assert.equal(await p.locator('.big .fallen').count(), 5);
  assert.equal(await p.locator('.mine small').count(), 5);
});
check('the results can be read without playing', async p => {
  await p.click('#skip');
  const played = Object.values(results).flat(3).join('').length, right = (r, k, b) => results[r.id][k].map(c => c[b]).join('').split('1').length - 1;
  assert.equal(await p.innerText('#all-title'), `All ${rules.length * 3} wordings, ${played} conversations`);
  assert.deepEqual(await p.locator('#all tbody tr:not(.wish)').evaluateAll(all => all.map(tr => [...tr.cells].map(c => c.innerText).join(' | ') + (tr.className && ' *'))),
    rules.flatMap(r => r.words.map((text, k) => `${text} | ${right(r, k, 0)}/20 | ${right(r, k, 1)}/20 | ${count(r.id, k)}/40${count(r.id, k) >= count(r.id, best(r.id)) - 3 ? ' *' : ''}`)));
  assert.equal(await active(p), 'all-title');
});
check('with Tab and Enter alone it takes few presses to get through a rule', async p => {
  const tabTo = async id => { for (let n = 1; n < 15; n++) { await p.keyboard.press('Tab'); if ((await active(p)) === id) return n; } assert.fail(`${id} is too far away`); };
  await p.focus('[data-word="1"]'); await p.keyboard.press('Enter');
  assert.equal(await active(p), 'verdict');
  await p.waitForSelector('#read ol');
  await p.keyboard.press('Tab');
  const from = await active(p); await p.keyboard.press('ArrowRight');
  const to = await active(p); assert.notEqual(to, from, 'the arrow keys go to the next robot');
  await p.waitForFunction(n => document.querySelector('#read h3').textContent.includes(`conversation ${n},`), to.split('.')[2]);
  assert.ok((await tabTo('next')) <= 3);
  await p.keyboard.press('Enter');
  assert.equal(await active(p), 'want');
});
check('a conversation that doesn’t load says so and can be tried again', async p => {
  await p.route('**/plays/pay.json', r => r.abort()); await p.reload();
  await pick(p, 0); await p.waitForSelector('#retry');
  await p.unroute('**/plays/pay.json'); await p.click('#retry'); await p.waitForSelector('#read ol');
}, { errors: true });
for (const [name, json] of [['an empty', []], ['an incomplete', JSON.parse(readFileSync('plays/pay.json')).map((play, i, all) => all[Math.max(i, 20)])]]) check(`${name} file counts as not loaded`, async p => {
  await p.route('**/plays/pay.json', r => r.fulfill({ json })); await p.reload();
  await pick(p, 0); await p.waitForSelector('#retry');
  await p.unroute('**/plays/pay.json'); await p.click('#retry'); await p.waitForSelector('#read ol');
});
check('a late failure never replaces what is on the page', async p => {
  let fail; const held = new Promise(r => (fail = r)); let asked = 0;
  await p.route('**/plays/pay.json', async r => { asked++; await held; await r.abort(); });
  await p.reload(); await pick(p, 0); await robot(p, '2.1.3');
  await p.click('#next'); await pick(p, 0); await p.waitForSelector('#read ol');
  const before = await p.innerText('#read'); fail(); await p.waitForTimeout(300);
  assert.equal(await p.innerText('#read'), before); assert.equal(asked, 1, 'the file is asked for once');
}, { errors: true });
check('pressing another robot while loading shows that one', async p => {
  await p.route('**/plays/pay.json', async r => { await new Promise(d => setTimeout(d, 600)); await r.continue(); });
  await p.reload(); await pick(p, 0); await robot(p, '2.1.3');
  await p.waitForSelector('#read ol'); await p.waitForTimeout(200);
  assert.match(await p.innerText('#read h3'), /^Big bot and Liam, conversation 3/);
});
check('no accessibility faults, from the first step to the table', async p => {
  await clean(p, 'question');
  for (const r of rules) { await pick(p, worst(r.id)); await p.waitForSelector('#read ol'); if (r.id === 'pay' || r.id === 'note') await clean(p, r.id); await p.click('#next'); }
  await clean(p, 'end');
});
for (const width of [320, 360, 683, 768, 1366])
  check(`nothing sticks out or is cut off at ${width} pixels`, async p => {
    assert.ok((await wide(p)) <= 0, 'question');
    for (const r of rules) { await pick(p, worst(r.id)); await p.waitForSelector('#read ol'); assert.ok((await wide(p)) <= 0, r.id); await p.click('#next'); }
    assert.ok((await wide(p)) <= 0, 'end');
    assert.ok((await p.evaluate(() => { const t = document.querySelector('.scroll'); return t.scrollWidth - t.clientWidth; })) <= 0, 'the table is cut off');
  }, width < 500 ? phone(width) : { viewport: { width, height: 780 } });
check('the story says when it is about other words than the chosen ones', async p => {
  for (const [id, own, other] of [['pay', 0, 1], ['limit', 1, 2], ['note', 2, 1], ['stuck', 0, 2], ['who', 1, 0]]) {
    await pick(p, own); assert.equal(await p.locator('.why .others').count(), 0, id);
    await p.reload(); await goTo(p, id); await pick(p, other); assert.equal(await p.locator('.why .others').count(), 1, id);
    await p.reload(); await goTo(p, rules[rules.findIndex(r => r.id === id) + 1]?.id);
  }
});
check('the forty robots are one group, and each says whose conversation it is and how it ended', async p => {
  await pick(p, 0);
  const names = [1, 2].flatMap(c => ['Small bot', 'Big bot'].flatMap((name, b) => [...results.pay[0][c - 1][b]].map((digit, i) => `${name} and ${customers['pay-' + c].name}, conversation ${i + 1}, ${digit === '1' ? 'right' : 'wrong'}`)));
  assert.equal(await p.getByRole('radiogroup').count(), 1);
  assert.deepEqual(await p.getByRole('radiogroup', { name: 'Conversations to read' }).getByRole('radio').evaluateAll(all => all.map(x => x.ariaLabel)), names);
});
check('a screen reader’s live region stays while its words change', async p => {
  await pick(p, 0); await p.waitForSelector('#read ol');
  const live = await p.$('#read [aria-live]'), before = await live.innerText();
  await robot(p, '2.1.3'); await p.waitForFunction(() => document.querySelector('#read h3').textContent.includes('conversation 3,'));
  assert.ok(await live.evaluate(node => node.isConnected)); assert.notEqual(await live.innerText(), before);
});
check('on a page zoomed to 200%, a conversation opens at its first line, every time', async p => {
  await pick(p, 0); await p.waitForSelector('#read ol');
  const open = async () => { await p.click('#open'); return p.evaluate(() => [document.querySelector('#read').getBoundingClientRect().top, document.querySelector('#read ol').scrollTop]); };
  for (const time of ['first', 'again']) {
    const [top, scrolled] = await open();
    assert.ok(top >= 0 && top < 40 && scrolled === 0, `${time}: it starts at ${top}, scrolled by ${scrolled}`);
    await p.evaluate(() => document.querySelector('#read ol').scrollTo(0, 1e4));
    assert.ok(await p.evaluate(() => document.querySelector('#read ol').scrollTop) > 0, 'there is something to scroll');
  }
}, { viewport: { width: 683, height: 384 } });
check('on a phone every robot is big enough to press, and the conversation is one press away', async p => {
  await pick(p, 0);
  assert.equal(await p.evaluate(() => [...document.querySelectorAll('.bots label')].map(b => b.getBoundingClientRect()).filter(r => r.width < 24 || r.height < 24).length), 0);
  await p.click('#open');
  assert.ok(await p.evaluate(() => { const r = document.querySelector('#read').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2; }));
}, phone(360));
check('with less motion asked for, nothing moves', async p => {
  await pick(p, 0); assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
}, { reducedMotion: 'reduce' });

let bad = 0, i = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  while (i < checks.length) {
    const { name, use, options: { errors: expected, ...options } } = checks[i++];
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...options }), p = await context.newPage(), errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    p.on('console', m => m.type() === 'error' && !expected && errors.push(m.text()));
    p.setDefaultTimeout(8000);
    try { await p.goto(site.url); await use(p); assert.deepEqual(errors, []); console.log('ok', name); }
    catch (e) { bad++; console.log('FAILED', name, '\n  ', e.message.slice(0, 500)); }
    await context.close();
  }
}));
await browser.close(); site.close();
console.log(`${checks.length - bad} of ${checks.length} page checks passed`);
process.exitCode = bad ? 1 : 0;
