// node scripts/pack.mjs <folder of recordings>
// Writes plays/<rule>.json (every counted conversation), plays/unheard.json (those left out),
// plays/manifest.json (fingerprints of all of it) and src/results.mjs (the counts).
import fs from 'node:fs';
import { rules, customers, right } from '../src/rules.mjs';
import { inputs, sha256 } from './inputs.mjs';

const dir = process.argv[2] + '/';
const asked = { haiku: 'claude-haiku-5-5', sonnet: 'claude-sonnet-5-6' };
// Claude Code gives Haiku a small job of its own in a Sonnet run. In a Haiku run nothing else may turn up.
const played = (model, used) => used.includes(asked[model]) && used.every(name => name === asked[model] || name === asked.haiku);
// One recording, refused when it is another conversation than its name says, or another model played it.
function recording(name) {
  const model = name.split('.')[0], { id, model: used, did, log, end } = JSON.parse(fs.readFileSync(`${dir}${name}.json`));
  if (!name.startsWith(id) || !['', '.unheard'].includes(name.slice(id.length).split('-')[0])) throw Error(`${name} is the recording of ${id}`);
  if (!played(model, used)) throw Error(`${name} was not played by ${asked[model]}`);
  return { did, log, end };
}
if (fs.readFileSync(dir + 'inputs.sha256', 'utf8') !== inputs()) throw Error('These recordings were made with other rules or customers.');

const files = {}, results = {};
const write = (name, data) => {
  const text = JSON.stringify(data);
  fs.writeFileSync(`plays/${name}`, text);
  files[name] = sha256(text);
};

for (const { id } of rules) {
  const plays = [];
  const digits = (word, customer, bot) => {
    const model = Object.keys(asked)[bot], who = `${id}-${customer}`;
    let line = '';
    for (let n = 1; fs.existsSync(`${dir}${model}.${who}.${word}.${n}.json`); n++) {
      const { did, log, end } = recording(`${model}.${who}.${word}.${n}`);
      // Without "close", the bot's last text went nowhere. It is kept and marked.
      if (!log.some(l => l[0] === 'close')) log.push(['unsent', end]);
      const ok = right(who, did);
      line += Number(ok);
      plays.push({ word, customer, bot, n, ok, did, log });
    }
    return line;
  };
  results[id] = [0, 1, 2].map(word => [1, 2].map(customer => [0, 1].map(bot => digits(word, customer, bot))));
  write(`${id}.json`, plays);
}

const unheard = fs.readdirSync(dir).filter(f => f.includes('.unheard-')).sort().map(f => {
  const [model, who, word, n] = f.split('.'), { did, log, end } = recording(f.slice(0, -5));
  if (end) log.push(['unsent', end]);
  return { model: asked[model], who, word: Number(word), n: Number(n), ok: right(who, did), did, log };
});
write('unheard.json', unheard);

fs.writeFileSync('plays/manifest.json', JSON.stringify({ inputs: inputs(), files }, null, 1) + '\n');
fs.writeFileSync('src/results.mjs', `// Written by scripts/pack.mjs from the recordings in plays/. 1 = the shop got what it wanted, one digit per conversation.
// results[rule][wording][customer][bot]
export const models = ${JSON.stringify(Object.keys(asked).map(m => 'Claude ' + m[0].toUpperCase() + m.slice(1) + ' ' + asked[m].split('-').slice(2).join('.')))};
export const results = ${JSON.stringify(results, null, 1)};
`);
console.log(Object.values(results).flat(3).join('').length, 'counted,', unheard.length, 'left out');
