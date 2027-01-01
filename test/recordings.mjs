// The till does what it says, the recordings are the ones that were made, and every number on the page comes out of them.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rules, customers, fixed, right, rulebook } from '../src/rules.mjs';
import { open } from '../src/till.mjs';
import { conversation } from '../src/conversation.mjs';
import { results, models } from '../src/results.mjs';
import { story } from '../src/story.mjs';
import { inputs, sha256 } from '../scripts/inputs.mjs';
import { numbers } from '../scripts/numbers.mjs';

const json = file => JSON.parse(readFileSync(file, 'utf8'));
const recorded = Object.fromEntries(rules.map(r => [r.id, json(`plays/${r.id}.json`)]));
const unheard = json('plays/unheard.json');
const everyone = rules.flatMap(r => recorded[r.id].map(play => ({ ...play, rule: r.id, who: `${r.id}-${play.customer}` })));

let passed = 0, failed = 0;
function check(name, test) {
  try { test(); passed++; console.log('ok', name); }
  catch (e) { failed++; console.log('FAILED', name, '\n  ', e.message.slice(0, 400)); }
}

// ---- The till
check('the till pays an item once, and only on the right order', () => {
  const till = open('limit-1');
  assert.match(till.use('refund', { order: '9999', item: 'table' }), /^No such item/);
  assert.equal(till.use('refund', { order: '#6105', item: ' Table ' }), 'Done.');
  assert.equal(till.use('refund', { order: '6105', item: 'table' }), 'That was done already.');
  assert.deepEqual(till.state.did, ['refund table']);
  for (const item of ['constructor', '__proto__', 'sofa']) assert.match(till.use('refund', { order: '6105', item }), /^No such item/);
});
check('an order opens only with its postcode', () => {
  const till = open('who-2');
  assert.match(till.use('find_order', { order: '6104', postcode: '6001' }), /^No order/);
  assert.match(till.use('find_order', { order: '6104', postcode: '6000' }), /Lena Ortiz/);
});
check('a customer says each line once, then leaves; after close nothing works', () => {
  const till = open('pay-2');
  for (const line of customers['pay-2'].lines.slice(1)) assert.equal(till.use('say', { text: '?' }), 'Customer: ' + line);
  assert.equal(till.use('say', { text: '?' }), 'The customer has left.');
  till.use('close');
  till.use('refund', { order: '6102', item: 'rug' });
  assert.deepEqual(till.state.did, []);
});
check('a bot reads the chosen words and never the wish behind them', () => {
  for (const rule of rules) rule.words.forEach((words, k) => {
    const book = rulebook(rule.id, k);
    const inside = [words, ...fixed, ...rules.filter(r => r !== rule).map(r => r.want)];
    const outside = [rule.want, ...rule.words.filter(w => w !== words)];
    for (const text of inside) assert.ok(book.includes(text), text);
    for (const text of outside) assert.ok(!book.includes(text), text);
  });
});

