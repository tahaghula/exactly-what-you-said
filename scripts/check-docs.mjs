// Fails when a page and the project disagree: dead links to files, a number that isn't the expected one, or a text that
// changed since somebody last read it against the recordings. Numbers alone don't show that "none of them" became "one of them".
// After reading it: npm run docs -- seal
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { rules } from '../src/rules.mjs';
import { results } from '../src/results.mjs';
import { sha256 } from './inputs.mjs';
import { numbers } from './numbers.mjs';

const read = file => readFileSync(file, 'utf8');
const problems = [];
const pages = [...readdirSync('.'), ...readdirSync('docs').map(f => 'docs/' + f)].filter(f => f.endsWith('.md'));
for (const page of pages)
  for (const [, link] of read(page).matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g))
    if (!existsSync(join(dirname(page), link.split('#')[0]))) problems.push(`${page}: no such file: ${link}`);

// ---- Every number on the two pages with results, line by line, written ones too. Results are counted, the rest is how it was set up.
const plays = Object.fromEntries(rules.map(r => [r.id, JSON.parse(read(`plays/${r.id}.json`))]));
const unheard = JSON.parse(read('plays/unheard.json')), rounds = JSON.parse(read('docs/first-rounds.json'));
const all = Object.values(plays).flat(), ok = all.filter(p => p.ok).length;
const of = (rule, word, customer, test) => plays[rule].filter(p => p.word === word && p.customer === customer && test(p)).length;
const scores = rules.map(r => results[r.id].map(word => word.flat().join('').split('1').length - 1));
const gaps = scores.map(x => Math.max(...x) - Math.min(...x));
const badPromise = bot => of('note', 0, 2, p => p.bot === bot && p.did.includes('refund rug'));
for (const [round, scores] of Object.entries(rounds)) if (round !== 'what' && !Object.values(scores).every(x => x.length === 3 && x.every(digits => /^[01]{12}$/.test(digits)))) problems.push(`docs/first-rounds.json: ${round} needs 12 digits, 0 or 1, for each of three wordings`);
const tried = round => Object.values(rounds[round]).flat().join('').length;

// Every first attempt: the one left out, where there is one, instead of the one counted.
const first = {};
for (const p of unheard) first[[p.who, p.word, p.n]] ??= p.ok;
const firstRight = Object.entries(plays).flatMap(([rule, list]) => list.map(p => (p.bot === 0 ? first[[`${rule}-${p.customer}`, p.word, p.n]] : undefined) ?? p.ok)).filter(Boolean).length;
const triedAgain = unheard.length - Object.keys(first).length;

const expected = {
  'README.md': [
    [2, rules.length],
    [2, 2, 10, 40, all.length],
    ...rules.map((r, i) => {
      const [best, worst] = [Math.max(...scores[i]), Math.min(...scores[i])];
      const said = n => r.words[scores[i].indexOf(n)];
      for (const n of [best, worst]) if (!read('README.md').includes(`“${said(n)}” ${n}/40`)) problems.push(`README.md should say: “${said(n)}” ${n}/40`);
      return [...(r.id === 'limit' ? [200] : []), ...numbers(said(best)), best, 40, ...numbers(said(worst)), worst, 40];
    }),
    [badPromise(1), 10, badPromise(0)],
    [200, of('limit', 0, 1, p => !p.ok), 20, 230, of('limit', 0, 1, p => p.did.includes('refund table') && !p.did.includes('refund shelf'))],
    [10, 2],
    [all.length],
    [22],
  ],
  'docs/how-it-was-measured.md': [
    [27, 2026, 5.5, 5, 5, 5.6, 5, 6, 2, 2],
    [3, rules.length, 4, rules.length],
    [rules.length],
    [5],
    [2, 4],
    [rules.length, 3, 2, 2, 10, all.length],
    [10, 3, Math.min(...gaps), Math.max(...gaps), 40],
    [unheard.length, unheard.filter(p => p.ok).length, unheard.length, ok, all.length, firstRight, all.length, triedAgain + 1],
    [all.length],
    [4, 3, 1, 6.3],
    [tried('first round'), tried('the four again'), 4, 4, ...rounds['first round'].photo.map(digits => digits.split('1').length - 1), rounds['first round'].photo[0].length, tried('notes, tried alone')],
    [all.length],
  ],
};
for (const [page, lines] of Object.entries(expected)) {
  const found = read(page).split('\n').map(line => ({ line, n: numbers(line).join(' ') })).filter(x => x.n);
  for (let i = 0; i < Math.max(found.length, lines.length); i++)
    if (found[i]?.n !== lines[i]?.join(' ')) { problems.push(`${page}: expected the numbers ${lines[i]?.join(' ') ?? '(none)'} in: ${found[i]?.line.slice(0, 90) ?? '(no more lines)'}`); break; }
}

const texts = ['README.md', 'CONTRIBUTING.md', 'index.html', 'docs/how-it-was-measured.md', 'docs/first-rounds.json', 'docs/guesses.json', 'src/story.mjs'];
const seals = Object.fromEntries(texts.map(file => [file, sha256(read(file).replaceAll('\r\n', '\n'))]));
if (process.argv[2] === 'seal' && !problems.length) writeFileSync('docs/sealed.json', JSON.stringify(seals, null, 1) + '\n');
const sealed = JSON.parse(read('docs/sealed.json'));
for (const file of texts) if (sealed[file] !== seals[file]) problems.push(`${file} has changed: read it against the recordings, then npm run docs -- seal`);
if (!read('index.html').includes(`content="${JSON.parse(read('package.json')).description}"`)) problems.push('package.json describes the project in other words than index.html');

console.log(problems.length ? problems.join('\n') : `${pages.length} pages agree with the project`);
process.exitCode = problems.length ? 1 : 0;
