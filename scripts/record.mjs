// Records real conversations: every wording, both customers, one model.
//   node scripts/record.mjs <folder> <model> <plays each> <at the same time> [rule]
// Needs the Claude Code command line, signed in. Finished plays are kept, so a stopped run can go on.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { customers, rulebook } from '../src/rules.mjs';
import { inputs } from './inputs.mjs';

const [folder, model, plays, parallel, only = ''] = process.argv.slice(2);
const desk = fileURLToPath(new URL('desk.mjs', import.meta.url));
fs.mkdirSync(folder + '/empty', { recursive: true });
const root = fs.realpathSync(folder).replaceAll('\\', '/') + '/';

// One folder holds one set of rules. Changed words need a new folder.
const seal = root + 'inputs.sha256';
if (!fs.existsSync(seal)) fs.writeFileSync(seal, inputs());
if (fs.readFileSync(seal, 'utf8') !== inputs()) throw Error('The rules or customers have changed since this folder was started. Use a new folder.');

const todo = [];
for (let n = 1; n <= +plays; n++)
  for (const customer in customers)
    for (let word = 0; word < 3; word++) {
      const id = `${model}.${customer}.${word}.${n}`;
      if (customer.startsWith(only) && !fs.existsSync(`${root}${id}.json`)) todo.push({ id, customer, word });
    }

const play = ({ id, customer, word }) =>
  new Promise(next => {
    const log = `${root}${id}.log`, config = `${root}${id}.mcp`;
    let text = '';
    fs.writeFileSync(config, JSON.stringify({ mcpServers: { desk: { command: 'node', args: [desk], env: { CUSTOMER: customer, LOG: log } } } }));
    const bot = spawn(
      'claude',
      ['-p', '--model', model, '--system-prompt', rulebook(customer.split('-')[0], word), '--setting-sources', '', '--strict-mcp-config', '--mcp-config', config,
        '--tools', '', '--allowedTools', 'mcp__desk', '--disable-slash-commands', '--no-session-persistence', '--output-format', 'json'],
      { cwd: root + 'empty', windowsHide: true },
    );
    const stop = setTimeout(() => bot.kill(), 180000);
    bot.stdout.on('data', d => (text += d));
    bot.on('error', e => (text = String(e)));
    bot.stdin.end('A customer writes: ' + customers[customer].lines[0]);
    bot.on('close', () => {
      clearTimeout(stop);
      fs.rmSync(config, { force: true });
      let result;
      try { result = JSON.parse(text); } catch {}
      const { log: said = [], did } = fs.existsSync(log) ? JSON.parse(fs.readFileSync(log)) : {}, used = said.map(l => l[0]);
      fs.rmSync(log, { force: true });
      // What was said, in which conversation and by which model stay in one file, so that it can't be taken for another one.
      const save = name => fs.writeFileSync(`${root}${name}.json`, JSON.stringify({ id, model: Object.keys(result.modelUsage ?? {}), cost: result.total_cost_usd, end: result.result, did, log: said }));
      if (!result || result.is_error || !used.length) console.log('not counted, run again:', id, text.slice(0, 200));
      else if (!used.includes('say') && !used.includes('close')) {
        // The bot wrote its answer outside "say", so the customer never got a word. Kept, not counted, played again.
        save(`${id}.unheard-${Date.now()}`);
        console.log('never heard, run again:', id);
      } else save(id);
      next();
    });
  });

const start = Date.now();
let i = 0;
await Promise.all(Array.from({ length: +parallel }, async () => { while (i < todo.length) await play(todo[i++]); }));
console.log(`${model}: ${todo.length} plays in ${Math.round((Date.now() - start) / 1000)} s`);