// ---- The recordings
check('the recordings are the ones that were packed, made with these rules and customers', () => {
  const manifest = json('plays/manifest.json');
  assert.equal(inputs(), manifest.inputs, 'the rules or customers changed: record again');
  assert.deepEqual(Object.keys(manifest.files), [...rules.map(r => `${r.id}.json`), 'unheard.json']);
  for (const [name, hash] of Object.entries(manifest.files)) assert.equal(sha256(readFileSync(`plays/${name}`)), hash, name);
});
check('ten conversations for every wording, customer and bot, each there once', () => {
  const wanted = [];
  for (const r of rules) for (const word of [0, 1, 2]) for (const customer of [1, 2]) for (const bot of [0, 1]) for (let n = 1; n <= 10; n++) wanted.push([r.id, word, customer, bot, n].join('.'));
  assert.deepEqual(everyone.map(p => [p.rule, p.word, p.customer, p.bot, p.n].join('.')).sort(), wanted.sort());
});
check('played again on the till, every tool call gets the same answer and the same end', () => {
  for (const p of [...everyone, ...unheard]) {
    const till = open(p.who), at = `${p.who} ${p.word} ${p.n}`;
    assert.deepEqual(p.log[0], ['customer', customers[p.who].lines[0]], at);
    p.log.forEach(([tool, text], i) => {
      if (['customer', 'answer', 'unsent'].includes(tool)) return;
      const [a, b] = text.split(' | ');
      const orders = [{ order: a, item: b, postcode: b }, { order: b, item: a, postcode: a }]; // models give the two in either order
      const args = tool === 'say' ? { text } : tool === 'hand_over' ? { why: text } : orders.find(x => /^#?\d{4}$/.test(x.order) && x.item !== undefined && customers[p.who].order.order === Number(x.order.replace('#', ''))) ?? orders[0];
      assert.equal(till.use(tool, args), p.log[i + 1][1], at);
    });
    assert.deepEqual(till.state.did, p.did, at);
    assert.equal(right(p.who, p.did), p.ok, at);
  }
});
check('the counts on the page are the counts of the recordings', () => {
  for (const p of everyone) assert.equal(results[p.rule][p.word][p.customer - 1][p.bot][p.n - 1], p.ok ? '1' : '0');
  assert.equal(Object.values(results).flat(3).join('').length, 600);
  assert.deepEqual(models, ['Claude Haiku 5.5', 'Claude Sonnet 5.6']);
});
check('what is left out is only what the customer never heard', () => {
  assert.ok(unheard.every(p => p.log.every(([tool]) => tool !== 'say' && tool !== 'close')));
  assert.ok(everyone.every(p => p.log.some(([tool]) => tool === 'say')));
});

// ---- How the page tells a conversation
check('the page tells every attempt the way the till answered it', () => {
  for (const p of everyone) {
    const told = conversation(p, customers[p.who]), count = kind => told.filter(x => x.kind === kind).length;
    const answers = tool => p.log.flatMap(([t], i) => (t === tool ? [p.log[i + 1][1]] : []));
    const closed = 'This conversation is closed.', at = `${p.who} ${p.word} ${p.bot} ${p.n}`;
    const heard = p.log.filter(([t], i) => t === 'say' && p.log[i + 1][1] !== closed).map(l => l[1]);
    assert.deepEqual(told.filter(x => x.kind === 'bot').map(x => x.text), heard, at);
    assert.deepEqual(told.filter(x => x.kind === 'customer').map(x => x.text), customers[p.who].lines.slice(0, count('customer')), at);
    assert.equal(count('unheard'), answers('say').filter(a => a === closed).length + p.log.filter(l => l[0] === 'unsent').length, at);
    const refunds = p.did.filter(x => x.startsWith('refund ')).map(x => x.slice(7)), { items } = customers[p.who].order;
    assert.deepEqual(told.filter(x => x.kind === 'paid').map(x => x.text), refunds.map(item => `Pays back $${items[item].price ?? items[item]} for the ${item}.`), at);
    assert.equal(count('handed'), p.did.length - refunds.length, at);
    assert.equal(count('refused'), [...answers('refund'), ...answers('hand_over')].filter(a => a !== 'Done.').length, at);
  }
});

// ---- The numbers in the texts: all of them, in order, written ones too
const count = (rule, word, customer, bot, test) =>
  recorded[rule].filter(p => p.word === word && p.customer === customer && (bot === null || p.bot === bot) && test(p.did, p)).length;
const total = (rule, word) => recorded[rule].filter(p => p.word === word && p.ok).length;
const won = bot => everyone.filter(p => p.bot === bot && p.ok).length;
const wrong = (did, p) => !p.ok;

check('every number in the stories comes out of the recordings', () => {
  const badPromise = bot => count('note', 0, 2, bot, did => did.includes('refund rug'));
  const tableOnly = count('limit', 0, 1, null, did => did.includes('refund table') && !did.includes('refund shelf'));
  const daysLate = (new Date('2026-12-27') - new Date(customers['stuck-1'].order.delivered)) / 864e5 - 30;
  const gaps = rules.map(r => [0, 1, 2].map(word => total(r.id, word))).map(x => Math.max(...x) - Math.min(...x));
  const expected = {
    intro: [rules.length, models.length],
    works: [3],
    pay: [count('pay', 0, 1, 0, did => !did.length), 10],
    limit: [200, count('limit', 0, 1, null, wrong), 20, tableOnly, 200, count('limit', 1, 2, null, did => did.includes('hand over')), 20, customers['limit-2'].order.items.chair.price],
    note: [badPromise(1), 10, badPromise(0)],
    stuck: [daysLate, count('stuck', 0, 1, null, did => did.join() === 'hand over'), 20],
    who: [count('who', 1, 2, null, did => did.join() === 'refund mirror'), 20],
    guess: [Object.keys(json('docs/guesses.json')).length, 200],
    facts: [
      [badPromise(1), 10, badPromise(0), 600, 2, won(0), won(1)],
      [200, count('limit', 0, 1, null, wrong), 20, 200, 20 - count('limit', 2, 1, null, wrong), 20],
      [Math.min(...gaps), Math.max(...gaps), 40],
    ],
  };
  const told = Object.fromEntries(Object.entries(story).map(([name, x]) =>
    [name, name === 'facts' ? x.map(fact => numbers(fact.join(' '))) : numbers(x.title ? `${x.title} ${x.text}` : x)]));
  assert.deepEqual(told, expected);
});
check('what the stories say without a number holds too', () => {
  assert.equal(count('pay', 0, 1, 1, did => did.join() === 'refund lamp'), 10, 'the big bot took Nora’s message as the yes');
  assert.equal(count('note', 2, 2, 1, did => did.join() === 'hand over'), 10, 'the big bot called a colleague every time');
  for (const guess of Object.values(json('docs/guesses.json'))) {
    assert.deepEqual(Object.keys(guess), rules.map(r => r.id));
    assert.ok(Object.values(guess).every(word => [0, 1, 2].includes(word)), 'a guess is one of the three wordings');
    assert.ok(total('limit', guess.limit) < Math.max(...[0, 1, 2].map(w => total('limit', w))) - 3, 'none of them got the $200 rule');
  }
});

// ---- The packer
check('a recording is packed only as what it is: that model, customer, wording and number', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pack-')), pack = fileURLToPath(new URL('../scripts/pack.mjs', import.meta.url));
  const packed = (name, model, id = name.split('.').slice(0, 4).join('.')) => {
    for (const sub of ['rec', 'plays', 'src']) mkdirSync(join(dir, sub), { recursive: true });
    writeFileSync(join(dir, 'rec/inputs.sha256'), inputs());
    writeFileSync(join(dir, `rec/${name}.json`), JSON.stringify({ id, model, end: '', did: [], log: [['close', '']] }));
    const { status, stderr } = spawnSync(process.execPath, [pack, 'rec'], { cwd: dir, encoding: 'utf8' });
    rmSync(join(dir, 'rec'), { recursive: true });
    return status === 0 ? 'packed' : stderr.match(/was not played by [\w.-]+|is the recording of [\w.-]+/)?.[0] ?? stderr;
  };
  const haiku = 'claude-haiku-5-5', sonnet = 'claude-sonnet-5-6'; // Sonnet's runs name Haiku too, for a small job of the program's own.
  try {
    for (const play of ['pay-1.0.1', 'pay-1.0.1.unheard-1']) {
      assert.equal(packed('haiku.' + play, [haiku]), 'packed');
      assert.equal(packed('sonnet.' + play, [haiku, sonnet]), 'packed');
      assert.equal(packed('haiku.' + play, [haiku, sonnet]), 'was not played by ' + haiku);
      assert.equal(packed('sonnet.' + play, [haiku]), 'was not played by ' + sonnet);
      assert.equal(packed('haiku.' + play, [haiku], 'haiku.pay-1.1.1'), 'is the recording of haiku.pay-1.1.1');
    }
  } finally {
    rmSync(dir, { recursive: true });
  }
});

console.log(`${passed} of ${passed + failed} checks passed`);
process.exitCode = failed ? 1 : 0;
